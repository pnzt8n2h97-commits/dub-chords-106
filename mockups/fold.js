// FOLDING BARS prototype (16 Nov 2026) - throwaway layer injected into a COPY of index.html (mockups/build.sh). Not part of the app.
// Rule: every big block folds to a title bar. On load (and when the window changes size) the app opens, in priority order, every block that
// still fits on the first screen with the keyboard; a tap on a bar opens / closes it and that choice is remembered per screen type.
// Computers / iPads also get "fill": the panel is scaled to the screen (1x .. 2x) and laid out at the width that scale leaves, so a big screen
// shows the same panel bigger and wider instead of a small panel with dark sides.
(function(){
const de=document.documentElement, FILL=!/nofill/.test(location.search);
const css=`
.fbar{display:flex;align-items:center;gap:12px;width:100%;margin:0 0 12px;padding:10px 14px;background:linear-gradient(#37393d,#2a2c2f);border:1px solid #000;border-radius:5px;
  box-shadow:inset 0 1px 0 #ffffff22,0 2px 8px #0008;color:#f4f4ef;font:700 12px/1 "Helvetica Neue",Arial,sans-serif;letter-spacing:.24em;text-transform:uppercase;cursor:pointer;text-align:left;position:relative}
.fbar .ftri{color:var(--orange);letter-spacing:0;width:10px}
.fbar .fsum{color:var(--dim);font-weight:400;letter-spacing:.14em;font-size:10px;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fbar .fled{width:9px;height:9px;border-radius:50%;background:#3a1a12;box-shadow:inset 0 1px 2px #000}
.fbar.on .fled{background:var(--orange);box-shadow:0 0 6px var(--orange)}
.fbar.stripe::before{content:'';position:absolute;left:-1px;right:-1px;top:-7px;height:5px;border-radius:2px;background:linear-gradient(90deg,#e8672a 0 25%,#f2b632 25% 50%,#d6372f 50% 75%,#2f7fc1 75%)}
html.jfold:not(.jline) .fbar.on+#rowA::before{display:none}
.fz,html.big:not(.phone):not(.jline) #rowB.fz{display:none!important}
.fpat{white-space:nowrap}
.fpat .ftri{color:var(--orange)}
.phone .fbar{border-radius:8px;background:#23262b;border:1px solid var(--line);box-shadow:none;letter-spacing:.16em;padding:12px 14px;margin:0 0 8px}
.phone .fbar.stripe::before{display:none}
.phone .tools.fz+*{margin-top:0}
/* computers / iPads: the keyboard is pinned to the bottom of the screen like on the phone, so it is always there whatever is open */
html.fpin:not(.phone) .synth,html.fpin:not(.phone) #fitbox,html.fpin:not(.phone) .synth>.body{overflow:visible!important}
html.fpin:not(.phone) .kbrow{position:sticky;bottom:0;z-index:6;background:linear-gradient(#2a2c2f,#202226);padding-top:8px;box-shadow:0 -6px 14px #0009}
`;
const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
const bucket=PHONE?(innerWidth>innerHeight?'phoneSide':'phone'):(Math.min(screen.width,screen.height)<1100&&navigator.maxTouchPoints>0?'tablet':'computer');
const KEY='dubChords106.fold.'+bucket; let mem={}; try{ mem=JSON.parse(localStorage.getItem(KEY)||'{}'); }catch(e){}
const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(mem)); }catch(e){} };
const D=[];   // drawers: {id,title,sum,els(),bar,prio,open}
function drawer(id,title,sum,prio,els,before,stripe){
  const b=document.createElement('button'); b.type='button'; b.className='fbar'+(stripe?' stripe':''); b.dataset.d=id;
  b.innerHTML='<span class="ftri">▸</span><b>'+title+'</b><span class="fsum">'+sum+'</span><i class="fled"></i>';
  before.parentNode.insertBefore(b,before);
  const d={id,title,prio,els,bar:b,open:true}; b.onclick=()=>{ set(d,!d.open); mem[id]=d.open; save(); refit(); }; D.push(d); return d; }
function set(d,on){ d.open=on; d.els().forEach(e=>e.classList.toggle('fz',!on)); if(d.bar){ d.bar.classList.toggle('on',on); d.bar.querySelector('.ftri').textContent=on?'▾':'▸'; } if(d.btn){ d.btn.classList.toggle('on',on); d.btn.querySelector('.ftri').textContent=on?'▾':'▸'; } }
// 1. the sequencer's tool rows (rate, steps, gate, swing, transpose, shift, random, clear, MIDI in, build, edit...): PLAY, REC, the demo menu and A-D stay
const seqtop=document.querySelector('#seq .seqtop');
const KEEP=PHONE?['.pbrand','#pmeter','.seqdemo','#seqPlay','#seqRec']:['.seqdemo','#seqPlay','#seqRec','#seqSlots'];
{ const btn=document.createElement('button'); btn.type='button'; btn.className='fpat'; btn.innerHTML='<span class="ftri">▸</span> PATTERN';
  const rec=document.getElementById('seqRec'); rec.parentNode.insertBefore(btn,rec.nextSibling);
  const d={id:'pattern',title:'Pattern',prio:PHONE?1:2,btn,open:true,els:()=>[...seqtop.children].filter(c=>c!==btn&&!KEEP.some(s=>c.matches(s)))};
  btn.onclick=()=>{ set(d,!d.open); mem.pattern=d.open; save(); refit(); }; D.push(d); }
// 2. sound: scale / key / chords / patch tabs / scope
const tools=document.querySelector('.tools');
drawer('sound','Sound','Scale · key · chords · patches · XY · morph',PHONE?2:1,()=>[tools],tools);
// 3. record bar (+ loop mixer / pack rows that open under it)
const rb=document.getElementById('recBarBox');
drawer('record','Record','REC · LOOP · WAV · MIDI · PACK',3,()=>[rb,document.getElementById('loopMix'),document.getElementById('packRow')].filter(Boolean),rb);
if(!PHONE){
  drawer('synth','Synth','LFO · PWM · DCO 1-3 · sub · HPF · VCF · envelopes · poly-mod',4,()=>[rowA],rowA,true);
  drawer('effects','Effects','Chorus · dub delay · reverb · flanger · sidechain',5,()=>[rowB],rowB);
}
// --- fill (computers / iPads): scale 1x..2x from the screen, lay the panel out at the width that leaves ---
const fitOrig=window.fit;
function fillScale(){ const q=+(new URLSearchParams(location.search).get('s')||0); if(q)return q; return Math.max(1,Math.min(2,Math.min(viewW()/1280,(innerHeight-8)/940))); }
// Short screens (under ~950 px tall: most laptops) can't show sequencer + header + keyboard even with everything folded, so there the keyboard is
// pinned to the bottom like on the phone. Taller screens scale up instead (sticky can't be used there: the panel's scale() breaks it). ?nopin turns it off.
const pinNow=()=>de.classList.toggle('fpin',!PHONE&&!/nopin/.test(location.search)&&innerHeight<948);
pinNow();
if(FILL&&!PHONE){ try{ localStorage.setItem('dubChords106.big','1'); }catch(e){} BIG_PREF='1'; BIG=true; de.classList.add('big');
  window.fit=function(){
    if(PHONE){ return fitOrig(); }
    synthEl.style.transform='none'; de.style.removeProperty('--kbH');
    const s=fillScale(), VW=viewW(); synthEl.style.width=Math.max(744,Math.floor((VW-24)/s))+'px'; synthEl.style.minWidth='';
    const bs=getComputedStyle(document.body), H=innerHeight-(parseFloat(bs.paddingTop)||0)-(parseFloat(bs.paddingBottom)||0)-12;
    const w=synthEl.offsetWidth, sc=Math.min(s,(VW-16)/w); let h=synthEl.offsetHeight;
    const extra=Math.min(140,Math.floor(H/sc-h)); if(extra>6){ de.style.setProperty('--kbH',(160+extra)+'px'); h=synthEl.offsetHeight; }
    synthEl.style.transform='scale('+sc+')'; fitbox.style.width=(w*sc)+'px'; fitbox.style.height=(h*sc)+'px'; };
}
function refit(){ try{ PHONE?fit():mainFit(); }catch(e){} try{ simpleFit(); }catch(e){} }
// --- what opens by default: in priority order, open a block if the keyboard and that whole block are still on the first screen ---
function fits(d){
  const H=innerHeight, kb=document.querySelector(PHONE?'.kbrow':'.kbrow').getBoundingClientRect();
  if(PHONE){ const seq=document.getElementById('seq').getBoundingClientRect(), kbTop=H-kb.height;
    if(d.id==='pattern')return seq.bottom<=kbTop-8;
    const r=d.els()[0].getBoundingClientRect(); return r.height>0&&r.bottom<=kbTop; }
  const r=d.els()[0].getBoundingClientRect(); return de.classList.contains('fpin')?(r.height>0&&r.bottom<=kb.top+1):kb.bottom<=H+1; }
function auto(){
  if(de.classList.contains('simple'))return;
  pinNow(); scrollTo(0,0); D.forEach(d=>set(d,false)); refit();
  [...D].sort((a,b)=>a.prio-b.prio).forEach(d=>{
    if(d.id in mem){ set(d,mem[d.id]); refit(); return; }
    set(d,true); refit(); if(!fits(d)){ set(d,false); refit(); } });
  window.__fold=D.map(d=>d.id+':'+(d.open?'open':'shut')).join(' ');
}
window.__foldAuto=auto; window.__foldOpen=id=>{ const d=D.find(x=>x.id===id); if(d){ set(d,true); refit(); } };
let t=0; addEventListener('resize',()=>{ clearTimeout(t); t=setTimeout(auto,250); });
setTimeout(auto,400); if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>setTimeout(auto,450));
})();
