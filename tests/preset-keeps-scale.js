// Picking a sound in any tab never changes scale / key / chord settings (owner 22 Dec 2026), and still loads the same sound.
// node tests/preset-keeps-scale.js <new index.html> [old index.html]   -> OK (old: every other setting must load exactly as before)
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({channel:process.env.PW_CHANNEL||undefined,args:['--mute-audio','--autoplay-policy=no-user-gesture-required']}), bad=[];
 const run=async(f,q,view)=>{ const p=await b.newPage(); p.on('pageerror',e=>bad.push('error '+e.message)); await p.goto('file://'+f+q); await p.waitForTimeout(1500); await p.evaluate(()=>{ const s=document.getElementById('start'); if(s)s.click(); }); await p.waitForTimeout(500);
  if(view)await p.evaluate(v=>document.getElementById(v).click(),view);
  const r=await p.evaluate(()=>{ const K={scale:'Dorian',rootKey:'D',cSize:'9th',chType:'Minor 9'}, moved=[], snd={}; let n=0;
   for(const [w,s] of Object.entries(SELS())){ if(w==='user')continue; for(const o of [...s.options]){ applyParams(K); s.value=o.value; s.onchange(); n++; for(const k in K)if(P[k]!==K[k])moved.push(w+' '+o.value+' '+k+'='+P[k]); const c=Object.assign({},P); Object.keys(K).forEach(k=>delete c[k]); snd[w+'|'+o.value]=JSON.stringify(c); } }
   demoLoad('Acid 02'); const demo=P.rootKey+' '+P.scale; return {n,moved,snd,demo}; }); await p.close(); return r; };
 const [nw,old]=process.argv.slice(2), rs=await Promise.all([run(nw,'?phone=0'),run(nw,'?phone=1'),run(nw,'?phone=0','junoTop'),old&&run(old,'?phone=0')]);
 rs.slice(0,3).forEach((r,i)=>{ const w=['computer','phone','juno view'][i]; console.log(w,r.n,'sounds, scale / key / chords changed by',r.moved.length); if(r.moved.length)bad.push(w+': '+r.moved.slice(0,3)); if(r.demo!=='G Natural minor')bad.push(w+': a demo must still bring its own key, got '+r.demo); });
 if(rs[3]){ const d=Object.keys(rs[0].snd).filter(k=>rs[0].snd[k]!==rs[3].snd[k]); console.log('old page: changed by',rs[3].moved.length,'| sounds that load differently now:',d.length); if(d.length)bad.push('sound differs: '+d.slice(0,5)); }
 console.log(bad.length?'FAIL '+bad.join(' ; '):'OK'); await b.close(); process.exit(bad.length?1:0); })();
