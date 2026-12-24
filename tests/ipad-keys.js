// iPad sideways: the keyboard is on the screen when the app opens, while scrolling, and can be played (24 Dec 2026).   node tests/ipad-keys.js "$PWD/index.html" [folder for pictures]
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--mute-audio']}); let bad=0; await Promise.all([[1194,834],[1180,820],[1024,768],[1366,1024],[1133,744]].map(async([w,h])=>{
 const p=await(await b.newContext({viewport:{width:w,height:h},screen:{width:w,height:h},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15'})).newPage(), er=[]; p.on('pageerror',e=>er.push(e.message)); await p.goto('file://'+process.argv[2]); await p.waitForTimeout(2200);
 await p.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.click(); });
 const see=()=>p.evaluate(()=>{ const r=document.getElementById('kbd').getBoundingClientRect(), e=document.elementFromPoint(innerWidth/2,r.bottom-14); return r.height>90&&r.top>0&&r.bottom<=innerHeight+1&&!!e&&!!e.closest('#kbd'); });
 const at=async y=>{ await p.evaluate(y=>scrollTo(0,y),y); await p.waitForTimeout(150); return see(); };
 const a=await at(0), m=await at(300); if(process.argv[3])await p.screenshot({path:process.argv[3]+'/k-'+w+'.png'}); const z=await at(99999);
 const last=await p.evaluate(()=>{ const k=document.querySelector('.kbrow').getBoundingClientRect().top; return [...document.querySelectorAll('.fbar')].filter(b=>b.getClientRects().length).every(b=>b.getBoundingClientRect().bottom<=k+1); });      // nothing hides under the keys at the end of the page
 const play=await p.evaluate(()=>{ const r=document.getElementById('kbd').getBoundingClientRect(), e=document.elementFromPoint(innerWidth/2,r.bottom-14), o={bubbles:true,pointerId:1,isPrimary:true,button:0,clientX:innerWidth/2,clientY:r.bottom-14}; e.dispatchEvent(new PointerEvent('pointerdown',o)); const n=document.querySelectorAll('#kbd .act').length; e.dispatchEvent(new PointerEvent('pointerup',o)); window.dispatchEvent(new PointerEvent('pointerup',o)); return n>0; });
 const ok=a&&m&&z&&last&&play&&!er.length; if(!ok)bad++; console.log((ok?'ok  ':'BAD ')+w+'x'+h,JSON.stringify({open:a,scrolled:m,end:z,nothingHidden:last,play,er})); }));
 console.log(bad?'FAIL':'PASS'); await b.close(); process.exit(bad?1:0); })();
