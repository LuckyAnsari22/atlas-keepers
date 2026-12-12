'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { twgQuery, twgPaged, assertOperationName } = require('./graph');
const { extractIssueKeys, linkedDoneAfterEdit } = require('./links');

const ok = (data) => ({ json: async () => ({ data }) });
const fail = (msg) => ({ json: async () => ({ data: null, errors: [{ message: msg }] }) });

test('rejects bad operation names before calling', () => {
  assert.throws(() => assertOperationName('get'));
  assert.doesNotThrow(() => assertOperationName('atlas_pageLinks'));
});
test('HTTP-200 errors are treated as failures', async () => {
  const client = { requestTeamworkGraph: async () => fail('DataFetchingException') };
  await assert.rejects(twgQuery(client, { query: 'q', variables: {}, operationName: 'atlas_pageLinks' }));
});
test('retries rate limits then succeeds', async () => {
  let n = 0;
  const client = { requestTeamworkGraph: async () => (n++ < 2 ? fail('RATE_LIMIT_EXCEEDED') : ok({ x: 1 })) };
  const d = await twgQuery(client, { query: 'q', variables: {}, operationName: 'atlas_pageLinks' }, { wait: async () => {} });
  assert.deepStrictEqual(d, { x: 1 });
  assert.strictEqual(n, 3);
});
test('pages through hasNextPage even on short pages', async () => {
  const pages = [
    { customQuery: { edges: [{ node: 1 }], pageInfo: { hasNextPage: true, endCursor: 'a' } } },
    { customQuery: { edges: [{ node: 2 }], pageInfo: { hasNextPage: false } } },
  ];
  let i = 0;
  const client = { requestTeamworkGraph: async () => ok(pages[i++]) };
  const rows = await twgPaged(client, () => ({ query: 'q', variables: {}, operationName: 'atlas_pageLinks' }));
  assert.deepStrictEqual(rows, [1, 2]);
});
test('extracts issue keys and counts work finished after edit', () => {
  const keys = extractIssueKeys('See ENG-12 and OPS-7, also ENG-12 again. not-a-key abc-1');
  assert.deepStrictEqual(keys.sort(), ['ENG-12', 'OPS-7']);
  const n = linkedDoneAfterEdit(keys, { 'ENG-12': { resolvedAt: '2026-12-01T00:00:00Z' }, 'OPS-7': { resolvedAt: null } }, '2026-11-01T00:00:00Z');
  assert.strictEqual(n, 1);
});
