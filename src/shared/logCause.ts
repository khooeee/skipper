const ANSI = /\x1b\[[0-9;]*m/g;

const CAUSES: [RegExp, string][] = [
  [/cancelled|canceled/i, 'The run was cancelled before every task finished.'],
  [/connection refused|ECONNREFUSED|failed to connect|unable to connect/i, 'Could not reach the model server or another needed service (connection refused).'],
  [/\b401\b|\b403\b|unauthorized|invalid[-_ ](api[-_ ]?)?key|authentication failed/i, 'The API key was rejected.'],
  [/cannot connect to the docker daemon|is the docker daemon running|docker daemon.*(not running|unavailable)/i, 'Docker trouble: the Docker daemon may not be running.'],
  [/network is unreachable|no route to host|name resolution|ENOTFOUND|EAI_AGAIN/i, 'The network could not reach a needed host.'],
  [/no space left on device/i, 'The disk is full.'],
  [/timed out|timeout/i, 'A step timed out.'],
];

/**
 * Plain-language cause found near the end of a Harbor log, scanning from the
 * last line backwards so the most recent event wins. Null when nothing matches.
 */
export function logCause(log: string): string | null {
  const lines = log.replace(ANSI, '').split('\n');
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index];
    for (const [pattern, cause] of CAUSES) {
      if (pattern.test(line)) return cause;
    }
  }
  return null;
}
