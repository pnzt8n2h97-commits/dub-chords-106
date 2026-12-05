// 4 Dec 2026: sequencer REC writes what is heard (chords, arp, XY pad), the XY pad's arp is never saved, mod wheel answers on any sound,
// wheels call the current handler, loop strips are named by instrument.   node tests/fix-4dec.js "$PWD/index.html"
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']}); const errs=[]; let fail=0;
 const ok=(n,c,v)=>{ console.log((c?'ok   ':'FAIL ')+n+(c?'':'  '+JSON.stringify(v))); if(!c)fail++; };
 const page=async()=>{ const p=await b.newPage({viewport:{width:1440,height:900}}); p.on('pageerror',e=>errs.push(e.message)); await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1200); return p; };
 for(const [name,o] of [['chords, arp off',{chord:true}],['3 keys, arp off',{keys:[48,52,55]}],['chords, arp Chord',{chord:true,arp:'Chord'}],['3 keys, arp Chord',{keys:[48,52,55],arp:'Chord'}],['arp run',{chord:true,arp:'Arp'}]]){
  const p=await page(); const r=await p.evaluate(async o=>{ ensureAudio(); await ctx.resume(); const w=ms=>new Promise(r=>setTimeout(r,ms));
   P.chordOn=!!o.chord; setters.arpOn(o.arp?'On':'Off'); if(o.arp)setters.arpPlay(o.arp); arpSync(); arp.pat.steps.forEach(s=>s.on=true);
   seq.steps.forEach(s=>{ s.s=0; delete s.n; }); seqEl.play.click(); await w(4500); const a=beatAnchor; seq.rec=true; seq.recPass.clear();
   const keys=o.keys||[48]; keys.forEach((m,i)=>press('t'+i,m,null)); const heard=keys.flatMap(m=>getNotes(m)); await w(900); keys.forEach((m,i)=>release('t'+i)); seq.rec=false;
   return {heard,got:seq.steps.filter(s=>s.n).map(s=>s.n),anchor:beatAnchor===a}; },o);
  const all=new Set(r.got.flat());
  if(o.arp==='Arp') ok(name+': several steps, only chord notes',r.got.length>=4&&all.size>=3&&[...all].every(n=>r.heard.some(h=>(n-h)%12===0)),r);
  else ok(name+': whole chord recorded'+(o.arp?' on several steps':''),r.got.length>=(o.arp?4:1)&&r.got.slice(o.arp&&o.keys?1:0).every(g=>g.length===r.heard.length),r);
  ok(name+': sequencer beat not moved',r.anchor,r); await p.close();
 }
 let p=await page();
 let r=await p.evaluate(async()=>{ const w=ms=>new Promise(r=>setTimeout(r,ms)); setters.arpOn('Off'); document.getElementById('xyBtn').click(); await w(200); [...document.querySelectorAll('.xypanel button')].find(e=>e.textContent.trim()==='PLAY').click(); await w(200);
   const s=document.querySelector('select[data-p="arpOn"]'); s.value='On'; s.dispatchEvent(new Event('input',{bubbles:true})); s.dispatchEvent(new Event('change',{bubbles:true})); await w(1500); return {live:P.arpOn,saved:snapshot().arpOn}; });
 ok('XY arp on in the pad, not in the saved state',r.live==='On'&&r.saved==='Off',r);
 await p.reload(); await p.waitForTimeout(1500); r=await p.evaluate(()=>P.arpOn); ok('reload with the pad open: arp is off',r==='Off',r);
 r=await p.evaluate(()=>{ ensureAudio(); P.vib=0; P.modVib=0; P.modVcf=0; setMod(1); const a=nodes.vibG.gain.value; P.modVcf=.5; setMod(1); const c=nodes.vibG.gain.value; setMod(0); return {a,c}; });
 ok('mod wheel: light vibrato only when the sound has no wheel settings',Math.abs(r.a-30)<.1&&r.c===0,r);
 r=await p.evaluate(()=>{ let got=null; const o=setBend; setBend=v=>got=v; const el=document.getElementById('bendWheel'), b=el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent('pointerdown',{clientY:b.top+2,bubbles:true,pointerId:1})); setBend=o; return got; });
 ok('wheel calls a replaced handler (the app)',r>.8,r);
 for(const [name,set,want] of [['chords',{chord:true},'CHORDS'],['low notes',{key:36},'BASS'],['high notes',{key:60},'LEAD']]){
  await p.close(); p=await page(); r=await p.evaluate(async o=>{ ensureAudio(); await ctx.resume(); const w=ms=>new Promise(r=>setTimeout(r,ms)); setters.arpOn('Off'); P.chordOn=!!o.chord; clickOn=false; P.bpm=150;
   lp.want=1; await lpStart('first'); for(let i=0;i<150&&lp.state!=='recording';i++)await w(100); press('k',o.key||48,null); await w(500); release('k'); for(let i=0;i<150&&!lp.layers.length;i++)await w(100); await w(300);
   const t=document.querySelector('#loopMix .ltag'); const out={tab:curTab(),tag:lp.layers[0]&&lp.layers[0].tag,shown:t&&t.value,text:document.querySelector('#loopMix .lname').textContent.slice(0,5)}; indexedDB.deleteDatabase('dubChords106.loopDB'); return out; },set);
  ok('strip name for '+name+' = '+want,r.tag===want&&r.shown===want&&!/Layer/.test(r.text),r);
 }
 ok('no page errors',!errs.length,errs); await b.close(); process.exit(fail?1:0);
})();
