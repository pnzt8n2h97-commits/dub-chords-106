// 4 Dec 2026 (owner): loop waveforms on the mixer strips. 2 fake layers (a loud click track, a quiet steady tone): each strip draws its own waveform in its colour, scaled to its own loudest moment (spiky clicks draw far less than the steady tone),
// the white playhead moves while the loop plays and is gone when stopped; no FLAT button; strips keep EQ | FILTER | DELAY REVERB | M S | fader order.
// node tests/loop-wave.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), errs=[];
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}); p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]); await p.waitForTimeout(1500);
 const r=await p.evaluate(async()=>{ const sl=ms=>new Promise(r=>setTimeout(r,ms)); const s=document.getElementById('start'); if(s)s.click(); await sl(400); ensureAudio(); if(ctx.state==='suspended')await ctx.resume();
  const sr=48000, L=sr*2, mk=f=>{ const bf=new AudioBuffer({numberOfChannels:2,length:L,sampleRate:sr}); for(let c=0;c<2;c++){ const d=bf.getChannelData(c); for(let i=0;i<L;i++)d[i]=f(i/sr); } return bf; };
  const bufs=[mk(t=>Math.exp(-(t%.5)*40)*Math.sin(2*Math.PI*80*t)), mk(t=>.05*Math.sin(2*Math.PI*220*t))];
  lp.bars=1; lp.bpm0=120; lp.period=2; lp.t0=ctx.currentTime; bufs.forEach((bf,i)=>lp.layers.push({buf:bf,obuf:bf,obpm:120,pbpm:120,src:null,gain:null,vol:1,mute:false,eq:[0,0,0],dobuf:null,tag:'SYNTH'}));
  const d=fold.D.find(x=>x.id==='record'); if(d&&!d.open)foldTap(d); recModeSet('loop'); lp.playing=true; lp.layers.forEach(l=>lpPlayLayer(l)); lpUI(); loopMix.scrollIntoView({block:'center'}); await sl(500);
  const o={}, ink=c=>{ const g=c.getContext('2d'), d=g.getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<d.length;i+=4)if(d[i]>100)n++; return n/(c.width*c.height); };
  const white=c=>{ const g=c.getContext('2d'), d=g.getImageData(0,0,c.width,c.height).data; const cols=new Set(); for(let i=0;i<d.length;i+=4)if(d[i]>245&&d[i+1]>245&&d[i+2]>245&&d[i+3]>240)cols.add((i/4)%c.width); return cols.size?[...cols].reduce((a,b)=>a+b)/cols.size/c.width:-1; };
  o.peaks=lp.layers.map(l=>l.wave&&l.wave.length); o.loudMax=+Math.max(...lp.layers[0].wave).toFixed(2); o.quietMax=+Math.max(...lp.layers[1].wave).toFixed(2);
  o.ink=lp.layers.map(l=>+ink(l.wc).toFixed(2)); o.ph1=white(lp.layers[0].wc); await sl(500); o.ph2=white(lp.layers[0].wc);
  o.order=[...loopMix.querySelector('.lmix').children].map(e=>e.className.split(' ')[0]).join(',');
  o.noFlat=!loopMix.querySelector('.lflat'); o.eqLabel=loopMix.querySelectorAll('.leq>b').length;
  loopPlay.click(); await sl(300); o.stopped=white(lp.layers[0].wc);
  return o; });
 console.log(JSON.stringify(r));
 const moved=((r.ph2-r.ph1+1)%1); const ok=r.peaks.join()==='200,200'&&r.loudMax>.8&&r.quietMax<.1&&r.ink[0]>0&&r.ink[0]<r.ink[1]*.6&&r.ph1>=0&&moved>.1&&moved<.4&&r.stopped===-1
   &&r.order==='lwf,leq,lk,lfx,lms,lval,lfad,lname'&&r.noFlat&&r.eqLabel===2&&!errs.length;
 console.log('errors',errs); console.log(ok?'PASS':'FAIL'); await b.close(); process.exit(ok?0:1); })();
