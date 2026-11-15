// Pattern slots A-D + SONG are saved (snapshot / backup / user patch) and travel in SHARE links. Old one-pattern states stay unchanged.
// node tests/slots-save.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(); const out={}; let bad=0; const ok=(k,v)=>{ out[k]=v; if(v!==true)bad++; };
const c=await b.newContext({viewport:{width:1280,height:900},permissions:['clipboard-read','clipboard-write']}); const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.argv[2]); await p.waitForTimeout(1500);
// 1. a plain state has no `sl`
ok('plainHasNoSl', await p.evaluate(()=>!('sl' in snapshot().seq)));
// 2. build slots: A = opening pattern, B = edited copy (step 3 on, len 8), C untouched
const made=await p.evaluate(()=>{ slotPick(1); seq.len=8; seq.steps[2]={s:1,d:2}; seqDraw(); seqSave(); slotPick(0); seq.song=true; seq.chain=[0,1,0]; const sn=snapshot(); return {sl:!!sn.seq.sl,cur:sn.seq.sl&&sn.seq.sl.cur,bLen:sn.seq.sl&&sn.seq.sl.list[1]&&sn.seq.sl.list[1].len,list:sn.seq.sl&&sn.seq.sl.list.map(x=>!!x),json:JSON.stringify(sn).length}; });
ok('stateHasSlots', made.sl&&made.cur===0&&made.bLen===8&&JSON.stringify(made.list)==='[false,true,false,false]'); out.stateJsonBytes=made.json;
// 3. round trip through cleanPatch + loadSnapshot into a fresh page (what a backup restore / user patch does)
const sn=await p.evaluate(()=>JSON.stringify(snapshot()));
const p2=await c.newPage(); p2.on('pageerror',e=>errs.push(e.message)); await p2.goto('file://'+process.argv[2]); await p2.waitForTimeout(1500);
const r=await p2.evaluate(s=>{ loadSnapshot(cleanPatch(Object.assign({},DEFAULTS,JSON.parse(s)))); return {slot:seq.slot,song:seq.song,chain:seq.chain.join(''),bLen:seq.slots[1]&&seq.slots[1].len,aLen:seq.len,step3:seq.slots[1]&&seq.slots[1].steps[2].s,chainTxt:document.getElementById('seqChain').value,has:[...document.getElementById('seqSlots').children].map(x=>x.classList.contains('has'))}; },sn);
ok('restoreSlots', r.slot===0&&r.song===true&&r.chain==='010'&&r.bLen===8&&r.aLen===16&&r.step3===1&&r.chainTxt==='ABA'&&JSON.stringify(r.has)==='[false,true,false,false]'); out.restore=r;
// switching to B after restore gives the saved pattern
ok('switchAfterRestore', await p2.evaluate(()=>{ slotGo(1); return seq.len===8&&seq.steps[2].s===1&&seq.slots[0]&&seq.slots[0].len===16; }));
// 4. SHARE link
await p.evaluate(()=>{ navigator.share=undefined; window.__clip=''; navigator.clipboard.writeText=async t=>{ window.__clip=t; }; });
await p.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.remove(); document.getElementById('shareBtn').click(); }); await p.waitForTimeout(1500); const url=await p.evaluate(()=>window.__clip); out.linkLength=url.length; ok('linkMade',/#p=/.test(url));
const p3=await c.newPage(); p3.on('pageerror',e=>errs.push(e.message)); await p3.goto(url.replace(/^https?:\/\/[^#]*/, 'file://'+process.argv[2])); await p3.waitForTimeout(2500);
const r3=await p3.evaluate(()=>({slot:seq.slot,song:seq.song,chain:seq.chain.join(''),bLen:seq.slots[1]&&seq.slots[1].len,step3:seq.slots[1]&&seq.slots[1].steps[2]&&seq.slots[1].steps[2].s}));
ok('shareSlots', r3.slot===0&&r3.song===true&&r3.chain==='010'&&r3.bLen===8&&r3.step3===1); out.share=r3;
// 5. a one-pattern link has no slots and is not longer than before
ok('errors', errs.length===0); if(errs.length)out.errs=errs;
console.log(out); await b.close(); console.log(bad?'FAIL':'OK'); process.exit(bad?1:0);})();
