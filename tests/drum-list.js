// Drums tab list order + names: 106 engine drums first (labels "(106 engine)", old "(synth)" values still load), Voice / rides / samples / kits next, OLD FIXED drums last.
// node tests/drum-list.js "$PWD/index.html"      Good result: OK
const {chromium}=require('playwright'); const f='file://'+process.argv[2];
(async()=>{ const b=await chromium.launch(); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto(f); await p.waitForTimeout(1000); await p.evaluate(()=>document.getElementById('start').click()); await p.waitForTimeout(1200);
const r=await p.evaluate(()=>{ const g=[...drumSel.querySelectorAll('optgroup')].map(x=>({l:x.label,n:x.children.length,first:x.children[0]?x.children[0].textContent:'',firstVal:x.children[0]?x.children[0].value:''})); const out={groups:g};
  out.total=drumSel.options.length; out.loose=[...drumSel.children].filter(c=>c.tagName==='OPTION').length;
  out.noSynthLabel=![...drumSel.options].some(o=>/\\(synth\\)/.test(o.textContent));
  drumSel.value='808 Kick (synth)'; out.oldValue=drumSel.value; drumSel.onchange(); out.patch=drumPatchName; out.label=drumSel.selectedOptions[0].textContent;
  drumSel.value='808 Kick'; drumSel.onchange(); out.old=drumVoice;
  tabPick('pre'); tabPick('drum'); out.firstOnTab=drumSel.value; return out; });
console.log(JSON.stringify(r,null,1)); console.log('errors',errs);
const gl=r.groups.map(x=>x.l), last=gl[gl.length-1];
const ok=/^106 engine/.test(gl[0])&&/^Old fixed/.test(last)&&r.loose===0&&r.noSynthLabel&&r.oldValue==='808 Kick (synth)'&&r.patch==='808 Kick (synth)'&&/106 engine/.test(r.label)&&r.old==='808 Kick'&&r.groups[r.groups.length-1].n===33&&/106 engine/.test(r.groups[0].first)&&/\(synth\)$/.test(r.firstOnTab)&&!errs.length;
console.log(ok?'OK':'FAIL'); await b.close(); process.exit(ok?0:1); })();
