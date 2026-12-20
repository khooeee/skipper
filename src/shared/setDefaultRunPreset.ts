import type { SavedRunPreset } from './savedRunPreset';

/** The list with this preset as the one new runs start with, or with no default when the name is null. */
export function setDefaultRunPreset(presets: SavedRunPreset[], name: string | null): SavedRunPreset[] {
  return presets.map(({ isDefault: _, ...preset }) => (preset.name === name ? { ...preset, isDefault: true } : preset));
}
