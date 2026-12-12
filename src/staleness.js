'use strict';
// Transparent staleness score: every point is traceable to a signal shown in the UI.
const DAY = 86400000;

function scoreBeacon({ updatedAt, now = Date.now(), type, context = {} }) {
  const ageDays = Math.max(0, Math.floor((now - new Date(updatedAt).getTime()) / DAY));
  const horizon = type === 'issue' ? 90 : 180; // tickets rot faster than docs
  const ageScore = Math.min(100, Math.round((ageDays / horizon) * 100));
  const signals = [{ name: 'age', detail: `${ageDays} days since last update`, points: ageScore }];
  let score = ageScore;
  // Context signals (from Teamwork Graph / link data) - each adds visible, explainable points.
  if (context.linkedDoneAfterEdit > 0) {
    const pts = Math.min(30, 10 * context.linkedDoneAfterEdit);
    signals.push({ name: 'linked-work', detail: `${context.linkedDoneAfterEdit} linked item(s) finished after last edit`, points: pts });
    score += pts;
  }
  if (context.ownerInactive) {
    signals.push({ name: 'owner', detail: 'owner has been inactive', points: 15 });
    score += 15;
  }
  if (context.supersededBy) {
    signals.push({ name: 'superseded', detail: `newer content exists: ${context.supersededBy}`, points: 25 });
    score += 25;
  }
  score = Math.min(100, score);
  return { score, ageDays, signals };
}

function stateOf(score) {
  if (score >= 70) return 'dark';
  if (score >= 40) return 'dim';
  return 'lit';
}

// Share of content an AI agent can safely answer from: 100 = all lit, 0 = all dark.
function rovoTrust(beacons) {
  if (!beacons.length) return 100;
  const avg = beacons.reduce((a, b) => a + b.score, 0) / beacons.length;
  return Math.round(100 - avg);
}

module.exports = { scoreBeacon, stateOf, rovoTrust };
