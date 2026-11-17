const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1280,height:720}});
await pg.goto('file://'+process.argv[3]);const FPS=30,N=14*FPS;
for(let i=0;i<N;i++){await pg.evaluate(t=>setT(t),i/FPS);await pg.screenshot({path:out+'/f'+String(i).padStart(4,'0')+'.png'});}
await b.close();})();
