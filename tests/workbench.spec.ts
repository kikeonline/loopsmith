import {test,expect,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
const code=(page:Page)=>page.evaluate(()=>window.__loopsmithTest.editor!.state.doc.toString());
async function replace(page:Page,text:string){await page.evaluate(text=>{const view=window.__loopsmithTest.editor!;view.dispatch({changes:{from:0,to:view.state.doc.length,insert:text},userEvent:'input.type'});},text);}
async function fixture(page:Page,text:string){await replace(page,text);await page.waitForTimeout(1100);}
const rail=(page:Page)=>page.getByRole('region',{name:'Pattern Workbench',exact:true});
async function enable(page:Page){await page.getByRole('button',{name:'Try Pattern Workbench',exact:true}).click();}
test.beforeEach(async({page})=>{await page.goto('/');await page.waitForFunction(()=>!!window.__loopsmithTest?.editor);});
test('projects source and all calls in order, keeps exact custom bytes, and exports/reloads native source',async({page})=>{
  const original='// café 🌊\r\nsamples("custom.json");\r\ndrums: s("bd ~ cp hh").rev() /* keep gap */ .jux( rev ).slow(2).every(3, customTransform).gain(amount); // tail\r\n';
  await fixture(page,original);await enable(page);expect(await code(page)).toBe(original);
  await expect(rail(page).locator('.modifier-chain > li')).toHaveCount(5);await expect(rail(page)).toContainText('.jux( rev )');await expect(rail(page)).toContainText('Callback edited in code');await expect(rail(page).locator('.source-card')).toContainText('Drum grid');
  await page.getByLabel('Slow factor, call 3',{exact:true}).fill('3');await page.getByLabel('Slow factor, call 3',{exact:true}).press('Tab');
  expect(await code(page)).toBe(original.replace('.slow(2)','.slow(3)'));
  const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download code',exact:true}).click();expect(await readFile((await(await pending).path())!,'utf8')).toBe(await code(page));
  const before=await code(page);await page.reload();await page.waitForFunction(()=>!!window.__loopsmithTest?.editor);expect(await code(page)).toBe(before);await expect(rail(page)).toHaveCount(0);await enable(page);await expect(rail(page).locator('.modifier-chain > li')).toHaveCount(5);expect(await page.evaluate(()=>window.__loopsmithTest.initializations)).toBe(0);
});
test('links exact code spans both ways without evaluation, history changes or stealing editor focus',async({page})=>{
  const source='drums:s("bd ~ cp hh").fast(2).jux( rev ).every(3,p=>p.rev());';await fixture(page,source);await enable(page);
  await page.getByRole('button',{name:'Show call 2 in code',exact:true}).click();
  expect(await page.evaluate(()=>{const v=window.__loopsmithTest.editor!;return v.state.sliceDoc(v.state.selection.main.from,v.state.selection.main.to);})).toBe('.jux( rev )');await expect(rail(page).locator('.chain-context.linked')).toHaveCount(1);
  await page.evaluate(()=>{const v=window.__loopsmithTest.editor!,from=v.state.doc.toString().indexOf('.every');v.dispatch({selection:{anchor:from+2}});v.focus();});await expect(rail(page).locator('[data-modifier=every].linked')).toHaveCount(1);await expect(page.getByRole('textbox',{name:'Strudel code',exact:true})).toBeFocused();
  expect(await code(page)).toBe(source);expect(await page.evaluate(()=>window.__loopsmithTest.initializations)).toBe(0);
  await page.getByRole('button',{name:'Hide code',exact:true}).click();await page.getByRole('button',{name:'Show source in code',exact:true}).click();await expect(page.getByRole('textbox',{name:'Strudel code',exact:true})).toBeVisible();expect(await page.evaluate(()=>{const v=window.__loopsmithTest.editor!;return v.state.sliceDoc(v.state.selection.main.from,v.state.selection.main.to);})).toBe('"bd ~ cp hh"');
  // Selection transactions must not displace the last source edit in shared history.
  await expect(page.getByRole('textbox',{name:'Strudel code',exact:true})).toBeFocused();
  await page.getByRole('button',{name:'Undo',exact:true}).click();expect(await code(page)).not.toBe(source);
});
test('keyboard reorder retains repeated and opaque calls and shares live undo with the classic view',async({page})=>{
  const source='// asymmetric\ndrums:s("bd ~ cp hh").fast(2).jux( rev ).fast(2).every(3,p=>p.rev());';await fixture(page,source);await enable(page);await page.getByRole('button',{name:'▶ Play loop',exact:true}).click();
  await page.getByRole('button',{name:'Move fast call 3 earlier',exact:true}).focus();await page.keyboard.press('Enter');
  const moved=source.replace('.jux( rev ).fast(2)','.fast(2).jux( rev )');expect(await code(page)).toBe(moved);await expect.poll(()=>page.evaluate(()=>window.__loopsmithTest.activeCode)).toBe(moved);
  await page.getByRole('button',{name:'Use classic pattern view',exact:true}).click();await page.getByRole('button',{name:'Undo',exact:true}).click();expect(await code(page)).toBe(source);await page.getByRole('button',{name:'Redo',exact:true}).click();expect(await code(page)).toBe(moved);await enable(page);await expect(rail(page).locator('[data-modifier=fast]')).toHaveCount(2);
  for(const width of [1280,390]){await page.setViewportSize({width,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);}
});
test('last-good rail disables stale links and queued edits follow fresh source ranges',async({page})=>{
  await fixture(page,'drums:s("bd cp").fast(2).gain(0.5)');await enable(page);await replace(page,'drums:s(');await expect(rail(page).getByRole('status')).toContainText('last valid');await expect(page.getByRole('button',{name:'Show call 1 in code',exact:true})).toBeDisabled();
  await page.getByLabel('Fast factor, call 1',{exact:true}).fill('4');await page.getByLabel('Fast factor, call 1',{exact:true}).press('Tab');await expect(page.locator('.sync-bar')).toContainText('waiting');
  await replace(page,'// repaired\ndrums:s("bd cp").jux( rev ).fast(2).gain(0.5)');await expect.poll(()=>code(page)).toBe('// repaired\ndrums:s("bd cp").jux( rev ).fast(4).gain(0.5)');await expect(page.getByRole('button',{name:'Show call 2 in code',exact:true})).toBeEnabled();
});
test('supports melodic sources, honest raw cards and the existing arrangement view',async({page})=>{
  await fixture(page,'melody:note("c4 e4 g4").s("sine").rev();');await enable(page);await expect(rail(page).locator('.source-card')).toContainText('Piano roll');await expect(page.getByLabel('Instrument',{exact:true})).toHaveValue('sine');
  await page.getByRole('button',{name:'Convert to raw',exact:true}).click();await expect(rail(page).locator('.source-card')).toContainText('Code');await expect(page.getByRole('button',{name:'Add fast',exact:true})).toBeDisabled();
  await fixture(page,'melody:note("[c4 e4] ~").s("sine");');await expect(rail(page).locator('.source-card')).toContainText('Source · Code');await expect(rail(page).locator('.source-card')).toContainText('Keep this pattern in code');
  await page.getByRole('button',{name:'Arrange this track',exact:true}).click();await expect(rail(page)).toHaveCount(0);await expect(page.getByText('Arrangements keep their section editor in this experiment.')).toBeVisible();
});
