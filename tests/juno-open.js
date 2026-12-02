// 2 Dec 2026 (owner: presets are a little dull in Juno view): the Juno view opens the filter a little (JUNO_OPEN, x1.25), once.
// Also: a preset picked inside the Juno view gets it, scale / key changes still apply in the Juno and DeepMind views,
// and leaving the view gives the patch back. (A link saved in the Juno view reopening unchanged is covered by share-v2.js.)
// node tests/juno-open.js /path/to/index.html
const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+process.argv[2]+'?phone=0'); await p.waitForTimeout(2500);
  const r=await p.evaluate(()=>{ const o={}, pick=n=>{ presetSel.value=n; presetSel.onchange(); };
    pick('Electro Pluck'); const normal=P.fc, plain=junoTranslate(Object.assign({},P)).q.fc; junoSet(true); o.enter={normal:Math.round(normal),plain:Math.round(plain),juno:Math.round(P.fc)}; o.enterOk=P.fc>plain*1.15;
    pick('Bright Chord Stabs'); const plain2=junoTranslate(Object.assign({},DEFAULTS,PRESETS['Bright Chord Stabs'])).q.fc; o.pickInJuno={plain:Math.round(plain2),juno:Math.round(P.fc)}; o.pickOk=P.fc>plain2*1.15;
    applyParams({rootKey:'D'}); o.keyInJuno=P.rootKey; junoSet(false); o.back=Math.round(P.fc); o.backOk=Math.abs(P.fc-PRESETS['Bright Chord Stabs'].fc)<1;
    dmSet(true); applyParams({rootKey:'E'}); o.keyInDeepMind=P.rootKey; dmSet(false);
    return o; });
  console.log(JSON.stringify(r)); const ok=r.enterOk&&r.pickOk&&r.backOk&&r.keyInJuno==='D'&&r.keyInDeepMind==='E'&&!errs.length;
  console.log(errs, ok?'OK':'FAIL'); await b.close(); process.exit(ok?0:1); })();
