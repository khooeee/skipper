import type { CliResult } from './dataset';

const MARKER = 'Dry run failed:';
const MAX_LENGTH = 400;

/** Why Harbor would refuse a run, from the output of `harbor run --dry-run`, or null when it would start. */
export function dryRunProblem({ ok, stdout, stderr }: CliResult): string | null {
  if (ok) return null;
  // Older Harbor versions cannot check a run, which is no reason to hold it back.
  if (stderr.includes('No such option: --dry-run')) return null;
  const marked = stdout.split(MARKER)[1]?.trim();
  // Docker and option errors go to stderr instead, below notes about what Harbor did not check.
  const lastError = stderr
    .split('\n')
    .map((line) => line.replace(/[│╭╮╰╯─]/g, '').trim())
    .filter((line) => line && !/^(Skipped|Warning):/.test(line))
    .pop();
  const problem = marked || lastError || 'Harbor could not check this run.';
  return problem.length > MAX_LENGTH ? `${problem.slice(0, MAX_LENGTH)}…` : problem;
}
