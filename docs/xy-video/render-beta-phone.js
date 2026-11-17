// node render-beta-phone.js <take dir> <start> <end>
// Films the REAL beta page (../../beta.html) on an iPhone-sized screen (393x852 @2x): the sign-up flow, then ONE continuous scroll through the whole page.
// Writes a "take" (s/*.jpg, log.json, meta.json) that render3.js lays on the 3D phone (compose-beta.html). t = 0 = first chord of the audio, 124 BPM bar grid.
const {chromium}=require('playwright');const fs=require('fs');
const [,,take,s0,s1]=process.argv;fs.mkdirSync(take+'/s',{recursive:true});
const BAR=60/124*4,N=Math.round(20*BAR*30);
const DRIVER=`
const BAR=60/124*4,T=n=>n*BAR,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=x=>x*x*(3-2*x),L=(a,b,q)=>a+(b-a)*q;
const EMAIL='you@example.com',DLK={};['mac-au','mac-vst3','mac-app','win-vst3','linux-x64','linux-arm64','android-phone','android-tv'].forEach(k=>DLK[k]='#');
const st=document.createElement('style');st.textContent='html{scroll-behavior:auto!important}.btn.press{filter:brightness(1.25);transform:scale(.97)}#ovl{position:fixed;z-index:99;left:50%;top:12px;transform:translateX(-50%);padding:8px 16px;border-radius:999px;background:rgba(21,22,26,.94);border:2px solid var(--c,#e8672a);color:#e9e9e4;font:800 12px/1 Inter,Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;box-shadow:0 0 20px var(--c,#e8672a);opacity:0;white-space:nowrap}';document.head.appendChild(st);
const ov=document.createElement('div');ov.id='ovl';document.body.appendChild(ov);
const absTop=e=>e.getBoundingClientRect().top+scrollY;
const SECT=[['get','THE BETA','#4fe3d6'],['how','3 STEPS','#4fe3d6'],['downloads','DOWNLOADS','#e8672a'],['inside','WHAT\\'S INSIDE','#4fe3d6'],['move','SEE IT MOVE','#f2b632'],['notes','TELL US WHAT BREAKS','#f2b632']];
window.driveT=async function(t){
 window.FXT=t;
 const e=document.getElementById('e'),btn=document.querySelector('#f .btn');
 const n=clamp(Math.floor((t-T(3))/.09),0,EMAIL.length);
 const phase=t>=T(6.7)?4:t>=T(6.4)?3:t>=T(4.75)?2:1;
 if(phase===1){e.value=EMAIL.slice(0,n);stage('signup');}
 else if(phase===2){document.getElementById('sentTo').textContent=EMAIL;stage('inbox');}
 else if(phase===3){stage('confirm');}
 else if(!window.__unl){window.__unl=1;unlock(DLK);}
 btn.classList.toggle('press',t>=T(4.45)&&t<T(4.75));
 const lead=document.querySelector('#get .lead'),dl=document.getElementById('downloads');
 const yForm=Math.max(0,absTop(lead)+lead.offsetHeight-innerHeight*.10),yDl=Math.max(0,absTop(dl)-8),yEnd=document.documentElement.scrollHeight-innerHeight;
 let y=0;
 if(t<T(2))y=0;else if(t<T(3))y=L(0,yForm,sm(clamp((t-T(2))/T(1),0,1)));
 else if(t<T(6.7))y=yForm;
 else if(t<T(7.7))y=L(yForm,yDl,sm(clamp((t-T(6.7))/T(1),0,1)));
 else if(t<T(17.6))y=L(yDl,yEnd,clamp((t-T(7.7))/T(9.9),0,1));
 else y=yEnd;
 scrollTo(0,y);
 if(t>=T(9)){const d=document.querySelector('#help details[data-os="mac"]');if(d&&!window.__o){window.__o=1;}}
 // the loop video: seek to the frame for this moment
 const v=document.querySelector('#move video');
 if(v&&v.readyState>=1&&v.duration){v.pause();const want=(t%v.duration);if(Math.abs(v.currentTime-want)>.02){v.currentTime=want;await new Promise(r=>{const f=()=>{v.removeEventListener('seeked',f);r()};v.addEventListener('seeked',f);setTimeout(r,400)});}}
 // pill: the step, then the section in the middle of the screen
 let pill=null,col='#4fe3d6';
 if(t>=T(3)&&t<T(4.75)){pill='1 · ENTER YOUR EMAIL'}
 else if(phase===2){pill='2 · CHECK YOUR INBOX';col='#f2b632'}
 else if(phase===3){pill='3 · CONFIRM THE LINK';col='#e8672a'}
 else if(phase===4&&t<T(7.7)){pill='4 · DOWNLOADS UNLOCKED'}
 else if(phase===4){const mid=scrollY+innerHeight*.5;let cur=SECT[0];SECT.forEach(s=>{const el=document.getElementById(s[0]);if(el&&absTop(el)<=mid)cur=s});pill=cur[1];col=cur[2];}
 if(pill){ov.style.setProperty('--c',col);ov.textContent=pill;ov.style.opacity=1}else ov.style.opacity=0;
};
`;
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--allow-file-access-from-files']});
const ctx=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const pg=await ctx.newPage();pg.on('pageerror',e=>console.log('PAGEERR',e.message));
await pg.addInitScript(()=>{try{history.replaceState=function(){}}catch(e){}try{localStorage.clear()}catch(e){}
 const real=window.fetch;window.fetch=(u,o)=>{u=String(u);if(u.indexOf('/api/')>=0)return new Promise(()=>{});return real(u,o)}});
await pg.goto('file://'+__dirname+'/../../beta.html');await pg.waitForTimeout(900);
await pg.evaluate(()=>{const v=document.querySelector('#move video');if(v){v.src='file://'+'/home/user/dub-chords-106/beta-loop.mp4';v.preload='auto';v.load();}});
await pg.waitForTimeout(1500);
await pg.addScriptTag({content:DRIVER});
const log=[];
for(let i=+(s0||0);i<Math.min(N,+(s1||1e9));i++){await pg.evaluate(t=>driveT(t),i/30);await pg.screenshot({path:take+'/s/'+String(i).padStart(5,'0')+'.jpg',type:'jpeg',quality:90});}
if(!s0||+s0===0){fs.writeFileSync(take+'/log.json',JSON.stringify(Array.from({length:N},(_,i)=>({i,t:i/30}))));fs.writeFileSync(take+'/vals.json','[]');fs.writeFileSync(take+'/meta.json',JSON.stringify({kind:'beta-phone',bar:BAR,total:N/30,bars:20,onsetLog:0}));}
await b.close();})();
