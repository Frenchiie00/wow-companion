const { test, expect } = require('@playwright/test');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const url = pathToFileURL(path.join(__dirname,'..','index.html')).href;

test('all class, mode and guide combinations fit the viewport',async({page})=>{
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  for(const width of [320,375,768,1280,1920]){
    await page.setViewportSize({width,height:950});
    await page.goto(url);
    for(const cls of [0,1]){
      await page.locator('#classes button').nth(cls).click();
      for(const mode of [0,1,2]){
        await page.locator('#modes button').nth(mode).click();
        for(const section of [0,1,2]){
          await page.locator('#sections button').nth(section).click();
          const issues=await page.evaluate(()=>{
            const nodes=[document.documentElement,document.body,...document.querySelectorAll('main, .panel, .layout, .slots, .slots button, .item, .item details, .name, .keys, .key, .key span, .enchant-cell, .guideline, table, nav button')];
            return nodes.flatMap((e)=>{
              const rect=e.getBoundingClientRect(),scroll=e.scrollWidth,client=e.clientWidth;
              const out=rect.right>innerWidth+2||rect.left < -2||scroll>client+2;
              return out?[{element:e.tagName.toLowerCase(),className:typeof e.className==='string'?e.className:'',text:e.textContent.slice(0,60),left:Math.round(rect.left),right:Math.round(rect.right),scroll,client}]:[];
            }).slice(0,8);
          });
          expect(issues,'Overflow at width '+width+' class '+cls+' mode '+mode+' section '+section).toEqual([]);
        }
      }
    }
  }
  expect(errors).toEqual([]);
});

test('all slot views and checklist controls work',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  for(const cls of [0,1]){
    await page.locator('#classes button').nth(cls).click();
    for(const mode of [0,1,2]){
      await page.locator('#modes button').nth(mode).click();
      await page.locator('#sections button').nth(0).click();
      const slotCount=await page.locator('.slots button').count();
      expect(slotCount).toBeGreaterThan(10);
      for(let i=0;i<slotCount;i++){
        await page.locator('.slots button').nth(i).click();
        await expect(page.locator('#content h2').last()).toContainText('recommendations');
      }
    }
  }
  await page.locator('#classes button').first().click();
  await page.locator('#modes button').first().click();
  await page.locator('.slots button').first().click();
  const first=page.locator('.item input[type=checkbox]').first();
  await first.check();
  await page.reload();
  expect(await page.locator('.item input[type=checkbox]').first().isChecked()).toBeTruthy();
  expect(errors).toEqual([]);
});
