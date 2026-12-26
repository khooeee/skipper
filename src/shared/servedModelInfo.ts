import { SERVED_MODEL_MAX_OUTPUT } from './servedModel.ts';

/** model_info for a model Skipper runs: its context, and no cost per token. */
export const SERVED_MODEL_INFO = JSON.stringify({
  max_input_tokens: 32768,
  max_output_tokens: SERVED_MODEL_MAX_OUTPUT,
  input_cost_per_token: 0,
  output_cost_per_token: 0,
});
