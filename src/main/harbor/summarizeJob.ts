import path from 'node:path';
import { stat } from 'node:fs/promises';
import type { JobStatus } from '../../shared/jobStatus';
import type { JobSummary } from '../../shared/jobSummary';
import type { DatasetSource } from '../../shared/datasetSource';
import { countTaskPasses } from '../../shared/countTaskPasses';
import { jobsFolder } from '../../shared/jobsFolder';
import { summarizeAttempts } from '../../shared/summarizeAttempts';
import { trialNameTask } from '../../shared/trialNameTask';
import { readJsonFile } from './jsonFile';
import type { HarborEvalStats, HarborJobConfig, HarborJobResult, HarborLock } from './jobJson';
import { num, text } from './unknown';

/** Every graded attempt in the job's stats, with its task and reward. */
function gradedAttempts(evals: Record<string, HarborEvalStats> | undefined): { task: string; reward: number }[] {
  const attempts: { task: string; reward: number }[] = [];
  for (const evalStats of Object.values(evals ?? {})) {
    for (const [reward, trials] of Object.entries(evalStats.reward_stats?.reward ?? {})) {
      for (const trial of Array.isArray(trials) ? trials : []) attempts.push({ task: trialNameTask(String(trial)), reward: Number(reward) });
    }
  }
  return attempts;
}

function taskCount(lock: HarborLock | null): number | null {
  const names = new Set<string>();
  for (const trial of lock?.trials ?? []) {
    const name = text(trial?.task?.name);
    if (name) names.add(name);
  }
  return lock ? names.size : null;
}

function datasetLabel(config: HarborJobConfig | null): string | null {
  const dataset = config?.datasets?.[0];
  if (dataset?.name) return dataset.version ? `${dataset.name}@${dataset.version}` : dataset.name;
  const task = config?.tasks?.[0];
  if (task?.source) return task.path ? `${task.source}:${task.path}` : task.source;
  return null;
}

function datasetSource(config: HarborJobConfig | null): DatasetSource {
  const dataset = config?.datasets?.[0];
  const task = config?.tasks?.[0];
  return {
    name: text(dataset?.name) ?? text(task?.source) ?? null,
    version: text(dataset?.version) ?? text(dataset?.ref) ?? null,
    path: text(dataset?.path) ?? text(task?.path) ?? null,
  };
}

/** A folder where Harbor died before writing any configuration, leaving only a log. */
async function summarizeFailedStart(jobPath: string): Promise<JobSummary | null> {
  const jobsDir = path.dirname(jobPath);
  const log = await stat(path.join(jobPath, 'job.log')).catch(() => null);
  if (!log?.isFile()) return null;
  const info = await stat(jobPath).catch(() => null);
  const name = path.basename(jobPath);
  return {
    id: name,
    name,
    path: jobPath,
    folder: jobsFolder(jobsDir),
    jobsDir,
    dataset: null,
    source: { name: null, version: null, path: null },
    agent: null,
    model: null,
    startedAt: info ? info.mtime.toISOString() : null,
    updatedAt: null,
    finishedAt: null,
    status: 'incomplete',
    score: '—',
    passed: 0,
    failed: 0,
    errored: 0,
    cancelled: 0,
    pending: 0,
    total: 0,
    tasks: null,
    graded: 0,
    completed: 0,
    inputTokens: null,
    outputTokens: null,
    costUsd: null,
    attempts: null,
    failedAtStartup: true,
  };
}

export async function summarizeJobDir(jobPath: string): Promise<JobSummary | null> {
  const [config, result, lock] = await Promise.all([
    readJsonFile<HarborJobConfig>(path.join(jobPath, 'config.json')),
    readJsonFile<HarborJobResult>(path.join(jobPath, 'result.json')),
    readJsonFile<HarborLock>(path.join(jobPath, 'lock.json')),
  ]);
  if (!config && !result) return summarizeFailedStart(jobPath);

  const jobsDir = path.dirname(jobPath);
  const stats = result?.stats;
  const evals = stats?.evals;
  const attempts = gradedAttempts(evals);
  const graded = attempts.length;
  const passed = attempts.filter((attempt) => attempt.reward >= 1).length;
  const failed = Math.max(0, graded - passed);
  const cancelled = num(stats?.n_cancelled_trials) ?? 0;
  const errored = Math.max(0, (num(stats?.n_errored_trials) ?? 0) - cancelled);
  const pending = num(stats?.n_pending_trials) ?? 0;
  const running = num(stats?.n_running_trials) ?? 0;
  const completed = num(stats?.n_completed_trials) ?? 0;
  const total = num(result?.n_total_trials) ?? completed + pending + running;
  const finishedAt = result?.finished_at ?? null;

  let status: JobStatus = 'incomplete';
  if (finishedAt) status = 'finished';
  else if (running > 0) status = 'running';
  else if (completed >= total && total > 0) status = 'finished';

  const score = graded > 0 ? `${passed}/${graded}` : total > 0 ? `${completed}/${total}` : '—';

  return {
    id: text(result?.id) ?? path.basename(jobPath),
    name: text(config?.job_name) ?? path.basename(jobPath),
    path: jobPath,
    folder: jobsFolder(jobsDir),
    jobsDir,
    dataset: datasetLabel(config),
    source: datasetSource(config),
    agent: text(config?.agents?.[0]?.name) ?? null,
    model: text(config?.agents?.[0]?.model_name) ?? null,
    startedAt: text(result?.started_at) ?? null,
    updatedAt: text(result?.updated_at) ?? null,
    finishedAt,
    status,
    score,
    passed,
    failed,
    errored,
    cancelled,
    pending,
    total,
    tasks: taskCount(lock),
    graded,
    completed,
    inputTokens: num(stats?.n_input_tokens),
    outputTokens: num(stats?.n_output_tokens),
    costUsd: num(stats?.cost_usd),
    attempts: summarizeAttempts(countTaskPasses(attempts)),
  };
}
