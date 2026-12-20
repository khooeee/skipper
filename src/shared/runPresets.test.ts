import assert from 'node:assert/strict';
import test from 'node:test';
import { parseRunPresets } from './parseRunPresets.ts';
import { renameRunPreset } from './renameRunPreset.ts';
import { saveRunPreset } from './saveRunPreset.ts';
import { setDefaultRunPreset } from './setDefaultRunPreset.ts';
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

test('parseRunPresets keeps only the first default', () => {
  const parsed = parseRunPresets([{ ...preset('A'), isDefault: 'yes' }, { ...preset('B'), isDefault: true }, { ...preset('C'), isDefault: true }]);
  assert.deepEqual(parsed.map((p) => [p.name, p.isDefault]), [['A', undefined], ['B', true], ['C', undefined]]);
});

test('saveRunPreset keeps the default on the preset it replaces', () => {
  const list = setDefaultRunPreset([preset('A'), preset('B')], 'A');
  const replaced = saveRunPreset(list, preset('A', 'openai/new'));
  assert.deepEqual(replaced[0], { ...preset('A', 'openai/new'), isDefault: true });
  assert.equal(saveRunPreset(list, { ...preset('B'), isDefault: true })[1].isDefault, undefined);
});

test('setDefaultRunPreset moves or clears the default', () => {
  const list = setDefaultRunPreset([preset('A'), preset('B')], 'A');
  assert.deepEqual(list.map((p) => p.isDefault), [true, undefined]);
  assert.deepEqual(setDefaultRunPreset(list, 'B').map((p) => p.isDefault), [undefined, true]);
  assert.deepEqual(setDefaultRunPreset(list, null), [preset('A'), preset('B')]);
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
  assert.equal(renameRunPreset(setDefaultRunPreset(list, 'A'), 'A', 'Z')[0].isDefault, true);
  assert.deepEqual(renameRunPreset(list, 'A', 'A').map((p) => p.name), ['A', 'B']);
  assert.throws(() => renameRunPreset(list, 'A', 'B'), /already exists/);
  assert.throws(() => renameRunPreset(list, 'A', ''), /Name the preset/);
});
