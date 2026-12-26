import path from 'node:path';
import { ipcMain } from 'electron';
import { localModelOfRun } from '../../shared/localModelOfRun';
import { localModelRequest } from '../../shared/localModelRequest';
import type { RunRequest } from '../../shared/runRequest';
import type { HarborJobConfig } from '../harbor/jobJson';
import { readJsonFile } from '../harbor/jsonFile';
import type { LocalModelRuns } from '../training/localModelRuns';
import { checkReady } from './checkReady';
import type { HarborRunner } from './HarborRunner';

/** The model Skipper started for a saved run, read from the run's settings. */
async function savedLocalModel(jobPath: string): Promise<string | null> {
  const config = await readJsonFile<HarborJobConfig>(path.join(jobPath, 'config.json'));
  const agent = config?.agents?.[0];
  return localModelOfRun(agent?.model_name, agent?.kwargs?.api_base);
}

/** Starting, checking, resuming and stopping Harbor runs, including runs on a model Skipper starts. */
export function registerRunIpc(runner: HarborRunner, localModels: LocalModelRuns): void {
  // The model settings follow from the local model, whatever the form sent.
  const withLocalModel = (request: RunRequest): RunRequest =>
    request.localModel ? { ...request, ...localModelRequest(request.localModel) } : request;

  ipcMain.handle('runs:list', () => runner.list());
  ipcMain.handle('runs:check', (_event, request: RunRequest) => {
    const checked = withLocalModel(request);
    return checkReady(checked, checked.localModel ? localModels.problem() : null);
  });
  ipcMain.handle('runs:start', async (_event, request: RunRequest) => {
    const checked = withLocalModel(request);
    if (!checked.localModel) return runner.startRun(checked);
    const problem = await localModels.problem();
    if (problem) throw new Error(problem);
    return runner.startRun(checked, localModels.setup(checked.localModel, checked.model));
  });
  ipcMain.handle('runs:resume', async (_event, jobPath: string) => {
    const localModel = await savedLocalModel(jobPath);
    if (!localModel) return runner.resumeJob(jobPath);
    const problem = await localModels.problem();
    if (problem) throw new Error(problem);
    return runner.resumeJob(jobPath, localModels.setup(localModel, localModelRequest(localModel).model));
  });
  ipcMain.handle('runs:stop', async (_event, id: string) => runner.stop(id));
}
