'use strict';
const {chromium,expect}=require('playwright/test');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage();
 await page.setContent('<button id="close-modal"></button><dialog id="modal"></dialog><div id="editor"></div><div id="toast"></div>');
 let source=fs.readFileSync(path.join(root,'src/food_record_digitizer/static/app.js'),'utf8');
 source=source.split('\n').filter(line=>!line.startsWith('(async()=>{try{S.me=await api(')).join('\n');
 await page.addScriptTag({content:source});
 await page.evaluate(()=>{
  const value=text=>({...unknown(),normalized:text,missing_reason:text?null:'not_recorded'});
  const food=(id,name)=>({item_id:id,event_id:'meal',description:value(name),amount:value('1'),unit:value('g'),evidence:[],notes:'',quantity:1,quantity_max:null,...Object.fromEntries(['brand','preparation','measurement_method','raw_or_cooked'].map(k=>[k,unknown()]))});
  S.me={role:'reviewer'};S.detail={task:{status:'in_progress'},snapshot:{documents:{}},content:null};
  S.content={days:[{day_id:'day',date:value('2026-12-07')}],events:[{event_id:'meal',day_id:'day',time:unknown(),meal_label:unknown(),place:unknown()}],items:[food('bread','Bread'),food('flour','Flour'),food('milk','Milk')],pages:[],issues:[]};
  S.decision=true;renderEditor();
 });
 await expect(page.locator('[data-value="items.0.description"]').first()).toHaveValue('Bread');
 await page.keyboard.press('Meta+f');await expect(page.locator('#food-find')).toBeFocused();
 await page.locator('#food-find').fill('milk');await expect(page.locator('details.item:visible')).toHaveCount(1);
 await page.locator('#food-find').fill('');
 await page.locator('[data-drag-food="2"]').dragTo(page.locator('details.item').first().locator('summary').first(),{targetPosition:{x:10,y:1}});
 await expect.poll(()=>page.evaluate(()=>S.content.items.map(x=>x.item_id).join(','))).toBe('milk,bread,flour');
 await page.keyboard.press('Meta+z');await expect.poll(()=>page.evaluate(()=>S.content.items.map(x=>x.item_id).join(','))).toBe('bread,flour,milk');
 await page.locator('[data-date-select="1"]').check();await page.locator('[data-date-select="2"]').check();
 await page.locator('details.item').first().evaluate(el=>el.open=true);
 await page.locator('[data-drag-food="1"]').dragTo(page.locator('.recipe-panel').first().locator('summary').first());
 await expect(page.locator('details.item')).toHaveCount(1);await expect(page.locator('.ingredient')).toHaveCount(2);
 await expect(page.locator('.recipe-panel')).toContainText('Cooking method');
 await page.locator('[data-drag-ingredient="0,0"]').dragTo(page.locator('#separate-drop'));
 await expect(page.locator('details.item')).toHaveCount(2);
 await page.keyboard.press('Meta+z');await expect(page.locator('details.item')).toHaveCount(1);
 await page.locator('details.item > summary [data-delete]').click();await page.locator('[data-accept]').click();
 await expect(page.locator('details.item')).toHaveCount(0);
 await page.keyboard.press('Meta+z');await expect(page.locator('details.item')).toHaveCount(1);await expect(page.locator('.ingredient')).toHaveCount(2);
 console.log('Browser: populated legacy name, Cmd-F, drag reorder, multi-drag into recipe, drag out, delete and Cmd-Z passed');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
