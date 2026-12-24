import assert from 'node:assert/strict';
import test from 'node:test';
import { explainJobFailure } from './explainJobFailure.ts';
import type { JobSummary } from './jobSummary.ts';
import type { TrialSummary } from './trialSummary.ts';

function job(overrides: Partial<JobSummary> = {}): JobSummary {
  return {
    id: 'job-1',
    name: '2026-12-19__00-17-55',
    path: '/data/aime/jobs/2026-12-19__00-17-55',
    folder: 'aime',
    jobsDir: '/data/aime/jobs',
    dataset: 'aime',
    source: { name: 'aime', version: null, path: null },
    agent: 'terminus-2',
    model: 'qwen4-35b',
    startedAt: '2026-12-19T00:17:55Z',
    updatedAt: null,
    finishedAt: null,
    status: 'incomplete',
    score: '4/6',
    passed: 4,
    failed: 2,
    errored: 0,
    cancelled: 2,
    pending: 56,
    total: 60,
    tasks: 60,
    graded: 6,
    completed: 4,
    inputTokens: null,
    outputTokens: null,
    costUsd: null,
    attempts: null,
    ...overrides,
  };
}

function trial(exception: string | null): TrialSummary {
  return {
    name: 'i-14__KeV6w7B',
    taskName: 'i-14',
    path: '/data/aime/jobs/2026-12-19__00-17-55/i-14__KeV6w7B',
    status: 'error',
    reward: null,
    exception,
    startedAt: null,
    finishedAt: null,
    durationMs: null,
    inputTokens: null,
    outputTokens: null,
    episodes: null,
  };
}

test('explains a cancelled run with pending tasks', () => {
  const message = explainJobFailure(job(), [trial('CancelledError')], 'Trial i-14__KeV6w7B cancelled\n');
  assert.match(message ?? '', /cancelled with 56 of 60 tasks still pending/);
  assert.match(message ?? '', /Resume/);
  assert.doesNotMatch(message ?? '', /CancelledError/);
});

test('explains a run that stopped mid-run with no error recorded', () => {
  const message = explainJobFailure(job({ cancelled: 0, errored: 0 }), [], 'Sending keys\n');
  assert.match(message ?? '', /stopped with 56 of 60 tasks still pending and no error recorded/);
});

test('names the exception type of failed tasks', () => {
  const message = explainJobFailure(job({ cancelled: 0, pending: 0, errored: 2 }), [trial('ValueError'), trial('ValueError')], null);
  assert.equal(message, '2 tasks failed (ValueError).');
});

test('explains a folder where Harbor never started', () => {
  const message = explainJobFailure(job({ failedAtStartup: true, total: 0, pending: 0 }), null, '');
  assert.match(message ?? '', /stopped before it could start/);
});

test('falls back to the log cause when the stats say nothing', () => {
  const message = explainJobFailure(job({ cancelled: 0, pending: 0, total: 0 }), [], 'Cannot connect to the Docker daemon\n');
  assert.equal(message, 'Docker trouble: the Docker daemon may not be running.');
});

test('stays silent for finished, running, and unexplained jobs', () => {
  assert.equal(explainJobFailure(job({ status: 'finished' }), null, null), null);
  assert.equal(explainJobFailure(job({ status: 'running' }), null, null), null);
  assert.equal(explainJobFailure(job({ cancelled: 0, pending: 0, total: 10, completed: 10 }), [], 'all good\n'), null);
});
