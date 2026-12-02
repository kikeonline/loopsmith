<script lang="ts">
  import { readProjectFile, downloadText } from '../persistence/project-file';
  let {raw,review,keep,open,download}: {raw:string|null;review:()=>void;keep:()=>void;open:()=>void;download:()=>void}=$props();
  const incoming=$derived.by(()=>{if(raw===null)return undefined;try{return readProjectFile(raw);}catch{return undefined;}});
  let error=$state('');
  function exportCopy(operation:()=>void){error='';try{operation();}catch(cause){error=cause instanceof Error?cause.message:String(cause);}}
</script>

<section class="workspace-conflict audio-recovery" aria-label="Workspace conflict recovery">
  <h2>Saved workspace changed in another tab</h2>
  <p class="hint">Autosave is paused. Your editor and playback stay as they are. Download this tab’s project before replacing either version.</p>
  {#if incoming}
    <p>Saved version: <strong>{incoming.file.name || 'Untitled loop'}</strong> · {incoming.file.code.length.toLocaleString()} characters</p>
    <label>Saved draft preview<textarea class="share-preview" aria-label="Saved workspace draft preview" readonly rows="5" value={incoming.file.code.slice(0,2000)}></textarea></label>
    {#if incoming.file.code.length>2000}<p class="hint">Showing the first 2,000 characters. Download the saved data for the complete version.</p>{/if}
  {:else}<p class="hint">{raw===null?'The saved workspace was removed.':'The saved data could not be validated as a project. It will not be opened or executed.'}</p>{/if}
  <div class="library-tools">
    <button class="flag" onclick={()=>exportCopy(download)}>Download this tab’s project</button>
    {#if raw!==null}<button class="flag" onclick={()=>exportCopy(()=>downloadText(raw!,'loopsmith-other-workspace.json','application/json'))}>Download other saved data</button>{/if}
    <button class="flag" onclick={review}>Refresh saved version</button>
    <button class="flag" disabled={!incoming} onclick={open}>Open reviewed saved version</button>
    <button class="flag" onclick={keep}>Replace saved version with this tab</button>
  </div>
  {#if error}<p class="error" role="alert">{error} Use Download code to retain the current source if project export is unavailable.</p>{/if}
  <p class="hint">Opening replaces the editor and stops playback; Undo restores the preceding source. Replacing saved data writes this tab’s full project and resumes autosave. Neither action merges projects. Both check that the reviewed saved version is still current.</p>
</section>
