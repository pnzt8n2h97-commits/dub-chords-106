// 24 Dec 2026: a triplet RATE shows 12 steps per row (one bar of 1/8T), straight rates 16. node tests/triplet-row.js "$PWD/index.html"  -> OK / FAIL
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}), bad=[];
 await Promise.all([['desk',{width:1440,height:900},'?phone=0'],['phone',{width:390,height:844},'?phone=1']].map(async([n,viewport,q])=>{
  const p=await b.newPage({viewport}); p.on('pageerror',e=>bad.push(n+' '+e.message)); await p.goto('file://'+process.argv[2]+q); await p.waitForTimeout(1500); await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();}); await p.waitForTimeout(600);
  const shot=x=>process.env.SHOT?p.screenshot({path:process.env.SHOT+'/tri-'+n+'-'+x+'.png'}):0;
  const st=()=>p.evaluate(()=>({n:seqEl.cells.filter(c=>getComputedStyle(c.el).display!=='none').length,first:seqEl.cells[0].num.textContent,beats:seqEl.cells.slice(0,seqPer()).map((c,i)=>c.el.classList.contains('beat')?i:-1).filter(i=>i>=0).join(),pages:document.getElementById('seqPages').children.length,page:seq.page}));
  const is=(w,a,e)=>{ if(JSON.stringify(a)!==JSON.stringify(e))bad.push(n+' '+w+' '+JSON.stringify(a)+' want '+JSON.stringify(e)); };
  await p.evaluate(()=>{ seqApply({steps:Array.from({length:48},(_,i)=>({s:1,d:i%7})),len:48,rate:'1/16'}); seq.page=0; seqDraw(); }); is('straight',await st(),{n:16,first:'1',beats:'0,4,8,12',pages:3,page:0});
  await p.evaluate(()=>{ seqEl.rate.value='1/8T'; seqEl.rate.onchange(); }); is('1/8T',await st(),{n:12,first:'1',beats:'0,3,6,9',pages:4,page:0});
  await p.evaluate(()=>document.getElementById('seqPages').children[3].click()); is('last bar',await st(),{n:12,first:'37',beats:'0,3,6,9',pages:4,page:3}); await shot('synth');
  is('click a pad',await p.evaluate(()=>{ seqEl.cells[2].pad.click(); return [seq.steps[38].s,seq.cur]; }),[2,38]);
  is('step menu',await p.evaluate(()=>{ seqPop(15); const r=[seq.page,seqEl.cells[3].el.classList.contains('pop')]; seqPopClose(); return r; }),[1,true]);
  is('playhead',await p.evaluate(async()=>{ seq.page=0; seq.follow=true; P.bpm=200; seqEl.play.click(); const seen=new Set(); let wrong=0; for(let k=0;k<170;k++){ await new Promise(r=>setTimeout(r,20)); const c=seqEl.cells.findIndex(c=>c.el.classList.contains('now')); if(c>=0){ seen.add(seq.page); if(c>11)wrong++; } } seqEl.play.click(); return [seen.size>1,wrong]; }),[true,0]);
  await p.evaluate(()=>{ seqEl.rate.value='1/16'; seqEl.rate.onchange(); seq.page=0; seqDraw(); }); is('back to 1/16',await st(),{n:16,first:'1',beats:'0,4,8,12',pages:3,page:0});
  await p.evaluate(()=>{ tabPick('drum'); if(PHONE){ const d=document.querySelector('#pnav [data-nav="drums"]'); if(d)d.click(); } }); await p.waitForTimeout(700);
  const dg=()=>p.evaluate(()=>{ const c=[...document.querySelectorAll(PHONE?'#dgrid .ppads .c':'#dgrid .dgk .c')]; return c.length+' '+(c[0]&&c[0].dataset.i); });
  is('drums straight',await dg(),'16 0'); await p.evaluate(()=>{ seqEl.rate.value='1/8T'; seqEl.rate.onchange(); seqEl.len.value='24'; seqEl.len.onchange(); seq.page=1; seqDraw(); }); is('drums 1/8T bar 2',await dg(),'12 12'); await shot('drums'); }));
 console.log(bad.join('\n')); console.log(bad.length?'FAIL':'OK'); await b.close(); process.exit(bad.length?1:0); })().catch(e=>{ console.error(e); process.exit(1); });
