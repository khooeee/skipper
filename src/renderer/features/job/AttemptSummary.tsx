import type { AttemptStats } from '../../../shared/attemptStats';
import { formatPercent } from '../../../shared/formatPercent';

/** pass@1, pass@k, and the flaky task count of a run that tried tasks more than once. */
export function AttemptSummary({ stats }: { stats: AttemptStats }) {
  const { k, passAt1, passAtK, flaky } = stats;
  return (
    <span className="muted">
      <span title="Chance one attempt passes, averaged over tasks">pass@1 {formatPercent(passAt1)}</span>
      {k > 1 && <> · <span title={`Chance at least one of ${k} attempts passes, averaged over tasks`}>pass@{k} {formatPercent(passAtK)}</span></>}
      {' · '}
      <span title="Tasks that passed some attempts and failed others">{flaky} flaky {flaky === 1 ? 'task' : 'tasks'}</span>
    </span>
  );
}
