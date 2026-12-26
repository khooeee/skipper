export interface RunRequest {
  mode: 'dataset' | 'path';
  dataset: string;
  path: string;
  taskLimit: number | null;
  /** How many times to try each task. */
  attempts: number;
  concurrency: number;
  agent: string;
  model: string;
  apiBase: string;
  apiKey: string;
  modelInfo: string;
  dockerPlatform: boolean;
  jobsDir: string;
  /** A Hugging Face model, as `org/name`, that Skipper starts on this machine for the run and stops afterwards. */
  localModel?: string;
}
