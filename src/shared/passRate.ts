/** A run's pass rate with what it can and cannot tell you. */
export interface PassRate {
  passed: number;
  graded: number;
  /** Every attempt the run planned, graded or not. */
  total: number;
  /** Share of graded attempts that passed, 0–1. */
  rate: number;
  /** The range the real pass rate likely falls in (95% Wilson interval). */
  low: number;
  high: number;
  /** Planned attempts with no grade: never ran, cancelled, or errored. */
  ungraded: number;
  /** The range is too wide for the score to tell models apart. */
  smallSample: boolean;
}
