import {test,expect,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
const key='loopsmith.project.v1';
async function ready(page:Page){await page.waitForFunction(()=>!!window.__loopsmithTest?.editor);}
const code=(page:Page)=>page.evaluate(()=>window.__loopsmithTest.editor!.state.doc.toString());
const saved=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),key);
async function replace(page:Page,text:string){await page.evaluate(text=>{const view=window.__loopsmithTest.editor!;view.dispatch({changes:{from:0,to:view.state.doc.length,insert:text},userEvent:'input.type'});},text);await page.waitForTimeout(300);}
async function download(page:Page,name:string){const pending=page.waitForEvent('download');await page.getByRole('button',{name,exact:true}).click();const path=await(await pending).path();return readFile(path!,'utf8');}
const panel=(page:Page)=>page.getByRole('region',{name:'Workspace conflict recovery'});
test('two tabs retain local drafts and playback until an explicit reviewed choice',async({page,context})=>{
  await page.goto('/');await ready(page);await replace(page,'drums:s("bd sd");');
  const other=await context.newPage();await other.goto('/');await ready(other);
  await other.getByRole('button',{name:'▶ Play loop',exact:true}).click();await expect(other.getByRole('status')).toContainText('Playing');
  await page.getByLabel('Project name',{exact:true}).fill('Other tab 🌊');await replace(page,'// changed elsewhere\ndrums:s("hh cp");');
  await expect(panel(other)).toBeVisible();const remote=await saved(other);await replace(other,'// unfinished local\ndrums:s(');expect(await saved(other)).toBe(remote);await expect(other.getByRole('status')).toContainText('Playing');
  const local=JSON.parse(await download(other,'Download this tab’s project'));expect(local.code).toBe(await code(other));expect(local.lastGoodCode).toBe('drums:s("bd sd");');
  await expect(other.getByLabel('Saved workspace draft preview')).toHaveValue('// changed elsewhere\ndrums:s("hh cp");');
  await other.getByRole('button',{name:'Open reviewed saved version',exact:true}).click();await expect(panel(other)).toHaveCount(0);await expect(other.getByRole('status')).toContainText('Ready');await expect(other.getByLabel('Project name',{exact:true})).toHaveValue('Other tab 🌊');expect(await code(other)).toBe('// changed elsewhere\ndrums:s("hh cp");');
  await other.getByRole('button',{name:'Undo',exact:true}).click();expect(await code(other)).toBe(local.code);expect(JSON.parse((await saved(other))!).project).toEqual(local.project);
});
test('stale reviewed choices cannot overwrite a newer version, even before a storage event',async({page})=>{
  await page.goto('/');await ready(page);await replace(page,'drums:s("bd");');const mine=await code(page);const file=JSON.parse((await saved(page))!);
  // Same-tab storage mutations intentionally do not emit storage events.
  await page.evaluate(({key,file})=>localStorage.setItem(key,JSON.stringify({...file,name:'First external'})),{key,file});
  await page.getByLabel('Project name',{exact:true}).fill('My retained title');await expect(panel(page)).toBeVisible();
  await page.evaluate(({key,file})=>localStorage.setItem(key,JSON.stringify({...file,name:'Newer external'})),{key,file});
  await page.getByRole('button',{name:'Replace saved version with this tab',exact:true}).click();expect(JSON.parse((await saved(page))!).name).toBe('Newer external');await expect(panel(page)).toContainText('Newer external');expect(await code(page)).toBe(mine);
  await page.getByRole('button',{name:'Replace saved version with this tab',exact:true}).click();await expect(panel(page)).toHaveCount(0);expect(JSON.parse((await saved(page))!).name).toBe('My retained title');
  await replace(page,'// autosave resumed\ndrums:s("bd");');expect(JSON.parse((await saved(page))!).code).toBe(await code(page));
});
test('deletion and damaged external data stay recoverable without executing or replacing the editor',async({page,context})=>{
  await page.goto('/');await ready(page);await replace(page,'drums:s("bd sd");');const before=await code(page);const other=await context.newPage();await other.goto('/');await ready(other);
  await other.evaluate(()=>localStorage.clear());await expect(panel(page)).toContainText('removed');await expect(page.getByRole('button',{name:'Open reviewed saved version',exact:true})).toBeDisabled();expect(await code(page)).toBe(before);
  await other.evaluate(key=>localStorage.setItem(key,'{broken external'),key);await page.getByRole('button',{name:'Refresh saved version',exact:true}).click();await expect(panel(page)).toContainText('could not be validated');expect(await download(page,'Download other saved data')).toBe('{broken external');
  for(const width of [1280,390]){await page.setViewportSize({width,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);}
  await page.getByRole('button',{name:'Replace saved version with this tab',exact:true}).focus();await page.keyboard.press('Enter');await expect(panel(page)).toHaveCount(0);expect(JSON.parse((await saved(page))!).code).toBe(before);
});
test('audio reload cannot bypass a workspace conflict',async({page})=>{
  await page.goto('/');await ready(page);await replace(page,'drums:s("bd");');const file=JSON.parse((await saved(page))!);
  await page.evaluate(()=>{window.__loopsmithTest.startupError='Failed to fetch dynamically imported module';});await page.getByRole('button',{name:'▶ Play loop',exact:true}).click();
  await page.evaluate(({key,file})=>localStorage.setItem(key,JSON.stringify({...file,name:'External saved version'})),{key,file});
  await page.getByRole('button',{name:'Save workspace and reload',exact:true}).click();await expect(panel(page)).toBeVisible();expect(JSON.parse((await saved(page))!).name).toBe('External saved version');expect(await page.evaluate(()=>window.__loopsmithTest.initializations)).toBe(1);await expect(page.getByRole('button',{name:'Save workspace and reload',exact:true})).toBeDisabled();
});
test('opens a reviewed invalid draft without evaluating it and preserves its last-good model',async({page})=>{
  await page.goto('/');await ready(page);await replace(page,'// local\ndrums:s("bd sd");');const before=await code(page),file=JSON.parse((await saved(page))!);
  const draft='// unfinished external 🌊\r\ndrums:s(';
  await page.evaluate(({key,file,draft})=>localStorage.setItem(key,JSON.stringify({...file,name:'External draft',code:draft})),{key,file,draft});
  await page.getByLabel('Project name',{exact:true}).fill('Retained local');await expect(panel(page)).toBeVisible();
  await page.getByRole('button',{name:'Open reviewed saved version',exact:true}).click();expect(await code(page)).toBe(draft);expect(JSON.parse((await saved(page))!).project).toEqual(file.project);expect(await page.evaluate(()=>window.__loopsmithTest.initializations)).toBe(0);await expect(page.getByRole('status')).toContainText('Ready');
  await page.getByRole('button',{name:'Undo',exact:true}).click();expect(await code(page)).toBe(before);
});
