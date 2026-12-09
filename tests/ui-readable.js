// Computers (9 Dec 2026, owner: "very small fonts, buttons changing places"): at each size, Full view with SYNTH + EFFECTS open,
// no visible text is under 9.3 px in CSS (11 px floor x the 0.85 row shrink); also prints the on-screen size after the whole-synth scale (fit()), nothing runs off the side,
// and toolbar buttons don't move when EFFECTS opens or closes.
// node tests/ui-readable.js "$PWD/index.html" [folder for screenshots]
const {chromium}=require('playwright');
const f='file://'+process.argv[2], shots=process.argv[3];
const SIZES=[[900,600],[1050,650],[1280,700],[1315,748],[1512,860],[1728,1000],[1920,960],[2560,1300],[3840,2000]];
(async()=>{ const b=await chromium.launch(); let bad=0;
for(const [w,h] of SIZES){ const p=await (await b.newContext({viewport:{width:w,height:h}})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(f); await p.waitForTimeout(1200); await p.evaluate(()=>document.getElementById('start').click()); await p.waitForTimeout(900);
  const pos=()=>p.evaluate(()=>['shareBtn','viewBtn','wideBtn','bigBtn'].map(i=>{ const e=document.getElementById(i); if(!e||!e.offsetParent)return [-1,-1]; const r=e.getBoundingClientRect(); return [r.x,r.y]; }));
  const moved=(a,c)=>a.some((v,i)=>Math.abs(v[0]-c[i][0])>2||Math.abs(v[1]-c[i][1])>2);      // 1 px sub-pixel jitter is not a move
  const fx=()=>p.click('.fbar[data-d=effects]');
  const p0=await pos(); await fx(); await p.waitForTimeout(900); const p1=await pos();
  const r=await p.evaluate(()=>{ const zoomOf=e=>{ let z=1; for(let x=e;x;x=x.parentElement){ const v=parseFloat(x.style&&x.style.zoom); if(v)z*=v; } return z; };
    let min=99, who='', seen=0;
    for(const e of document.querySelectorAll('#grid *, header *, #seq *')){ if(!e.offsetParent||![...e.childNodes].some(t=>t.nodeType==3&&t.textContent.trim()))continue;
      const s=parseFloat(getComputedStyle(e).fontSize); if(!(s>0))continue; const v=s*zoomOf(e), sc=new DOMMatrix(getComputedStyle(document.querySelector('.synth')).transform).a; if(v<min){ min=v; seen=v*(e.closest('.synth')?sc:1); who=(e.className||e.tagName)+' "'+e.textContent.trim().slice(0,12)+'"'; } }
    return {min:+min.toFixed(1),seen:+seen.toFixed(1),who,overflow:document.documentElement.scrollWidth-innerWidth,phone:document.documentElement.classList.contains('phone'), tempoDrop:document.querySelector('.bpm').getBoundingClientRect().left<document.getElementById('shareBtn').getBoundingClientRect().left}; });
  await fx(); await p.waitForTimeout(900); const p2=await pos();
  const fail=[]; if(r.phone)fail.push('phone layout'); if(r.min<9.3)fail.push('text '+r.min+'px ('+r.who+')'); if(r.overflow>1)fail.push('runs off the side '+r.overflow); if(r.tempoDrop)fail.push('TEMPO dropped off the toolbar row');
  if(moved(p0,p1)||moved(p0,p2))fail.push('buttons moved: '+JSON.stringify([p0,p1,p2])); if(errs.length)fail.push('errors '+errs.join('; '));
  if(fail.length)bad++; console.log((fail.length?'FAIL ':'ok   ')+(w+'x'+h).padEnd(10)+' min text '+r.min+'px (on screen '+r.seen+'px) '+r.who+(fail.length?'  <- '+fail.join(', '):''));
  if(shots){ await fx(); await p.waitForTimeout(900); await p.screenshot({path:shots+'/ui-'+w+'x'+h+'.png',fullPage:true}); }
  await p.context().close(); }
await b.close(); console.log(bad?'FAIL':'OK'); process.exit(bad?1:0); })();
