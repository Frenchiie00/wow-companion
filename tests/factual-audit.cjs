const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const block=html.match(/<script id="gear-data" type="application\/json">([\s\S]*?)<\/script>/);
assert(block,'gear JSON script should exist');
const data=JSON.parse(block[1]);
const all=Object.values(data).flatMap(slots=>Object.values(slots).flatMap(rows=>rows));
assert(all.length===515,'Every one of 103 equipment slots must have five candidates');
for(const [mode,slots] of Object.entries(data))for(const [slot,rows] of Object.entries(slots)){
 assert(rows.length===5,'Exactly five candidates required: '+mode+' '+slot);
 assert(new Set(rows.map(r=>r[0])).size===5,'Duplicate item in slot '+mode+' '+slot);
}
for(const row of all){
 assert(row.length===3,'No unverified per-item DPS percentage in published data: '+row[0]);
 assert(['e','r','g','x','l'].includes(row[1]),'Invalid rarity code for '+row[0]);
 assert(row[2]&&row[2].length>0,'Item source annotation missing');
}
const quality={
 'Breastplate of Bloodthirst':'e',
 'Warbear Woolies':'r',
 "Dryad's Wrist Bindings":'e',
 'Berserker Bracers':'e',
 'Fel Cape':'e'
};
for(const [name,rarity]of Object.entries(quality)){
 const rows=all.filter(r=>r[0]===name);
 assert(rows.length>0,'Item missing: '+name);
 assert(rows.every(r=>r[1]===rarity),'Incorrect rarity: '+name);
}
for(const name of ['Thaloruun, Crown of the Wild King','Tempestwing Circlet','Gorget of Remorse','Crown of the Hollow Queen']){
 const rows=all.filter(r=>r[0]===name);
 assert(rows.every(r=>/unconfirmed|not independently confirmed/i.test(r[2])),'Unsupported exact drop claim: '+name);
}
for(const [mode,slots] of Object.entries(data))for(const [slot,rows] of Object.entries(slots)){
 if(mode.endsWith('/pre'))assert(rows.every(r=>r[0]&&r[2]),'Pre-raid source absent for '+mode+' '+slot);
 if(mode.endsWith('/raid'))assert(rows.every(r=>r[0]&&r[2]),'Raid source absent for '+mode+' '+slot);
}
const allUnverified=all.filter(r=>r[1]==='x');
assert(allUnverified.every(r=>/unverified|unconfirmed|pending|check|cross-mode|mobalytics|swing timer/i.test(r[2])), 'Unconfirmed rarity is presented without a source caveat');
assert(!html.includes('Reported −'),'Unsupported DPS display should not return');
assert(html.includes('a two-handed staff cannot be equipped together with an off-hand'),'Mage weapon incompatibility warning missing');
assert(!/mythicsim/i.test(html),'Disallowed MythicSim source in website');
assert(html.includes('https://wowsims.com/forever/'),'WoWSims Forever source missing');
assert(html.includes('Top 5 · '),'Top five heading missing');
assert(html.includes('All slots show exactly five named equipment candidates'),'New Top 5 guide disclosure missing');
assert(html.includes('Cross-mode fallback: PvP rank not independently verified'),'PvP unranked fallback disclosure missing');
assert(html.includes('Warcraft Logs Forever'),'Warcraft Logs source missing');
assert(html.includes('wowheadLookup'),'Optional Wowhead references missing');
assert(html.includes('WoW Forever custom items, stats, talents and drop sources can differ'),'Wowhead discrepancy warning missing');
assert(html.includes('Art pending'),'Unknown icon must not be represented as verified');
assert(html.includes('"rotation":"ability_dualwield"'),'Icon regression');
const icons=JSON.parse(fs.readFileSync('item-icons.json','utf8'));
const directPrefix='const direct=';
const directStart=html.indexOf(directPrefix)+directPrefix.length;
const directEnd=html.indexOf(';const lookup=',directStart);
assert(directStart>=directPrefix.length && directEnd>directStart,'Direct Forever item URL mapping missing');
const direct=JSON.parse(html.slice(directStart,directEnd));
const uniqueNames=[...new Set(all.map(row=>row[0]))];
const missingDirect=uniqueNames.filter(name=>!direct[name]&&!icons.icons[name]?.id);
assert(missingDirect.length===0,'Item lacks a direct Forever-specific page or known client ID: '+missingDirect.join(', '));
assert(uniqueNames.length===310,'Unexpected missing or added item names; verify source mappings and icons');
assert(icons.icons['Fury Visor']?.icon,'Fury Visor exact icon required');
const unresolved=icons.unresolved?.length||0;
const short=Object.values(data).flatMap(slots=>Object.values(slots)).filter(rows=>rows.length<5).length;
console.log('Data audit passed:',all.length,'gear entries;',uniqueNames.length,'unique; 0 missing direct item IDs;',unresolved,'exact icons unresolved;',short,'slots below five;',allUnverified.length,'rows with explicitly unconfirmed rarity.');
