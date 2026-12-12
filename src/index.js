'use strict';
const Resolver = require('@forge/resolver').default || require('@forge/resolver');
const api = require('@forge/api');
const { createClients, assertPageId } = require('./clients');
const { createStore } = require('./store');
const { buildReport, summarize } = require('./report');
const { applyRefresh, undoRefresh, verifyPage, getPage } = require('./writeback');
const { checkTrust } = require('./trust');
const { generateSample } = require('./sample');

function deps() {
  const { kvs } = require('@forge/kvs');
  return { ...createClients(api), store: createStore(kvs) };
}

// Live relight broadcast. Realtime availability depends on the site; failures must never break a relight.
async function broadcast(event) {
  try {
    const { publish } = require('@forge/realtime');
    await publish('atlas', event);
  } catch (e) { /* realtime unavailable: UI refreshes on next poll */ }
}

async function bumpLight(store, by = 1) {
  const t = (await store.get('team')) || { light: 0, relights: 0 };
  t.light += by; t.relights += 1;
  await store.set('team', t);
  return t;
}

const resolver = new Resolver();

resolver.define('getBeacons', async () => {
  const d = deps();
  const beacons = await buildReport({ ...d, limit: 50 });
  const team = (await d.store.get('team')) || { light: 0, relights: 0 };
  return { beacons, summary: summarize(beacons), team };
});

resolver.define('getPage', async ({ payload }) => getPage(deps().cf, assertPageId(payload.pageId)));

resolver.define('verifyPage', async ({ payload, context }) => {
  const d = deps();
  const id = assertPageId(payload.pageId);
  const r = await verifyPage({ store: d.store, pageId: id, accountId: context.accountId });
  const team = await bumpLight(d.store, 1);
  await broadcast({ type: 'relight', id: `page-${id}`, how: 'verified' });
  return { ...r, team };
});

resolver.define('applyRefresh', async ({ payload }) => {
  const d = deps();
  const id = assertPageId(payload.pageId);
  const r = await applyRefresh({ cf: d.cf, store: d.store, pageId: id, newBody: payload.newBody, approved: payload.approved === true });
  const team = await bumpLight(d.store, 2);
  await broadcast({ type: 'relight', id: `page-${id}`, how: 'refreshed' });
  return { ...r, team };
});

resolver.define('undoRefresh', async ({ payload }) => {
  const d = deps();
  return undoRefresh({ cf: d.cf, store: d.store, pageId: assertPageId(payload.pageId) });
});

resolver.define('generateSample', async () => generateSample(deps()));

exports.handler = resolver.getDefinitions();

// ---- Rovo actions (also exposed through rovo:mcp). Inputs arrive as the payload. ----
const inputs = (p) => (p && p.inputs) || p || {};

exports.decayAction = async (payload) => {
  const limit = Math.min(Number(inputs(payload).limit) || 10, 25);
  const report = await buildReport({ ...deps(), limit: 50 });
  return { summary: summarize(report), beacons: report.slice(0, limit).map(({ id, title, type, score, state, signals, sample }) => ({ id, title, type, score, state, signals, sample })) };
};

exports.checkTrustAction = async (payload) => checkTrust({ ...deps(), pageId: inputs(payload).pageId });

// Gives the agent the page body + evidence so it can draft a refresh. Read-only.
exports.pageForRefreshAction = async (payload) => {
  const d = deps();
  const id = assertPageId(inputs(payload).pageId);
  const [page, trust] = await Promise.all([getPage(d.cf, id), checkTrust({ ...d, pageId: id })]);
  return { page, trust };
};

// Write action: only runs with approved === true and stores an undo copy.
exports.applyRefreshAction = async (payload) => {
  const i = inputs(payload);
  const d = deps();
  const id = assertPageId(i.pageId);
  const r = await applyRefresh({ cf: d.cf, store: d.store, pageId: id, newBody: i.newBody, approved: i.approved === true || i.approved === 'true' });
  await bumpLight(d.store, 2);
  await broadcast({ type: 'relight', id: `page-${id}`, how: 'refreshed' });
  return r;
};
