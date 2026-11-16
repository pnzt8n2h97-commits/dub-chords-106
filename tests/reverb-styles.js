// Reverb style menu: every style sets Size / Damp / Pre-dly / Send / Shimmer / Lush and nothing else; Custom when the knobs match none; Off; menus in the Reverb section, the phone row, Juno + DeepMind panels.
// node tests/reverb-styles.js "$PWD/index.html"      Good result: OK
const {chromium,devices}=require('playwright'); const f='file://'+process.argv[2];
(async()=>{ const b=await chromium.launch(); let bad=0; const ok=(n,c)=>{ if(!c)bad++; console.log((c?'ok   ':'FAIL ')+n); };
for(const [name,o] of [['computer',{viewport:{width:1728,height:1117}}],['iPhone 13',devices['iPhone 13']]]){
  const p=await (await b.newContext(o)).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(f); await p.waitForTimeout(1000); await p.evaluate(()=>document.getElementById('start').click()); await p.waitForTimeout(1500);
  const r=await p.evaluate(()=>{ const out={}; out.menus=rStyleEls.length; const keep={dMix:P.dMix,dFb:P.dFb,bpm:P.bpm,div:P.div}; let all=true;
    for(const n of Object.keys(REVERB_STYLES)){ rStyleSet(n); if(rStyleMatch()!==n)all=false; }
    out.allMatch=all; rStyleSet('Cathedral'); out.cath=[P.rSize,P.rDamp,P.rMix]; P.rSize=3; rStyleSync(); out.custom=rStyleEls.every(e=>e.value==='Custom');
    rStyleSet('Shimmer pad'); out.shim=P.rShim; rStyleSet('Plate'); out.shimOff=P.rShim===0; rStyleSet('Off'); out.off=P.rMix;
    out.untouched=Object.entries(keep).every(([k,v])=>P[k]===v); return out; });
  console.log(name,JSON.stringify(r));
  ok(name+' menus (section/Juno/DeepMind'+(name==='computer'?'':' + phone row')+')',r.menus>=3); ok(name+' every style matches itself',r.allMatch); ok(name+' Cathedral values',r.cath[0]===8&&r.cath[1]===4500&&r.cath[2]===.35);
  ok(name+' Custom when moved',r.custom); ok(name+' shimmer set then cleared',r.shim===.6&&r.shimOff); ok(name+' Off',r.off===0); ok(name+' delay / tempo untouched',r.untouched); ok(name+' no errors',!errs.length); }
await b.close(); console.log(bad?'FAIL':'OK'); process.exit(bad?1:0); })();
