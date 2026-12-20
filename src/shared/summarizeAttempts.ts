import type { AttemptStats } from './attemptStats';
import type { TaskPasses } from './taskPasses';
import { isFlaky } from './isFlaky.ts';
import { passAtK } from './passAtK.ts';

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** pass@1, pass@k, and flaky tasks; null unless some task has more than one graded attempt. */
export function summarizeAttempts(counts: Map<string, TaskPasses>): AttemptStats | null {
  const tasks = [...counts.values()];
  if (!tasks.some((task) => task.attempts > 1)) return null;
  const k = Math.min(...tasks.map((task) => task.attempts));
  return {
    k,
    passAt1: mean(tasks.map((task) => task.passed / task.attempts)),
    passAtK: mean(tasks.map((task) => passAtK(task.attempts, task.passed, k))),
    flaky: tasks.filter(isFlaky).length,
  };
}
