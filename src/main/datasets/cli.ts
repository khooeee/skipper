import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { CliResult } from '../../shared/dataset';
import { findHarbor } from '../runner/findHarbor';
import { shellEnv } from '../shellEnv/shellEnv';

const execFileAsync = promisify(execFile);
const MAX_BUFFER = 16 * 1024 * 1024;
const TIMEOUT_MS = 120_000;

interface CliOptions {
  /** Changes the user's shell environment for this command. */
  env?: (base: NodeJS.ProcessEnv) => NodeJS.ProcessEnv;
  timeoutMs?: number;
}

export async function runHarborCli(args: string[], cwd: string, { env: adjust, timeoutMs = TIMEOUT_MS }: CliOptions = {}): Promise<CliResult> {
  try {
    const base = await shellEnv.get();
    const env = adjust ? adjust(base) : base;
    const harbor = findHarbor(env);
    const running = execFileAsync(harbor, args, { cwd, env, maxBuffer: MAX_BUFFER, timeout: timeoutMs });
    // Nobody can answer a prompt here, so Harbor should fail instead of waiting.
    running.child.stdin?.end();
    const { stdout, stderr } = await running;
    return { ok: true, exitCode: 0, stdout: String(stdout), stderr: String(stderr) };
  } catch (error) {
    const failure = error as { code?: number | string; stdout?: string; stderr?: string; message?: string };
    const exitCode = typeof failure.code === 'number' ? failure.code : null;
    return {
      ok: false,
      exitCode,
      stdout: String(failure.stdout ?? ''),
      stderr: String(failure.stderr ?? failure.message ?? ''),
    };
  }
}
