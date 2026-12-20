/** A 0–1 fraction as a whole percentage, like `67%`. */
export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}
