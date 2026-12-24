import { logCause } from './logCause.ts';
import type { JobSummary } from './jobSummary';
import type { TrialSummary } from './trialSummary';

/**
 * Plain-language reason a saved job did not finish, or null when the job
 * finished, is running, or has no explainable problem.
 */
export function explainJobFailure(job: JobSummary, trials: TrialSummary[] | null, jobLog: string | null): string | null {
  if (job.status === 'finished' || job.status === 'running') return null;
  if (job.failedAtStartup) {
    return 'Harbor stopped before it could start this run: the folder has a log but no configuration, so no tasks ever loaded. The ready check now catches these problems before a run starts.';
  }

  const parts: string[] = [];
  if (job.cancelled > 0 && job.pending > 0) {
    parts.push(`The run was cancelled with ${job.pending} of ${job.total} tasks still pending. Resume to run the remaining tasks.`);
  } else if (job.pending > 0) {
    parts.push(`The run stopped with ${job.pending} of ${job.total} tasks still pending and no error recorded — it likely stopped mid-run (the app closed, the Mac slept, or Harbor crashed). Resume to finish the remaining tasks.`);
  }
  if (job.errored > 0) {
    const types = [...new Set(
      (trials ?? [])
        .map((trial) => trial.exception)
        .filter((value): value is string => typeof value === 'string' && !/cancel/i.test(value)),
    )];
    parts.push(types.length > 0 ? `${job.errored} tasks failed (${types.join(', ')}).` : `${job.errored} tasks failed.`);
  }
  if (parts.length === 0 && jobLog) {
    const cause = logCause(jobLog);
    if (cause) parts.push(cause);
  }
  return parts.length > 0 ? parts.join(' ') : null;
}
