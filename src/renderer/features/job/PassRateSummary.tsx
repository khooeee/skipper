import { describePassRate } from '../../../shared/describePassRate';
import { formatPercent } from '../../../shared/formatPercent';
import { honestPassRate } from '../../../shared/honestPassRate';
import type { JobSummary } from '../../../shared/jobSummary';

/** The run page's pass rate with its likely range, and a warning when it is too uncertain to trust. */
export function PassRateSummary({ job }: { job: JobSummary }) {
  const score = honestPassRate(job);
  if (!score) return null;
  return (
    <>
      <span className="muted" title={describePassRate(score)}>
        Pass rate {formatPercent(score.rate)} · likely {formatPercent(score.low)}–{formatPercent(score.high)}
        {score.ungraded > 0 && ` · ${score.graded} of ${score.total} attempts graded`}
      </span>
      {score.smallSample && <span className="warning">Too few graded attempts to trust this score.</span>}
    </>
  );
}
