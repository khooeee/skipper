import type { TrialSummary } from './trialSummary';

/** Trials reordered so attempts at the same task sit together, tasks in the order they first appear. */
export function groupTrialsByTask(trials: TrialSummary[]): TrialSummary[] {
  const groups = new Map<string, TrialSummary[]>();
  for (const trial of trials) {
    const group = groups.get(trial.taskName);
    if (group) group.push(trial);
    else groups.set(trial.taskName, [trial]);
  }
  return [...groups.values()].flat();
}
