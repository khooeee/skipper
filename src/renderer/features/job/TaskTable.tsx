import { useMemo, useState } from 'react';
import { countTaskPasses } from '../../../shared/countTaskPasses';
import { formatDuration } from '../../../shared/formatDuration';
import { formatTokens } from '../../../shared/formatTokens';
import { groupTrialsByTask } from '../../../shared/groupTrialsByTask';
import { isFlaky } from '../../../shared/isFlaky';
import type { TrialStatus } from '../../../shared/trialStatus';
import type { TrialSummary } from '../../../shared/trialSummary';

type Filter = TrialStatus | 'all' | 'flaky';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'passed', label: 'Passed' },
  { id: 'failed', label: 'Failed' },
  { id: 'error', label: 'Error' },
  { id: 'timeout', label: 'Timeout' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'running', label: 'Running' },
  { id: 'pending', label: 'Pending' },
];

export function TaskTable({ trials, selectedPath, onSelect }: { trials: TrialSummary[]; selectedPath: string | null; onSelect: (path: string) => void }) {
  const [filter, setFilter] = useState<Filter>('all');
  const grouped = useMemo(() => groupTrialsByTask(trials), [trials]);
  const passes = useMemo(() => countTaskPasses(trials.map(({ taskName, reward }) => ({ task: taskName, reward }))), [trials]);
  const multiAttempt = useMemo(() => new Set(trials.map((trial) => trial.taskName)).size < trials.length, [trials]);
  const visible = useMemo(
    () => grouped.filter((trial) => filter === 'all' || (filter === 'flaky' ? isFlaky(passes.get(trial.taskName)) : trial.status === filter)),
    [grouped, passes, filter],
  );
  const filters = multiAttempt ? [...FILTERS, { id: 'flaky' as const, label: 'Flaky' }] : FILTERS;

  return (
    <section className="task-table">
      <div className="filters">
        {filters.map((item) => (
          <button key={item.id} className={filter === item.id ? 'active' : ''} onClick={() => setFilter(item.id)}>{item.label}</button>
        ))}
      </div>
      <table>
        <thead>
          <tr>
            <th>Task</th><th>Status</th><th>Reward</th>
            {multiAttempt && <th title="Graded attempts at this task that passed">Task passes</th>}
            <th>Exception</th><th>Duration</th><th>Tokens</th><th>Episodes</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((trial) => {
            const count = passes.get(trial.taskName);
            return (
              <tr key={trial.path} className={`${trial.path === selectedPath ? 'selected' : ''} ${trial.status === 'pending' ? 'pending' : ''}`} onClick={() => trial.status !== 'pending' && onSelect(trial.path)}>
                <td>{trial.taskName}</td>
                <td><span className={`badge status-${trial.status}`}>{trial.status}</span></td>
                <td>{trial.reward ?? '—'}</td>
                {multiAttempt && <td>{count ? `${count.passed}/${count.attempts}` : '—'}</td>}
                <td>{trial.exception ?? '—'}</td>
                <td>{formatDuration(trial.durationMs)}</td>
                <td>{formatTokens((trial.inputTokens ?? 0) + (trial.outputTokens ?? 0))}</td>
                <td>{trial.episodes ?? '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {visible.length === 0 && <p className="muted">No trials match this filter.</p>}
    </section>
  );
}
