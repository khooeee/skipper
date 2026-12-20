import type { SavedRunPreset } from './savedRunPreset';

export type Theme = 'dark' | 'light';

export interface AppSettings {
  jobDirs: string[];
  remoteMachines: string[];
  runPresets: SavedRunPreset[];
  theme: Theme;
}
