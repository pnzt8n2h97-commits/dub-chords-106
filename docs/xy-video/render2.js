const {chromium}=require('playwright');const fs=require('fs');
const [,,real,out,page]=process.argv;fs.mkdirSync(out,{recursive:true});
const log=JSON.parse(fs.readFileSync(real+'/log.json')),vals=JSON.parse(fs.readFileSync(real+'/vals.json'));
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:+(process.env.VW||1080),height:+(process.env.VH||1920)}});
await pg.goto('file://'+page);const FPS=30,N=+(process.argv[6]||13.9)*FPS;let j=0;const START=+process.argv[5]||0;
for(let i=START;i<Math.min(N,+(process.argv[7]||1e9));i++){const t=i/FPS;j=0;while(j+1<log.length&&log[j+1].t<=t)j++;
 const v=vals.reduce((a,x)=>Math.abs(x.t-t)<Math.abs(a.t-t)?x:a,vals[0]);
 await pg.evaluate(([t,s,v])=>setT(t,s,v),[t,'file://'+real+'/s/'+String(log[j].i).padStart(5,'0')+'.jpg',v]);
 await pg.screenshot({path:out+'/f'+String(i).padStart(4,'0')+'.png'});}
await b.close();})();
