// Screenshots BEFORE (index.html as on main) vs AFTER (folding prototype) on every screen size.
// node mockups/shoot.js <dir with before.html + after.html> <out dir> [size-name filter regex]
const {chromium,devices}=require('playwright');
const [,,APP,OUT,FILTER]=process.argv;
const IPH=devices['iPhone 13'].userAgent, AND=devices['Pixel 7'].userAgent, IPAD=devices['iPad Pro 11'].userAgent;
const ph=(w,h,ua)=>({viewport:{width:w,height:h},screen:{width:Math.min(w,h),height:Math.max(w,h)},userAgent:ua,isMobile:true,hasTouch:true,deviceScaleFactor:2});
const tab=(w,h)=>({viewport:{width:w,height:h},screen:{width:w,height:h},userAgent:IPAD,isMobile:true,hasTouch:true,deviceScaleFactor:1});
const pc=(w,h,dpr=1)=>({viewport:{width:w,height:h},deviceScaleFactor:dpr});
// Computers: the real browser window (screen minus taskbar / menu bar and browser bars), because that is what the app gets.
const SIZES=[
 ['w1366','Laptop 1366×768 · Chrome on Windows (window 1366×633)',pc(1366,633)],
 ['l1280','MacBook 1280×800 · Safari (window 1280×710)',pc(1280,710)],
 ['l1440','MacBook Air 1440×900 · Safari (window 1440×810)',pc(1440,810)],
 ['w1536','1920×1080 laptop at 125% = 1536×864 · Chrome (window 1536×729)',pc(1536,729)],
 ['w150','1920×1080 at 150% = 1280×720 · Chrome (window 1280×585)',pc(1280,585)],
 ['d1920','1920×1080 at 100% · Chrome (window 1920×945); also 4K at 200% and a TV',pc(1920,945)],
 ['d2560','2560×1440 at 100% · Chrome (window 2560×1305); also 4K at 150% and a 27" 4K Mac',pc(2560,1305)],
 ['k4','4K 3840×2160 at 100% · Chrome (window 3840×2025)',pc(3840,2025)],
 ['simse','iPhone SE 375×667 in Simple view',{viewport:{width:375,height:548},deviceScaleFactor:2,simple:1}],
 ['sim13','iPhone 13 / 15 390×844 in Simple view',{viewport:{width:390,height:664},deviceScaleFactor:2,simple:1}],
 ['se1','iPhone SE (1st gen) 320×568',ph(320,568,IPH)],['se','iPhone SE 375×667',ph(375,667,IPH)],['i13','iPhone 13 / 15 390×844',ph(390,844,IPH)],
 ['bigph','Big phone 430×932',ph(430,932,IPH)],['and360','Android 360×800',ph(360,800,AND)],['and412','Android 412×915',ph(412,915,AND)],
 ['side','Phone sideways 844×390',ph(844,390,IPH)],
 ['minip','iPad mini upright 744×1133',tab(744,1133)],['minil','iPad mini sideways 1133×744',tab(1133,744)],
 ['ipadp','iPad upright 820×1180',tab(820,1180)],['ipadl','iPad sideways 1180×820',tab(1180,820)],
 ['prop','iPad Pro 12.9 upright 1024×1366',tab(1024,1366)],['prol','iPad Pro 12.9 sideways 1366×1024',tab(1366,1024)],
 ['uw','Ultrawide 3440×1440 (window 3440×1305)',pc(3440,1305)],['k5','5K 5120×2880 at 100%',pc(5120,2745)],
];
(async()=>{ const b=await chromium.launch(); const rep=[];
for(const [id,name,o] of SIZES){ if(FILTER&&!new RegExp(FILTER).test(id))continue;
  const extra={d2560:'s=1.25',k4:'s=1.5',w1366:'nopin'}[id];
  for(const mode of ['before','after',...(extra?[extra]:[])]){
    if(o.simple&&mode!=='before')continue; const {simple,...oo}=o; const c=await b.newContext(oo); if(simple)await c.addInitScript(()=>{ try{localStorage.setItem('dubChords106.view','phone')}catch(e){} }); const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
    await p.goto('file://'+APP+'/'+(mode==='before'?'before':'after')+'.html'+(/^(nofill|nopin|s=)/.test(mode)?'?'+mode:'')); await p.waitForTimeout(1300);
    await p.evaluate(()=>{ const s=document.getElementById('start'); s&&s.click(); }); await p.waitForTimeout(1600);
    const info=await p.evaluate(()=>{ const kb=document.querySelector('.kbrow').getBoundingClientRect(), de=document.documentElement;
      const fs=parseFloat(getComputedStyle(document.querySelector('#seqPlay')).fontSize), sc=(document.getElementById('seqPlay').getBoundingClientRect().height/document.getElementById('seqPlay').offsetHeight)||1;
      return {cls:de.className, docH:de.scrollHeight, kbTop:Math.round(kb.top), kbBottom:Math.round(kb.bottom), kbVisible:kb.top<innerHeight-40, textPx:+(fs*sc).toFixed(1), fold:window.__fold||'', H:innerHeight}; });
    await p.screenshot({path:`${OUT}/${id}-${mode.replace('=','')}.png`});
    let opened=null;
    if(mode==='after'){
      opened=await p.evaluate(()=>{ const order=document.documentElement.classList.contains('phone')?['sound','record','synth','effects','pattern']:['synth','effects','record','sound','pattern'];
        const shut=(window.__fold||'').split(' ').filter(x=>/shut/.test(x)).map(x=>x.split(':')[0]); const pick=order.find(x=>shut.includes(x));
        if(!pick)return null; const bar=document.querySelector('.fbar[data-d="'+pick+'"]')||document.querySelector('.fpat'); bar.click(); return pick; });
      if(opened){ await p.waitForTimeout(700);
        if(!(o.isMobile&&o.viewport.width<900)){ await p.evaluate(id=>{ const bar=document.querySelector('.fbar[data-d="'+id+'"]'); if(bar)scrollTo(0,bar.getBoundingClientRect().top+scrollY-10); },opened); await p.waitForTimeout(500); }
        else{ await p.evaluate(id=>{ const bar=document.querySelector('.fbar[data-d="'+id+'"]'); if(bar){ const seq=document.getElementById('seq'); scrollTo(0,bar.getBoundingClientRect().top+scrollY-200); } },opened); await p.waitForTimeout(700);
          await p.evaluate(id=>{ const bar=document.querySelector('.fbar[data-d="'+id+'"]'); if(bar){ const seq=document.getElementById('seq').getBoundingClientRect(); scrollBy(0,bar.getBoundingClientRect().top-seq.bottom-6); } },opened); await p.waitForTimeout(600); }
        await p.screenshot({path:`${OUT}/${id}-open.png`}); }
    }
    rep.push({id,name,mode,opened,...info,errs:errs.slice(0,2)}); console.log(id,mode,JSON.stringify(info),opened||'',errs.length?'ERR '+errs[0]:'');
    await c.close(); } }
require('fs').writeFileSync(OUT+'/report'+(FILTER?'-'+FILTER.replace(/\W/g,''):'')+'.json',JSON.stringify(rep,null,1)); await b.close(); })();
