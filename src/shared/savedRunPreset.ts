import type { RunPreset } from './runPreset';

/** Model settings the user saved under a name, shown as a button on the New run form. */
export interface SavedRunPreset extends RunPreset {
  name: string;
  /** Whether new runs start with this preset. At most one preset has it. */
  isDefault?: true;
}
