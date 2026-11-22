// 21 Nov 2026 (owner): on the phone, when the loop mixer is on screen, everything else folds, step pads + big knobs too; closing RECORD puts it all back.
// node tests/mix-focus.js "$PWD/index.html"     (writes tests/mix-focus-phone.png)
const {chromium,devices}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage(devices['iPhone 13']); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]); await p.waitForTimeout(1500);
 const r=await p.evaluate(async()=>{ const s=document.getElementById('start'); if(s)s.click(); await new Promise(r=>setTimeout(r,400)); ensureAudio();
   const st=()=>Object.fromEntries(fold.D.filter(d=>!d.computerOnly).map(d=>[d.id,d.open])), vis=id=>{ const e=document.getElementById(id); return !!e&&e.offsetParent!==null; };
   const pat=fold.D.find(d=>d.id==='pattern'); if(!pat.open)foldTap(pat);      // something open beforehand, to see it come back
   const before=JSON.stringify(st()), gridBefore=vis('seqGrid');
   const sr=48000, N=sr*2; [.3,.5].forEach(a=>{ const bf=ctx.createBuffer(2,N,sr); lp.layers.push({buf:bf,obuf:bf,obpm:120,pbpm:120,src:null,gain:null,vol:1,mute:false,solo:false,eq:[0,0,0],fx:[0,0],dobuf:null}); });
   lp.bars=1; lp.period=2; const rec=fold.D.find(d=>d.id==='record'); if(!rec.open)foldTap(rec); recModeSet('loop',1); lpUI(); lpMixUI(); await new Promise(r=>setTimeout(r,800));
   const inF={cls:document.documentElement.classList.contains('mixfocus'),st:st(),grid:vis('seqGrid'),play:vis('seqPlay'),mixer:vis('loopMix'),
     recTop:Math.round(fold.D.find(d=>d.id==='record').bar.getBoundingClientRect().top), mixTop:Math.round(document.getElementById('loopMix').getBoundingClientRect().top), seqBottom:Math.round(document.getElementById('seq').getBoundingClientRect().bottom), hscroll:document.documentElement.scrollWidth>innerWidth+1, kbH:Math.round(document.querySelector('.kbrow').getBoundingClientRect().height), keysVis:document.querySelector('.kbrow .oct, .kbrow #pOctUp')?document.getElementById('pOctUp').offsetParent!==null:null, mixKeys:(document.getElementById('mixKeys')||{}).textContent, sy:scrollY, sh:document.scrollingElement.scrollHeight, ih:innerHeight, bodyOv:getComputedStyle(document.body).overflowY, padB:getComputedStyle(document.body).paddingBottom};
   return {before,gridBefore,inF}; });
 await p.screenshot({path:__dirname+'/mix-focus-phone.png'});
 const kk=await p.evaluate(async()=>{ document.getElementById('mixKeys').click(); await new Promise(r=>setTimeout(r,200)); const a={keys:document.getElementById('pOctUp').offsetParent!==null,lab:document.getElementById('mixKeys').textContent};
   document.getElementById('mixKeys').click(); await new Promise(r=>setTimeout(r,200)); a.keysAgain=document.getElementById('pOctUp').offsetParent!==null; return a; });
 const r2=await p.evaluate(async()=>{ const st=()=>Object.fromEntries(fold.D.filter(d=>!d.computerOnly).map(d=>[d.id,d.open]));
   const rec=fold.D.find(d=>d.id==='record'); foldTap(rec); await new Promise(r=>setTimeout(r,200));
   const out={keysBack:document.getElementById('pOctUp').offsetParent!==null, cls:document.documentElement.classList.contains('mixfocus'),grid:document.getElementById('seqGrid').offsetParent!==null,st:st()};
   foldTap(rec); await new Promise(r=>setTimeout(r,200)); out.again=document.documentElement.classList.contains('mixfocus');
   const snd=fold.D.find(d=>d.id==='sound'); foldTap(snd); out.byHand={cls:document.documentElement.classList.contains('mixfocus'),sound:snd.open}; return out; });
 const before=JSON.parse(r.before), aft=Object.assign({},r2.st); delete aft.record; delete before.record;
 console.log(JSON.stringify({r,kk,r2},null,1));
 const ok=r.inF.cls&&!r.inF.grid&&r.inF.play&&r.inF.mixer&&!r.inF.st.pattern&&!r.inF.st.sound&&!r.inF.st.scope&&r.inF.st.record&&!r.inF.hscroll&&r.inF.recTop>=r.inF.seqBottom-1&&r.inF.recTop<=r.inF.seqBottom+60
   &&r.inF.kbH<70&&r.inF.keysVis===false&&kk.keys&&kk.lab.includes('▾')&&!kk.keysAgain&&r2.keysBack&&!r2.cls&&r2.grid&&JSON.stringify(aft)===JSON.stringify(before)&&r2.again&&!r2.byHand.cls&&r2.byHand.sound&&!errs.length;
 console.log('errors',errs); console.log(ok?'PASS':'FAIL'); await b.close(); process.exit(ok?0:1); })();
