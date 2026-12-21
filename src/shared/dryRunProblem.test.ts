import assert from 'node:assert/strict';
import test from 'node:test';
import { dryRunProblem } from './dryRunProblem.ts';

const failed = (stdout: string, stderr: string) => ({ ok: false, exitCode: 1, stdout, stderr });

test('has no problem when the dry run passes', () => {
  assert.equal(dryRunProblem({ ok: true, exitCode: 0, stdout: 'Dry run OK — 1 trial(s); nothing was run.', stderr: '' }), null);
});

test('shows the reason Harbor gives', () => {
  assert.equal(
    dryRunProblem(failed('│ Endpoint │\nDry run failed: Dataset version not found: nope/nope@latest\n', 'Skipped: something\n')),
    'Dataset version not found: nope/nope@latest',
  );
});

test('shows Docker errors, which skip the dry run summary', () => {
  assert.equal(
    dryRunProblem(failed('Keys and model availability were not verified.\n', 'Skipped: kwargs validation.\nDocker daemon is not running. Please start Docker and try again.\n')),
    'Docker daemon is not running. Please start Docker and try again.',
  );
});

test('reads option errors out of their box', () => {
  assert.equal(dryRunProblem(failed('', '╭─ Error ───╮\n│ Invalid value for -n   │\n╰──────╯\n')), 'Invalid value for -n');
});

test('does not hold back a run when Harbor is too old to check it', () => {
  assert.equal(dryRunProblem(failed('', '│ No such option: --dry-run │\n')), null);
});

test('says so when the check gives no reason, such as when it times out', () => {
  assert.equal(dryRunProblem(failed('Keys and model availability were not verified.', 'Skipped: something')), 'Harbor could not check this run.');
});

test('shortens a long reason', () => {
  assert.ok(dryRunProblem(failed(`Dry run failed: ${'y'.repeat(900)}`, ''))!.length < 410);
});
