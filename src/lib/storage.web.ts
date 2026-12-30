// Web is only used to preview screens, so it skips SQLite.
import { checkState, type State } from './pay';

const KEY = 'mo-lapey/state';

export async function loadState(): Promise<State | null> {
  const text = localStorage.getItem(KEY);
  return text === null ? null : checkState(JSON.parse(text));
}
export async function saveState(s: State) {
  localStorage.setItem(KEY, JSON.stringify(s));
}
