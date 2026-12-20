const { test, expect } = require('@playwright/test');
const url = 'http://127.0.0.1:8765/';

test('all class, mode and guide combinations fit the viewport',async({page})=>{
 test.setTimeout(90000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  for(const width of [320,375,768,1280,1920]){
    await page.setViewportSize({width,height:950});
    await page.goto(url);
    for(const cls of [0,1,2]){
      await page.locator('#classes button').nth(cls).click();
      for(const mode of [0,1,2]){
        await page.locator('#modes button').nth(mode).click();
        for(const section of [0,1,2,3]){
          await page.locator('#sections button').nth(section).click();
          const issues=await page.evaluate(()=>{
            const nodes=[document.documentElement,document.body,...document.querySelectorAll('main, .panel, .layout, .slots, .slots button, .item, .item details, .name, .keys, .key, .key span, .enchant-cell, .guideline, table, nav button, .rotation-tabs, .rotation-step, .rotation-step-copy, .rotation-step-copy p')];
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
 test.setTimeout(90000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  for(const cls of [0,1,2]){
    await page.locator('#classes button').nth(cls).click();
    for(const mode of [0,1,2]){
      await page.locator('#modes button').nth(mode).click();
      await page.locator('#sections button').nth(0).click();
      const slotCount=await page.locator('.slots button').count();
      expect(slotCount).toBeGreaterThan(10);
      for(let i=0;i<slotCount;i++){
        await page.locator('.slots button').nth(i).click();
        await expect(page.locator('#content h2').last()).toContainText('Top 5 · ');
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


test('BiS item entries have Forever source, Mobalytics, and Classic-only reference links',async({page})=>{
 test.setTimeout(90000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 for(const cls of [0,1,2]){
   await page.locator('#classes button').nth(cls).click();
   for(const mode of [0,1,2]){
     await page.locator('#modes button').nth(mode).click();
     await page.locator('#sections button').nth(0).click();
     const count=await page.locator('.slots button').count();
     for(let i=0;i<count;i++){
       await page.locator('.slots button').nth(i).click();
       const cards=page.locator('.item');
       expect(await cards.count()).toBe(5);
       expect(await cards.locator('.item-name-row img').count()).toBe(5);
       for(const card of await cards.all()){
         await card.locator('summary').click();
         const links=await card.locator('.item-source-links a').evaluateAll(a=>a.map(x=>({text:x.textContent,url:x.href})));
         expect(links.length).toBe(3);
         expect(links[0].url).toMatch(/foreverdb\.net|questcorehq\.com\/wowdb\/forever|gearinsight\.app\/wow\/en\/forever|google\.com\/search/);
         expect(links[1].url).toContain(cls===2 && mode===1?'swingtimer.com/bis/frost-mage/':'mobalytics.gg/wow-forever/');
         expect(links[2].url).toContain('wowhead.com/classic/');
         expect(links.every(l=>!(/wowhead.com\/(retail|item=)/.test(l.url)))).toBeTruthy();
       }
     }
   }
 }
 expect(errors).toEqual([]);
});

test('rotation priorities and exact Fury Visor icon load',async({page})=>{
 test.setTimeout(90000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 await page.locator('#sections button').nth(2).click();
 for(const cls of [0,1,2]){
   await page.locator('#classes button').nth(cls).click();
   for(const mode of [0,1,2]){
     await page.locator('#modes button').nth(mode).click();
     await page.locator('#sections button').nth(2).click();
     expect(await page.locator('.rotation-tabs button').count()).toBe(2);
     await expect(page.locator('#content')).toContainText('Gameplay rotation · ongoing priority');
     await expect(page.locator('.rotation-opener')).toHaveCount(1);
     const icons=await page.locator('.rotation-step img').evaluateAll(imgs=>imgs.map(i=>i.getAttribute('src')));
     expect(icons.every(src=>src && !src.includes('questionmark'))).toBeTruthy();
     for(let i=0;i<2;i++){
       await page.locator('.rotation-tabs button').nth(i).click();
       expect(await page.locator('.rotation-step').count()).toBeGreaterThanOrEqual(2);
       const text=await page.locator('.rotation-step').first().innerText();
       expect(text.length).toBeGreaterThan(25);
     }

   if(cls===0 && mode===2){
     await page.locator('.rotation-tabs button').nth(0).click();
     const opener=await page.locator('.rotation-opener strong').allTextContents();
     expect(opener).toEqual(['Bloodrage','Charge','Hamstring','Rend','Mortal Strike']);
     const pressure=await page.locator('.rotation-list:not(.rotation-opener) strong').allTextContents();
     expect(pressure).toContain('Whirlwind');
     expect(pressure).toContain('Overpower');
   }
   if(cls===1 && mode===2){
     await page.locator('.rotation-tabs button').nth(0).click();
     const opener=await page.locator('.rotation-opener strong').allTextContents();
     expect(opener).toEqual(['Ice Barrier','Frostbolt','Frost Nova','Frostbolt','Ice Lance']);
   }

   if(cls===0 && mode!==2){
     await page.locator('.rotation-tabs button').nth(0).click();
     expect(await page.locator('.rotation-opener strong').allTextContents()).toEqual(['Battle Shout','Bloodrage','Charge','Whirlwind','Bloodthirst']);
     const loop=await page.locator('.rotation-list:not(.rotation-opener) strong').allTextContents();
     expect(loop[1]).toBe('Whirlwind');
     expect(loop).toContain('Heroic Strike');
     await page.locator('.rotation-tabs button').nth(1).click();
     expect(await page.locator('.rotation-opener strong').allTextContents()).toEqual(['Battle Shout','Bloodrage','Whirlwind','Bloodthirst']);
   }
   if(cls===1 && mode!==2){
     await page.locator('.rotation-tabs button').nth(0).click();
     expect(await page.locator('.rotation-opener strong').allTextContents()).toEqual(['Pyroblast','Arcane Power','Fire Blast','Arcane Blast']);
     await page.locator('.rotation-tabs button').nth(1).click();
     const damage=await page.locator('.rotation-list:not(.rotation-opener) strong').allTextContents();
     expect(damage).toEqual(['Arcane Explosion','Mana Ruby','Arcane Explosion']);
     const opener=await page.locator('.rotation-opener strong').allTextContents();
     expect(opener).toEqual(['Flamestrike','Arcane Power','Arcane Explosion']);
     expect(damage).not.toContain('Blink');
     expect(damage).not.toContain('Presence of Mind');
     expect(damage).not.toContain('Blizzard');
     await expect(page.locator('#content')).toContainText('Mobalytics · Asuna_qt Arcane AoE guide');
   }
   }
 }
 await page.locator('#classes button').first().click();
 await page.locator('#modes button').first().click();
 await page.locator('#sections button').first().click();
 await page.locator('.slots button').filter({hasText:'Head'}).click();
 await page.locator('.item-icon').first().waitFor();
 await page.locator('input[aria-label="Search gear"]').fill('Fury Visor');
 const fury=page.locator('.item').filter({hasText:'Fury Visor'});
 await expect(fury.locator('.item-icon')).toHaveCount(1);
 await expect(fury.locator('.item-icon')).toHaveAttribute('src',/inv_helmet_01/);
 expect(errors).toEqual([]);
});

test('every ranked enchant and consumable has an icon; rotations use swords',async({page})=>{
 test.setTimeout(90000);
 const errors=[];page.on('pageerror',err=>errors.push(err.message));
 await page.goto(url);
 const icon=page.locator('#sections button').nth(2).locator('img');
 await expect(icon).toHaveAttribute('src',/ability_dualwield\.jpg/);
 await expect(icon).not.toHaveAttribute('src',/questionmark/);
 for(const cls of [0,1,2]){
   await page.locator('#classes button').nth(cls).click();
   for(const mode of [0,1,2]){
     await page.locator('#modes button').nth(mode).click();
     await page.locator('#sections button').nth(3).click();
     const ranks=page.locator('.ranked-enchant-option');
     const icons=page.locator('.ranked-enchant-icon');
     expect(await ranks.count()).toBeGreaterThan(15);
     expect(await icons.count()).toBe(await ranks.count());
     const spend=page.locator('.spend-list li');
     expect(await spend.count()).toBeGreaterThan(4);
     expect(await page.locator('.spend-item-head img').count()).toBe(await spend.count());
     const full=page.locator('.full-consumable-row');
     expect(await full.count()).toBeGreaterThan(5);
     expect(await page.locator('.full-consumable-row img').count()).toBe(await full.count());
     const bad=await page.locator('.ranked-enchant-icon, .spend-item-head img, .full-consumable-row img').evaluateAll(els=>els.filter(e=>!e.getAttribute('src')||e.getAttribute('src').includes('questionmark')).map(e=>e.outerHTML));
     expect(bad).toEqual([]);
   }
 }
 expect(errors).toEqual([]);
});
