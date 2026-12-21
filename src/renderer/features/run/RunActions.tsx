export type RunPhase = 'idle' | 'checking' | 'starting';

const LABELS: Record<RunPhase, string> = { idle: 'Start run', checking: 'Checking…', starting: 'Starting…' };

/** The Start run button, with what the ready check found and a way to start regardless. */
export function RunActions({
  phase,
  problems,
  onStart,
}: {
  phase: RunPhase;
  /** What the ready check found. Empty before it runs and when the run is ready. */
  problems: string[];
  onStart: (skipCheck: boolean) => void;
}) {
  return (
    <>
      {problems.length > 0 && (
        <div className="run-problems" role="alert">
          <strong>Not ready to run</strong>
          <ul>{problems.map((problem) => <li key={problem}>{problem}</li>)}</ul>
        </div>
      )}
      <div className="form-actions">
        <button className="primary" disabled={phase !== 'idle'} onClick={() => onStart(false)}>{LABELS[phase]}</button>
        {problems.length > 0 && <button disabled={phase !== 'idle'} onClick={() => onStart(true)}>Start anyway</button>}
      </div>
    </>
  );
}
