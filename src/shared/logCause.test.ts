import assert from 'node:assert/strict';
import test from 'node:test';
import { logCause } from './logCause.ts';

test('finds a cancelled run from the log tail', () => {
  assert.equal(logCause('Starting recording.\nTrial 83__ksTXxLT cancelled\n'), 'The run was cancelled before every task finished.');
});

test('the most recent event wins over earlier lines', () => {
  const log = 'connection refused\nretrying\nTrial i-14__KeV6w7B cancelled\n';
  assert.equal(logCause(log), 'The run was cancelled before every task finished.');
});

test('recognizes a refused model server', () => {
  assert.equal(logCause('Error: connection refused\n'), 'Could not reach the model server or another needed service (connection refused).');
});

test('recognizes a rejected API key', () => {
  assert.equal(logCause('401 Unauthorized: invalid api key\n'), 'The API key was rejected.');
});

test('recognizes Docker and network problems', () => {
  assert.equal(logCause('Cannot connect to the Docker daemon at unix:///var/run/docker.sock\n'), 'Docker trouble: the Docker daemon may not be running.');
  assert.equal(logCause('getaddrinfo ENOTFOUND example.com\n'), 'The network could not reach a needed host.');
});

test('strips ANSI codes before matching', () => {
  assert.equal(logCause('\x1b[31mTrial x cancelled\x1b[0m\n'), 'The run was cancelled before every task finished.');
});

test('returns null when no cause is recognizable', () => {
  assert.equal(logCause('Sending keys: [\'ls\']\nTrajectory dumped\n'), null);
  assert.equal(logCause(''), null);
});
