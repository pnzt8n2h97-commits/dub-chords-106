// node tests/xy-arp.js "$PWD/index.html"
// XY pad: Direction decides the arp's note order (whatever pattern the sound has), single notes run over two octaves, closing the pad gives the player's own arp back.
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']}); const p=await b.newPage({viewport:{width:1440,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(1200); await p.mouse.click(5,5); let ok=true; const chk=(n,v,x)=>{ console.log(v?'ok  ':'FAIL',n,x||''); ok=ok&&!!v; };
 await p.evaluate(()=>{ ensureAudio(); setters.arpStyle('Smart'); setters.arpRange('1 oct'); setters.arpPlay('Arp'); arp.pat.steps.forEach((x,i)=>{ x.on=true; x.n=i%3; });
   window.__own=JSON.stringify([P.arpStyle,P.arpRange,P.arpPlay,arp.pat]); xyOpen('play'); });
 const run=(mode,dir)=>p.evaluate(async([mode,dir])=>{ xp.mode=mode; xyRender(); xpArp('arpOn','On'); xpArp('arpDir',dir); xpArp('arpRate','1/32');
   const was=P.chordOn; P.chordOn=mode==='chord'; arpStop(); arp.log=[]; press('xyp0',xp.notes[0],null); await new Promise(r=>setTimeout(r,900)); release('xyp0'); P.chordOn=was; const n=arp.log.map(e=>e.notes[0]); arp.log=null; return n.slice(0,12); },[mode,dir]);
 for(const mode of ['chord','scale','chrom']){
  const r={}; for(const d of ['Up','Down','Up-Down'])r[d]=await run(mode,d);
  const set=[...new Set(r.Up)].sort((a,b)=>a-b), L=set.length, want=(f)=>r.Up.map((_,h)=>set[f(h)]).join();
  chk(mode+' Up',L>1&&r.Up.join()===want(h=>h%L),r.Up.join(' '));
  chk(mode+' Down',r.Down.join()===want(h=>L-1-h%L),r.Down.join(' '));
  const c=Math.max(1,2*L-2); chk(mode+' Up-Down',r['Up-Down'].join()===want(h=>{ const i=h%c; return i<L?i:c-i; }),r['Up-Down'].join(' '));
  if(mode!=='chord')chk(mode+' two octaves of the note',L===2&&set[1]-set[0]===12,set.join(' '));
 }
 const s=await p.evaluate(()=>{ const s=snapshot(); return JSON.stringify([s.arpStyle,s.arpRange,s.arpPlay,s.groove])===__own&&!('pin' in s); }); chk('a save while the pad is open keeps your own arp',s);
 chk('closing the pad gives your own arp back',await p.evaluate(()=>{ xyClose(); return JSON.stringify([P.arpStyle,P.arpRange,P.arpPlay,arp.pat])===__own; }));
 chk('no page errors',!errs.length,errs.join('|')); await b.close(); process.exit(ok?0:1); })();
