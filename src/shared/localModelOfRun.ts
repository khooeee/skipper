import { SERVED_MODEL_API_BASE } from './servedModel.ts';

/**
 * The Hugging Face model Skipper started for a saved run, or null. Tests of a training use the same
 * address, but their model names have no `org/` part.
 */
export function localModelOfRun(model: string | null | undefined, apiBase: unknown): string | null {
  if (apiBase !== SERVED_MODEL_API_BASE) return null;
  const match = /^openai\/([^/]+\/[^/]+)$/.exec(model ?? '');
  return match ? match[1] : null;
}
