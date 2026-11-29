import { readProjectFile, serializeProject, STORAGE_KEY, type ProjectFile } from './project-file';

/** Preserve/verify current work before an explicit reload; never overwrite retained recovery data. */
export function saveWorkspaceForReload(storage:Pick<Storage,'getItem'|'setItem'>,file:ProjectFile,paused=false):void {
  if(paused)throw new Error('Autosave is paused to retain recovery data. Export your current project, or resume autosave before reloading.');
  const text=serializeProject(file,false);
  readProjectFile(text);
  storage.setItem(STORAGE_KEY,text);
  if(storage.getItem(STORAGE_KEY)!==text)throw new Error('Saved workspace changed before reload. Reload cancelled; export the current project to keep a separate copy.');
}
