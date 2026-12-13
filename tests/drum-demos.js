// 16 Nov 2026: drum demos (kits with slots A-D + SONG, chance, ratchets, Human; single drums on their "(voice)" twins; the editor opens).
// node tests/drum-demos.js "$PWD/index.html"   -> prints a JSON report per device and OK / FAIL
const {chromium,devices}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); let fail=[];
 for(const [dev,opt,q] of [['computer',{viewport:{width:1440,height:900}},'?phone=0'],['iPhone 13',{...devices['iPhone 13']},'?phone=1']]){
  const c=await b.newContext(opt), pg=await c.newPage(), errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('file://'+process.argv[2]+q); await pg.waitForTimeout(1500);
  await pg.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();}); await pg.waitForTimeout(800);
  const r=await pg.evaluate(async()=>{
   const W=ms=>new Promise(r=>setTimeout(r,ms)), out={bad:[]}, names=Object.keys(DEMOS).filter(n=>DEMOS[n].drum), menu=[...document.getElementById('demoSel').options].map(o=>o.textContent);
   out.drumDemos=names.length;
   const kits=names.filter(n=>DRUM_KITS[DEMOS[n].drum]); out.kitDemos=kits;
   const pinned0=document.getElementById('seq').offsetHeight;
   // every drum demo: loads, its editor opens, plays without errors, makes sound
   for(const n of names){ const d=DEMOS[n], kit=!!DRUM_KITS[d.drum];
     demoLoad(n,true); const scrolled=scrollY;
     if(!(d.drum in DRUM_KITS)&&!DRUM_VOICE[d.drum])out.bad.push(n+': not an editable drum ('+d.drum+')');
     const grid=kit&&document.body.classList.contains('dgon');      // computer: a kit shows the drum grid + its sounds under it (12 Dec), phone: Kit view
     if(dvw.mode!==(grid?null:kit?'kit':'drum'))out.bad.push(n+': editor not open ('+dvw.mode+')');
     if(!kit&&drumRow.querySelector('.dnote')&&/not a Voice drum/.test(drumRow.textContent))out.bad.push(n+': Drum view has no panels');
     if(!kit){ const T=dvTarget(); if(!T||T.name!==d.drum||!drumRow.textContent.includes('TONE'))out.bad.push(n+': Drum view not on its voice ('+(T&&T.name)+')'); if(!d.seq().hum!==/^Clap/.test(n))out.bad.push(n+': Human'); }
     if(kit&&!drumRow.textContent.includes(grid?'THIS DRUM':'PADS'))out.bad.push(n+': Kit view has no pads');
     if(grid&&document.querySelectorAll('#dgrid .row,#dgrid .ppads .c').length<2)out.bad.push(n+': drum grid has no rows');
     if(scrolled!==0)out.bad.push(n+': page scrolled');
     if(!seq.on)document.getElementById('seqPlay').click(); await W(kit?350:150);
   }
   if(seq.on)document.getElementById('seqPlay').click();
   { const menuD=[...document.getElementById('demoSel').options].map(o=>o.textContent); out.allInMenu=names.every(n=>menuD.includes(n)); }      // 13 Dec: drum demos are listed in the Drums tab only (we are on it now)
   out.pinnedSame=document.getElementById('seq').offsetHeight===pinned0;
   // kit demos: slots + SONG + chance + ratchets + Human
   out.kitInfo={};
   for(const n of kits){ const s=DEMOS[n].seq(); if(!s.sl||s.sl.list.length<2){ out.kitInfo[n]="plain loop (no slots, skipped)"; continue; } const all=[s].concat(s.sl.list.filter(Boolean));
     const pr=all.reduce((a,x)=>{ x.steps.slice(0,x.len).forEach(st=>{ if(st.p!=null)a.p++; if(st.r>1)a.r++; }); return a; },{p:0,r:0});
     out.kitInfo[n]={slots:all.length,song:s.sl.song,chain:s.sl.chain.map(k=>'ABCD'[k]).join(''),lens:all.map(x=>x.len),p:pr.p,r:pr.r,hum:s.hum||0};
     if(!s.sl.song)out.bad.push(n+': SONG off');      // owner 13 Dec: no 4-pattern / ratchet / human rule for kit demos
     // a ratchet step never also holds a kick (36) or clap (39), and a chance step never holds the kick
     all.forEach((x,si)=>x.steps.forEach((st,i)=>{ if(st.r>1&&st.n&&st.n.some(m=>m===36||m===39))out.bad.push(n+' '+'ABCD'[si]+' step '+(i+1)+': ratchet on kick/clap');
       if(st.p!=null&&st.n&&st.n.includes(36))out.bad.push(n+' '+'ABCD'[si]+' step '+(i+1)+': chance on the kick'); })); }
   // identity: 4/4 Master House slot A = the original one-bar beat
   demoLoad('4/4 Master House',true); const A=seq.steps.slice(0,16).map(x=>x.s?x.s+':'+x.n.join('.'):'-').join(' ');
   out.masterA=A; out.masterA_ok=A==='2:36 - 1:46 - 1:36.39 - 1:46 - 1:36 - 1:46 - 1:36.39 - 1:46 -';
   // SONG: switches only where a pattern comes round (logged by step index at each slot change), runs the order
   const log=[], sf=window.seqFire; let last=-1;
   window.seqFire=function(t,i,dur){ if(seq.slot!==last){ log.push([seq.slot,i]); last=seq.slot; } return sf.apply(this,arguments); };
   setBpm(200); demoLoad('Steppers · dub kit',true); document.getElementById('seqPlay').click();
   const steps=[], cv=window.seqVoices; window.seqVoices=function(t){ steps.push([seq.slot,t]); return cv.apply(this,arguments); };
   await W(8*1200+600); document.getElementById('seqPlay').click(); window.seqFire=sf; window.seqVoices=cv;
   out.songSwitches=log.map(([k,i])=>'ABCD'[k]+'@'+i).join(' '); out.songOnBarEnds=log.every(([k,i])=>i===0);
   out.songOrder=log.map(([k])=>'ABCD'[k]).join('');
   // ratchet timing in D of the steppers (steps 13, 15 r2): consecutive calls 1/32 apart at 200 BPM = 37.5 ms
   const dT=steps.filter(x=>x[0]===3).map(x=>x[1]); const gaps=[]; for(let i=1;i<dT.length;i++)gaps.push(Math.round((dT[i]-dT[i-1])*1000)); out.fillGapsMs=gaps.join(',');
   // a synth demo after a kit demo: editor closed, demo slots cleared, SONG off
   demoLoad('Groove 04',true); out.synthAfter={mode:dvw.mode,slots:seq.slots.filter(Boolean).length,song:seq.song,drumtab:document.body.classList.contains('drumtab')};
   // DRUM SOUNDS button: hidden on a synth sound, shown on a drum, opens the editor
   const bt=document.getElementById('seqSnd'); out.btnHiddenOnSynth=!bt.offsetParent;
   demoLoad('Clap · 909 on 2 and 4',true); dvMode(null); out.btnShownOnDrum=!!bt.offsetParent; bt.click(); await W(400); out.btnOpens=dvw.mode;
   demoLoad('UK garage · 2-step',true); dvMode(null); bt.click(); await W(400); out.btnOpensKit=document.body.classList.contains('dgon')?(bt.offsetParent?'shown':'kit'):dvw.mode;      // computer: a kit's sounds are under the drum grid, the button hides
   // the user's own slots are not cleared by a synth demo
   demoLoad('Groove 04',true); slotGo(1); slotGo(0); demoLoad('Demo 01',true); out.userSlotsKept=!!seq.slots[1];
   return out; });
  r.errors=errs.filter(e=>!/AudioContext encountered an error/.test(e));
  console.log(dev,JSON.stringify(r,null,1));
  const f=[]; if(r.bad.length)f.push('bad'); if(r.errors.length)f.push('errors'); if(!r.allInMenu)f.push('menu'); if(!r.pinnedSame)f.push('pinned bar height');
  if(!r.masterA_ok)f.push('masterA'); if(!r.songOnBarEnds)f.push('song switch mid-bar'); if(!/^ABACD/.test(r.songOrder))f.push('song order');
  if(r.synthAfter.mode||r.synthAfter.slots||r.synthAfter.song)f.push('synth after kit'); if(!r.btnHiddenOnSynth||!r.btnShownOnDrum||r.btnOpens!=='drum'||r.btnOpensKit!=='kit')f.push('button');
  if(!r.userSlotsKept)f.push('user slots');
  if(f.length)fail.push(dev+': '+f.join(', ')); await c.close(); }
 console.log(fail.length?'FAIL '+fail.join(' | '):'OK'); await b.close(); process.exit(fail.length?1:0); })();
