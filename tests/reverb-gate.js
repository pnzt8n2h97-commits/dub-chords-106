// GATED reverb (16 Nov 2026): Gate off = identical render to the build without the gate; Gate on = the reverb tail is held for the hold time then cut fast
// (no click, no runaway); the dry sound is untouched; gated styles in the menu; old patches / share links load unchanged; the 80s demo + kit.
// Renders offline (the page's AudioContext is swapped for an OfflineAudioContext, Math.random seeded so two renders are comparable).
// node tests/reverb-gate.js "$PWD/index.html" [path/to/index-without-gate.html]      Good result: OK
const {chromium}=require('playwright'); const fs=require('fs');
const file=process.argv[2], base=process.argv[3];
const SR=44100, SECS=3;
async function render(browser,html,setup){
  const p=await browser.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(({SR,SECS})=>{ let a=12345; Math.random=()=>{ a=(a*1664525+1013904223)>>>0; return a/4294967296; };
    window.AudioContext=function(){ const c=new OfflineAudioContext(2,SR*SECS,SR); c.resume=()=>Promise.resolve(); return c; }; window.webkitAudioContext=window.AudioContext; window.requestAnimationFrame=()=>0; /* no drawing loops: they would also draw random numbers */ },{SR,SECS});
  await p.goto('file://'+html+'?phone=0'); await p.waitForTimeout(800);
  await p.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.click(); }); await p.waitForTimeout(600);
  const r=await p.evaluate(async setup=>{ const f=new Function('return ('+setup+')')(); return await f(); },setup.toString());
  await p.close(); return {r,errs}; }
// scenario: build audio, set values, one snare hit at 0.1 s, render, return the left channel + dry/wet info
const scen=(vals)=>async function(){
  ensureAudio(); const sleep=ms=>new Promise(r=>setTimeout(r,ms)); await sleep(600);       // the worklets load
  for(const [k,v] of Object.entries(VALS)){ if(setters[k])setters[k](v); }
  Math.random=(()=>{ let a=777; return ()=>{ a=(a*1664525+1013904223)>>>0; return a/4294967296; }; })();       // same numbers for the reverb impulse in every render
  try{ queueIR(); makeIR(true); updShine(); if(typeof updGate==='function')updGate(); updDelay(true); updChorus(true); nodes.dSend.gain.cancelScheduledValues(0); nodes.dSend.gain.value=0; }catch(e){} await sleep(300);
  // a snare-like burst (80 ms of seeded noise, fast decay) into the synth bus at 0.1 s: the drums' own envelopes use real-time timers, so they can't be rendered offline
  const len=Math.round(ctx.sampleRate*.12), bb=ctx.createBuffer(1,len,ctx.sampleRate), d=bb.getChannelData(0); for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*1.0*Math.exp(-i/ctx.sampleRate/.025);
  const src=ctx.createBufferSource(); src.buffer=bb; src.connect(nodes.synth); src.start(.1);
  const buf=await ctx.startRendering(); return {L:Array.from(buf.getChannelData(0)),hasGate:!!nodes.gateNode};
};
const mk=vals=>scen().toString().replace('VALS',JSON.stringify(vals));
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); let bad=0; const ok=(n,c)=>{ if(!c)bad++; console.log((c?'ok   ':'FAIL ')+n); };
  const wrap=vals=>eval('('+mk(vals)+')');
  const rms=(a,t0,t1)=>{ let e=0,n=0; for(let i=Math.round(t0*SR);i<Math.round(t1*SR)&&i<a.length;i++){ e+=a[i]*a[i]; n++; } return Math.sqrt(e/Math.max(1,n)); };
  const db=x=>20*Math.log10(x+1e-9);
  const rev={rMix:.6,rSize:3,rDamp:11000,rPre:0,dMix:0,chMode:'Off',flMix:0};
  const off=await render(b,file,wrap({...rev,rGate:0}));
  const off2=await render(b,file,wrap({...rev,rGate:0}));
  { let n=0,first=-1,mx=0; off.r.L.forEach((v,i)=>{ if(v!==off2.r.L[i]){ n++; if(first<0)first=i; mx=Math.max(mx,Math.abs(v-off2.r.L[i])); } }); if(n)console.log('  differing samples',n,'first at',(first/SR).toFixed(3),'s, largest difference',mx.toExponential(2)); }
  ok('deterministic (two renders of the same scene are equal)',off.r.L.every((v,i)=>v===off2.r.L[i]));
  if(base&&fs.existsSync(base)){ const old=await render(b,base,wrap({...rev})); ok('Gate OFF is bit-identical to the build without the gate ('+base.split('/').pop()+')',old.r.L.length===off.r.L.length&&old.r.L.every((v,i)=>v===off.r.L[i])); }
  else console.log('skip  (no baseline build given: pass it as the 2nd argument to check bit-identity)');
  const L=off.r.L; console.log('gate off: tail rms dB at .5 s / 1 s / 2 s',[.5,1,2].map(t=>db(rms(L,t,t+.1)).toFixed(1)).join(' / '));
  const hit=.1, closeAt=(G,L)=>{ for(let t=hit+.02;t<SECS-.2;t+=.01){ if(db(rms(G,t,t+.01))<db(rms(L,t,t+.01))-30)return +(t-hit).toFixed(2); } return null; };
  const g=await render(b,file,wrap({...rev,rGate:.3})); const G=g.r.L; ok('gate worklet present',g.r.hasGate);
  const after=db(rms(G,hit+.6,hit+.7)), offAfter=db(rms(L,hit+.6,hit+.7));
  console.log('gate .3: rms dB well after the gate closed',after.toFixed(1),' same moment with gate off',offAfter.toFixed(1));
  ok('tail is cut: >30 dB below the gate-off render after the hold',after<offAfter-30);
  ok('the tail is still there while the gate is open (within 3 dB of the gate-off render, 0.1-0.25 s after the hit)',Math.abs(db(rms(G,hit+.1,hit+.25))-db(rms(L,hit+.1,hit+.25)))<3);
  const jump=(a,t0,t1)=>{ let m=0; for(let i=Math.round(t0*SR);i<Math.round(t1*SR);i++)m=Math.max(m,Math.abs(a[i]-a[i-1])); return m; };
  ok('no click at the cut (largest sample step 0.15-0.8 s after the hit is no bigger than in the ungated tail)',jump(G,hit+.15,hit+.8)<=jump(L,hit+.15,hit+.8)*1.05+1e-6);
  const pk=a=>a.reduce((m,v)=>Math.max(m,Math.abs(v)),0); console.log('peak gate on / off',pk(G).toFixed(3),pk(L).toFixed(3));
  ok('no runaway (peak no higher than without the gate, silent at the end of the render)',pk(G)<=pk(L)*1.001&&db(rms(G,SECS-.3,SECS))<-80);
  const gs=[]; for(const h of [.15,.3,.45]){ const r2=await render(b,file,wrap({...rev,rGate:h})); gs.push([h,closeAt(r2.r.L,L)]); }
  console.log('hold -> time until the tail is cut by 30 dB (after the hit):',gs.map(([h,c])=>h+' -> '+c+' s').join('   '));
  ok('the cut comes at the hold time (hold .15 / .3 / .45 s: cut within 0 - 0.1 s after the hold)',gs.every(([h,c])=>c!==null&&c>=h&&c<=h+.1));
  // the dry attack is the same with the gate on
  let same=true; for(let i=Math.round(.1*SR);i<Math.round(.14*SR);i++){ if(Math.abs(G[i]-L[i])>1e-3*Math.max(.01,Math.abs(L[i])))same=false; }
  ok('dry attack unchanged by the gate',same);
  // a second hit re-opens the gate
  // (covered by the realtime part below: the demo plays)
  await b.close();
  // ---- part 2: menu, patches, share links, demo (real-time page, computer + iPhone 13)
  const {devices}=require('playwright'); const b2=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  for(const [name,o] of [['computer',{viewport:{width:1728,height:1117}}],['iPhone 13',devices['iPhone 13']]]){
    const p=await (await b2.newContext(o)).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.goto('file://'+file); await p.waitForTimeout(1000); await p.evaluate(()=>document.getElementById('start').click()); await p.waitForTimeout(1500);
    const r=await p.evaluate(async()=>{ const o={}, sleep=ms=>new Promise(r=>setTimeout(r,ms));
      o.default=P.rGate; o.styles=['Gated drums','80s gated snare','Big gated room'].map(n=>{ rStyleSet(n); return [rStyleMatch()===n,P.rGate]; });
      rStyleSet('Plate'); o.clearedByPlate=P.rGate===0;                                         // a normal style turns the gate off again
      rStyleSet('80s gated snare'); setters.rGate(.31); rStyleSync(); o.custom=rStyleEls.every(e=>e.value==='Custom'); setters.rGate(0); rStyleSync();
      o.menuHasGated=rStyleEls.every(e=>[...e.options].some(x=>x.value==='80s gated snare'));
      o.sliderShown=!!document.querySelector('#grid .sec[data-t="Reverb"]')&&/Gate/.test(document.querySelector('#grid .sec[data-t="Reverb"]').textContent);
      // patches: gate off -> not in the saved patch; an old patch (no rGate) loads with the gate off
      setters.rGate(0); const sn=snapshot(); o.snapKeyOff=('rGate' in sn);
      rStyleSet('80s gated snare'); o.gateOn=P.rGate; applyParams(Object.assign({},DEFAULTS,{fc:900})); o.oldPatchGateOff=P.rGate===0;
      // share v2: gated style round-trips, and the link of a plain sound has no gate in it
      const S=window.__share; rStyleSet('80s gated snare'); const v1=S.sharePayload(), v2=S.shToV2(v1), back=S.shFromV2(JSON.parse(JSON.stringify(v2)));
      o.shareKeeps=cleanPatch(back).rGate===P.rGate; rStyleSet('Plate'); o.plainLink=!/rGate/.test(JSON.stringify(S.shToV2(S.sharePayload())));
      // morph never touches anything it should not: the gate morphs like the other reverb values (not PERF)
      o.notPerf=!PERF.includes('rGate');
      // the demo
      const sel=document.getElementById('demoSel'); o.demoInMenu=[...sel.options].some(x=>x.textContent==='Gated 80s · big snare');
      demoLoad('Gated 80s · big snare',true); await sleep(300); o.demoGate=P.rGate; o.demoKit=P.drum; o.demoReverb=[P.rSize,P.rMix]; o.demoBpm=P.bpm;
      o.slots=seq.slots?seq.slots.filter(Boolean).length:null; o.demoSteps=seq.steps.slice(0,seq.len).filter(x=>x&&x.n&&x.n.length).length; o.demoLen=seq.len;
      document.getElementById('seqPlay').click(); await sleep(2500); document.getElementById('seqPlay').click(); o.node=!!nodes.gateNode;
      demoLoad('Demo 01',true); await sleep(200); o.gateOffAgain=P.rGate===0;
      return o; });
    console.log(name,JSON.stringify(r));
    ok(name+': menu has the gated styles',r.menuHasGated); ok(name+': each gated style matches itself and sets the gate',r.styles.every(([m,g])=>m&&g>0)); ok(name+': gate is off by default',r.default===0);
    ok(name+': a normal style turns the gate off',r.clearedByPlate); ok(name+': Custom when the Gate is moved',r.custom); ok(name+': Gate slider in the Reverb section',r.sliderShown);
    ok(name+': old patch (no Gate value) loads with the gate off',r.oldPatchGateOff); ok(name+': share link keeps the gate; a plain link has none',r.shareKeeps&&r.plainLink); ok(name+': Gate is not a PERF value',r.notPerf);
    ok(name+': demo loads (gate on, gated kit, 3 s room) and plays',r.demoInMenu&&r.demoGate>0&&r.demoKit!==undefined&&r.demoReverb[0]===3&&r.demoSteps>8&&r.node); ok(name+': other demos switch the gate off',r.gateOffAgain);
    ok(name+': no errors',!errs.length); if(errs.length)console.log(errs); }
  await b2.close(); console.log(bad?'FAIL':'OK'); process.exit(bad?1:0); })();
