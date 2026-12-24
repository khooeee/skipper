import assert from 'node:assert/strict';
import test from 'node:test';
import { explainRunFailure } from './explainRunFailure.ts';
import type { RunState } from './runState.ts';

function run(overrides: Partial<RunState> = {}): RunState {
  return {
    id: 'run-1',
    kind: 'run',
    command: ['harbor', 'run', 'aime'],
    cwd: '/data/aime',
    status: 'error',
    exitCode: 1,
    signal: null,
    startedAt: '2026-12-19T00:17:55Z',
    finishedAt: '2026-12-19T00:20:00Z',
    log: '',
    jobPath: null,
    jobsDir: null,
    source: null,
    error: 'harbor exited with code 1: boom',
    ...overrides,
  };
}

test('explains a failed run from its log', () => {
  const message = explainRunFailure(run({ log: 'Error: connection refused\n' }));
  assert.equal(message, 'Could not reach the model server or another needed service (connection refused).');
});

test('explains a harbor binary that cannot be started', () => {
  const message = explainRunFailure(run({ error: 'spawn harbor ENOENT', log: '' }));
  assert.match(message ?? '', /could not be started/);
});

test('stays silent when the raw error already says enough', () => {
  assert.equal(explainRunFailure(run({ log: 'some output\n' })), null);
});

test('stays silent for runs that did not fail', () => {
  assert.equal(explainRunFailure(run({ status: 'exited', exitCode: 0 })), null);
  assert.equal(explainRunFailure(run({ status: 'stopped' })), null);
  assert.equal(explainRunFailure(run({ status: 'running' })), null);
});
