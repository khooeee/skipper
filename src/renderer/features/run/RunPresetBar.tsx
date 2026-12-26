import { useState } from 'react';
import { renameRunPreset } from '../../../shared/renameRunPreset';
import type { RunPreset } from '../../../shared/runPreset';
import { saveRunPreset } from '../../../shared/saveRunPreset';
import { setDefaultRunPreset } from '../../../shared/setDefaultRunPreset';
import type { SavedRunPreset } from '../../../shared/savedRunPreset';
import { ContextMenu } from '../../ContextMenu';
import { useContextMenu } from '../../useContextMenu';

type Naming = { kind: 'new' } | { kind: 'rename'; from: string };

/** Preset buttons on the New run form: the user's saved ones, and saving the form as a new one. */
export function RunPresetBar({
  saved,
  current,
  onLoad,
  onSave,
}: {
  saved: SavedRunPreset[];
  /** The form's model settings, which a new or updated preset stores. */
  current: RunPreset;
  onLoad: (preset: RunPreset) => void;
  onSave: (presets: SavedRunPreset[]) => Promise<void>;
}) {
  const { menu, openMenu, closeMenu } = useContextMenu();
  const [naming, setNaming] = useState<Naming | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const persist = async (build: () => SavedRunPreset[]) => {
    setError(null);
    try {
      await onSave(build());
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  const storeCurrent = (presetName: string) => () => {
    try {
      if (current.modelInfo.trim()) JSON.parse(current.modelInfo);
    } catch {
      throw new Error('model_info must be valid JSON.');
    }
    return saveRunPreset(saved, { ...current, name: presetName });
  };

  const startNaming = (next: Naming, initial: string) => {
    setError(null);
    setNaming(next);
    setName(initial);
  };

  const commit = async () => {
    if (!naming) return;
    const build = naming.kind === 'new' ? storeCurrent(name) : () => renameRunPreset(saved, naming.from, name);
    if (await persist(build)) setNaming(null);
  };

  const menuItems = (preset: SavedRunPreset) => [
    { label: 'Update with current settings', onSelect: () => void persist(storeCurrent(preset.name)) },
    preset.isDefault
      ? { label: 'Remove as default', onSelect: () => void persist(() => setDefaultRunPreset(saved, null)) }
      : { label: 'Set as default', onSelect: () => void persist(() => setDefaultRunPreset(saved, preset.name)) },
    { label: 'Rename…', onSelect: () => startNaming({ kind: 'rename', from: preset.name }, preset.name) },
    { label: 'Delete', danger: true, onSelect: () => void persist(() => saved.filter((p) => p.name !== preset.name)) },
  ];

  const replacing = naming?.kind === 'new' && saved.some((preset) => preset.name === name.trim());
  const commitLabel = naming?.kind === 'rename' ? 'Rename' : replacing ? 'Replace' : 'Save';

  return (
    <div className="preset-bar">
      <span className="preset-label">Presets</span>
      {saved.map((preset) => (
        <button
          key={preset.name}
          title={`${preset.local ? `${preset.model}, started by Skipper` : `${preset.model} at ${preset.apiBase}`}${preset.isDefault ? '\nNew runs start with this preset.' : ''}\nRight-click to update, rename, or delete.`}
          onClick={() => onLoad(preset)}
          onContextMenu={(event) => openMenu(event, menuItems(preset))}
        >
          {preset.name}
          {preset.isDefault && <span className="preset-default">default</span>}
        </button>
      ))}
      {naming ? (
        <span className="preset-name">
          <input
            autoFocus
            value={name}
            placeholder="Preset name"
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void commit();
              if (event.key === 'Escape') setNaming(null);
            }}
          />
          <button className="primary" onClick={() => void commit()}>{commitLabel}</button>
          <button onClick={() => setNaming(null)}>Cancel</button>
        </span>
      ) : (
        <button onClick={() => startNaming({ kind: 'new' }, '')}>Save as preset…</button>
      )}
      {error && <p className="error">{error}</p>}
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={closeMenu} />}
    </div>
  );
}
