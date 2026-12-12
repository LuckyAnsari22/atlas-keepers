'use strict';
// Transparent staleness score: every point is traceable to a signal shown in the UI.
const DAY = 86400000;

function scoreBeacon({ updatedAt, now = Date.now(), type }) {
  const ageDays = Math.max(0, Math.floor((now - new Date(updatedAt).getTime()) / DAY));
  const horizon = type === 'issue' ? 90 : 180; // tickets rot faster than docs
  const ageScore = Math.min(100, Math.round((ageDays / horizon) * 100));
  const signals = [{ name: 'age', detail: `${ageDays} days since last update`, points: ageScore }];
  return { score: ageScore, ageDays, signals };
}

function stateOf(score) {
  if (score >= 70) return 'dark';
  if (score >= 40) return 'dim';
  return 'lit';
}

module.exports = { scoreBeacon, stateOf };
