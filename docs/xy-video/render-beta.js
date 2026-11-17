// node render-beta.js <outdir> <vertical|horizontal> <start> <end>   frames of the beta page (copy) driven by setT; t = 0 is the first chord of the audio
const {chromium}=require('playwright');const fs=require('fs');
const [,,out,mode,s0,s1]=process.argv;fs.mkdirSync(out,{recursive:true});
const BAR=60/124*4,N=Math.round(20*BAR*30);
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext(mode==='vertical'?{viewport:{width:360,height:640},deviceScaleFactor:3,isMobile:true,hasTouch:true}:{viewport:{width:1280,height:720},deviceScaleFactor:1.5});
const pg=await ctx.newPage();await pg.goto('file://'+__dirname+'/beta-page.html');await pg.waitForTimeout(500);if(mode==='horizontal')await pg.evaluate(()=>document.body.classList.add('h'));
for(let i=+(s0||0);i<Math.min(N,+(s1||1e9));i++){await pg.evaluate(t=>setT(t),i/30);await pg.screenshot({path:out+'/f'+String(i).padStart(4,'0')+'.png'});}
await b.close();})();
