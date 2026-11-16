// 16 Nov 2026: shorter SHARE links (v2: nearest bank patch + changed values, steps as numbers). Every case: v2 decodes to exactly what the old v1 payload gives
// (after cleanPatch / seqClean), old v1 links still open, v2 links open in a fresh page; prints v1 vs v2 link lengths.
// node tests/share-v2.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 const F='file://'+process.argv[2]+'?phone=0';
 await p.goto(F); await p.waitForTimeout(1500); await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();}); await p.waitForTimeout(500);
 const bad=[], ok=(n,c)=>{ if(!c)bad.push(n); };
 const cases=await p.evaluate(async()=>{
   const S=window.__share, base='https://dub-chords.vercel.app/#p=', rows=[];      // lengths as on the live site
   const norm=o=>{ const c=cleanPatch(Object.assign({},DEFAULTS,o)); const r=JSON.parse(JSON.stringify(c)); if(o.seq)r.seq=seqClean(o.seq); r.groove=cleanGroove(o.groove); r.chordOn=!!o.chordOn; r.view=o.view||'normal'; return JSON.stringify(r); };
   const meas=async name=>{ const v1=S.sharePayload(), v2=S.shToV2(v1), back=S.shFromV2(JSON.parse(JSON.stringify(v2)));
     const l1=(base+await S.pack(JSON.stringify(v1))).length, l2=(base+await S.pack(JSON.stringify(v2))).length;
     rows.push({name,v1:l1,v2:l2,pct:Math.round(100-l2/l1*100),b:v2.b||'-',same:norm(v1)===norm(back)}); };
   const demos=[...document.getElementById('demoSel').options].map(o=>o.textContent);
   for(const d of demos){ demoLoad(d,false); await meas('demo '+d); }
   // a preset as it is, then edited
   presetSel.selectedIndex=3; presetSel.onchange(); await meas('preset '+presetSel.value);
   setters.fc(777); setters.dFb(.61); await meas('preset + 2 knobs');
   junoSel.selectedIndex=10; junoSel.onchange(); await meas('juno '+junoSel.value);
   // pattern extras: prob / ratchet / hold / chords, slots, groove edit, chords off, Juno view
   demoLoad('Groove 04',false); seq.steps[0].p=50; seq.steps[1]=Object.assign({},seq.steps[1],{s:1,r:3}); seq.steps[2]=Object.assign({},seq.steps[2],{s:2,l:3,n:[60,63,67]}); seqSave();
   document.getElementById('seqSlots').children[1].click(); await new Promise(r=>setTimeout(r,100)); seq.steps[3]={s:1,d:4}; seq.len=8; seqSave();
   arp.pat.steps[5].on=!arp.pat.steps[5].on; arp.pat.steps[6].n=3; toggleChords(); junoSet(true);
   await meas('extras: prob/ratchet/hold/slots/groove/chords off/juno');
   junoSet(false); toggleChords(); demoLoad('Tape Dub 13',false); const dv=S.sharePayload(), dlocal=location.origin+location.pathname+'#p=', demoLink=dlocal+await S.pack(JSON.stringify(S.shToV2(dv)));
   const demoWant=JSON.stringify({fc:P.fc,dMode:P.dMode,steps:seq.steps.slice(0,seq.len),len:seq.len,rate:seq.rate,groove:arp.pat.steps.map(x=>x.on)});
   demoLoad('Groove 04',false); seq.steps[0].p=50; seq.steps[1]=Object.assign({},seq.steps[1],{s:1,r:3}); seq.steps[2]=Object.assign({},seq.steps[2],{s:2,l:3,n:[60,63,67]}); seqSave();
   document.getElementById('seqSlots').children[1].click(); await new Promise(r=>setTimeout(r,100)); seq.steps[3]={s:1,d:4}; seq.len=8; seqSave();
   arp.pat.steps[5].on=!arp.pat.steps[5].on; arp.pat.steps[6].n=3; toggleChords(); junoSet(true);
   const v1=S.sharePayload(); const local=location.origin+location.pathname+'#p='; return {demoLink,demoWant,rows, oldLink:local+await S.pack(JSON.stringify(v1)), newLink:local+await S.pack(JSON.stringify(S.shToV2(v1))),
     want:{fc:P.fc,o1w:P.o1w,chordOn:P.chordOn,juno:juno.on,slot:seq.slot,len:seq.len,step3:seq.steps[3].d,groove5:arp.pat.steps[5].on}};
 });
 console.table(cases.rows); cases.rows.forEach(r=>ok('same '+r.name,r.same));
 ok('allShorter', cases.rows.every(r=>r.v2<=r.v1));
 const t1=cases.rows.reduce((a,r)=>a+r.v1,0), t2=cases.rows.reduce((a,r)=>a+r.v2,0); console.log('total v1',t1,'v2',t2,'saved',Math.round(100-t2/t1*100)+'%');
 for(const [nm,url] of [['old v1 link',cases.oldLink],['new v2 link',cases.newLink]]){
   const q=await b.newPage(); q.on('pageerror',e=>errs.push(nm+': '+e.message)); await q.goto(F+url.slice(url.indexOf('#'))); await q.waitForTimeout(2200);
   const got=await q.evaluate(()=>({fc:P.fc,o1w:P.o1w,chordOn:P.chordOn,juno:juno.on,slot:seq.slot,len:seq.len,step3:seq.steps[3].d,groove5:arp.pat.steps[5].on}));
   const same=JSON.stringify(got)===JSON.stringify(cases.want); console.log(nm,same?'opens OK':'MISMATCH',same?'':JSON.stringify(got)+' want '+JSON.stringify(cases.want)); ok(nm,same); await q.close();
 }
 { const q=await b.newPage(); q.on('pageerror',e=>errs.push('demo link: '+e.message)); await q.goto(F+cases.demoLink.slice(cases.demoLink.indexOf('#'))); await q.waitForTimeout(2200);
   const got=await q.evaluate(()=>JSON.stringify({fc:P.fc,dMode:P.dMode,steps:seq.steps.slice(0,seq.len),len:seq.len,rate:seq.rate,groove:arp.pat.steps.map(x=>x.on)}));
   console.log('demo link (Tape Dub 13 after edits)',got===cases.demoWant?'opens OK':'MISMATCH'); ok('demoLink',got===cases.demoWant); await q.close(); }
 console.log('errors',errs); ok('noErrors',!errs.length);
 console.log(bad.length?'FAIL '+bad.join(', '):'OK'); await b.close();
})();
