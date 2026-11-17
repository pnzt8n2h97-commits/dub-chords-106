// Screenshot sweep (17 Nov 2026): node tests/shots-17nov.js "$PWD/index.html" docs/screens-17nov [onlyNameSubstring]
const {chromium,devices}=require('playwright'); const fs=require('fs');
const f='file://'+process.argv[2], out=process.argv[3], only=process.argv[4];
const S=(n,w,h,d)=>[n,{viewport:{width:w,height:h},deviceScaleFactor:d}];
const SIZES=[S('mbp16-1728x1117',1728,1117,2),S('mbp14-1512x982',1512,982,2),S('laptop13-1280x800',1280,800,2),S('w1440x900',1440,900,2),S('w1920x1080',1920,1080,2),S('w2560x1440',2560,1440,1),S('ultrawide-3440x1440',3440,1440,1),S('4k-3840x2160',3840,2160,1),
 ['ipad-1024x1366',{...devices['iPad Pro 11'],viewport:{width:1024,height:1366},deviceScaleFactor:2}],['iphone15-393x852',{...devices['iPhone 15'],deviceScaleFactor:2}],['iphone15-sideways',{...devices['iPhone 15 landscape'],deviceScaleFactor:2}]];
const BARS=['synth','effects','sound','pattern','record'];
(async()=>{ const b=await chromium.launch();
for(const [name,o] of SIZES){ if(only&&!name.includes(only))continue;
  const mobile=!!o.isMobile; const url=f+(mobile?'':'?phone=0');
  const c=await b.newContext(o); const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  const shot=async(tag,full)=>{ await p.waitForTimeout(500); await p.screenshot({path:`${out}/${name}__${tag}.png`,fullPage:!!full}); };
  const prep=async()=>{ await p.goto(url); await p.waitForTimeout(800); await p.mouse.click(o.viewport.width/2,o.viewport.height/2).catch(()=>{});
    await p.waitForTimeout(900); await p.addStyleTag({content:'#start{display:none!important}'}); await p.evaluate(()=>{ try{demoLoad('Tape Dub 13',true);}catch(e){} }); await p.waitForTimeout(1500); };
  await prep();
  const bars=await p.evaluate(()=>[...document.querySelectorAll('.fbar')].filter(e=>e.offsetParent).map(e=>e.dataset.d).concat(document.querySelector('.fpat')&&document.querySelector('.fpat').offsetParent?['pattern']:[]));
  const st=await p.evaluate(()=>{ const de=document.documentElement; return {cls:de.className,zoom:document.body.style.zoom,scrollH:de.scrollHeight,innerH:innerHeight,open:fold.D.filter(d=>d.open&&d.bar&&d.bar.offsetParent).map(d=>d.id)}; });
  console.log(name,JSON.stringify(st),'bars:',bars.join(','));
  await shot('0-as-opened-screen',false); await shot('0-as-opened-fullpage',true);
  // one bar open at a time (all others folded)
  for(const id of BARS){ if(!bars.includes(id))continue;
    await p.evaluate(id=>{ fold.D.filter(d=>(d.bar||d.btn)&&(d.bar||d.btn).offsetParent).forEach(d=>foldSet(d,d.id===id)); foldRefit(); scrollTo(0,0); },id); await shot('1-only-'+id,true); }
  await p.evaluate(()=>{ fold.D.filter(d=>(d.bar||d.btn)&&(d.bar||d.btn).offsetParent).forEach(d=>foldSet(d,true)); foldRefit(); scrollTo(0,0); }); await shot('2-all-open',true);
  await p.evaluate(()=>{ fold.D.filter(d=>(d.bar||d.btn)&&(d.bar||d.btn).offsetParent).forEach(d=>foldSet(d,false)); foldRefit(); scrollTo(0,0); }); await shot('3-all-folded',true);
  if(!mobile&&name.startsWith('mbp16')||name.startsWith('w1920')){
    // Simple + Juno + DeepMind views
    await prep(); await p.evaluate(()=>document.getElementById('junoView').click()); await p.waitForTimeout(800); await shot('4-juno-view',true);
    await p.evaluate(()=>document.getElementById('dmView').click()); await p.waitForTimeout(800); await shot('5-deepmind-view',true);
    await p.goto(f+'?phone=1'); await p.waitForTimeout(800); await p.mouse.click(300,300); await p.waitForTimeout(900); await p.addStyleTag({content:'#start{display:none!important}'}); await p.evaluate(()=>{ try{demoLoad('Tape Dub 13',true);}catch(e){} }); await p.waitForTimeout(1500); await shot('6-simple-view-screen',false); await shot('6-simple-view-fullpage',true);
  }
  if(errs.length)console.log('  errors:',errs.join('; '));
  await c.close(); }
await b.close(); })();
