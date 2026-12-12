'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { memoryStore } = require('./store');
const { applyRefresh, undoRefresh, verifyPage } = require('./writeback');

function fakeCf(initialBody) {
  const state = { body: initialBody, version: 3, puts: [] };
  return {
    state,
    get: async () => ({ id: '9', title: 'Runbook', version: { number: state.version, createdAt: '2026-01-01T00:00:00Z' }, body: { storage: { value: state.body } } }),
    put: async (_p, payload) => { state.puts.push(payload); state.body = payload.body.value; state.version = payload.version.number; },
  };
}

test('refuses without approval', async () => {
  await assert.rejects(applyRefresh({ cf: fakeCf('x'), store: memoryStore(), pageId: '9', newBody: 'y', approved: false }), /approval/);
});
test('refuses empty or drastically shrunk content', async () => {
  const cf = fakeCf('a'.repeat(1000));
  await assert.rejects(applyRefresh({ cf, store: memoryStore(), pageId: '9', newBody: '  ', approved: true }), /empty/);
  await assert.rejects(applyRefresh({ cf, store: memoryStore(), pageId: '9', newBody: 'tiny', approved: true }), /20%/);
  assert.strictEqual(cf.state.puts.length, 0);
});
test('apply bumps version, marks verified, and undo restores original', async () => {
  const cf = fakeCf('<p>old</p>'), store = memoryStore();
  const r = await applyRefresh({ cf, store, pageId: '9', newBody: '<p>new</p>', approved: true, now: 5 });
  assert.strictEqual(r.newVersion, 4);
  assert.strictEqual(cf.state.body, '<p>new</p>');
  assert.ok(await store.get('verified:9'));
  const u = await undoRefresh({ cf, store, pageId: '9' });
  assert.strictEqual(cf.state.body, '<p>old</p>');
  assert.strictEqual(u.newVersion, 5);
  assert.strictEqual(await store.get('undo:9'), undefined);
});
test('undo without record fails; verify stores timestamp', async () => {
  await assert.rejects(undoRefresh({ cf: fakeCf('x'), store: memoryStore(), pageId: '9' }), /Nothing to undo/);
  const store = memoryStore();
  await verifyPage({ store, pageId: '9', accountId: 'u1', now: 7 });
  assert.strictEqual((await store.get('verified:9')).at, 7);
});
