import type { RunRequest } from './runRequest';

/** Model settings to start the New run form with. */
export type RunPreset = Pick<RunRequest, 'agent' | 'model' | 'apiBase' | 'modelInfo'> & {
  /** Skipper starts `model`, a Hugging Face model, itself instead of using a model server at `apiBase`. */
  local?: boolean;
};
