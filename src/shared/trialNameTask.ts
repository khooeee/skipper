/** The task part of a Harbor trial name (`<task>__<id>`). Harbor cuts the task to its first 32 characters. */
export function trialNameTask(trialName: string): string {
  const cut = trialName.lastIndexOf('__');
  return cut > 0 ? trialName.slice(0, cut) : trialName;
}
