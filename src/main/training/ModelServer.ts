import { randomUUID } from 'node:crypto';
import { serverArgs } from '../../shared/serverArgs';
import type { Server } from 'node:http';
import { SERVED_MODEL_PORT, type ModelVariant, type ServedModel } from '../../shared/servedModel';
import { tailText } from '../../shared/tailText';
import type { Device, RemoteJob } from '../../shared/trainingTarget';
import type { Training } from '../../shared/training';
import { trainingModelName } from '../../shared/trainingModelName';
import { dataRoot } from '../paths';
import { freePort } from './freePort';
import { spawnTool, type ToolProcess } from './spawnTool';
import { startModelProxy } from './startModelProxy';
import type { TrainingStore } from './TrainingStore';

interface Session {
  served: ServedModel;
  process: ToolProcess | null;
  proxy: Server | null;
  /** The end of what the server printed, to explain a failure. */
  output: string;
  /** Why the model is no longer running, once it has ended. */
  ended: string | null;
}

/** What to start: a training's model, or a Hugging Face model as it is. */
interface ServeSpec {
  served: Omit<ServedModel, 'status'>;
  args: (port: number, apiKey: string) => string[];
  device: Device;
  remote?: RemoteJob;
  cwd: string;
}

const RETRY_MS = 500;
const ERROR_CHARS = 600;

/** What the server printed last, without a first line that was cut off. */
function lastOutput(session: Session): string {
  const { output } = session;
  return (output.length < ERROR_CHARS ? output : output.slice(output.indexOf('\n') + 1)).trim();
}

/** Runs one model at a time, so a Harbor run or a chat can use it. */
export class ModelServer {
  private session: Session | null = null;

  constructor(
    private store: TrainingStore,
    private onChanged: () => void,
  ) {}

  served(): ServedModel | null {
    return this.session?.served ?? null;
  }

  /** A training's trained model, or the model it started from. */
  start(training: Training, variant: ModelVariant): Promise<ServedModel> {
    return this.launch({
      served: { trainingId: training.id, variant, model: trainingModelName(training, variant) },
      args: (port, apiKey) => serverArgs(training, variant, port, apiKey),
      device: training.device ?? 'mac',
      remote: training.remote,
      cwd: this.store.dir(training.id),
    });
  }

  /** A Hugging Face model on this machine, downloaded the first time, under `model` in saved runs. */
  startModel(baseModel: string, model: string, device: Device): Promise<ServedModel> {
    return this.launch({
      served: { trainingId: null, variant: 'original', model },
      args: (port, apiKey) => serverArgs({ baseModel, device }, 'original', port, apiKey),
      device,
      cwd: dataRoot(),
    });
  }

  private async launch(spec: ServeSpec): Promise<ServedModel> {
    this.stop();
    const session: Session = {
      served: { ...spec.served, status: 'starting' },
      process: null,
      proxy: null,
      output: '',
      ended: null,
    };
    this.session = session;
    this.onChanged();
    try {
      const port = await freePort();
      const apiKey = spec.device === 'cuda' ? randomUUID() : '';
      session.proxy = await startModelProxy(SERVED_MODEL_PORT, port, apiKey);
      session.process = await spawnTool({
        tunnel: spec.remote && { job: spec.remote, port },
        args: spec.args(port, apiKey),
        cwd: spec.cwd,
        onOutput: (chunk) => {
          session.output = tailText(session.output + chunk, ERROR_CHARS);
        },
        onExit: (_code, error) => {
          session.ended ??= error ?? `The model stopped. ${lastOutput(session)}`;
          this.close(session);
        },
      });
      // Stopped while it was being set up.
      if (session.ended) session.process.stop();
      await this.waitUntilReady(session, port, apiKey);
      if (session.ended) throw new Error(session.ended);
      session.served = { ...session.served, status: 'ready' };
      this.onChanged();
      return session.served;
    } catch (error) {
      this.close(session);
      if ((error as NodeJS.ErrnoException).code === 'EADDRINUSE') {
        throw new Error(`Port ${SERVED_MODEL_PORT} is in use by another app, so the model cannot start.`);
      }
      throw error;
    }
  }

  stop(): void {
    if (this.session) this.close(this.session);
  }

  /** Asks for one token, since the server accepts connections before its model has loaded. */
  private async waitUntilReady(session: Session, port: number, apiKey: string): Promise<void> {
    for (;;) {
      if (session.ended) throw new Error(session.ended);
      const response = await fetch(`http://127.0.0.1:${port}/v1/chat/completions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}) },
        signal: AbortSignal.timeout(60_000),
        body: JSON.stringify({ model: 'default_model', messages: [{ role: 'user', content: 'Hi' }], max_tokens: 1 }),
      }).catch(() => null);
      if (response?.ok) return;
      if (response) throw new Error(`The model did not load. ${lastOutput(session)}`);
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    }
  }

  private close(session: Session): void {
    session.ended ??= 'The model was stopped.';
    session.process?.stop();
    session.proxy?.close();
    session.proxy?.closeAllConnections();
    if (this.session === session) {
      this.session = null;
      this.onChanged();
    }
  }
}
