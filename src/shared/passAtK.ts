/** Chance that at least one of `k` attempts passes when `passed` of `attempts` did (the unbiased pass@k estimate). */
export function passAtK(attempts: number, passed: number, k: number): number {
  const failed = attempts - passed;
  if (failed < k) return 1;
  let allFail = 1;
  for (let i = 0; i < k; i += 1) allFail *= (failed - i) / (attempts - i);
  return 1 - allFail;
}
