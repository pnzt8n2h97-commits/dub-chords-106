// 21 Nov 2026: per-layer DJ FILTER knob in the loop mixer + the level meters hearing the looper.
// One layer = 60 Hz + 8 kHz sines. WAV mix (lpMix): FILTER 0 keeps both; -100 (low-pass) keeps the 60 Hz and kills the 8 kHz; +100 (high-pass) the other way round.
// Live: the meter tap (meterTap) hears the playing loop; nodes.analyser (what the recorder hears) does NOT, so layers never record themselves.
// Strip meter (after the fader) moves and its clip lamp lights only when the layer is pushed over 0 dB; lamps on FILTER / DELAY / REVERB light when turned.
// Looper goes through the final limiter: a layer pushed to x4 (way over 0 dB) still comes out at <= 1.0.
// The knob is on the strip and the save record keeps it.   node tests/loop-filter.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]); await p.waitForTimeout(1500);
 const r=await p.evaluate(async()=>{ const s=document.getElementById('start'); if(s)s.click(); await new Promise(r=>setTimeout(r,400)); ensureAudio(); P.bpm=90;
   const sr=48000, per=4*4*60/90, N=Math.round(per*sr), bf=ctx.createBuffer(2,N,sr); for(let c=0;c<2;c++){ const d=bf.getChannelData(c); for(let i=0;i<N;i++)d[i]=.3*Math.sin(2*Math.PI*60*i/sr)+.3*Math.sin(2*Math.PI*8000*i/sr); }
   lp.bars=4; lp.bpm0=90; lp.period=per; lp.layers.push({buf:bf,obuf:bf,obpm:90,pbpm:90,src:null,gain:null,vol:1,mute:false,solo:false,eq:[0,0,0],fx:[0,0],dobuf:null});
   const l=lp.layers[0]; let mix; const enc=encodeWav24; encodeWav24=(L,R,s)=>{ mix=L; return enc(L,R,s); };
   const amp=f=>{ let re=0,im=0; const a=sr, n=sr; for(let i=a;i<a+n;i++){ const w=2*Math.PI*f*i/sr; re+=mix[i]*Math.cos(w); im+=mix[i]*Math.sin(w); } return +(2*Math.hypot(re,im)/n).toFixed(4); };
   const run=async v=>{ l.flt=v; await lpMix(false); return {lo:amp(60),hi:amp(8000)}; };
   const out={}; out.off=await run(0); out.lp=await run(-100); out.hp=await run(100); out.half=await run(-50); l.flt=0;
   // live: synth silent, only the loop plays
   const rms=a=>{ const x=new Float32Array(a.fftSize); a.getFloatTimeDomainData(x); let e=0; for(const v of x)e+=v*v; return Math.sqrt(e/x.length); };
   const am=ctx.createAnalyser(); am.fftSize=2048; meterTap().connect(am); const ar=ctx.createAnalyser(); ar.fftSize=2048; nodes.analyser.connect(ar);
   lp.playing=true; lp.t0=ctx.currentTime; lpPlayLayer(l); await new Promise(r=>setTimeout(r,700));
   out.meterHearsLoop=+rms(am).toFixed(4); out.recorderHearsLoop=+rms(ar).toFixed(4);
   l.flt=-100; lpFltSet(l.fN,-100,null,true); await new Promise(r=>setTimeout(r,300)); out.liveLP=Math.round(l.fN[0].frequency.value); out.liveHP=Math.round(l.fN[1].frequency.value);
   { const d=fold.D.find(x=>x.id==='record'); if(d&&!d.open)foldTap(d); } recModeSet('loop'); lpUI(); lpMixUI(); await new Promise(r=>setTimeout(r,400)); out.stripDb=+l.vu.lvl.toFixed(1); out.clipLamp=performance.now()-l.vu.clip<1500;
   l.vol=4; lpApplyGain(l); await new Promise(r=>setTimeout(r,400)); out.clipLoud=performance.now()-l.vu.clip<1500; { const x=new Float32Array(am.fftSize); am.getFloatTimeDomainData(x); out.outPeakLoud=+Math.max(...x.map(Math.abs)).toFixed(3); } l.vol=1; lpApplyGain(l);
   l.fx=[50,0]; lpMixUI(); out.lamps=[...document.querySelectorAll('.lmix .lk.lamp')].map(x=>x.querySelector('span').textContent+(x.classList.contains('lit')?'*':'')).join(',');
   out.knobs=[...document.querySelectorAll('.lmix .lk span')].map(x=>x.textContent).join(',');
   lpPersist(); await new Promise(r=>setTimeout(r,900)); const db=await lpDb(); out.saved=await new Promise(ok=>{ const q=db.transaction('kv').objectStore('kv').get('loop'); q.onsuccess=()=>ok(q.result.layers[0].flt); });
   lp.layers.forEach(x=>lpStopLayer(x)); return out; });
 console.log(JSON.stringify(r,null,1));
 const ok=r.off.lo>.25&&r.off.hi>.25&&r.lp.lo>.2&&r.lp.hi<.01&&r.hp.hi>.2&&r.hp.lo<.01&&r.half.hi<r.off.hi&&r.half.lo>.2
   &&r.meterHearsLoop>.05&&r.recorderHearsLoop<.01&&r.stripDb>-20&&!r.clipLamp&&r.clipLoud&&r.lamps==='FILTER*,DELAY*,REVERB'&&r.outPeakLoud<=1.001&&r.outPeakLoud>.8&&r.liveLP===150&&r.liveHP===10&&r.knobs==='HIGH,MID,LOW,FILTER,DELAY,REVERB'&&r.saved===-100&&!errs.length;
 console.log('errors',errs); console.log(ok?'PASS':'FAIL'); await b.close(); process.exit(ok?0:1); })();
