import type { SavedRunPreset } from './savedRunPreset';

/** The list with one preset renamed in place. Refuses a name another preset already has. */
export function renameRunPreset(presets: SavedRunPreset[], from: string, to: string): SavedRunPreset[] {
  const name = to.trim();
  if (!name) throw new Error('Name the preset.');
  if (name !== from && presets.some((preset) => preset.name === name)) {
    throw new Error(`A preset named “${name}” already exists.`);
  }
  return presets.map((preset) => (preset.name === from ? { ...preset, name } : preset));
}
