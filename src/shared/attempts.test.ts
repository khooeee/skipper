import assert from 'node:assert/strict';
import test from 'node:test';
import { countTaskPasses } from './countTaskPasses.ts';
import { groupTrialsByTask } from './groupTrialsByTask.ts';
import { passAtK } from './passAtK.ts';
import { summarizeAttempts } from './summarizeAttempts.ts';
import { trialNameTask } from './trialNameTask.ts';
import type { TrialSummary } from './trialSummary.ts';

const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);

test('pass@k is the chance at least one of k attempts passes', () => {
  close(passAtK(3, 0, 3), 0);
  close(passAtK(3, 1, 3), 1);
  close(passAtK(3, 1, 1), 1 / 3);
  close(passAtK(4, 1, 2), 0.5);
  close(passAtK(5, 2, 2), 1 - (3 / 5) * (2 / 4));
});

test('counts only graded attempts, by task', () => {
  const counts = countTaskPasses([
    { task: 'a', reward: 1 },
    { task: 'a', reward: 0 },
    { task: 'a', reward: null },
    { task: 'b', reward: 0.5 },
  ]);
  assert.deepEqual([...counts], [['a', { attempts: 2, passed: 1 }], ['b', { attempts: 1, passed: 0 }]]);
});

test('summarizes pass@1, pass@k, and flaky tasks', () => {
  const stats = summarizeAttempts(new Map([
    ['always', { attempts: 3, passed: 3 }],
    ['sometimes', { attempts: 3, passed: 1 }],
    ['never', { attempts: 3, passed: 0 }],
  ]));
  assert.ok(stats);
  assert.equal(stats.k, 3);
  close(stats.passAt1, (1 + 1 / 3 + 0) / 3);
  close(stats.passAtK, 2 / 3);
  assert.equal(stats.flaky, 1);
});

test('uses the fewest graded attempts any task has as k', () => {
  const stats = summarizeAttempts(new Map([['a', { attempts: 4, passed: 1 }], ['b', { attempts: 2, passed: 0 }]]));
  assert.equal(stats?.k, 2);
  close(stats?.passAtK ?? -1, 0.5 / 2);
});

test('has no summary when every task was tried once', () => {
  assert.equal(summarizeAttempts(new Map([['a', { attempts: 1, passed: 1 }]])), null);
  assert.equal(summarizeAttempts(new Map()), null);
});

test('reads the task from a trial name', () => {
  assert.equal(trialNameTask('hello-world__AbC1234'), 'hello-world');
  assert.equal(trialNameTask('fix__bug__AbC1234'), 'fix__bug');
  assert.equal(trialNameTask('no-id'), 'no-id');
});

test('puts attempts at the same task together', () => {
  const trial = (name: string, taskName: string) => ({ name, taskName }) as TrialSummary;
  const grouped = groupTrialsByTask([trial('b1', 'b'), trial('a1', 'a'), trial('b2', 'b'), trial('a2', 'a')]);
  assert.deepEqual(grouped.map((item) => item.name), ['b1', 'b2', 'a1', 'a2']);
});
