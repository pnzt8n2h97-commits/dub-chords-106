// 19 Nov 2026: loop mixer EQ per layer (19 Nov night: each strip also has DELAY + REVERB send knobs, so 5 knobs) (LOW shelf 100 Hz / MID bell 900 Hz / HIGH shelf 5 kHz, +-12 dB). Checks: EQ button opens three sliders, the live
// filters follow, the WAV mix is changed by the EQ (HIGH -12 takes the top off, LOW +12 adds bottom), the mixed loop has no jump at the seam,
// FLAT resets, IndexedDB save/restore keeps the EQ and an old record without EQ still loads. Screenshots: computer + phone.
// node tests/loop-eq.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const errs=[];
 const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2}); p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1500);
 await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click(); try{ indexedDB.deleteDatabase('dubChords106.loopDB'); }catch(e){} }); await p.waitForTimeout(600);
 const r=await p.evaluate(async()=>{
   const sleep=ms=>new Promise(r=>setTimeout(r,ms)), out={};
   ensureAudio(); if(ctx.state==='suspended')await ctx.resume();
   const steps=Array.from({length:32},()=>({s:0,d:0})); for(let i=0;i<32;i+=4)steps[i]={s:2,d:0};
   seqApply({steps,len:32,rate:'1/16',gate:.5,swing:50,oct:0}); P.bpm=150; clickOn=false;
   document.getElementById('seqPlay').click(); await sleep(300);
   lp.want=2; await lpStart('first'); for(let i=0;i<120&&!lp.playing;i++)await sleep(100);
   document.getElementById('seqPlay').click(); await sleep(200);
   out.layers=lp.layers.length; if(!out.layers)return out;
   const l=lp.layers[0]; out.defEq=JSON.stringify(l.eq); out.liveNodes=!!l.eqN&&l.eqN.length===3;
   const strip=()=>loopMix.querySelector('.lmix'); const kn=()=>{ const k=[...strip().querySelectorAll('.lk .rk')]; return {hi:k[0],mid:k[1],lo:k[2],n:k.length}; };
   out.eqBtn=true; out.sliders=kn().n; out.knobNames=[...strip().querySelectorAll('.lk span')].map(x=>x.textContent).join(','); out.vertical=!!strip().querySelector('.vs input')&&getComputedStyle(strip()).flexDirection==='column';
   const dec=async blob=>{ const v=new DataView(await blob.arrayBuffer()), n=(v.byteLength-44)/6, L=new Float32Array(n); for(let i=0;i<n;i++){ const o=44+i*6; let q=v.getUint8(o)|v.getUint8(o+1)<<8|v.getUint8(o+2)<<16; if(q&0x800000)q-=0x1000000; L[i]=q/8388607; } return L; };
   const save0=window.lpSave; window.lpSave=(blob)=>{ window.__last=blob; };
   // high ratio: energy of first difference / energy (rough brightness); low: energy of a 1-pole lowpass at ~150 Hz / energy
   const tone=a=>{ let e=0,d=0,lo=0,y=0; const k=1-Math.exp(-2*Math.PI*150/ctx.sampleRate); for(let i=0;i<a.length;i++){ e+=a[i]*a[i]; if(i)d+=(a[i]-a[i-1])**2; y+=k*(a[i]-y); lo+=y*y; } return {hi:d/e,lo:lo/e}; };
   const seam=a=>{ const N=a.length; let mx=0; for(let i=1;i<N;i++)mx=Math.max(mx,Math.abs(a[i]-a[i-1])); return {jump:Math.abs(a[0]-a[N-1]),maxStep:mx}; };
   await loopWav.onclick(); const flat=await dec(window.__last); out.flat=tone(flat);
   kn().hi._set(-12); out.liveHi=+l.eqN[2].gain.value.toFixed(2);
   await loopWav.onclick(); const dark=await dec(window.__last); out.dark=tone(dark); out.darkSeam=seam(dark); out.lenSame=dark.length===flat.length;
   out.eqsetLit=strip().querySelector('.lk em.set').textContent==='-12';
   kn().hi._set(0); kn().lo._set(12); out.liveLo=+l.eqN[0].gain.value.toFixed(2);
   await loopWav.onclick(); const boom=await dec(window.__last); out.boom=tone(boom); out.boomSeam=seam(boom);
   // dblclick resets one band
   kn().lo.dispatchEvent(new Event('dblclick')); out.dblReset=l.eq[0]===0&&l.eqN[0].gain.value===0;
   // set some EQ, save, drop, restore
   kn().mid._set(-6); kn().hi._set(3.5);
   lpPersist(); await sleep(900);
   lp.layers.forEach(x=>lpDropLayer(x)); lp.layers=[]; lp.playing=false; await lpRestore(); await sleep(300);
   out.restoredEq=JSON.stringify(lp.layers[0]&&lp.layers[0].eq);
   loopPlay.click(); await sleep(300); out.restoredLive=lp.layers[0].eqN.map(n=>+n.gain.value.toFixed(2)).join(',');
   const s3=strip(); out.eqLitAfterRestore=s3.querySelectorAll('.lk em.set').length===2;
   // all EQ back to 0 (4 Dec: no FLAT button any more)
   lpMixUI(); out.noFlat=![...strip().querySelectorAll('button')].some(x=>x.textContent==='FLAT'); [...strip().querySelectorAll('.leq .rk')].forEach(k=>k._set(0)); out.flatBtn=JSON.stringify(lp.layers[0].eq)+' '+lp.layers[0].eqN.map(n=>n.gain.value).join(',');
   // old record without eq loads flat
   lpPersist(); await sleep(900);
   const dbh=await lpDb(); await new Promise(ok=>{ const tx=dbh.transaction('kv','readwrite'), st=tx.objectStore('kv'), q=st.get('loop'); q.onsuccess=()=>{ const o=q.result; o.layers.forEach(d=>delete d.eq); st.put(o,'loop'); }; tx.oncomplete=ok; }); dbh.close();
   lp.layers.forEach(x=>lpDropLayer(x)); lp.layers=[]; lp.playing=false; await lpRestore(); await sleep(300);
   out.oldLoads=lp.layers.length===1&&JSON.stringify(lp.layers[0].eq)==='[0,0,0]';
   // open EQ for screenshots: 2 layers look
   lp.layers[0].eq=[3,-4,-12]; if(lp.playing)loopPlay.click(); const oc=new OfflineAudioContext(2,1,48000); [[0,0,0],[-6,4,2],[0,0,0]].forEach((e,i)=>{ const bf=oc.createBuffer(2,48000,48000); lp.layers.push({buf:bf,obuf:bf,obpm:150,pbpm:150,src:null,gain:null,vol:[.8,1.1,.6][i],mute:i===2,eq:e,dobuf:null}); }); lpMixUI(); window.lpSave=save0; const d=fold.D.find(x=>x.id==='record'); if(d&&!d.open)foldTap(d); recModeSet('loop');
   return out;
 });
 console.log(JSON.stringify(r,null,1));
 await p.evaluate(()=>document.getElementById('loopMix').scrollIntoView({block:'center'})); await p.waitForTimeout(300);
 await p.screenshot({path:__dirname+'/loop-eq-computer.png'}); { const bb=await p.evaluate(()=>{ const r=document.getElementById('recBarBox').getBoundingClientRect(), m=document.getElementById('loopMix').getBoundingClientRect(); return {x:m.x,y:r.y,w:m.width,h:m.bottom-r.y}; }); const z=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2}); await z.close(); await p.screenshot({path:__dirname+'/loop-eq-computer-zoom.png',clip:{x:bb.x,y:bb.y,width:Math.min(bb.w,520),height:bb.h}}); }
 const ok=r.layers===1&&r.defEq==='[0,0,0]'&&r.liveNodes&&r.sliders===6&&r.knobNames==='HIGH,MID,LOW,FILTER,DELAY,REVERB'&&r.vertical&&r.liveHi===-12&&r.dark.hi<r.flat.hi*0.8&&r.lenSame&&r.eqsetLit&&r.liveLo===12&&r.boom.lo>r.flat.lo*1.3
   &&r.darkSeam.jump<=r.darkSeam.maxStep&&r.boomSeam.jump<=r.boomSeam.maxStep&&r.dblReset&&r.restoredEq==='[0,-6,3.5]'&&r.restoredLive==='0,-6,3.5'&&r.eqLitAfterRestore&&r.flatBtn==='[0,0,0] 0,0,0'&&r.noFlat&&r.oldLoads&&!errs.length;
 // phone
 const ph=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}); ph.on('pageerror',e=>errs.push(e.message));
 await ph.goto('file://'+process.argv[2]); await ph.waitForTimeout(1500);
 await ph.evaluate(async()=>{const s=document.getElementById('start'); if(s)s.click(); await new Promise(r=>setTimeout(r,500)); ensureAudio();
   const oc=new OfflineAudioContext(2,1,48000), mk=()=>{ const bf=oc.createBuffer(2,48000*3,48000); return bf; };
   lp.bars=2; lp.bpm0=160; lp.period=3; [0,1,2,3].forEach(i=>lp.layers.push({buf:mk(),obuf:mk(),obpm:160,pbpm:160,src:null,gain:null,vol:1,mute:false,eq:[[2,-3,-8],[0,0,0],[-6,4,2],[0,0,0]][i],mute:i===3,dobuf:null}));
   const d=fold.D.find(x=>x.id==='record'); if(d&&!d.open)foldTap(d); recModeSet('loop'); lpUI(); document.getElementById('loopMix').scrollIntoView({block:'center'}); });
 await ph.waitForTimeout(400); await ph.screenshot({path:__dirname+'/loop-eq-phone.png'});
 const hscroll=await ph.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1); console.log('phone hscroll',hscroll);
 console.log('errors',errs); console.log(ok&&!hscroll?'PASS':'FAIL'); await b.close(); process.exit(ok&&!hscroll?0:1);
})();
