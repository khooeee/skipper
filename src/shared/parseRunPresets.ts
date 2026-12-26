import type { SavedRunPreset } from './savedRunPreset';

const FIELDS = ['name', 'agent', 'model', 'apiBase', 'modelInfo'] as const;

/** Saved presets read from the settings file, dropping malformed or unnamed entries and repeated names, and keeping only the first default. */
export function parseRunPresets(value: unknown): SavedRunPreset[] {
  if (!Array.isArray(value)) return [];
  const presets: SavedRunPreset[] = [];
  for (const entry of value) {
    if (typeof entry !== 'object' || entry === null) continue;
    const record = entry as Record<string, unknown>;
    if (!FIELDS.every((field) => typeof record[field] === 'string')) continue;
    const name = (record.name as string).trim();
    if (!name || presets.some((preset) => preset.name === name)) continue;
    const isDefault = record.isDefault === true && !presets.some((preset) => preset.isDefault);
    presets.push({
      name,
      agent: record.agent as string,
      model: record.model as string,
      apiBase: record.apiBase as string,
      modelInfo: record.modelInfo as string,
      ...(record.local === true ? { local: true } : {}),
      ...(isDefault ? { isDefault: true as const } : {}),
    });
  }
  return presets;
}
