import type { RunState } from './runState';
import { logCause } from './logCause.ts';

/**
 * Plain-language reason a Harbor process started from the app failed, or null
 * when the raw error on the run card already says enough.
 */
export function explainRunFailure(run: RunState): string | null {
  if (run.status !== 'error') return null;
  const cause = logCause(run.log);
  if (cause) return cause;
  if (run.error && /ENOENT/.test(run.error)) {
    return 'The harbor command could not be started — Harbor may not be installed or on the PATH.';
  }
  return null;
}
