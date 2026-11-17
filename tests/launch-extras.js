// Welcome line (first visit only), install banner (beforeinstallprompt, 25 s after the first tap, once per 14 days), screen wake lock (fake lock object).
// node tests/launch-extras.js "$PWD/index.html"   (takes ~35 s)
const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch(); const out={}; let bad=0; const ok=(k,v)=>{ out[k]=v; if(v!==true)bad++; };
const file='file://'+process.argv[2], errs=[];
// file:// is skipped by the install banner on purpose (http/https only), so serve it
const http=require('http'),fs=require('fs'),path=require('path'); const root=path.dirname(process.argv[2]);
const srv=http.createServer((q,r)=>{ const f=path.join(root,q.url.split('?')[0].replace(/^\/$/,'/index.html')); fs.readFile(f,(e,d)=>{ if(e){r.statusCode=404;r.end();return;} r.setHeader('Content-Type',f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':'application/octet-stream'); r.end(d); }); }).listen(0);
const url='http://localhost:'+srv.address().port+'/';
const c=await b.newContext({viewport:{width:1280,height:800}}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{ window.__wl={req:0,rel:0}; Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async()=>{ window.__wl.req++; return {addEventListener(){},release:async()=>{ window.__wl.rel++; }}; }}}); });
await p.goto(url+'?gate=1'); await p.waitForTimeout(1200);
ok('welcomeFirstVisit', await p.evaluate(()=>/Make music on your phone|free Juno-style chord synth/.test(document.getElementById('start').textContent)));
await p.evaluate(()=>{ const e=new Event('beforeinstallprompt'); e.prompt=()=>{ window.__prompted=1; }; dispatchEvent(e); });
await p.click('#start'); await p.waitForTimeout(500);
ok('welcomeFlagSet', await p.evaluate(()=>localStorage.getItem('dubChords106.welcomed')==='1'));
// wake lock: idle -> none; PLAY -> lock; stop -> released
await p.waitForTimeout(1800); ok('noLockWhenIdle', await p.evaluate(()=>window.__wl.req===0));
await p.evaluate(()=>document.getElementById('seqPlay').click()); await p.waitForTimeout(3500);
out.lockPlaying=await p.evaluate(()=>({...window.__wl,...window.__wakeLockState()})); ok('lockWhilePlaying', out.lockPlaying.req===1&&out.lockPlaying.locked===true);
await p.evaluate(()=>document.getElementById('seqPlay').click()); await p.waitForTimeout(3500);
out.lockStopped=await p.evaluate(()=>({...window.__wl,...window.__wakeLockState()})); ok('releasedOnStop', out.lockStopped.rel===1&&out.lockStopped.locked===false);
// install banner appears ~25 s after the tap, INSTALL calls prompt()
await p.waitForTimeout(22000);
ok('installBanner', await p.evaluate(()=>!!document.getElementById('installBar')));
await p.evaluate(()=>[...document.querySelectorAll('#installBar button')].find(x=>x.textContent==='INSTALL').click()); ok('installPrompts', await p.evaluate(()=>window.__prompted===1));
// second visit: no welcome line, and the banner does not come again within 14 days
const p2=await c.newPage(); p2.on('pageerror',e=>errs.push(e.message)); await p2.goto(url+'?gate=1'); await p2.waitForTimeout(1200);
ok('noWelcomeSecondVisit', await p2.evaluate(()=>!/Make music on your phone|free Juno-style/.test(document.getElementById('start').textContent)));
await p2.evaluate(()=>{ const e=new Event('beforeinstallprompt'); e.prompt=()=>{}; dispatchEvent(e); }); await p2.click('#start'); await p2.waitForTimeout(27000);
ok('bannerOncePer14Days', await p2.evaluate(()=>!document.getElementById('installBar')));
// shared link keeps its own start text
const c3=await b.newContext(); const p3=await c3.newPage(); await p3.goto(url+'#p=jeyJ2IjoxfQ'); await p3.waitForTimeout(1500);
ok('sharedLinkNoWelcome', await p3.evaluate(()=>!/Make music on your phone|free Juno-style/.test(document.body.innerText)));
ok('errors', errs.length===0); if(errs.length)out.errs=errs;
console.log(out); srv.close(); await b.close(); console.log(bad?'FAIL':'OK'); process.exit(bad?1:0);})();
