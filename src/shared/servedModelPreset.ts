import type { RunPreset } from './runPreset';
import type { ServedModel } from './servedModel';
import { SERVED_MODEL_API_BASE } from './servedModel.ts';
import { SERVED_MODEL_INFO } from './servedModelInfo.ts';
import { TRAINING_AGENT } from './trainingAgent.ts';

/** New run settings that test a model Skipper is running, with the agent it trained with. */
export function servedModelPreset(served: ServedModel): RunPreset {
  return { agent: TRAINING_AGENT, model: served.model, apiBase: SERVED_MODEL_API_BASE, modelInfo: SERVED_MODEL_INFO };
}
