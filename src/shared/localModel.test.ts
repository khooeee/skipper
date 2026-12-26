import assert from 'node:assert/strict';
import test from 'node:test';
import { localModelOfRun } from './localModelOfRun.ts';
import { localModelRequest } from './localModelRequest.ts';
import { parseRunPresets } from './parseRunPresets.ts';
import { SERVED_MODEL_API_BASE } from './servedModel.ts';

test('a local model runs against Skipper\'s own server under its full name', () => {
  assert.deepEqual(localModelRequest(' mlx-community/Qwen3-4B-4bit '), {
    model: 'openai/mlx-community/Qwen3-4B-4bit',
    apiBase: SERVED_MODEL_API_BASE,
    apiKey: 'dummy',
    localModel: 'mlx-community/Qwen3-4B-4bit',
  });
  assert.throws(() => localModelRequest('Qwen3-4B'), /Hugging Face/);
  assert.throws(() => localModelRequest('openai/gpt 5'), /Hugging Face/);
});

test('a saved run knows which local model to start again', () => {
  const { model, apiBase } = localModelRequest('Qwen/Qwen3-4B');
  assert.equal(localModelOfRun(model, apiBase), 'Qwen/Qwen3-4B');
  // A test of a training, or a model on another server.
  assert.equal(localModelOfRun('openai/my-model-v1', SERVED_MODEL_API_BASE), null);
  assert.equal(localModelOfRun('openai/Qwen3-4B-4bit', SERVED_MODEL_API_BASE), null);
  assert.equal(localModelOfRun(model, 'http://localhost:9931/v1'), null);
  assert.equal(localModelOfRun(null, undefined), null);
});

test('presets remember a local model', () => {
  const base = { agent: 'terminus-2', model: 'Qwen/Qwen3-4B', apiBase: '', modelInfo: '' };
  assert.deepEqual(parseRunPresets([{ name: 'Local', ...base, local: true }, { name: 'Server', ...base, local: 'yes' }]), [
    { name: 'Local', ...base, local: true },
    { name: 'Server', ...base },
  ]);
});
