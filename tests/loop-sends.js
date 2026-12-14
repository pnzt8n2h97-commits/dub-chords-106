// 19 Nov 2026 night: loop mixer DELAY / REVERB sends per layer (owner picked option B; prototype on claude/loop-mixer).
// One layer = one click at 1.0 s in a 4-bar loop at 90 BPM. Checks, on the WAV mix (lpMix): sends at 0 = no echo; DELAY 100 = a repeat 0.5 s later
// (dotted 1/8 at 90) and more after it; REVERB 100 = a tail but no discrete repeat; a muted layer sends nothing (post-fader); the knobs are on the strip;
// the live send gains follow the knobs; the save record keeps the sends.   node tests/loop-sends.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]); await p.waitForTimeout(1500);
 const r=await p.evaluate(async()=>{ const s=document.getElementById('start'); if(s)s.click(); await new Promise(r=>setTimeout(r,400)); ensureAudio(); P.bpm=90;
   const sr=48000, per=4*4*60/90, N=Math.round(per*sr), bf=ctx.createBuffer(2,N,sr); for(let c=0;c<2;c++){ const d=bf.getChannelData(c); for(let i=0;i<240;i++)d[sr+i]=Math.sin(i/240*Math.PI)*.8; }
   lp.bars=4; lp.bpm0=90; lp.period=per; lp.layers.push({buf:bf,obuf:bf,obpm:90,pbpm:90,src:null,gain:null,vol:1,mute:false,solo:false,eq:[0,0,0],dobuf:null});
   const l=lp.layers[0]; let mix; const enc=encodeWav24; encodeWav24=(L,R,s)=>{ mix=L; return enc(L,R,s); };
   const at=(t,w=.06)=>{ let e=0; const a=Math.round(t*sr), n=Math.round(w*sr); for(let i=a;i<a+n;i++)e+=mix[i]*mix[i]; return Math.sqrt(e/n); };
   const run=async fx=>{ l.fx=fx; await lpMix(false); const c=at(1.0,.01); return {click:c,e1:at(1.5)/c,e2:at(2.0)/c,mid:at(1.25)/c}; };
   const out={}; out.off=await run([0,0]); out.delay=await run([100,0]); out.rev=await run([0,100]);
   l.mute=true; l.fx=[100,100]; await lpMix(false); out.mutedSilent=mix.every(v=>v===0); l.mute=false;
   lp.playing=true; lp.t0=ctx.currentTime; lpPlayLayer(l); l.fx=[40,70]; lpSendSet(l); out.live=[+l.sD.gain.value.toFixed(2),+l.sR.gain.value.toFixed(2)]; updDelay(true); await new Promise(r=>setTimeout(r,200)); out.delayT=Math.abs(lp.fx.side[0].del.delayTime.value-clamp(60/P.bpm*DIVS[P.div],.01,4.9))<.01;      // 14 Dec: the loop delay is a copy of the synth's dub delay: same time
   lpMixUI(); out.knobs=[...document.querySelectorAll('.lmix .lk span')].map(x=>x.textContent).join(',');
   lpPersist(); await new Promise(r=>setTimeout(r,900)); const db=await lpDb(); out.saved=await new Promise(ok=>{ const q=db.transaction('kv').objectStore('kv').get('loop'); q.onsuccess=()=>ok(JSON.stringify(q.result.layers[0].fx)); });
   lp.layers.forEach(x=>lpStopLayer(x)); return out; });
 console.log(JSON.stringify(r,null,1));
 const ok=r.off.e1<.01&&r.off.e2<.01&&r.delay.e1>.05&&r.delay.e2>.005&&r.delay.e1>r.delay.e2&&r.rev.mid>.005&&r.rev.mid<1&&r.rev.e2<r.rev.mid&&r.rev.click>.3&&r.mutedSilent
   &&r.live[0]===.4&&r.live[1]===.7&&r.delayT===true&&r.knobs==='HIGH,MID,LOW,FILTER,DELAY,REVERB'&&r.saved==='[40,70]'&&!errs.length;
 console.log('errors',errs); console.log(ok?'PASS':'FAIL'); await b.close(); process.exit(ok?0:1); })();
