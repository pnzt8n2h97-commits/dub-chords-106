// node render-card.js <outdir> <w> <h> <mode intro|outro> <demo> <seconds>  -> transparent PNGs (alpha), the card fades over the live video
const {chromium}=require('playwright');const fs=require('fs');
const [,,out,w,h,mode,demo,secs,variant]=process.argv;fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:+w,height:+h}});
await pg.goto('file://'+__dirname+'/card.html?m='+mode+'&d='+encodeURIComponent(demo||'')+(variant?'&v='+variant:''));
const FPS=30,N=Math.round(+secs*FPS);
for(let i=0;i<N;i++){await pg.evaluate(([t,l])=>setT(t,l),[i/FPS,+secs]);await pg.screenshot({path:out+'/f'+String(i).padStart(4,'0')+'.png',omitBackground:true});}
await b.close();})();
