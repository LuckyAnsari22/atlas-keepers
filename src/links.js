'use strict';
// Derives "linked work finished after last edit" from issue keys referenced in page content.
const KEY_RE = /\b[A-Z][A-Z0-9]{1,9}-\d+\b/g;

function extractIssueKeys(text) {
  return [...new Set((String(text || '').match(KEY_RE)) || [])];
}

// issuesByKey: { KEY: { resolvedAt: ISO|null } }
function linkedDoneAfterEdit(keys, issuesByKey, pageUpdatedAt) {
  const edited = new Date(pageUpdatedAt).getTime();
  return keys.filter((k) => {
    const r = issuesByKey[k] && issuesByKey[k].resolvedAt;
    return r && new Date(r).getTime() > edited;
  }).length;
}

module.exports = { extractIssueKeys, linkedDoneAfterEdit };
