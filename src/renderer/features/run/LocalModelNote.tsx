import { useEffect, useState } from 'react';
import { trainingModels, type LocalDevice } from '../../../shared/trainingTarget';
import { errorText } from '../../errorText';

const LIST_ID = 'local-models';

/** What starting the model in Skipper does, whether this machine can, and models to suggest. */
export function LocalModelNote() {
  const [device, setDevice] = useState<LocalDevice | null>(null);
  useEffect(() => {
    void window.training.localDevice().then(setDevice).catch((error) => setDevice({ device: null, problem: errorText(error) }));
  }, []);
  const machine = device?.device === 'mac' ? 'this Mac' : 'this machine';
  return (
    <>
      <p className="muted">
        Skipper downloads the model from Hugging Face the first time, runs it on {machine} for the run, then stops it to free the memory.
        {device?.device === 'mac' ? ' Use an MLX model.' : ''}
      </p>
      {device?.problem && <p className="warning">{device.problem}</p>}
      <datalist id={LIST_ID}>{(device?.device ? trainingModels(device.device) : []).map((name) => <option key={name} value={name} />)}</datalist>
    </>
  );
}
LocalModelNote.listId = LIST_ID;
