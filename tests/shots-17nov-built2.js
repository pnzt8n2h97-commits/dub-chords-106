// Real-app screenshots of the synth-first layout (17 Nov 2026): node tests/shots-17nov-built2.js "$PWD/index.html" docs/screens-17nov-built2 [nameSubstring]
// Per size: as opened (keys open if they fit, effects folded) and with EFFECTS opened (keyboard folds, page scrolls).
const {chromium,devices}=require('playwright'); const f='file://'+process.argv[2], out=process.argv[3], only=process.argv[4];
const S=(n,w,h,d)=>[n,{viewport:{width:w,height:h},deviceScaleFactor:d}];
const SIZES=[S('mbp16-1728x1117',1728,1117,2),S('mbp14-1512x982',1512,982,2),S('w1440x900',1440,900,2),S('w1920x1080',1920,1080,1),S('w2560x1440',2560,1440,1),S('ultrawide-3440x1440',3440,1440,1),S('4k-3840x2160',3840,2160,1),
 ['ipad-1024x1366',{...devices['iPad Pro 11'],viewport:{width:1024,height:1366},deviceScaleFactor:2}],S('plugin-1920x1080',1920,1080,1),S('plugin-1600x900',1600,900,1)];
(async()=>{ const b=await chromium.launch(); const rep=[];
for(const [name,o] of SIZES){ if(only&&!name.includes(only))continue; const mobile=!!o.isMobile;
  const c=await b.newContext(o); const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto(f+(mobile?'':'?phone=0')); await p.waitForTimeout(800); await p.mouse.click(4,4).catch(()=>{}); await p.waitForTimeout(900);
  await p.addStyleTag({content:'#start{display:none!important}'}); await p.evaluate(()=>{ try{demoLoad('Tape Dub 13',true);}catch(e){} }); await p.waitForTimeout(1500);
  const st=async()=>p.evaluate(()=>({sf:window.__sf,fold:window.__fold,scrollH:document.documentElement.scrollHeight,H:innerHeight,overflowX:document.documentElement.scrollWidth>innerWidth+1}));
  const a=await st(); console.log(name,JSON.stringify(a)); await p.screenshot({path:`${out}/${name}__1-keys.png`}); if(a.scrollH>a.H+4)await p.screenshot({path:`${out}/${name}__1-keys__fullpage.png`,fullPage:true});
  await p.evaluate(()=>{ fold.D.find(d=>d.id==='effects').bar.click(); }); await p.waitForTimeout(700); const e=await st(); await p.screenshot({path:`${out}/${name}__2-effects.png`}); await p.screenshot({path:`${out}/${name}__2-effects__fullpage.png`,fullPage:true});
  console.log(name,JSON.stringify({a,e,errs})); rep.push([name,a,e,errs]); await c.close(); }
require('fs').writeFileSync(out+'/report.json',JSON.stringify(rep,null,1)); await b.close(); })();
