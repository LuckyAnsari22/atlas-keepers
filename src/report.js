'use strict';
const { scoreBeacon, stateOf, rovoTrust } = require('./staleness');
const { extractIssueKeys, linkedDoneAfterEdit } = require('./links');
const DAY = 86400000;

// Sample content cannot be backdated in Confluence/Jira, so sample items carry a simulated
// age in the app's own storage. The UI labels them "Sample".
async function effectiveDate(store, id, updatedAt, now) {
  const age = await store.get(`age:${id}`);
  let eff = age && typeof age.days === 'number' ? now - age.days * DAY : new Date(updatedAt).getTime();
  const v = await store.get(`verified:${id.replace(/^page-|^issue-/, '')}`);
  if (v && v.at > eff) eff = v.at;
  return { iso: new Date(eff).toISOString(), sample: !!age };
}

async function fetchResolutions(jira, keys) {
  if (!keys.length) return {};
  const jql = encodeURIComponent(`key in (${keys.slice(0, 100).join(',')})`);
  const r = await jira.get(`/rest/api/3/search/jql?jql=${jql}&fields=resolutiondate&maxResults=100`);
  return Object.fromEntries((r.issues || []).map((i) => [i.key, { resolvedAt: i.fields.resolutiondate }]));
}

async function buildReport({ cf, jira, store, limit = 50, now = Date.now() }) {
  const [pr, ir] = await Promise.all([
    cf.get(`/wiki/api/v2/pages?limit=${limit}&sort=modified-date&body-format=storage`),
    jira.get(`/rest/api/3/search/jql?jql=${encodeURIComponent('statusCategory != Done ORDER BY updated ASC')}&fields=summary,updated,project&maxResults=${limit}`),
  ]);
  const pages = (pr.results || []).map((p) => ({
    id: `page-${p.id}`, pageId: String(p.id), type: 'page', title: p.title, spaceId: p.spaceId,
    updatedAt: p.version && p.version.createdAt,
    keys: extractIssueKeys(p.body && p.body.storage && p.body.storage.value),
  }));
  const issues = (ir.issues || []).map((i) => ({
    id: `issue-${i.key}`, type: 'issue', title: `${i.key} ${i.fields.summary}`,
    spaceId: i.fields.project && i.fields.project.key, updatedAt: i.fields.updated,
  }));
  const resolutions = await fetchResolutions(jira, [...new Set(pages.flatMap((p) => p.keys))]);
  const out = [];
  for (const b of [...pages, ...issues]) {
    if (!b.updatedAt) continue;
    const eff = await effectiveDate(store, b.id, b.updatedAt, now);
    const context = b.keys ? { linkedDoneAfterEdit: linkedDoneAfterEdit(b.keys, resolutions, eff.iso) } : {};
    const s = scoreBeacon({ ...b, updatedAt: eff.iso, now, context });
    out.push({ ...b, ...s, state: stateOf(s.score), sample: eff.sample, keys: undefined });
  }
  return out.sort((a, b) => b.score - a.score);
}

function summarize(beacons) {
  const by = { lit: 0, dim: 0, dark: 0 };
  beacons.forEach((b) => { by[b.state]++; });
  return { total: beacons.length, ...by, trust: rovoTrust(beacons) };
}

module.exports = { buildReport, summarize };
