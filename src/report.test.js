'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { memoryStore } = require('./store');
const { buildReport, summarize } = require('./report');
const { checkTrust } = require('./trust');
const { generateSample } = require('./sample');

const now = Date.parse('2026-12-12T00:00:00Z');
const cf = {
  get: async (p) => {
    if (p.startsWith('/wiki/api/v2/pages')) return { results: [
      { id: '1', title: 'Old runbook', spaceId: 's', version: { createdAt: '2026-01-01T00:00:00Z' }, body: { storage: { value: '<p>see ENG-1</p>' } } },
      { id: '2', title: 'Fresh page', spaceId: 's', version: { createdAt: '2026-12-10T00:00:00Z' }, body: { storage: { value: '' } } },
    ] };
    throw new Error('unexpected ' + p);
  },
};
const jira = {
  get: async (p) => (p.includes('resolutiondate')
    ? { issues: [{ key: 'ENG-1', fields: { resolutiondate: '2026-06-01T00:00:00Z' } }] }
    : { issues: [] }),
};

test('old page with finished linked work is dark and explained', async () => {
  const r = await buildReport({ cf, jira, store: memoryStore(), now });
  const old = r.find((b) => b.id === 'page-1');
  assert.strictEqual(old.state, 'dark');
  assert.ok(old.signals.some((s) => s.name === 'linked-work'));
  assert.strictEqual(r.find((b) => b.id === 'page-2').state, 'lit');
});
test('verification relights a page and raises trust', async () => {
  const store = memoryStore();
  const before = summarize(await buildReport({ cf, jira, store, now }));
  await store.set('verified:1', { at: now });
  const after = summarize(await buildReport({ cf, jira, store, now }));
  assert.ok(after.trust > before.trust);
});
test('trust oracle verdicts and unknown pages', async () => {
  const store = memoryStore();
  assert.strictEqual((await checkTrust({ cf, jira, store, pageId: '1', now })).verdict, 'do-not-cite');
  assert.strictEqual((await checkTrust({ cf, jira, store, pageId: '2', now })).verdict, 'trusted');
  assert.strictEqual((await checkTrust({ cf, jira, store, pageId: '99', now })).verdict, 'unknown');
  await assert.rejects(checkTrust({ cf, jira, store, pageId: '1; DROP', now }), /Invalid/);
});
test('sample generator creates content and simulated ages', async () => {
  const calls = { pages: 0, issues: 0 }; let n = 0;
  const store = memoryStore();
  const c = { get: async () => ({ results: [{ id: 'sp', key: 'ENG', type: 'global' }] }), post: async () => ({ id: String(++n) }) };
  const j = {
    get: async (p) => (p.includes('project/search') ? { values: [{ key: 'ENG' }] } : { transitions: [{ id: '31', to: { statusCategory: { key: 'done' } } }] }),
    post: async (p) => (p.endsWith('/issue') ? { key: `ENG-${++n}` } : {}),
  };
  const r = await generateSample({ cf: c, jira: j, store });
  assert.strictEqual(r.pages, 5);
  assert.strictEqual(r.issues, 4);
  assert.ok((await store.get('sample:created')).pages.length === 5);
});
