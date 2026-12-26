import { formatPercent } from './formatPercent.ts';
import type { PassRate } from './passRate';

/** A plain-language explanation of a pass rate, for tooltips. */
export function describePassRate(score: PassRate): string {
  const lines = [
    `${score.passed} of ${score.graded} graded ${score.graded === 1 ? 'attempt' : 'attempts'} passed.`,
    `The real pass rate is likely between ${formatPercent(score.low)} and ${formatPercent(score.high)}.`,
  ];
  if (score.smallSample) lines.push('That range is too wide to tell models apart. Grade more tasks or attempts to narrow it.');
  if (score.ungraded > 0) lines.push(`${score.ungraded} of ${score.total} attempts have no grade: they never ran, were cancelled, or errored.`);
  return lines.join('\n');
}
