import {test,expect,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
const key='loopsmith.project.v1';
const code=(page:Page)=>page.evaluate(()=>window.__loopsmithTest.editor!.state.doc.toString());
async function ready(page:Page){await page.waitForFunction(()=>!!window.__loopsmithTest?.editor);}
async function replace(page:Page,text:string){await page.evaluate(text=>{const view=window.__loopsmithTest.editor!;view.dispatch({changes:{from:0,to:view.state.doc.length,insert:text},userEvent:'input.type'});},text);await page.waitForTimeout(300);}
async function failStartup(page:Page){await page.evaluate(()=>{window.__loopsmithTest.startupError='Failed to fetch dynamically imported module';});await page.getByRole('button',{name:'▶ Play loop',exact:true}).click();await expect(page.getByRole('region',{name:'Audio startup recovery'})).toBeVisible();}
test.beforeEach(async({page})=>{await page.goto('/');await ready(page);});
test('classifies startup errors and waits for explicit retry with the latest source',async({page})=>{
  await failStartup(page);await expect(page.getByRole('alert')).toContainText('Couldn’t start audio');const source='drums:s("bd sd");';await replace(page,source);expect(await page.evaluate(()=>window.__loopsmithTest.initializations)).toBe(1);
  await page.evaluate(()=>{window.__loopsmithTest.startupError='';});await page.getByRole('button',{name:'Retry audio startup',exact:true}).click();await expect(page.getByRole('status')).toContainText('Playing');expect(await page.evaluate(()=>window.__loopsmithTest.plays)).toEqual([source]);await expect(page.getByRole('region',{name:'Audio startup recovery'})).toHaveCount(0);
  await replace(page,'// fake-evaluation-error\ndrums:s("bd")');await expect(page.getByRole('alert')).toContainText('Couldn’t play that edit');await expect(page.getByRole('region',{name:'Audio startup recovery'})).toHaveCount(0);await expect(page.getByRole('status')).toContainText('Playing');
});
test('saves and reloads an invalid draft with its last-good document and title, staying stopped',async({page})=>{
  await page.getByLabel('Project name',{exact:true}).fill('Recovered startup');await failStartup(page);await replace(page,'// unfinished 🌊\ndrums:s(');const before=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),key);await expect(page.getByRole('button',{name:'Retry audio startup',exact:true})).toBeDisabled();
  await Promise.all([page.waitForEvent('load'),page.getByRole('button',{name:'Save workspace and reload',exact:true}).click()]);await ready(page);expect(await code(page)).toBe(before.code);await expect(page.getByLabel('Project name',{exact:true})).toHaveValue('Recovered startup');expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),key)).toEqual(before);expect(await page.evaluate(()=>window.__loopsmithTest.initializations)).toBe(0);await expect(page.getByRole('status')).toContainText('Ready');await expect(page.locator('.step')).toHaveCount(8);
});
test('blocks failed reload saves and offers an intact project download',async({page})=>{
  await failStartup(page);await replace(page,'// draft\ndrums:s(');const before=await code(page);await page.evaluate(key=>{const write=Storage.prototype.setItem;Storage.prototype.setItem=function(name,value){if(name===key)throw Error('Reload quota');write.call(this,name,value);};},key);
  await page.getByRole('button',{name:'Save workspace and reload',exact:true}).click();await expect(page.locator('.audio-recovery [role=alert]')).toContainText('Reload quota');expect(await code(page)).toBe(before);expect(await page.evaluate(()=>window.__loopsmithTest.initializations)).toBe(1);
  const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download current project JSON',exact:true}).click();const downloaded=JSON.parse(await readFile((await(await pending).path())!,'utf8'));expect(downloaded.code).toBe(before);expect(downloaded.lastGoodCode).not.toBe(before);
  for(const width of [1280,390]){await page.setViewportSize({width,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);}
});
test('preserves paused corrupt recovery data and disables automatic reload',async({page})=>{
  await page.evaluate(key=>localStorage.setItem(key,'{broken'),key);await page.reload();await ready(page);await failStartup(page);await expect(page.getByRole('button',{name:'Save workspace and reload',exact:true})).toBeDisabled();await expect(page.locator('.audio-recovery')).toContainText('retained recovery data will be kept');expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe('{broken');
});
