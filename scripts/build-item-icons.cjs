/* Builds an item-specific icon manifest from the Forever client cache.
   Exact names only. Never assign a generic slot icon to an unresolved item. */
const fs=require('node:fs');
const path=require('node:path');
const BASE='https://raw.githubusercontent.com/Napalmsteak/WoW-Classic-Item-Caches/main/';
const ROOT=path.join(__dirname,'..');
async function source(file){
  const response=await fetch(BASE+encodeURIComponent(file),{signal:AbortSignal.timeout(120000),headers:{'User-Agent':'wow-companion-icon-audit/1.0'}});
  if(!response.ok)throw new Error('Source '+file+' responded '+response.status);
  return await response.json();
}
async function main(){
  const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
  const block=html.match(/<script id="gear-data" type="application\/json">([\s\S]*?)<\/script>/);
  if(!block)throw Error('gear-data not found');
  const gear=JSON.parse(block[1]);
  const names=[...new Set(Object.values(gear).flatMap(slots=>Object.values(slots).flatMap(rows=>rows.map(x=>x[0]))))];
  const [forever,classic]=await Promise.all([source('Forever Cache.json'),source('Classic Era Cache.json')]);
  const normalize=n=>n.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").trim();
  const byName=new Map();
  const insert=(rows,source)=>{
    for(const row of rows){
      if(!row.name||!row.iconName||!/^[-a-z0-9_]+$/i.test(row.iconName))continue;
      const n=normalize(row.name);
      if(!byName.has(n))byName.set(n,{icon:row.iconName.toLowerCase(),id:row.itemId,source,rarity:Number(row.tooltipHtml?.match(/<b\s+class=["']q([0-9])["']/i)?.[1]??-1)});
    }
  };
  insert(forever,'Forever');
  insert(classic,'Classic Era');
  const icons={},missing=[],rarityDisagreements=[];
  let matchedForever=0,matchedClassic=0;
  for(const name of names){
    const found=byName.get(normalize(name));
    if(!found){missing.push(name);continue}
    icons[name]=found;
    if(found.source==='Forever')matchedForever++;else matchedClassic++;
    for(const [mode,slots] of Object.entries(gear))for(const [slot,rows] of Object.entries(slots)){
      const entry=rows.find(x=>x[0]===name);
      if(!entry)continue;
      const expected=({2:'g',3:'r',4:'e',5:'l'})[found.rarity];
      if(expected && entry[1]!=='x' && expected!==entry[1])rarityDisagreements.push({name,mode,slot,current:entry[1],sourceRarity:expected,source:found.source});
    }
  }
  const manifest={version:1,source:'WoW Classic Item Caches, Forever first, exact-name matching',generatedAt:new Date().toISOString(),stats:{uniqueItems:names.length,matchedForever,matchedClassic,unresolved:missing.length},icons,unresolved:missing};
  fs.writeFileSync(path.join(ROOT,'item-icons.json'),JSON.stringify(manifest,null,2)+'\n');
  const unknownRarity=Object.values(gear).flatMap(slots=>Object.values(slots).flatMap(rows=>rows)).filter(row=>row[1]==='x').length;
  const report={...manifest.stats,gearOccurrences:Object.values(gear).flatMap(slots=>Object.values(slots).flatMap(rows=>rows)).length,unknownRarity,unresolved:missing,rarityDisagreements};
  fs.writeFileSync(path.join(ROOT,'icon-audit.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
  if(!icons['Fury Visor'])throw Error('Fury Visor icon missing in source');
  if(names.length!==Object.keys(icons).length+missing.length)throw Error('Inventory count mismatch');
}
main().catch(e=>{console.error(e);process.exitCode=1});
