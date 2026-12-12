'use strict';
// "Trust oracle": any agent (Rovo or external via MCP) can ask whether a page is safe to cite.
const { buildReport } = require('./report');
const { assertPageId } = require('./clients');

function verdict(score) {
  if (score < 40) return 'trusted';
  if (score < 70) return 'verify-before-citing';
  return 'do-not-cite';
}

async function checkTrust({ cf, jira, store, pageId, now }) {
  const id = assertPageId(pageId);
  const report = await buildReport({ cf, jira, store, limit: 100, now });
  const b = report.find((x) => x.id === `page-${id}`);
  if (!b) return { pageId: id, verdict: 'unknown', reason: 'Page not in the most recent 100 scanned pages' };
  return { pageId: id, title: b.title, verdict: verdict(b.score), stalenessScore: b.score, evidence: b.signals, sample: b.sample };
}

module.exports = { checkTrust, verdict };
