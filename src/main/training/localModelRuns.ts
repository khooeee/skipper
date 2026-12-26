import { formatDuration } from '../../shared/formatDuration';
import type { RunSetup } from '../runner/RunSetup';
import { localDevice } from './localDevice';
import type { ModelServer } from './ModelServer';

export interface LocalModelRuns {
  /** Why Skipper cannot start a model for a run right now, or null. */
  problem(): Promise<string | null>;
  /** Starts `localModel` before Harbor runs, under `model` in the saved run, and stops it afterwards. */
  setup(localModel: string, model: string): RunSetup;
}

/** Runs on a Hugging Face model that Skipper starts itself, one model at a time. */
export function localModelRuns(modelServer: ModelServer, assertModelFree: () => Promise<void>): LocalModelRuns {
  return {
    async problem() {
      const { device, problem } = await localDevice();
      if (!device || problem) return `Skipper can't start a model here. ${problem ?? ''}`.trim();
      return assertModelFree().then(() => null, (error: unknown) => (error instanceof Error ? error.message : String(error)));
    },
    setup(localModel, model) {
      let started = false;
      return {
        localModel,
        async start(log) {
          const { device, problem } = await localDevice();
          if (!device || problem) throw new Error(`Skipper can't start a model here. ${problem ?? ''}`.trim());
          const since = Date.now();
          log(`Starting ${localModel}. The first run downloads it, which can take several minutes.\n`);
          started = true;
          await modelServer.startModel(localModel, model, device);
          log(`${localModel} is ready after ${formatDuration(Date.now() - since)}. Starting Harbor.\n`);
        },
        end() {
          // Frees the memory, unless something else has taken the server over since.
          const served = modelServer.served();
          if (started && served && served.trainingId === null && served.model === model) modelServer.stop();
        },
      };
    },
  };
}
