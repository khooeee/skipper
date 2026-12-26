import { dryRunProblem } from '../../shared/dryRunProblem';
import { harborJobName } from '../../shared/harborJobName';
import { harborRunArgs } from '../../shared/harborRunArgs';
import { harborRunEnv } from '../../shared/harborRunEnv';
import type { RunRequest } from '../../shared/runRequest';
import { runHarborCli } from '../datasets/cli';
import { dataRoot } from '../paths';
import { checkModel } from './checkModel';

const TIMEOUT_MS = 60_000;

/**
 * What would stop a run from working, empty when it is ready. Harbor checks Docker, the dataset, and the settings.
 * A model Skipper starts is not running yet, so `localProblem` says whether Skipper can start it instead.
 */
export async function checkReady(request: RunRequest, localProblem: Promise<string | null> | null = null): Promise<string[]> {
  const args = [...harborRunArgs(request, harborJobName(new Date())), '--dry-run'];
  const [dryRun, model] = await Promise.all([
    runHarborCli(args, dataRoot(), {
      // Wide enough that Harbor does not wrap its messages.
      env: (base) => ({ ...harborRunEnv(request, base), COLUMNS: '1000' }),
      timeoutMs: TIMEOUT_MS,
    }),
    localProblem ?? checkModel(request),
  ]);
  return [dryRunProblem(dryRun), model].filter((problem) => problem !== null);
}
