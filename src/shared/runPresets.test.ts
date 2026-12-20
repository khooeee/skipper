import assert from 'node:assert/strict';
import test from 'node:test';
import { parseRunPresets } from './parseRunPresets.ts';
import { renameRunPreset } from './renameRunPreset.ts';
import { saveRunPreset } from './saveRunPreset.ts';
import type { SavedRunPreset } from './savedRunPreset.ts';

const preset = (name: string, model = 'openai/qwen4-35b'): SavedRunPreset => ({
  name,
  agent: 'terminus-2',
  model,
  apiBase: 'http://localhost:9931/v1',
  modelInfo: '{}',
});

test('parseRunPresets keeps well-formed presets and drops the rest', () => {
  const parsed = parseRunPresets([
    preset(' Local '),
    preset('Local', 'openai/other'),
    { name: 'Missing fields' },
    { ...preset(''), name: '   ' },
    null,
    'text',
    { ...preset('Extra'), apiKey: 'secret' },
  ]);
  assert.deepEqual(parsed, [preset('Local'), preset('Extra')]);
  assert.deepEqual(parseRunPresets(undefined), []);
});

test('saveRunPreset appends a new name and replaces an existing one in place', () => {
  const list = [preset('A'), preset('B')];
  assert.deepEqual(saveRunPreset(list, preset(' C ')).map((p) => p.name), ['A', 'B', 'C']);
  const replaced = saveRunPreset(list, preset('A', 'openai/new'));
  assert.deepEqual(replaced.map((p) => [p.name, p.model]), [['A', 'openai/new'], ['B', 'openai/qwen4-35b']]);
  assert.throws(() => saveRunPreset(list, preset('  ')), /Name the preset/);
});

test('renameRunPreset renames in place and refuses a taken name', () => {
  const list = [preset('A'), preset('B')];
  assert.deepEqual(renameRunPreset(list, 'A', ' Z ').map((p) => p.name), ['Z', 'B']);
  assert.deepEqual(renameRunPreset(list, 'A', 'A').map((p) => p.name), ['A', 'B']);
  assert.throws(() => renameRunPreset(list, 'A', 'B'), /already exists/);
  assert.throws(() => renameRunPreset(list, 'A', ''), /Name the preset/);
});
