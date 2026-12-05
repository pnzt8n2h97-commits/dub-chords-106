// 4 Dec 2026: the app page must offer the same demos / patterns as the web page, and each must load.
// node tests/app-demos.js "$PWD/index.html" <plugin>/UI/index.html
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch(), res=[], errs=[];
 for(const f of process.argv.slice(2,4)){ const p=await b.newPage(); p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{ if(location.pathname.includes('/UI/'))window.__JUCE__={initialisationData:{},backend:{addEventListener(){},removeEventListener(){},emitEvent(){}}}; });
  await p.goto('file://'+f); await p.waitForTimeout(2000);
  res.push(await p.evaluate(()=>{ const menu=[...document.getElementById('demoSel').options].map(o=>o.textContent), bad=[];
   for(const n of menu){ try{ demoLoad(n,true); }catch(e){ bad.push(n+': '+e.message); } }
   return {menu,all:Object.keys(DEMOS).sort(),bad}; })); await p.close(); }
 const [w,a]=res, miss=w.all.filter(n=>!a.all.includes(n));
 console.log('demos web',w.all.length,'app',a.all.length,'missing',miss,'menu',w.menu.length,a.menu.length,'bad',a.bad,'errors',errs);
 const ok=!miss.length&&w.menu.join('|')===a.menu.join('|')&&!a.bad.length&&!errs.length; console.log(ok?'PASS':'FAIL'); await b.close(); process.exit(ok?0:1); })();
