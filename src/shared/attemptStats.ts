/** How a run did when it tried tasks more than once. */
export interface AttemptStats {
  /** Graded attempts every task has. pass@k uses this k, and is only meaningful from 2. */
  k: number;
  /** Chance one attempt passes, averaged over tasks. */
  passAt1: number;
  /** Chance at least one of k attempts passes, averaged over tasks. */
  passAtK: number;
  /** Tasks that passed some attempts and failed others. */
  flaky: number;
}
