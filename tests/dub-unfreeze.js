// 25 Dec 2026: a .dub file brings its frozen layers back WITH their patterns: freeze a synth part, a beat (edited kit) and a beat on an own kit, SAVE FILE, open it in a clean browser, UNFREEZE each.
// node tests/dub-unfreeze.js "$PWD/index.html"  -> OK / FAIL
const {chromium,webkit}=require('playwright'), SZ={desk:[1728,1000,'?phone=0',chromium],ipad:[1180,820,'?phone=0',chromium],phone:[390,844,'?phone=1',chromium],safari:[1728,1000,'?phone=0',webkit]};
(async()=>{ const bad=[];
 await Promise.all(Object.keys(SZ).map(async k=>{ const [width,height,q,eng]=SZ[k], url='file://'+process.argv[2]+q; let b; try{
  b=await eng.launch(eng===chromium?{args:['--autoplay-policy=no-user-gesture-required']}:{});
  const open=async()=>{ const p=await (await b.newContext({viewport:{width,height},acceptDownloads:true})).newPage(); p.on('pageerror',e=>{ if(!/ResizeObserver loop/.test(e.message))bad.push(k+' ERROR '+e.message); }); p.on('dialog',d=>d.accept()); await p.goto(url); await p.waitForTimeout(1500); await arm(p); return p; };
  const arm=async p=>{ await p.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.click(); window.W=ms=>new Promise(r=>setTimeout(r,ms)); window.pat=()=>JSON.stringify([seq.steps.slice(0,seq.len),seq.len,seq.rate]); window.now=()=>({pat:pat(),kit:drumVoice||drumPatchName||null,drum:curTab()==='drum',fc:P.fc,tune:drumVoice?JSON.stringify(kitPads(drumVoice)):''}); }); await p.waitForTimeout(400); };
  const p=await open(), want=await p.evaluate(async()=>{ const w=[];
    demoLoad('Demo 01',true); await W(600); setters.fc(777); w.push(now()); await freezePattern();
    demoLoad('909 beat · 909 kit',true); await W(600); kitEditPads('909 Kit')[0].mute=true; w.push(now()); await freezePattern();
    userKits['MyKit']=dvClone(kitPads('808 Kit')); DRUM_KITS['MyKit']=userKits['MyKit'].map(x=>x.drum); dvJput(KIT_USER_KEY,userKits); drumSel.value='MyKit'; drumSet('MyKit'); w.push(now()); await freezePattern();
    return {w,tags:lp.layers.map(l=>l.tag+(l.frz?'*':''))}; });
  if(want.tags.length!==3||!want.tags.every(t=>/\*$/.test(t)))bad.push(k+' setup '+want.tags);
  const [dl]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>document.getElementById('userExp').click())]), body=require('fs').readFileSync(await dl.path());
  const r=await open(); await r.setInputFiles('#userFile',{name:'song.dub',mimeType:'',buffer:body}); await r.waitForTimeout(3500); await arm(r);
  const got=await r.evaluate(async()=>{ for(let i=0;i<80&&!lp.layers.length;i++)await W(100); const g=[]; for(const i of [0,1,2]){ lpAction(i,'unf'); await W(400); g.push(now()); await freezePattern(); await W(200); }
    const n=lp.layers.length; delete DRUM_KITS['MyKit']; lpAction(2,'unf'); await W(400); return {g,n,gone:now()}; });
  if(got.gone.kit!=='909 Kit'||!got.gone.drum||got.gone.pat!==want.w[2].pat)bad.push(k+' kit deleted since: '+JSON.stringify(got.gone).slice(0,200));
  if(got.n!==3)bad.push(k+' layers after refreeze '+got.n);
  want.w.forEach((w,i)=>Object.keys(w).forEach(f=>{ const g=got.g[i][f], same=f==='fc'?Math.abs(g-w[f])<1:g===w[f]; if(!same)bad.push(k+' layer '+(i+1)+' '+f+': '+String(g).slice(0,140)+' want '+String(w[f]).slice(0,140)); }));
 }catch(e){ bad.push(k+' '+e.message.slice(0,300)); } if(b)await b.close(); }));
 console.log(bad.join('\n')); console.log(bad.length?'FAIL '+bad.length:'OK'); process.exit(bad.length?1:0); })();
