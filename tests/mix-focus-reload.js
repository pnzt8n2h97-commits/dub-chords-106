// Phone (owner 21 Nov: "it doesn't work yet"): a saved loop + RECORD open in LOOP mode -> after a reload the mixer focus folds everything incl. the keyboard
const {chromium,devices}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const ctxB=await b.newContext(devices['iPhone 13']); const p=await ctxB.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]); await p.waitForTimeout(2500);
 // make a saved loop (2 layers), RECORD open, LOOP mode: the state a person has after using the looper
 await p.evaluate(async()=>{ const s=document.getElementById('start'); if(s)s.click(); await new Promise(r=>setTimeout(r,400)); ensureAudio();
   const sr=48000,N=sr*2; [.3,.5].forEach(a=>{ const bf=ctx.createBuffer(2,N,sr); for(let c=0;c<2;c++){ const d=bf.getChannelData(c); for(let i=0;i<N;i++)d[i]=a*Math.sin(i/20); } lp.layers.push({buf:bf,obuf:bf,obpm:120,pbpm:120,src:null,gain:null,vol:1,mute:false,solo:false,eq:[0,0,0],fx:[0,0],dobuf:null}); });
   lp.bars=1; lp.bpm0=120; lp.period=2; const r=fold.D.find(d=>d.id==='record'); if(!r.open)foldTap(r); recModeSet('loop',1); lpPersist(); await new Promise(r=>setTimeout(r,1500)); });
 const st=async()=>p.evaluate(()=>({folds:fold.D.filter(d=>!d.computerOnly).map(d=>d.id+':'+(d.open?1:0)).join(' '), grid:document.getElementById('seqGrid').offsetParent!==null, sy:scrollY, focus:document.documentElement.classList.contains('mixfocus'), layers:lp.layers.length, recOpen:fold.D.find(d=>d.id==='record').open, mode:recBox.dataset.mode, keys:!!document.getElementById('pOctUp')&&document.getElementById('pOctUp').offsetParent!==null}));
 const before=await st();
 await p.reload(); await p.waitForTimeout(3000); const afterReload=await st();
 
 // what a person does next: tap RECORD closed and open again
 await p.click('.fbar[data-d=record]'); await p.waitForTimeout(400); await p.click('.fbar[data-d=record]'); await p.waitForTimeout(800); const afterTaps=await st();
 const ok=[before,afterReload,afterTaps].every(x=>x.focus&&!x.keys&&!x.grid)&&!errs.length; console.log(JSON.stringify({before,afterReload,afterTaps,errs})); console.log(ok?'PASS':'FAIL'); process.exitCode=ok?0:1; await b.close(); })();
