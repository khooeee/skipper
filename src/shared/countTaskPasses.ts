import type { TaskPasses } from './taskPasses';

/** Graded attempts and passes for each task. An attempt without a reward is not graded. */
export function countTaskPasses(attempts: { task: string; reward: number | null }[]): Map<string, TaskPasses> {
  const counts = new Map<string, TaskPasses>();
  for (const { task, reward } of attempts) {
    if (reward == null) continue;
    const count = counts.get(task) ?? { attempts: 0, passed: 0 };
    count.attempts += 1;
    if (reward >= 1) count.passed += 1;
    counts.set(task, count);
  }
  return counts;
}
