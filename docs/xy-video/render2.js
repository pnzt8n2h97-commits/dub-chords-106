const {chromium}=require('playwright');const fs=require('fs');
const [,,real,out,page]=process.argv;fs.mkdirSync(out,{recursive:true});
const log=JSON.parse(fs.readFileSync(real+'/log.json'));
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1080,height:1920}});
await pg.goto('file://'+page);const FPS=30,N=13.9*FPS;let j=0;const START=+process.argv[5]||0;
for(let i=START;i<N;i++){const t=i/FPS;j=0;while(j+1<log.length&&log[j+1].t<=t)j++;
 await pg.evaluate(([t,s])=>setT(t,s),[t,'file://'+real+'/s/'+String(log[j].i).padStart(5,'0')+'.jpg']);
 await pg.screenshot({path:out+'/f'+String(i).padStart(4,'0')+'.png'});}
await b.close();})();
