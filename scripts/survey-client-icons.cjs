
const zlib=require('node:zlib');
(async()=>{
 const u='https://api.github.com/repos/foreverfraddons/forever-db/releases/tags/latest';
 const resp=await fetch(u,{headers:{'User-Agent':'wow-companion-data-check','Accept':'application/vnd.github+json'},signal:AbortSignal.timeout(25000)});
 console.log('release HTTP',resp.status);
 if(!resp.ok)throw Error((await resp.text()).slice(0,300));
 const release=await resp.json();
 console.log('assets:',JSON.stringify(release.assets?.map(x=>({name:x.name,size:x.size,url:x.browser_download_url}))));
 const asset=release.assets?.find(x=>/^forever\.json\.gz$/i.test(x.name))||release.assets?.find(x=>/json\.gz$/i.test(x.name));
 if(!asset)return;
 const rr=await fetch(asset.browser_download_url,{headers:{'User-Agent':'wow-companion-data-check'},signal:AbortSignal.timeout(80000)});
 console.log('asset HTTP',rr.status);if(!rr.ok)return;
 const buf=Buffer.from(await rr.arrayBuffer());
 console.log('compressed bytes',buf.length);
 const d=JSON.parse(zlib.gunzipSync(buf).toString('utf8'));
 console.log('top keys',Object.keys(d).slice(0,80));
 console.log('item count',Object.keys(d.item||{}).length);
 const sample=Object.entries(d.item||{}).find(([id,x])=>id==='278229')||Object.entries(d.item||{}).find(([id,x])=>id==='278488');
 console.log('sample item',JSON.stringify(sample).slice(0,1200));
})().catch(e=>{console.error(e);process.exitCode=1});
