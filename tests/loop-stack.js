// 5 Dec 2026 (owner): stacked loop waveforms under the LOOP bar. 2 fake layers (as loop-wave.js): 2 rows in the layer colours, number + name,
// each row has ink, the white line is at the same place on both rows and on the mixer strip, it moves, it is gone when stopped; folding RECORD hides the stack; REC mode hides it.
// node tests/loop-stack.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), errs=[];
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}); p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]); await p.waitForTimeout(1500);
 const r=await p.evaluate(async()=>{ const sl=ms=>new Promise(r=>setTimeout(r,ms)); const s=document.getElementById('start'); if(s)s.click(); await sl(400); ensureAudio(); if(ctx.state==='suspended')await ctx.resume();
  const sr=48000, L=sr*2, mk=f=>{ const bf=new AudioBuffer({numberOfChannels:2,length:L,sampleRate:sr}); for(let c=0;c<2;c++){ const d=bf.getChannelData(c); for(let i=0;i<L;i++)d[i]=f(i/sr); } return bf; };
  const bufs=[mk(t=>Math.exp(-(t%.5)*40)*Math.sin(2*Math.PI*80*t)), mk(t=>.05*Math.sin(2*Math.PI*220*t))];
  lp.bars=1; lp.bpm0=120; lp.period=2; lp.t0=ctx.currentTime; bufs.forEach((bf,i)=>lp.layers.push({buf:bf,obuf:bf,obpm:120,pbpm:120,src:null,gain:null,vol:1,mute:false,eq:[0,0,0],dobuf:null,tag:'SYNTH'}));
  const d0=fold.D.find(x=>x.id==='record'); if(d0&&!d0.open)foldTap(d0); recModeSet('loop'); lp.playing=true; lp.layers.forEach(l=>lpPlayLayer(l)); lpUI(); lpStack.scrollIntoView({block:'center'}); await sl(500);
  const o={}, ink=c=>{ const g=c.getContext('2d'), d=g.getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<d.length;i+=4)if(d[i]>100)n++; return n/(c.width*c.height); };
  const white=c=>{ const g=c.getContext('2d'), d=g.getImageData(0,0,c.width,c.height).data, W=c.width; let x=-1; for(let i=0;i<d.length;i+=4)if(d[i]>245&&d[i+1]>245&&d[i+2]>245&&d[i+3]>240){ x=(i/4)%W; break; } return x<0?-1:x/W; };
  const rows=[...document.querySelectorAll('#lpStack .lprow')]; o.rows=rows.length; o.shown=getComputedStyle(lpStack).display;
  o.labels=rows.map(r=>r.querySelector('b').textContent+' '+r.querySelector('span').textContent);
  o.cols=rows.map(r=>getComputedStyle(r.querySelector('b')).backgroundColor);
  o.ink=lp.layers.map(l=>+ink(l.wc2).toFixed(2));
  o.a=lp.layers.map(l=>white(l.wc2)); o.strip=white(lp.layers[0].wc); await sl(500); o.b=white(lp.layers[0].wc2);
  o.wide=lp.layers[0].wc2.clientWidth>lp.layers[0].wc.clientWidth*1.5;
  loopPlay.click(); await sl(300); o.stopped=white(lp.layers[0].wc2);
  recModeSet('rec'); await sl(100); o.recMode=getComputedStyle(lpStack).display; recModeSet('loop');
  const d=fold.D.find(x=>x.id==='record'); foldTap(d); await sl(100); o.folded=getComputedStyle(lpStack).display; foldTap(d);
  lp.layers[0].mute=true; lpMixUI(); o.dim=document.querySelector('#lpStack .lprow').classList.contains('dim');
  return o; });
 console.log(JSON.stringify(r));
 const near=(x,y)=>Math.abs(x-y)<.03, moved=((r.b-r.a[0]+1)%1);
 const ok=r.rows===2&&r.shown==='flex'&&r.labels.join()==='1 SYNTH,2 SYNTH'&&r.cols[0]==='rgb(232, 103, 42)'&&r.cols[1]==='rgb(242, 182, 50)'
   &&r.ink.every(v=>v>0)&&r.a[0]>=0&&near(r.a[0],r.a[1])&&near(r.a[0],r.strip)&&moved>.1&&moved<.4&&r.wide&&r.stopped===-1&&r.recMode==='none'&&r.folded==='none'&&r.dim&&!errs.length;
 console.log('errors',errs); console.log(ok?'PASS':'FAIL'); await b.close(); process.exit(ok?0:1); })();
