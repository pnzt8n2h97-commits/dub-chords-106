// 22 Nov 2026: layer tags (guessed while recording) + MOVES row (random mix moves on the bar). Fast loop: 1 bar at 240 BPM = 1 s per bar.
// Checks: tag guess from drum hits vs bass-tab notes, tags saved, MOVES row + chips enabled only when they can play, DROP cuts all but the bass
// on the next bar and brings them back, FADE DRUMS lowers only the drums, every move runs without errors and the mix ends back at 1, stop resets.
//   node tests/loop-moves.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage({viewport:{width:1280,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]); await p.waitForTimeout(1500);
 const r=await p.evaluate(async()=>{ const s=document.getElementById('start'); if(s)s.click(); await new Promise(r=>setTimeout(r,400)); ensureAudio(); await ctx.resume();
   const out={}, wait=ms=>new Promise(r=>setTimeout(r,ms));
   lp.collect=true; lpHear={}; for(let i=0;i<16;i++)lpHearNote('DRUMS'); out.g1=lpGuessTag();
   lpHear={}; tabPick('bass'); for(let i=0;i<4;i++)lpHearNote(null); for(let i=0;i<6;i++)lpHearNote('DRUMS'); out.g2=lpGuessTag(); lp.collect=false; lpHear={};
   const sr=ctx.sampleRate, per=1, N=sr*per, mk=()=>{ const bf=ctx.createBuffer(2,N,sr); for(let c=0;c<2;c++){ const d=bf.getChannelData(c); for(let i=0;i<N;i++)d[i]=Math.sin(i/20)*.1; } return bf; };
   lp.bars=1; lp.bpm0=240; lp.period=per;
   ['DRUMS','BASS','CHORDS'].forEach(t=>{ const bf=mk(); lp.layers.push({buf:bf,obuf:bf,obpm:240,pbpm:240,src:null,gain:null,vol:1,mute:false,solo:false,eq:[0,0,0],dobuf:null,tag:t}); });
   lpUI(); out.chipsStopped=[...document.querySelectorAll('#loopMoves button[data-mv]')].every(b=>b.disabled);
   loopPlay.click(); await wait(100);
   out.tags=[...document.querySelectorAll('.lmix .ltag')].map(x=>x.value).join(',');
   out.dice=!!document.querySelector('.mvdice'); out.chips=[...document.querySelectorAll('#loopMoves button')].map(b=>b.textContent+(b.disabled?'-':'')).join('|');
   const L=lp.layers, mvs=()=>L.map(l=>+l.mv.gain.value.toFixed(2)).join(',');
   await wait(300); const B=lpBar(); out.bar=+B.toFixed(3); lpMove('DROP'); const T=lpMv.end-B; while(ctx.currentTime<T+.3*B)await wait(30); out.drop=mvs(); while(ctx.currentTime<T+B+.1)await wait(30); out.dropBack=mvs();
   lpMove('FADE DRUMS'); const B2=lpBar(), T2=lpMv.end-3*B2; while(ctx.currentTime<T2+B2)await wait(30); out.fade=mvs(); out.fadeOn=document.querySelector('#loopMoves button.on')?.textContent;
   lpMoveReset(); await wait(100); out.reset=mvs();
   for(const m of LP_MOVES){ lpMove(m.n); await wait(60); }
   lpMoveReset(); await wait(100); out.allBack=mvs(); out.sends=L.map(l=>l.sD.gain.value+l.sR.gain.value).join(',');
   lpMove('BASS ONLY'); loopPlay.click(); out.stopOn=lpMv.on; loopPlay.click(); await wait(100); out.afterStop=mvs();
   lpPersist(); await wait(900); const db=await lpDb(); out.saved=await new Promise(ok=>{ const q=db.transaction('kv').objectStore('kv').get('loop'); q.onsuccess=()=>ok(q.result.layers.map(x=>x.tag).join(',')); });
   return out; });
 await p.screenshot({path:'tests/loop-moves.png'});
 console.log(JSON.stringify(r,null,1));
 const ok=r.g1==='DRUMS'&&r.g2==='BASS'&&r.chipsStopped&&r.tags==='DRUMS,BASS,CHORDS'&&!r.dice&&r.chips==='FADE DRUMS|DROP|DUB OUT|FILTER SWEEP|ECHO THROW|SPACE WASH|BASS ONLY|STRIP BACK|THIN OUT|SHUFFLE MUTE|RESET-'&&r.drop==='0,1,0'&&r.dropBack==='1,1,1'&&/^0\.\d+,1,1$/.test(r.fade)&&+r.fade.split(',')[0]<.9&&r.fadeOn==='FADE DRUMS'
   &&r.reset==='1,1,1'&&r.allBack==='1,1,1'&&r.sends==='0,0,0'&&r.stopOn===null&&r.afterStop==='1,1,1'&&r.saved==='DRUMS,BASS,CHORDS'&&!errs.length;
 console.log('errors',errs); console.log(ok?'PASS':'FAIL'); await b.close(); process.exit(ok?0:1); })();
