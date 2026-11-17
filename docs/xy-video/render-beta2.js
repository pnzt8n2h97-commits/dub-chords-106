// node render-beta2.js <outdir> <vertical|horizontal> <start> <end>
// Films the REAL beta page (../../beta.html, the redesign) with the two API calls stubbed. t = 0 is the first chord of the audio (bar grid 124 BPM).
// Timeline (bars): 2-3 scroll to the form, 3-4.3 type the email, 4.6 click, 4.75 "check your inbox", 6.4 "confirming", 6.7 unlocked + scroll to the downloads,
// 7.8-15.4 each platform card lights up with its name, 15.4-17.8 the install help.
const {chromium}=require('playwright');const fs=require('fs');
const [,,out,mode,s0,s1]=process.argv;fs.mkdirSync(out,{recursive:true});
const BAR=60/124*4,N=Math.round(20*BAR*30);
const DRIVER=`
const BAR=60/124*4,T=n=>n*BAR,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=x=>x*x*(3-2*x),L=(a,b,q)=>a+(b-a)*q;
const EMAIL='you@example.com',DLK={};['mac-au','mac-vst3','mac-app','win-vst3','linux-x64','linux-arm64','android-phone','android-tv'].forEach(k=>DLK[k]='#');
const st=document.createElement('style');st.textContent='html{scroll-behavior:auto!important}.card.hi{border-color:#f2b632!important;box-shadow:0 0 0 2px rgba(242,182,50,.35),0 0 44px rgba(242,182,50,.28),0 24px 48px rgba(0,0,0,.45)!important}#ovl{position:fixed;z-index:99;left:50%;top:14px;transform:translateX(-50%);padding:9px 18px;border-radius:999px;background:rgba(21,22,26,.94);border:2px solid var(--c,#e8672a);color:#e9e9e4;font:800 13px/1 Inter,Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;box-shadow:0 0 22px var(--c,#e8672a);opacity:0;white-space:nowrap}.btn.press{filter:brightness(1.25);transform:scale(.97)}.hero .st label{}';document.head.appendChild(st);
const ov=document.createElement('div');ov.id='ovl';document.body.appendChild(ov);
let Y0=null;
const absTop=e=>e.getBoundingClientRect().top+scrollY;
window.driveT=function(t){
 window.FXT=t;
 const e=document.getElementById('e'),btn=document.querySelector('#f .btn');
 const n=clamp(Math.floor((t-T(3))/.09),0,EMAIL.length);
 const phase=t>=T(6.7)?4:t>=T(6.4)?3:t>=T(4.75)?2:1;
 if(phase===1){e.value=EMAIL.slice(0,n);stage('signup');}
 else if(phase===2){document.getElementById('sentTo').textContent=EMAIL;stage('inbox');}
 else if(phase===3){stage('confirm');}
 else{ if(!window.__unl){window.__unl=1;unlock(DLK);} }
 const cards=[...document.querySelectorAll('#cards .card')];      // after unlock(): it re-renders the cards
 btn.classList.toggle('press',t>=T(4.45)&&t<T(4.75));
 // scroll
 const vert=innerWidth<700,form=document.getElementById('f'),dl=document.getElementById('downloads'),help=document.getElementById('help');
 const lead=document.querySelector('#get .lead');
 const yForm=vert?Math.max(0,absTop(lead)+lead.offsetHeight-innerHeight*.10):0;      // the form hides after the click, so follow the always-visible lead text
 const cy=i=>{const c=cards[i];return absTop(c)+c.offsetHeight/2-innerHeight/2};
 const yDl=Math.max(0,absTop(dl)+(vert?150:60));
 const yHelp=Math.max(0,absTop(help)-innerHeight*(vert?.12:.18));
 let y=0;
 if(t<T(2))y=0;else if(t<T(3))y=L(0,yForm,sm(clamp((t-T(2))/T(1),0,1)));
 else if(t<T(6.7))y=yForm;
 else if(t<T(7.8))y=L(yForm,vert?clamp(cy(0),0,1e6):yDl,sm(clamp((t-T(6.7))/T(1.1),0,1)));
 else if(t<T(15.4)){const k=(t-T(7.8))/T(1.9),i=clamp(Math.floor(k),0,3),f=k-i;
   if(vert){const a=cy(i),b=cy(Math.min(3,i+1));y=f<.55||i===3?a:L(a,b,sm((f-.55)/.45));}else y=yDl;}
 else if(t<T(17)){y=L(vert?cy(3):yDl,yHelp,sm(clamp((t-T(15.4))/T(1.4),0,1)));}
 else y=yHelp;
 scrollTo(0,y);
 const k=Math.floor((t-T(7.8))/T(1.9));cards.forEach((c,i)=>c.classList.toggle('hi',phase===4&&t>=T(7.8)&&t<T(15.4)&&i===k));
 const NAMES=['MAC · AUDIO UNIT · VST3 · APP','WINDOWS · VST3','LINUX · VST3 + APP','ANDROID · PHONE · TV'],COLS=['#e8672a','#2f7fc1','#4fe3d6','#f2b632'];
 let pill=null,col='#4fe3d6';
 if(t>=T(3)&&t<T(4.75)){pill='1 · ENTER YOUR EMAIL';col='#4fe3d6'}
 else if(phase===2){pill='2 · CHECK YOUR INBOX';col='#f2b632'}
 else if(phase===3){pill='3 · CONFIRM THE LINK';col='#e8672a'}
 else if(phase===4&&t<T(7.8)){pill='4 · DOWNLOADS UNLOCKED';col='#4fe3d6'}
 else if(phase===4&&t<T(15.4)&&k>=0&&k<4){pill=NAMES[k];col=COLS[k]}
 else if(phase===4&&t>=T(15.4)&&t<T(17.8)){pill='HOW TO INSTALL';col='#f2b632'}
 if(pill){ov.style.setProperty('--c',col);ov.textContent=pill;ov.style.opacity=1}else ov.style.opacity=0;
 if(t>=T(15.4)){const d=document.querySelector('#help details[data-os="mac"]');if(d)d.open=true;}
};
window.LINKS_RESET=function(){LINKS_STATE_RESET()};
`;
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext(mode==='vertical'?{viewport:{width:360,height:640},deviceScaleFactor:3,isMobile:true,hasTouch:true}:{viewport:{width:1920,height:1080},deviceScaleFactor:1});
const pg=await ctx.newPage();pg.on('pageerror',e=>console.log('PAGEERR',e.message));
await pg.addInitScript(()=>{try{history.replaceState=function(){}}catch(e){}try{localStorage.clear()}catch(e){}
 const real=window.fetch;window.fetch=(u,o)=>{u=String(u);if(u.indexOf('/api/')>=0)return new Promise(()=>{});return real(u,o)}});
await pg.route('**/beta-synth.jpg',r=>r.fulfill({path:__dirname+'/../../beta-synth.jpg'}));await pg.route('**/beta-loop.mp4',r=>r.fulfill({path:__dirname+'/../../beta-loop.mp4'}));
await pg.goto('file://'+__dirname+'/../../beta.html');await pg.waitForTimeout(900);
await pg.addScriptTag({content:DRIVER.replace("window.LINKS_RESET=function(){LINKS_STATE_RESET()};","")});
for(let i=+(s0||0);i<Math.min(N,+(s1||1e9));i++){await pg.evaluate(t=>driveT(t),i/30);await pg.screenshot({path:out+'/f'+String(i).padStart(4,'0')+'.png'});}
await b.close();})();
