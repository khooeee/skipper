import type { JobSummary } from './jobSummary';
import type { PassRate } from './passRate';

/** z for a 95% range. */
const Z = 1.96;
/** A range wider than this many points (0–1) is too uncertain to compare models with. */
const WIDEST_TRUSTED_RANGE = 0.3;

/** A run's pass rate, the range it likely falls in, and how much of the run it covers; null before any grade. */
export function honestPassRate({ passed, graded, total }: Pick<JobSummary, 'passed' | 'graded' | 'total'>): PassRate | null {
  if (graded <= 0) return null;
  const rate = passed / graded;
  const z2 = Z * Z;
  const scale = 1 + z2 / graded;
  const center = (rate + z2 / (2 * graded)) / scale;
  const half = (Z * Math.sqrt((rate * (1 - rate)) / graded + z2 / (4 * graded * graded))) / scale;
  const low = Math.max(0, center - half);
  const high = Math.min(1, center + half);
  return {
    passed,
    graded,
    total: Math.max(total, graded),
    rate,
    low,
    high,
    ungraded: Math.max(0, total - graded),
    smallSample: high - low > WIDEST_TRUSTED_RANGE,
  };
}
