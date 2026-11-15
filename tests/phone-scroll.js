const {chromium,devices}=require('playwright');
(async()=>{
 for(const dev of ['iPhone 13','iPhone SE']){
 const b=await chromium.launch(); const c=await b.newContext({...devices[dev]});
 const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]+'?phone=1'); await p.waitForTimeout(1500);
 await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();}); await p.waitForTimeout(800);
 const run=(steps)=>p.evaluate(async(steps)=>{ const q=document.getElementById('seq'); let m=q.nextElementSibling; while(m&&!m.offsetHeight)m=m.nextElementSibling;
   const fr=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   let toggles=0,maxJump=0,pc=q.classList.contains('compact'),pY=scrollY,pM=m.getBoundingClientRect().top, gaps=0;
   for(const y of steps){ scrollTo(0,y); await fr(); const c=q.classList.contains('compact'),mt=m.getBoundingClientRect().top; maxJump=Math.max(maxJump,Math.abs(mt-(pM-(scrollY-pY))));
     if(c!==pc)toggles++; if(c){ const qb=q.getBoundingClientRect().bottom; if(mt-qb>16)gaps++; } pc=c;pY=scrollY;pM=mt; }
   return {toggles,maxJump:Math.round(maxJump),gapFrames:gaps,end:q.classList.contains('compact')};},steps);
 const R=(a,b,s)=>{const o=[];for(let y=a;s>0?y<=b:y>=b;y+=s)o.push(y);return o;};
 const thr=await p.evaluate(async()=>{ for(let y=0;y<1500;y+=2){scrollTo(0,y); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); if(document.getElementById('seq').classList.contains('compact'))return y;} });
 await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(100);
 console.log(dev,'shrinks at',thr);
 console.log(' slow 2px down+up', JSON.stringify(await run(R(0,900,2).concat(R(900,0,-2)))));
 console.log(' jitter +-6 around threshold x40', JSON.stringify(await run(Array.from({length:80},(_,i)=>thr+(i%2?6:-6)))));
 console.log(' flicks 150px', JSON.stringify(await run(R(0,1200,150).concat(R(1200,0,-150)))));
/*
 const dv=await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/DRUM VIEW/i.test(x.textContent)&&x.offsetParent); if(b){b.click();return true} return false});
 await p.waitForTimeout(400);
 console.log(' drum view btn',dv,'body.dv',await p.evaluate(()=>document.body.classList.contains('dv')));
 console.log(' drum view down+up', JSON.stringify(await run(R(0,900,4).concat(R(900,0,-4)))));
 console.log(' drum view again', JSON.stringify(await run(R(0,900,4).concat(R(900,0,-4)))));
*/ console.log(" errors",errs); await b.close(); }})();
