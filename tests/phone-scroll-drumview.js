const {chromium,devices}=require('playwright');
(async()=>{
 const b=await chromium.launch(); const c=await b.newContext({...devices['iPhone 13']});
 const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]+'?phone=1'); await p.waitForTimeout(1500);

 await p.evaluate(()=>{const s=document.getElementById('start'); if(s)s.click();}); await p.waitForTimeout(800);
 for(const m of ['drum','kit']){
 await p.evaluate(m=>{scrollTo(0,0); dvMode(m);},m); await p.waitForTimeout(400);
 const r=await p.evaluate(async()=>{ const q=document.getElementById('seq'); let mk=q.nextElementSibling; while(mk&&!mk.offsetHeight)mk=mk.nextElementSibling;
   const fr=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   const out=[]; let pc=false,pY=scrollY,pM=mk.getBoundingClientRect().top,maxJump=0,maxGap=0;
   const ys=[]; for(let y=0;y<=900;y+=3)ys.push(y); for(let y=900;y>=0;y-=3)ys.push(y); for(let y=0;y<=900;y+=3)ys.push(y);
   for(const y of ys){ scrollTo(0,y); await fr(); const c=q.classList.contains('compact'),mt=mk.getBoundingClientRect().top; maxJump=Math.max(maxJump,Math.abs(mt-(pM-(scrollY-pY))));
     if(c)maxGap=Math.max(maxGap,mt-q.getBoundingClientRect().bottom); if(c!==pc)out.push([scrollY,c,Math.round(q.offsetHeight)]); pc=c;pY=scrollY;pM=mt; }
   return {body:document.body.className,toggles:out,maxJump:Math.round(maxJump),maxGap:Math.round(maxGap)};});
 console.log(m,JSON.stringify(r)); }
 console.log('errors',errs); await b.close();})();
