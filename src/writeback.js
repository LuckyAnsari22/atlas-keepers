'use strict';
// Safe write-back: nothing is changed without an explicit human approval flag,
// every change stores the previous body for one-click undo, and shrinking edits are refused.
const MIN_KEEP_RATIO = 0.2;

async function getPage(cf, pageId) {
  const p = await cf.get(`/wiki/api/v2/pages/${pageId}?body-format=storage`);
  return {
    id: String(p.id), title: p.title, version: p.version.number,
    body: (p.body && p.body.storage && p.body.storage.value) || '',
    updatedAt: p.version.createdAt,
  };
}

function putBody(cf, page, body, message) {
  return cf.put(`/wiki/api/v2/pages/${page.id}`, {
    id: page.id, status: 'current', title: page.title,
    body: { representation: 'storage', value: body },
    version: { number: page.version + 1, message },
  });
}

async function applyRefresh({ cf, store, pageId, newBody, approved, now = Date.now() }) {
  if (approved !== true) throw new Error('Refresh requires explicit human approval');
  if (typeof newBody !== 'string' || !newBody.trim()) throw new Error('Refusing to write an empty page');
  const cur = await getPage(cf, pageId);
  if (cur.body.length > 200 && newBody.length < cur.body.length * MIN_KEEP_RATIO) {
    throw new Error('Refusing: new content is under 20% of the original size');
  }
  await store.set(`undo:${pageId}`, { title: cur.title, body: cur.body, version: cur.version, at: now });
  await putBody(cf, cur, newBody, 'Atlas Keepers refresh (human approved)');
  await store.set(`verified:${pageId}`, { at: now, how: 'refresh' });
  return { pageId, newVersion: cur.version + 1, undoAvailable: true };
}

async function undoRefresh({ cf, store, pageId, now = Date.now() }) {
  const rec = await store.get(`undo:${pageId}`);
  if (!rec) throw new Error('Nothing to undo for this page');
  const cur = await getPage(cf, pageId);
  await putBody(cf, cur, rec.body, 'Atlas Keepers undo');
  await store.delete(`undo:${pageId}`);
  await store.delete(`verified:${pageId}`);
  return { pageId, restoredFromVersion: rec.version, newVersion: cur.version + 1 };
}

async function verifyPage({ store, pageId, accountId, now = Date.now() }) {
  await store.set(`verified:${pageId}`, { at: now, by: accountId || null, how: 'verified' });
  return { pageId, verifiedAt: now };
}

module.exports = { applyRefresh, undoRefresh, verifyPage, getPage };
