import type { TaskPasses } from './taskPasses';

/** Whether a task passed some graded attempts and failed others. */
export function isFlaky(count: TaskPasses | undefined): boolean {
  return Boolean(count && count.passed > 0 && count.passed < count.attempts);
}
