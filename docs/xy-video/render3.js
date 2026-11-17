// node render3.js <take dir> <out dir> <page(.html?query)> <start frame> <end frame>
// Frame i is output time t = i/30 s measured from the first chord of the take (audio master). The picture shown is the one the app drew at that moment (minus VSHIFT, the app's playhead leads the sound by ~0.11 s).
const {chromium}=require('playwright');const fs=require('fs');
const [,,take,out,page,s0,s1]=process.argv;fs.mkdirSync(out,{recursive:true});
const log=JSON.parse(fs.readFileSync(take+'/log.json')),vals=JSON.parse(fs.readFileSync(take+'/vals.json')),meta=JSON.parse(fs.readFileSync(take+'/meta.json'));
const VSHIFT=+(process.env.VSHIFT||-0.11),N=Math.round(meta.total*30);
const last=(arr,tl)=>{let lo=0,hi=arr.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(arr[m].t<=tl)lo=m;else hi=m-1;}return arr[lo];};
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:+(process.env.VW||1080),height:+(process.env.VH||1920)}});
await pg.goto('file://'+page);
for(let i=+(s0||0);i<Math.min(N,+(s1||1e9));i++){const t=i/30,tl=meta.onsetLog+t+VSHIFT;const fr=last(log,tl),v=last(vals,tl);
 await pg.evaluate(([t,s,v])=>setT(t,s,v),[t,'file://'+take+'/s/'+String(fr.i).padStart(5,'0')+'.jpg',v]);
 await pg.screenshot({path:out+'/f'+String(i).padStart(4,'0')+'.png'});}
await b.close();})();
