import { spawn, type ChildProcess } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { BrowserWindow } from 'electron';
import { harborJobName } from '../../shared/harborJobName';
import { harborResumeArgs } from '../../shared/harborResumeArgs';
import { harborRunArgs } from '../../shared/harborRunArgs';
import { harborRunEnv } from '../../shared/harborRunEnv';
import type { DatasetSource } from '../../shared/datasetSource';
import { requestSource } from '../../shared/requestSource';
import { runFailureMessage } from '../../shared/runFailureMessage';
import type { RunRequest } from '../../shared/runRequest';
import type { RunState } from '../../shared/runState';
import { tailText } from '../../shared/tailText';
import { shellEnv } from '../shellEnv/shellEnv';
import { findHarbor } from './findHarbor';
import type { RunSetup } from './RunSetup';

interface ActiveRun {
  state: RunState;
  /** Null until the setup is done. */
  child: ChildProcess | null;
  stopRequested: boolean;
  /** Ends the setup once; a no-op without one. */
  endSetup: () => void;
}

type Launch = {
  kind: RunState['kind'];
  command: string;
  args: string[];
  cwd: string;
  env: NodeJS.ProcessEnv;
  jobPath: string | null;
  jobsDir: string | null;
  source?: DatasetSource | null;
  setup?: RunSetup;
};

const LOG_LIMIT = 200_000;

export class HarborRunner {
  private runs = new Map<string, ActiveRun>();

  list(): RunState[] {
    return [...this.runs.values()]
      .map((run) => run.state)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  }

  async startRun(request: RunRequest, setup?: RunSetup): Promise<RunState> {
    const base = await shellEnv.get();
    const harbor = findHarbor(base);
    // Named here so the run can be matched to its job before Harbor saves it.
    const jobName = harborJobName(new Date());
    const args = harborRunArgs(request, jobName);
    const env = harborRunEnv(request, base);
    await mkdir(request.jobsDir, { recursive: true });
    const jobPath = path.join(request.jobsDir, jobName);
    return this.launch({ kind: 'run', command: harbor, args, cwd: request.jobsDir, env, jobPath, jobsDir: request.jobsDir, source: requestSource(request), setup });
  }

  async resumeJob(jobPath: string, setup?: RunSetup): Promise<RunState> {
    const env = { ...(await shellEnv.get()) };
    const harbor = findHarbor(env);
    const args = harborResumeArgs(jobPath);
    env.OPENAI_API_KEY = env.OPENAI_API_KEY || 'dummy';
    return this.launch({ kind: 'resume', command: harbor, args, cwd: jobPath, env, jobPath, jobsDir: path.dirname(jobPath), setup });
  }

  async execCli(args: string[], cwd: string): Promise<RunState> {
    const env = await shellEnv.get();
    const harbor = findHarbor(env);
    return this.launch({ kind: 'cli', command: harbor, args, cwd, env, jobPath: null, jobsDir: null });
  }

  stop(id: string): void {
    const run = this.runs.get(id);
    if (!run || run.state.status !== 'running') return;
    run.stopRequested = true;
    if (run.child) run.child.kill('SIGINT');
    else run.endSetup();
  }

  notifyJobsChanged(): void {
    this.emitJobsChanged();
  }

  private launch({ kind, command, args, cwd, env, jobPath, jobsDir, source = null, setup }: Launch): RunState {
    const id = randomUUID();
    const state: RunState = {
      id,
      kind,
      command: [command, ...args],
      cwd,
      status: 'running',
      exitCode: null,
      signal: null,
      startedAt: new Date().toISOString(),
      finishedAt: null,
      log: '',
      jobPath,
      jobsDir,
      source,
      error: null,
      ...(setup ? { localModel: setup.localModel } : {}),
    };
    let setupEnded = !setup;
    const endSetup = () => {
      if (setupEnded) return;
      setupEnded = true;
      setup?.end();
    };
    const run: ActiveRun = { state, child: null, stopRequested: false, endSetup };
    this.runs.set(id, run);
    this.emitState(state);

    const spawnHarbor = () => {
      const child = spawn(command, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
      run.child = child;
      child.stdout?.on('data', (chunk: Buffer) => this.append(id, chunk.toString('utf8')));
      child.stderr?.on('data', (chunk: Buffer) => this.append(id, chunk.toString('utf8')));
      child.on('error', (error) => this.finish(run, 'error', error.message));
      child.on('close', (code, signal) => {
        state.exitCode = code;
        state.signal = signal;
        if (run.stopRequested || signal === 'SIGINT') return this.finish(run, 'stopped', null);
        if (code !== 0) return this.finish(run, 'error', runFailureMessage(state.log, code, signal));
        this.finish(run, 'exited', null);
      });
    };

    if (!setup) {
      spawnHarbor();
      return state;
    }
    setup.start((text) => this.append(id, text)).then(
      () => (run.stopRequested ? this.finish(run, 'stopped', null) : spawnHarbor()),
      (error: unknown) => this.finish(run, run.stopRequested ? 'stopped' : 'error', run.stopRequested ? null : error instanceof Error ? error.message : String(error)),
    );
    return state;
  }

  private finish(run: ActiveRun, status: RunState['status'], error: string | null): void {
    const { state } = run;
    // A spawn error is followed by close; report the run once.
    if (state.finishedAt) return;
    state.status = status;
    state.error = error;
    state.finishedAt = new Date().toISOString();
    run.endSetup();
    this.emitState(state);
    this.emitJobsChanged();
  }

  private append(id: string, chunk: string): void {
    const run = this.runs.get(id);
    if (!run) return;
    run.state.log = tailText(run.state.log + chunk, LOG_LIMIT);
    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send('run:chunk', { id, chunk });
    }
  }

  private emitState(state: RunState): void {
    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send('run:state', state);
    }
  }

  private emitJobsChanged(): void {
    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send('jobs:changed', {});
    }
  }
}
