import { STORAGE_KEY } from './project-file';

export class WorkspaceChanged extends Error {
  constructor(public readonly raw: string | null) {
    super('Saved workspace changed in another tab. Autosave is paused; review both versions before continuing.');
  }
}

/** Best-effort compare-before-write guard; localStorage has no atomic compare-and-swap. */
export class WorkspaceStore {
  constructor(private storage: Pick<Storage,'getItem'|'setItem'>, private baseline: string | null) {}
  getItem(key: string) { return this.storage.getItem(key); }
  read() { return this.getItem(STORAGE_KEY); }
  verify(expected = this.baseline) {
    const raw = this.read();
    if (raw !== expected) throw new WorkspaceChanged(raw);
  }
  accept(expected: string | null) { this.verify(expected); this.baseline = expected; }
  setItem(key: string, text: string) {
    if (key !== STORAGE_KEY) throw new Error('Unexpected workspace key');
    this.verify();
    this.storage.setItem(key, text);
    this.verify(text);
    this.baseline = text;
  }
}
