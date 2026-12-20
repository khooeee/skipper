import type { SavedRunPreset } from './savedRunPreset';

/** The list with this preset added, or replacing the one with the same name in place. */
export function saveRunPreset(presets: SavedRunPreset[], preset: SavedRunPreset): SavedRunPreset[] {
  const saved = { ...preset, name: preset.name.trim() };
  if (!saved.name) throw new Error('Name the preset.');
  const index = presets.findIndex((existing) => existing.name === saved.name);
  if (index === -1) return [...presets, saved];
  return presets.map((existing, i) => (i === index ? saved : existing));
}
