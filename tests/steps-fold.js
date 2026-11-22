// 21 Nov 2026 (owner): STEPS button on computers folds the step pads (starts open, remembered); phones have no STEPS button.   node tests/steps-fold.js "$PWD/index.html"
const {chromium,devices}=require('playwright');
(async()=>{ const b=await chromium.launch(); const errs=[]; const out={};
 const p=await b.newPage({viewport:{width:1440,height:900}}); p.on('pageerror',e=>errs.push(e.message)); await p.goto('file://'+process.argv[2]); await p.waitForTimeout(1500);
 const vis=()=>p.evaluate(()=>{ const g=document.getElementById('seqGrid'); return g.offsetParent!==null&&g.getBoundingClientRect().height>0; });
 out.btn=await p.evaluate(()=>{ const x=document.getElementById('stepsBtn'); return !!x&&x.offsetParent!==null&&x.textContent.trim(); });
 out.openAtStart=await vis(); out.playBefore=await p.evaluate(()=>document.getElementById('seqPlay').getBoundingClientRect().y);
 await p.click('#stepsBtn'); await p.waitForTimeout(300); out.foldedAfterClick=!(await vis()); out.playStill=await p.evaluate(()=>document.getElementById('seqPlay').offsetParent!==null);
 await p.screenshot({path:__dirname+'/steps-fold-computer.png'});
 await p.reload(); await p.waitForTimeout(1500); out.rememberedFolded=!(await vis());
 await p.click('#stepsBtn'); await p.waitForTimeout(300); out.openAgain=await vis();
 const ph=await b.newPage(devices['iPhone 13']); ph.on('pageerror',e=>errs.push(e.message)); await ph.goto('file://'+process.argv[2]); await ph.waitForTimeout(1500);
 out.phone=await ph.evaluate(()=>({btn:!!document.getElementById('stepsBtn'), grid:document.getElementById('seqGrid').offsetParent!==null}));
 console.log(JSON.stringify(out,null,1));
 const ok=out.btn&&out.openAtStart&&out.foldedAfterClick&&out.playStill&&out.rememberedFolded&&out.openAgain&&!out.phone.btn&&out.phone.grid&&!errs.length;
 console.log('errors',errs); console.log(ok?'PASS':'FAIL'); await b.close(); process.exit(ok?0:1); })();
