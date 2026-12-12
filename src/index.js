'use strict';
const Resolver = require('@forge/resolver').default || require('@forge/resolver');
const api = require('@forge/api');
const { route } = api;
const { scoreBeacon, stateOf, rovoTrust } = require('./staleness');
const { extractIssueKeys, linkedDoneAfterEdit } = require('./links');

async function fetchPages(limit) {
  const res = await api.asUser().requestConfluence(route`/wiki/api/v2/pages?limit=${limit}&sort=modified-date&body-format=storage`);
  if (!res.ok) throw new Error(`Confluence ${res.status}`);
  const { results = [] } = await res.json();
  return results.map((p) => ({
    id: `page-${p.id}`, type: 'page', title: p.title,
    updatedAt: p.version && p.version.createdAt, spaceId: p.spaceId,
    keys: extractIssueKeys(p.body && p.body.storage && p.body.storage.value),
  }));
}

async function fetchIssues(limit) {
  const jql = encodeURIComponent('statusCategory != Done ORDER BY updated ASC');
  const res = await api.asUser().requestJira(route`/rest/api/3/search/jql?jql=${jql}&fields=summary,updated,project&maxResults=${limit}`);
  if (!res.ok) throw new Error(`Jira ${res.status}`);
  const { issues = [] } = await res.json();
  return issues.map((i) => ({
    id: `issue-${i.key}`, type: 'issue', title: `${i.key} ${i.fields.summary}`,
    updatedAt: i.fields.updated, spaceId: i.fields.project && i.fields.project.key,
  }));
}

// Resolution dates for issues referenced by pages (one JQL call, capped).
async function fetchResolutions(keys) {
  if (!keys.length) return {};
  const jql = encodeURIComponent(`key in (${keys.slice(0, 100).join(',')})`);
  const res = await api.asUser().requestJira(route`/rest/api/3/search/jql?jql=${jql}&fields=resolutiondate&maxResults=100`);
  if (!res.ok) return {};
  const { issues = [] } = await res.json();
  return Object.fromEntries(issues.map((i) => [i.key, { resolvedAt: i.fields.resolutiondate }]));
}

async function buildReport(limit = 25) {
  const [pages, issues] = await Promise.all([fetchPages(limit), fetchIssues(limit)]);
  const resolutions = await fetchResolutions([...new Set(pages.flatMap((p) => p.keys || []))]);
  return [...pages, ...issues]
    .filter((b) => b.updatedAt)
    .map((b) => {
      const context = b.keys ? { linkedDoneAfterEdit: linkedDoneAfterEdit(b.keys, resolutions, b.updatedAt) } : {};
      const s = scoreBeacon({ ...b, context });
      return { ...b, ...s, state: stateOf(s.score) };
    })
    .sort((a, b) => b.score - a.score);
}

const resolver = new Resolver();
resolver.define('getBeacons', async () => {
  const beacons = await buildReport(50);
  return { beacons, trust: rovoTrust(beacons) };
});

exports.handler = resolver.getDefinitions();

// Rovo action: read-only, returns evidence with every score.
exports.decayAction = async (payload) => {
  const limit = Number(payload && payload.limit) || 10;
  const beacons = await buildReport(50);
  return { beacons: beacons.slice(0, limit).map(({ title, type, score, state, signals }) => ({ title, type, score, state, signals })) };
};
exports.buildReport = buildReport;
