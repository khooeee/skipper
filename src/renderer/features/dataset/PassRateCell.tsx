import { describePassRate } from '../../../shared/describePassRate';
import { formatPercent } from '../../../shared/formatPercent';
import { honestPassRate } from '../../../shared/honestPassRate';
import type { JobSummary } from '../../../shared/jobSummary';

/** A run's pass rate on the Runs table, flagged when it rests on too few grades or skips attempts. */
export function PassRateCell({ job }: { job: JobSummary }) {
  const score = honestPassRate(job);
  if (!score) return <td>—</td>;
  return (
    <td title={describePassRate(score)}>
      {formatPercent(score.rate)}
      {score.smallSample && <span className="badge small-sample">small sample</span>}
      {score.ungraded > 0 && job.status !== 'running' && (
        <div className="score-note">{score.ungraded} of {score.total} not graded</div>
      )}
    </td>
  );
}
