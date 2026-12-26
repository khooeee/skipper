import type { RunRequest } from './runRequest';
import { SERVED_MODEL_API_BASE } from './servedModel.ts';

const HUGGING_FACE_NAME = /^[\w.-]+\/[\w.-]+$/;

/**
 * The model settings of a run on a Hugging Face model that Skipper starts. Saved runs keep the full
 * `org/name` in their model name, so a resumed run knows what to start again.
 */
export function localModelRequest(name: string): Pick<RunRequest, 'model' | 'apiBase' | 'apiKey' | 'localModel'> {
  const localModel = name.trim();
  if (!HUGGING_FACE_NAME.test(localModel)) throw new Error('Enter the model as it is named on Hugging Face, like mlx-community/Qwen3-4B-4bit.');
  return { model: `openai/${localModel}`, apiBase: SERVED_MODEL_API_BASE, apiKey: 'dummy', localModel };
}
