// 16 Nov 2026: loop WAV / STEMS WET / DRY + KEEP DRY (opt-in, off by default: no dry copy, no extra memory). With KEEP DRY on, a 2-bar loop layer of one short chord with heavy delay + reverb: DRY export (dry copy recorded with the layer) is silent
// away from the chord, WET rings; a layer without a dry copy (as recorded before 16 Nov) exports wet quietly; after a tempo change the dry export is stretched
// to the new length; IndexedDB save / restore keeps the dry copy, and an old-style record (no DL / DR) still loads.
// node tests/loop-wetdry.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage({viewport:{width:1440,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1500);
 await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click(); try{ indexedDB.deleteDatabase('dubChords106.loopDB'); }catch(e){} }); await p.waitForTimeout(600);
 const r=await p.evaluate(async()=>{
   const sleep=ms=>new Promise(r=>setTimeout(r,ms)), out={};
   ensureAudio(); if(ctx.state==='suspended')await ctx.resume();
   applyParams({aA:.002,aD:.1,aS:0,aR:.05,fA:.002,fD:.1,fS:.3,fR:.05,dMode:'Stereo',dMix:.8,dFb:.6,div:'1/8',rMix:.8,rSize:3,chMode:'II',chMix:.8});
   const steps=Array.from({length:32},()=>({s:0,d:0})); steps[0]={s:2,d:0};
   seqApply({steps,len:32,rate:'1/16',gate:.1,swing:50,oct:0}); P.bpm=150; clickOn=false;
   const rec2=async()=>{ document.getElementById('seqPlay').click(); await sleep(300);
     lp.want=2; await lpStart('first'); for(let i=0;i<120&&!lp.playing;i++)await sleep(100);
     document.getElementById('seqPlay').click(); await sleep(200); };
   // KEEP DRY is off by default: a layer is recorded wet only (no extra memory), DRY download gives the wet file
   const kb=document.getElementById('loopKeep'); out.keepDefaultOff=!lpKeepDry&&kb.getAttribute('aria-pressed')==='false';
   await rec2(); out.offPlaying=lp.playing; out.offNoDry=lp.layers.length===1&&!lp.layers[0].dobuf;
   lpPersist(); await sleep(900);
   { const dbh=await lpDb(); out.offDbNoDry=await new Promise(ok=>{ const q=dbh.transaction('kv').objectStore('kv').get('loop'); q.onsuccess=()=>ok(!!q.result&&q.result.layers.every(d=>!('DL' in d))); q.onerror=()=>ok(false); }); dbh.close(); }
   { const n0=[]; const s0=window.lpSave; window.lpSave=(b,name)=>n0.push(name); fxDrySet(true); await loopWav.onclick(); fxDrySet(false); window.lpSave=s0; out.offDryName=n0[0]; }
   lpClear(); await sleep(200);
   // KEEP DRY on (remembered per browser): new layers keep a dry copy
   kb.click(); out.keepOn=lpKeepDry&&kb.getAttribute('aria-pressed')==='true'; try{ out.keepSaved=localStorage.getItem('dubChords106.loopKeepDry')==='1'; }catch(e){}
   await rec2();
   out.playing=lp.playing; out.layers=lp.layers.length; out.hasDry=!!(lp.layers[0]&&lp.layers[0].dobuf); if(!out.hasDry)return out;
   const sr=ctx.sampleRate, dec=async blob=>{ const v=new DataView(await blob.arrayBuffer()), n=(v.byteLength-44)/6, L=new Float32Array(n); for(let i=0;i<n;i++){ const o=44+i*6; let q=v.getUint8(o)|v.getUint8(o+1)<<8|v.getUint8(o+2)<<16; if(q&0x800000)q-=0x1000000; L[i]=q/8388607; } return L; };
   const db=v=>+(20*Math.log10(v+1e-12)).toFixed(1);
   const measure=(wet,dry)=>{ const N=dry.length; let pk=0; for(let i=0;i<N;i++)if(Math.abs(dry[i])>Math.abs(dry[pk]))pk=i;
     const rmsW=(a,s,len)=>{ let x=0; for(let k=0;k<len;k++){ const v=a[((s+k)%N+N)%N]; x+=v*v; } return Math.sqrt(x/len); };
     const g=Math.round(.5*sr), t=Math.round(N-1.0*sr); return {N,wetTailDb:db(rmsW(wet,pk+g,t)),dryTailDb:db(rmsW(dry,pk+g,t)),dryHeadDb:db(rmsW(dry,pk-Math.round(.1*sr),Math.round(.2*sr)))}; };
   // downloads go through lpSave: catch the names
   const names=[]; const save0=window.lpSave; window.lpSave=(blob,name)=>{ names.push(name); window.__last=blob; };
   fxDrySet(false); await loopWav.onclick(); const wet=await dec(window.__last);
   document.getElementById('loopFx').click(); out.btn=[document.getElementById('loopFx').textContent,document.getElementById('recFx').textContent];
   await loopWav.onclick(); const dry=await dec(window.__last);
   out.a=measure(wet,dry); out.wantN=Math.round(2*4*60/150*sr);
   // a layer without a dry copy exports wet, no message
   const keep=lp.layers[0].dobuf; lp.layers[0].dobuf=null; const say0=loopStatus.textContent;
   await loopWav.onclick(); const fallback=await dec(window.__last); let same=fallback.length===wet.length; for(let i=0;same&&i<wet.length;i++)if(fallback[i]!==wet[i])same=false;
   out.oldLayerWet=same; out.oldLayerName=names[names.length-1]; out.noMessage=loopStatus.textContent===say0; lp.layers[0].dobuf=keep;
   // STEMS dry
   await loopStems.onclick(); out.stemsName=names[names.length-1];
   // tempo change: the wet layers are re-stretched; DRY export follows at the new length
   P.bpm=120; for(let i=0;i<80&&!(lp.layers[0].pbpm===120&&!lp.busy);i++){ await lpFollow(true); await sleep(100); }
   out.stretched=lp.layers[0].pbpm===120;
   fxDrySet(false); await loopWav.onclick(); const wet2=await dec(window.__last); fxDrySet(true); await loopWav.onclick(); const dry2=await dec(window.__last);
   out.b=measure(wet2,dry2); out.wantN2=Math.round(2*4*60/120*sr); out.cached=!!lp.layers[0].dcache;
   // IndexedDB: save, drop from memory, restore
   lpPersist(); await sleep(900);
   const ls=lp.layers.slice(); lp.layers.forEach(l=>lpDropLayer(l)); lp.layers=[]; lp.playing=false; await lpRestore(); await sleep(300);
   out.restoredDry=!!(lp.layers[0]&&lp.layers[0].dobuf)&&lp.layers[0].dobuf.length===ls[0].dobuf.length;
   let eq=true; const x=lp.layers[0].dobuf.getChannelData(0), y=ls[0].dobuf.getChannelData(0); for(let i=0;eq&&i<x.length;i+=97)if(x[i]!==y[i])eq=false; out.restoredDrySame=eq;
   // an old-style record (no DL / DR) loads, no dry copy, exports wet
   const dbh=await lpDb(); await new Promise(ok=>{ const tx=dbh.transaction('kv','readwrite'), st=tx.objectStore('kv'), q=st.get('loop'); q.onsuccess=()=>{ const o=q.result; o.layers.forEach(d=>{ delete d.DL; delete d.DR; }); st.put(o,'loop'); }; tx.oncomplete=ok; }); dbh.close();
   lp.layers.forEach(l=>lpDropLayer(l)); lp.layers=[]; lp.playing=false; await lpRestore(); await sleep(300);
   out.oldRecordLoads=lp.layers.length===1&&!lp.layers[0].dobuf; await loopWav.onclick(); out.oldRecordName=names[names.length-1];
   window.lpSave=save0; out.names=names;
   return out;
 });
 const bad=[], ok=(n,c)=>{ if(!c)bad.push(n); };
 ok('keepDefaultOff',r.keepDefaultOff); ok('offRecords',r.offPlaying); ok('offNoDryCopy',r.offNoDry); ok('offDbNoDry',r.offDbNoDry); ok('offDryDownloadIsWet',/bars\.wav$/.test(r.offDryName||''));
 ok('keepOn',r.keepOn&&r.keepSaved);
 ok('looping',r.playing&&r.layers===1); ok('layerHasDry',r.hasDry);
 if(r.a){ ok('lengthA',r.a.N===r.wantN); ok('dryChord',r.a.dryHeadDb>-35); ok('dryTailSilent',r.a.dryTailDb<-70); ok('wetTailRings',r.a.wetTailDb>-45);
   ok('buttonsInStep',r.btn[0]==='DRY'&&r.btn[1]==='DRY'); ok('oldLayerWet',r.oldLayerWet&&!/-dry/.test(r.oldLayerName)); ok('noMessage',r.noMessage);
   ok('stemsDryName',/-dry-stems\.zip$/.test(r.stemsName)); ok('stretched',r.stretched); ok('lengthB',r.b.N===r.wantN2); ok('dryTailSilentAfterTempo',r.b.dryTailDb<-60); ok('wetRingsAfterTempo',r.b.wetTailDb>-45); ok('dryCached',r.cached);
   ok('restoreKeepsDry',r.restoredDry&&r.restoredDrySame); ok('oldRecordLoads',r.oldRecordLoads&&/bars\.wav$/.test(r.oldRecordName)); }
 ok('noErrors',!errs.length);
 console.log(JSON.stringify(r,null,1)); console.log('errors',errs); console.log(bad.length?'FAIL '+bad.join(', '):'OK'); await b.close();
})();
