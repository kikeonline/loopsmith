import {describe,expect,it} from 'vitest';
import {parseDocument} from '../project';
import {projectFile,readProjectFile,STORAGE_KEY} from './project-file';
import {saveWorkspaceForReload} from './reload-workspace';
function fixture(){const code='// café 🌊\r\nglobalThis.__reloadExecuted=true;\ndrums:s("bd ~");\r\n',parsed=parseDocument(code);if(!parsed.ok)throw Error('Fixture');return {...projectFile('Reload 🌊',code,parsed.document),code:'// unfinished\ndrums:s('};}
function storage(){const data=new Map([[STORAGE_KEY,'previous']]);return {data,getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);}};}
describe('verified workspace preservation before reload',()=>{
  it('stores the complete current draft, title, last-good source and model without executing code',()=>{
    const target=storage(),file=fixture();saveWorkspaceForReload(target,file);expect(readProjectFile(target.getItem(STORAGE_KEY)!).file).toEqual(file);expect(target.data.size).toBe(1);expect('__reloadExecuted' in globalThis).toBe(false);
  });
  it('retains paused recovery data without writing',()=>{const target=storage();expect(()=>saveWorkspaceForReload(target,fixture(),true)).toThrow('Autosave is paused');expect(target.getItem(STORAGE_KEY)).toBe('previous');});
  it('refuses reload when quota writes or verification reads fail',()=>{
    const target=storage(),write=target.setItem;target.setItem=()=>{throw Error('Quota');};expect(()=>saveWorkspaceForReload(target,fixture())).toThrow('Quota');expect(target.getItem(STORAGE_KEY)).toBe('previous');
    target.setItem=write;target.getItem=()=>{throw Error('Read denied');};expect(()=>saveWorkspaceForReload(target,fixture())).toThrow('Read denied');expect(target.data.get(STORAGE_KEY)).not.toBe('previous');
  });
  it('validates recovery state before overwriting the workspace',()=>{const target=storage(),file={...fixture(),lastGoodCode:'drums:s('};expect(()=>saveWorkspaceForReload(target,file)).toThrow('validation');expect(target.getItem(STORAGE_KEY)).toBe('previous');});
  it('cancels reload when a concurrent write replaces the verified snapshot, without rolling it back',()=>{
    const target=storage(),write=target.setItem;target.setItem=(key,value)=>{write(key,value);write(key,'other tab');};expect(()=>saveWorkspaceForReload(target,fixture())).toThrow('changed before reload');expect(target.getItem(STORAGE_KEY)).toBe('other tab');
  });
});
