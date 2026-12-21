import { isModelListed } from '../../shared/isModelListed.ts';
import type { RunRequest } from '../../shared/runRequest';
import { SERVED_MODEL_API_BASE } from '../../shared/servedModel.ts';

const TIMEOUT_MS = 10_000;
const MAX_NAMES = 5;
const AGENTS_WITHOUT_MODEL = ['oracle', 'nop'];

function modelIds(body: unknown): string[] {
  const data = (body as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) return [];
  return data.flatMap((entry: { id?: unknown } | null) => (typeof entry?.id === 'string' ? entry.id : []));
}

/** What would stop the model from answering a run, or null. Only checks a model with an API base. */
export async function checkModel({ agent, model, apiBase, apiKey }: Pick<RunRequest, 'agent' | 'model' | 'apiBase' | 'apiKey'>): Promise<string | null> {
  if (AGENTS_WITHOUT_MODEL.includes(agent)) return null;
  if (!model && agent === 'terminus-2') return 'terminus-2 needs a model.';
  if (!apiBase) return null;

  let response: Response;
  try {
    response = await fetch(`${apiBase.replace(/\/+$/, '')}/models`, {
      headers: { authorization: `Bearer ${apiKey || 'dummy'}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return `No model server answered at ${apiBase}. Start it, or correct the API base.`;
  }
  if (response.status === 401 || response.status === 403) return `The model server at ${apiBase} refused the API key.`;
  if (response.status >= 500) return `The model server at ${apiBase} returned HTTP ${response.status}. Check that the model is running.`;

  // Skipper's own server answers to any name, and some servers do not list their models.
  if (!response.ok || !model || apiBase === SERVED_MODEL_API_BASE) return null;
  const ids = modelIds(await response.json().catch(() => null));
  if (ids.length === 0 || isModelListed(model, ids)) return null;
  const more = ids.length > MAX_NAMES ? `, and ${ids.length - MAX_NAMES} more` : '';
  return `The model server at ${apiBase} does not list ${model}. It has ${ids.slice(0, MAX_NAMES).join(', ')}${more}.`;
}
