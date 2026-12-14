// 16 Nov 2026: FOLDING BARS step 1 (phones). iPhone 13 / SE / 15 Pro Max: opens with PATTERN, SOUND, RECORD folded, keyboard on the first screen under the knobs,
// SHARE + PLAY + REC visible; a tap on PATTERN opens it and the choice survives a reload; Simple view at 1440 opens PATTERN (it fits); computers: tests/fold-computer.js.
// node tests/fold-phone.js "$PWD/index.html"
const {chromium,devices}=require('playwright');
(async()=>{
 const b=await chromium.launch(); const errs=[], out={}, bad=[], ok=(n,c)=>{ out[n]=!!c; if(!c)bad.push(n); };
 const open=async(ctx,q)=>{ const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); await p.goto('file://'+process.argv[2]+(q||'')); await p.waitForTimeout(1500);
   await p.addStyleTag({content:'#start{display:none!important}'}); await p.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.click(); }); await p.waitForTimeout(700); return p; };
 const vis=(p,sel)=>p.evaluate(s=>{ const e=document.querySelector(s); return !!e&&!!e.offsetParent&&e.getBoundingClientRect().height>0; },sel);
 for(const [n,dev] of [['iPhone 13',devices['iPhone 13']],['iPhone SE',devices['iPhone SE']],['iPhone 15 Pro Max',devices['iPhone 15 Pro Max']]]){
   const c=await b.newContext(dev); let p=await open(c);
   const st=await p.evaluate(()=>({fold:window.__fold, seqBottom:Math.round(document.getElementById('seq').getBoundingClientRect().bottom), kbH:Math.round(document.querySelector('.kbrow').getBoundingClientRect().height), keyTop:Math.round(keyEls[0].getBoundingClientRect().top), vh:innerHeight}));
   out[n]=st; ok(n+' foldedOnOpen',st.fold==='pattern:shut scope:open sound:shut record:shut');
   ok(n+' playRecShareVisible',await vis(p,'#seqPlay')&&await vis(p,'#seqRec')&&await vis(p,'#shareBtn')&&(await vis(p,'.fpat')||await vis(p,'.tbMore>button')));      // 14 Dec: on the phone PATTERN lives under the ••• menu
   const ig=await p.evaluate(()=>{ const a=document.getElementById('igLink'), r=a.getBoundingClientRect(), af=getComputedStyle(a,'::after'), s=document.getElementById('seq').getBoundingClientRect();
     return {vis:!!a.offsetParent&&r.width>0, inSeq:r.top>=s.top&&r.bottom<=s.bottom, href:a.href, tapW:r.width-2*parseFloat(af.left), tapH:r.height-2*parseFloat(af.top), right:r.right<=innerWidth}; });
   out[n+' instagram']=ig; ok(n+' instagramVisible',ig.vis&&ig.inSeq&&ig.right&&ig.href==='https://www.instagram.com/dubchords106/'&&ig.tapW>=44&&ig.tapH>=44);      // 16 Nov fix: always visible, no bar opened
   if(n==='iPhone 13'){ const pm=await p.evaluate(async()=>{      // every synth section is in a phone card (Poly-mod was missing until 16 Nov) and its controls work
       const orphans=[...document.querySelectorAll('#grid .sec, .grp .sec')].filter(sc=>!(sc.dataset.t||'').startsWith('J ')&&!sc.closest('.grp')).map(sc=>(sc.querySelector('h2')||{}).textContent);
       const sec=[...document.querySelectorAll('.grp .sec')].find(sc=>/^poly-mod/i.test(((sc.querySelector('h2')||{}).textContent||'').trim())); const sel=sec&&sec.querySelector('select');
       let set=false; if(sel){ const v=[...sel.options].map(o=>o.value).find(v=>v!==sel.value); sel.value=v; sel.dispatchEvent(new Event('change',{bubbles:true})); set=P.pmDest===v; }
       return {orphans,inCard:!!sec&&/oscillators/i.test(sec.closest('.grp').querySelector('.gh').textContent),set}; });
     out.polymod=pm; ok('polyModOnPhone',!pm.orphans.length&&pm.inCard&&pm.set); }
   ok(n+' clipInDrawer',!(await vis(p,'#clipBtn'))&&!(await vis(p,'#seqRate')));
   if(n!=='iPhone SE')ok(n+' keysOnFirstScreen',st.seqBottom<=st.keyTop+2);      // the piano keys are fully visible under the knobs (on iPhone 13 the OCT -/+ strip above them is covered); SE 1st gen (320x568): the knobs still cover the top of the keys (known)
   if(n!=='iPhone 15 Pro Max'){      // SCOPE: open by default, draws a real waveform while a demo plays, no drawing while folded or while the page is hidden
     await p.click('#seqPlay'); await p.waitForTimeout(1800);
     await p.evaluate(()=>{ const c=document.getElementById('pscope'); scrollTo(0,Math.max(0,c.getBoundingClientRect().top+scrollY-200)); }); await p.waitForTimeout(800);
     const sc=await p.evaluate(async()=>{ const c=document.getElementById('pscope'), W=c.width, H=c.height, d=c.getContext('2d').getImageData(0,0,W,H).data;
       let lit=0, rows=new Set(); for(let y=0;y<H;y++)for(let x=0;x<W;x+=2){ const i=(y*W+x)*4; if(d[i+1]>150&&d[i+3]>200){ lit++; rows.add(y); } }
       const sleep=ms=>new Promise(r=>setTimeout(r,ms)), d0=__pscopeDraws; await sleep(500); const running=__pscopeDraws-d0;
       foldTap(fold.D.find(x=>x.id==='scope')); await sleep(100); const f0=__pscopeDraws; await sleep(600); const folded=__pscopeDraws-f0; foldTap(fold.D.find(x=>x.id==='scope'));
       await sleep(100); Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); const h0=__pscopeDraws; await sleep(600); const hidden=__pscopeDraws-h0; delete document.hidden;
       return {W,H,cssW:c.clientWidth,cssH:c.clientHeight,dpr:devicePixelRatio,lit,rows:rows.size,running,folded,hidden,memScope:fold.mem.scope}; });
     out[n+' scope']=sc; ok(n+' scopeSharp',sc.W===Math.round(sc.cssW*Math.min(2,sc.dpr))&&sc.H===Math.round(sc.cssH*Math.min(2,sc.dpr))&&sc.cssH>=56&&sc.cssH<=72);      // drawn at the screen's pixel density (max 2), 56-72 px tall ok(n+' scopeWaveform',sc.lit>50&&sc.rows>6);
     ok(n+' scopeDrawsWhenOpen',sc.running>=8); ok(n+' scopeIdleWhenFolded',sc.folded===0); ok(n+' scopeIdleWhenHidden',sc.hidden===0); ok(n+' scopeFoldRemembered',sc.memScope===true);
     await p.click('#seqPlay'); await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(300);
   }
   if(await vis(p,'.fpat'))await p.click('.fpat'); else { await p.click('.tbMore>button'); await p.waitForTimeout(150); await p.click('.ptItem'); } await p.waitForTimeout(200); ok(n+' patternOpens',await vis(p,'#seqRate')&&(await vis(p,'#clipBtn')||(await vis(p,'.tbMore>button')&&await p.evaluate(()=>!!document.getElementById('clipBtn')))));   // iPhone top bar (11 Dec): CLIP lives in the ••• menu
   await p.click('.fbar[data-d="sound"]'); await p.waitForTimeout(200); ok(n+' soundOpens',await vis(p,'#tabPre'));
   await p.reload(); await p.waitForTimeout(1500); await p.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.click(); }); await p.waitForTimeout(700);
   ok(n+' remembered',await p.evaluate(()=>window.__fold)==='pattern:shut scope:open sound:open record:shut');      // 14 Dec: the portrait phone's PATTERN always starts folded (it lives under •••)
   // view switch to Full: no bars, nothing folded
   await p.evaluate(()=>document.getElementById('viewBtn').click()); await p.waitForTimeout(500);
   ok(n+' fullViewHasComputerBars',await p.evaluate(()=>!document.documentElement.classList.contains('phone')&&!!document.querySelector('.fbar[data-d=effects]').offsetParent&&!document.querySelector('.fbar[data-d=synth]').offsetParent&&!document.querySelector('.fbar[data-d=scope]').offsetParent));      // since step 2 the full view folds too
   await c.close();
 }
 // KEYBOARD INSIDE THE VISIBLE SCREEN (16 Nov fix): iPhone 15 added to the home screen (393x852) and in Safari with its bars (393x659 / 393x739 / landscape 852x330),
 // iPhone SE 375x548 and 15 Pro Max 430x740 with bars: the keys end at or above the visible bottom, at the top of the page, mid-scroll, at the end, and in Drum view.
 for(const [n,w,h,dev] of [['iPhone 15 home screen',393,852,'iPhone 15'],['iPhone 15 Safari bars',393,659,'iPhone 15'],['iPhone 15 Safari bars small',393,739,'iPhone 15'],['iPhone 15 landscape Safari',852,330,'iPhone 15 landscape'],['iPhone SE Safari',375,548,'iPhone SE (3rd gen)'],['iPhone 15 Pro Max Safari',430,740,'iPhone 15 Pro Max']]){
   const d=devices[dev]||devices['iPhone 15']; const c=await b.newContext({...d,viewport:{width:w,height:h}}); const p=await open(c);
   const kb=await p.evaluate(async()=>{ const sleep=ms=>new Promise(r=>setTimeout(r,ms)), r=[], H=innerHeight;
     const m=tag=>{ const k=document.querySelector('.kbrow').getBoundingClientRect(), key=keyEls[0].getBoundingClientRect(); r.push({tag,kbBottom:Math.round(k.bottom),keyBottom:Math.round(key.bottom),keyH:Math.round(key.height),H}); };
     m('top'); scrollTo(0,document.documentElement.scrollHeight/2); await sleep(250); m('mid'); scrollTo(0,1e6); await sleep(250); m('end');
     scrollTo(0,0); demoLoad('Kick · 909 four on the floor',true); await sleep(400); m('drum view'); return r; });
   out[n+' keyboard']=kb; ok(n+' keysInside',kb.every(x=>x.kbBottom<=x.H+1&&x.keyBottom<=x.H&&x.keyH>=60)); await c.close();
 }
 { const c=await b.newContext({viewport:{width:1440,height:900}}); const p=await open(c,'?phone=1'); out.simple=await p.evaluate(()=>window.__fold); ok('simpleInstagramVisible',await p.evaluate(()=>{ const a=document.getElementById('igLink'); return !!a.offsetParent&&/@dubchords106/.test(a.textContent)&&getComputedStyle(a).fontSize!=='0px'; })); ok('simplePatternOpen',/pattern:open/.test(out.simple)&&/scope:open/.test(out.simple)); await c.close(); }
 { const c=await b.newContext({viewport:{width:1440,height:900}}); const p=await open(c,'?phone=0');
   ok('computerHasNoScopeBar',await p.evaluate(()=>!document.querySelector('.fbar[data-d=scope]').offsetParent&&!document.getElementById('pscope').offsetParent)); await c.close(); }      // computers: see tests/fold-computer.js
 ok('noErrors',!errs.length);
 console.log(JSON.stringify(out,null,1)); console.log('errors',errs); console.log(bad.length?'FAIL '+bad.join(', '):'OK'); await b.close();
})();
