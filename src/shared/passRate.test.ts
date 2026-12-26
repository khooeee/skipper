import assert from 'node:assert/strict';
import test from 'node:test';
import { describePassRate } from './describePassRate.ts';
import { formatPercent } from './formatPercent.ts';
import { honestPassRate } from './honestPassRate.ts';

test('no pass rate before any attempt is graded', () => {
  assert.equal(honestPassRate({ passed: 0, graded: 0, total: 60 }), null);
});

test('a run stopped after 2 of 60 attempts is flagged, not just 100%', () => {
  const score = honestPassRate({ passed: 2, graded: 2, total: 60 });
  assert.ok(score);
  assert.equal(formatPercent(score.rate), '100%');
  assert.equal(formatPercent(score.low), '34%');
  assert.equal(formatPercent(score.high), '100%');
  assert.equal(score.ungraded, 58);
  assert.equal(score.smallSample, true);
  assert.match(describePassRate(score), /likely between 34% and 100%/);
  assert.match(describePassRate(score), /58 of 60 attempts have no grade/);
});

test('a large, fully graded run is trusted', () => {
  const score = honestPassRate({ passed: 120, graded: 200, total: 200 });
  assert.ok(score);
  assert.equal(score.ungraded, 0);
  assert.equal(score.smallSample, false);
  assert.equal(formatPercent(score.low), '53%');
  assert.equal(formatPercent(score.high), '67%');
  assert.doesNotMatch(describePassRate(score), /no grade|too wide/);
});

test('uncertainty depends on the result, not only the count', () => {
  assert.equal(honestPassRate({ passed: 20, graded: 20, total: 20 })?.smallSample, false);
  assert.equal(honestPassRate({ passed: 10, graded: 20, total: 20 })?.smallSample, true);
});
