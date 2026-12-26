import { useEffect, useMemo, useState } from 'react';
import type { AppPaths } from '../../../shared/appPaths';
import type { DatasetGroup } from '../../../shared/datasetGroup';
import { datasetSlug } from '../../../shared/datasetSlug';
import { defaultRunTarget } from '../../../shared/defaultRunTarget';
import { localModelRequest } from '../../../shared/localModelRequest';
import type { RunPreset } from '../../../shared/runPreset';
import type { RunRequest } from '../../../shared/runRequest';
import type { SavedRunPreset } from '../../../shared/savedRunPreset';
import { SERVED_MODEL_INFO } from '../../../shared/servedModelInfo';
import { errorText } from '../../errorText';
import { FilterSelect } from './FilterSelect';
import { LocalModelNote } from './LocalModelNote';
import { RunActions, type RunPhase } from './RunActions';
import { RunPresetBar } from './RunPresetBar';
import { RunTargetFields } from './RunTargetFields';
import { HARBOR_AGENTS } from './harborAgents';

const AGENT_OPTIONS = HARBOR_AGENTS.map((name) => ({ value: name, label: name }));

export function RunPanel({
  group,
  preset,
  savedPresets,
  onSavePresets,
  onStart,
}: {
  /** The dataset to run, or null to choose one in the form. */
  group: DatasetGroup | null;
  /** Model settings to start with instead of the default preset's. */
  preset?: RunPreset;
  /** Presets the user saved, shown as buttons that fill in the model settings. */
  savedPresets: SavedRunPreset[];
  onSavePresets: (presets: SavedRunPreset[]) => Promise<void>;
  onStart: (request: RunRequest) => Promise<void>;
}) {
  const [paths, setPaths] = useState<AppPaths | null>(null);
  const [target, setTarget] = useState(() => defaultRunTarget(group));
  // Runs saved without a dataset or path leave nothing to fix the form to.
  const [fixed] = useState(group != null && Boolean(target.dataset || target.path));
  const { mode, dataset, path: taskPath } = target;
  const [taskLimit, setTaskLimit] = useState('');
  const [attempts, setAttempts] = useState('1');
  const [concurrency, setConcurrency] = useState('1');
  const [start] = useState(() => preset ?? savedPresets.find((saved) => saved.isDefault));
  const [agent, setAgent] = useState(start?.agent ?? 'terminus-2');
  const [local, setLocal] = useState(start?.local === true);
  const [model, setModel] = useState(start?.model ?? '');
  const [apiBase, setApiBase] = useState(start?.apiBase ?? '');
  const [apiKey, setApiKey] = useState('dummy');
  const [modelInfo, setModelInfo] = useState(start?.modelInfo ?? '');
  const [dockerPlatform, setDockerPlatform] = useState(true);
  const [jobsDir, setJobsDir] = useState('');
  const [jobsDirTouched, setJobsDirTouched] = useState(false);
  const [phase, setPhase] = useState<RunPhase>('idle');
  const [problems, setProblems] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void window.harbor.getPaths().then(setPaths);
  }, []);

  const suggestedJobsDir = useMemo(() => {
    if (!paths) return '';
    let source = dataset;
    if (mode === 'path') {
      const parts = taskPath.split('/');
      const rootIndex = parts.findIndex((part) => part === 'samples' || part === 'datasets');
      source = rootIndex >= 0 && parts[rootIndex + 1]
        ? parts[rootIndex + 1]
        : parts.filter(Boolean).pop() ?? 'custom';
    }
    return `${paths.datasetsRoot}/${datasetSlug(source)}/jobs`;
  }, [paths, mode, dataset, taskPath]);

  useEffect(() => {
    if (!jobsDirTouched) setJobsDir(suggestedJobsDir);
  }, [suggestedJobsDir, jobsDirTouched]);

  const loadPreset = (picked: RunPreset) => {
    setAgent(picked.agent);
    setLocal(picked.local === true);
    setModel(picked.model);
    setApiBase(picked.apiBase);
    setModelInfo(picked.modelInfo);
  };

  const toggleLocal = (next: boolean) => {
    setLocal(next);
    if (next && !modelInfo.trim()) setModelInfo(SERVED_MODEL_INFO);
  };

  const pickJobsDir = async () => {
    const picked = await window.harbor.pickFolder(jobsDir || paths?.datasetsRoot);
    if (picked) {
      setJobsDir(picked);
      setJobsDirTouched(true);
    }
  };

  const submit = async (skipCheck: boolean) => {
    setError(null);
    setProblems([]);
    if (mode === 'dataset' && !dataset.trim()) return setError('Choose a dataset.');
    if (mode === 'path' && !taskPath.trim()) return setError('Task path is required.');
    if (!jobsDir.trim()) return setError('Jobs directory is required.');
    try {
      if (modelInfo.trim()) JSON.parse(modelInfo);
    } catch {
      return setError('model_info must be valid JSON.');
    }
    let modelSettings: Pick<RunRequest, 'model' | 'apiBase' | 'apiKey' | 'localModel'>;
    try {
      modelSettings = local ? localModelRequest(model) : { model, apiBase, apiKey };
    } catch (err) {
      return setError(errorText(err));
    }
    const request: RunRequest = {
      mode,
      dataset: mode === 'dataset' ? dataset.trim() : '',
      path: mode === 'path' ? taskPath.trim() : '',
      taskLimit: taskLimit.trim() ? Number.parseInt(taskLimit, 10) : null,
      attempts: Math.max(1, Number.parseInt(attempts, 10) || 1),
      concurrency: Number.parseInt(concurrency, 10) || 1,
      agent,
      ...modelSettings,
      modelInfo,
      dockerPlatform,
      jobsDir: jobsDir.trim(),
    };
    try {
      if (!skipCheck) {
        setPhase('checking');
        const found = await window.harbor.checkRun(request);
        if (found.length > 0) return setProblems(found);
      }
      setPhase('starting');
      await onStart(request);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setPhase('idle');
    }
  };

  return (
    <div className="run-panel">
      <header className="run-header">
        <h2>New run</h2>
      </header>
      <div className="run-form">
        <RunTargetFields target={target} fixed={fixed} onChange={setTarget} />
        <fieldset className="form-section">
          <legend>Agent and model</legend>
          <RunPresetBar
            saved={savedPresets}
            current={{ agent, model, apiBase, modelInfo, ...(local ? { local: true } : {}) }}
            onLoad={loadPreset}
            onSave={onSavePresets}
          />
          <div className="field-row">
            <FilterSelect label="Agent" filterLabel="Filter agents" options={AGENT_OPTIONS} value={agent} onChange={setAgent} />
            <label>{local ? 'Hugging Face model' : 'Model'}
              <input value={model} list={local ? LocalModelNote.listId : undefined} placeholder={local ? 'org/name' : undefined} onChange={(event) => setModel(event.target.value)} />
            </label>
          </div>
          <label className="checkbox" title="Instead of a model server you run, Skipper starts the model on this machine for the run.">
            <input type="checkbox" checked={local} onChange={(event) => toggleLocal(event.target.checked)} /> Start the model in Skipper
          </label>
          {local ? <LocalModelNote /> : (
            <div className="field-row">
              <label>API base<input value={apiBase} onChange={(event) => setApiBase(event.target.value)} /></label>
              <label>API key<input value={apiKey} onChange={(event) => setApiKey(event.target.value)} /></label>
            </div>
          )}
          <label>model_info<textarea value={modelInfo} onChange={(event) => setModelInfo(event.target.value)} rows={3} /></label>
        </fieldset>
        <fieldset className="form-section">
          <legend>Run</legend>
          <div className="field-row">
            <label>Max tasks (blank = all)<input value={taskLimit} onChange={(event) => setTaskLimit(event.target.value)} placeholder="all" /></label>
            <label title="More attempts give a steadier score, and more examples to train a model on.">Attempts per task<input value={attempts} onChange={(event) => setAttempts(event.target.value)} /></label>
            <label>Concurrency<input value={concurrency} onChange={(event) => setConcurrency(event.target.value)} /></label>
            <label className="checkbox"><input type="checkbox" checked={dockerPlatform} onChange={(event) => setDockerPlatform(event.target.checked)} /> linux/amd64 Docker</label>
          </div>
        </fieldset>
        <details className="advanced">
          <summary>Advanced</summary>
          <label>Jobs directory<input value={jobsDir} onChange={(event) => { setJobsDir(event.target.value); setJobsDirTouched(true); }} /></label>
          <button onClick={pickJobsDir}>Choose…</button>
        </details>
        <RunActions phase={phase} problems={problems} onStart={(skipCheck) => void submit(skipCheck)} />
        {error && <p className="error">{error}</p>}
      </div>
    </div>
  );
}
