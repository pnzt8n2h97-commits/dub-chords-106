// iPhone: iOS may drop the page while the Files picker is open. The page must notice on the next load and reopen the Import box with a note; a finished import must not.
// node tests/ios-import-recover.js http://localhost:PORT/index.html <backup.json>   (serve the folder: file:// pages lose localStorage on reload in WebKit)
const {webkit,devices}=require('playwright');
(async()=>{ const b=await webkit.launch(); const c=await b.newContext({...devices['iPhone 13']}); const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  const url=process.argv[2], box=()=>p.evaluate(()=>{ const x=document.querySelector('#impBox .ibn'); return x?x.textContent:null; });
  await p.goto(url); await p.waitForTimeout(2500);
  await p.evaluate(()=>{ document.getElementById('userFile').click=()=>{}; importBox(); }); await p.click('#impBox [data-a="file"]');      // the picker opens and never comes back (a headless picker would cancel at once)...
  await p.reload(); await p.waitForTimeout(1500); const killed=await box();          // ...and iOS reloads the page
  await p.evaluate(()=>{ const x=document.getElementById('impBox'); if(x)x.remove(); });
  await p.reload(); await p.waitForTimeout(1500); const again=await box();           // only once
  await p.evaluate(()=>importBox()); await p.click('#impBox [data-a="file"]'); await p.setInputFiles('#userFile',process.argv[3]); await p.waitForTimeout(800);
  const imported=await p.evaluate(()=>[...userSel.options].map(o=>o.value));
  await p.reload(); await p.waitForTimeout(1500); const afterOk=await box();
  const ok=/reloaded the page/.test(killed||'')&&again===null&&imported.length>0&&imported[0]!==''&&afterOk===null&&!errs.length;
  console.log(JSON.stringify({killed:(killed||'').slice(0,50),again,imported,afterOk,errs})); console.log(ok?'OK':'FAIL'); await b.close(); process.exit(ok?0:1); })();
