import { formatPercent } from '../../../shared/formatPercent';
import type { JobSummary } from '../../../shared/jobSummary';

/** A run's pass@k on the Runs table, or a dash when it tried each task once. */
export function PassAtKCell({ job }: { job: JobSummary }) {
  const stats = job.attempts;
  if (!stats || stats.k < 2) return <td>—</td>;
  const flaky = `${stats.flaky} flaky ${stats.flaky === 1 ? 'task' : 'tasks'}`;
  return (
    <td title={`pass@1 ${formatPercent(stats.passAt1)} · pass@${stats.k} ${formatPercent(stats.passAtK)} · ${flaky}`}>
      {formatPercent(stats.passAtK)} <span className="muted">k={stats.k}</span>
    </td>
  );
}
