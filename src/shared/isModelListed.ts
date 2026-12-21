/** Whether a server's model ids include `model`, which may start with a provider, as in `openai/qwen`. */
export function isModelListed(model: string, ids: string[]): boolean {
  const names = [model, model.slice(model.indexOf('/') + 1)];
  // Ollama lists `qwen:latest` for a model that also answers to `qwen`.
  return ids.some((id) => names.includes(id) || names.includes(id.replace(/:latest$/, '')));
}
