// 14 Dec 2026 (owner): a small XY button under FILTER on every loop strip; the same XY pad, but it moves THAT layer's DJ filter + delay send.
// node tests/xy-mixer.js "$PWD/index.html"   (jobs: button on every strip, opens that layer, only that layer moves, synth untouched, RETURN, close, global XY unchanged)
const {chromium,devices}=require('playwright');
(async()=>{ const b=await chromium.launch(); const ok={}, errs=[];
 for(const [name,ctxOpts] of [['computer',{viewport:{width:1728,height:1117}}],['phone',{...devices['iPhone 15 Pro']}]]){
  const p=await (await b.newContext(ctxOpts)).newPage(); p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.argv[2]); await p.waitForTimeout(2000);
  await p.evaluate(async()=>{ const s=document.getElementById('start'); if(s)s.click(); await new Promise(r=>setTimeout(r,300)); ensureAudio(); P.bpm=90;
    const sr=48000, N=sr*2, bf=ctx.createBuffer(2,N,sr);
    for(let k=0;k<2;k++) lp.layers.push({buf:bf,obuf:bf,obpm:90,pbpm:90,src:null,gain:null,vol:1,mute:false,solo:false,eq:[0,0,0],fx:[0,0],flt:0,dobuf:null});
    lp.bars=1; lp.bpm0=90; lp.period=2; { const d=fold.D.find(x=>x.id==='record'); if(d&&!d.open)foldTap(d); } recModeSet('loop'); lpUI(); lpMixUI(); });
  const k=s=>name+'.'+s, ev=(f,a)=>p.evaluate(f,a);
  ok[k('buttons')]=await ev(()=>document.querySelectorAll('#loopMix .lmix .lxy').length===2);
  ok[k('underFilter')]=await ev(()=>{ const x=document.querySelector('#loopMix .lmix .lxy'), f=document.querySelector('#loopMix .lmix .lflt'); return !!x&&f.contains(x); });
  const P0=await ev(()=>({fc:P.fc,dMix:P.dMix}));
  await p.locator('#loopMix .lmix').nth(1).locator('.lxy').scrollIntoViewIfNeeded(); await p.locator('#loopMix .lmix').nth(1).locator('.lxy').click(); await p.waitForTimeout(300);
  ok[k('opens')]=await ev(()=>getComputedStyle(document.getElementById('xyPanel')).display!=='none'&&xy.layer===1&&/LAYER 2/.test(document.querySelector('#xyPanel h4').textContent)&&getComputedStyle(document.querySelector('#xyPanel .gtabs')).display==='none');
  const bb=await p.locator('#xyPad').boundingBox(); const at=(fx,fy)=>[bb.x+bb.width*fx,bb.y+bb.height*fy];
  await p.mouse.move(...at(.9,.1)); await p.mouse.down(); await p.mouse.move(...at(.95,.05),{steps:4}); await p.waitForTimeout(150);
  const hi=await ev(()=>({f0:lp.layers[0].flt,s0:lp.layers[0].fx[0],f1:lp.layers[1].flt,s1:lp.layers[1].fx[0],fc:P.fc,dMix:P.dMix}));
  ok[k('onlyThatLayer')]=hi.f0===0&&hi.s0===0&&hi.f1>60&&hi.s1>60&&hi.fc===P0.fc&&hi.dMix===P0.dMix;
  await p.mouse.move(...at(.05,.9),{steps:4}); await p.waitForTimeout(150);
  const lo=await ev(()=>({f1:lp.layers[1].flt,s1:lp.layers[1].fx[0],lamp:!!lp.layers[1].fN}));
  ok[k('sweeps')]=lo.f1<-60&&lo.s1<10;
  ok[k('knobsFollowLive')]=await ev(()=>{ const w=document.querySelectorAll('#loopMix .lmix')[1]; const f=w.querySelector('.lflt em'), d=w.querySelector('.lfx .lk em'); return !!f&&f.textContent===String(lp.layers[1].flt)&&!!d&&d.textContent===lp.layers[1].fx[0]+'%'; });      // the strip's knobs move while the finger is still down
  await p.mouse.up(); await p.waitForTimeout(150);
  ok[k('staysWithoutReturn')]=await ev(()=>lp.layers[1].flt<-60);
  await ev(()=>document.querySelector('#xyPanel [data-a="ret"]').click());
  await p.mouse.move(...at(.5,.5)); await p.mouse.down(); await p.mouse.move(...at(.9,.1),{steps:3}); await p.mouse.up(); await p.waitForTimeout(150);
  ok[k('returnRestores')]=await ev(()=>lp.layers[1].flt<-60&&lp.layers[1].fx[0]<10);
  ok[k('throwStripShown')]=await ev(()=>getComputedStyle(document.querySelector('#xyPad .xythrow')).display!=='none');
  await ev(()=>{ document.querySelector('#xyPanel [data-a="ret"]').click(); lp.layers[1].fx[0]=0; });      // RETURN off for this check
  await p.mouse.move(...at(.5,.5)); await p.mouse.down(); await p.mouse.move(...at(.7,.5),{steps:3}); await p.mouse.move(...at(.98,.5),{steps:3}); await p.waitForTimeout(100);
  const th=await ev(()=>lp.layers[1].fx[0]); await p.mouse.up(); await p.waitForTimeout(120);
  const th2=await ev(()=>lp.layers[1].fx[0]);
  ok[k('throwFloodsThenReturns')]=th===100&&th2<100&&th2>20;
  await ev(()=>document.querySelector('#xyPanel [data-a="close"]').click()); await p.waitForTimeout(200);
  ok[k('closes')]=await ev(()=>getComputedStyle(document.getElementById('xyPanel')).display==='none'&&xy.layer==null);
  ok[k('knobShowsIt')]=await ev(()=>{ const kn=document.querySelectorAll('#loopMix .lmix')[1].querySelector('.lflt'); const t=kn&&kn.querySelector('em'); const f=lp.layers[1].flt; return !!t&&(t.textContent===(f>0?'+'+f:String(f))); });
  await ev(()=>document.getElementById('xyBtn').click()); await p.waitForTimeout(300);
  ok[k('globalUnchanged')]=await ev(()=>xy.layer==null&&!!document.querySelector('#xyPanel .gtabs')&&/Perform/.test(document.querySelector('#xyPanel h4').textContent));
  await ev(()=>{ lp.layers.forEach(l=>{ try{ lpStopLayer(l); }catch(e){} }); });
 }
 console.log(JSON.stringify(ok)); console.log('errors',errs); const pass=Object.values(ok).every(Boolean)&&!errs.length; console.log(pass?'PASS':'FAIL'); await b.close(); process.exit(pass?0:1); })();
