'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { scoreBeacon, stateOf } = require('./staleness');

const now = Date.parse('2026-12-12T00:00:00Z');

test('fresh page is lit', () => {
  const r = scoreBeacon({ updatedAt: '2026-12-10T00:00:00Z', now, type: 'page' });
  assert.strictEqual(stateOf(r.score), 'lit');
});
test('issues decay faster than pages', () => {
  const d = '2026-09-13T00:00:00Z';
  assert.ok(scoreBeacon({ updatedAt: d, now, type: 'issue' }).score >
            scoreBeacon({ updatedAt: d, now, type: 'page' }).score);
});
test('score caps at 100', () => {
  assert.strictEqual(scoreBeacon({ updatedAt: '2020-01-01T00:00:00Z', now, type: 'page' }).score, 100);
});
