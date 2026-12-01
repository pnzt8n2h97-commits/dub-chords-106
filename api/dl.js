// GET /api/dl?f=<build>&w=<signed who> -> emails the owner "X downloaded Y", then redirects to the real file.
// Links are made by api/confirm.js (wrapLinks). Env: BETA_SECRET, BETA_DOWNLOADS, RESEND_API_KEY.
const crypto = require('crypto');
const NOTIFY = 'dubchords@proton.me';
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// "updated" date per build = the date in its GitHub release tag (.../releases/download/beta-2026-11-21/...), so a new release updates the page by itself.
const releaseDates = links => Object.fromEntries(Object.entries(links).flatMap(([k, u]) => {
  const m = /\/releases\/download\/[^/]*?(\d{4})-(\d{2})-(\d{2})/.exec(String(u));
  return m ? [[k, `${+m[3]} ${MON[+m[2] - 1]} ${m[1]}`]] : [];
}));
module.exports = async (req, res) => {
  const f = String(req.query.f || '');
  let links = {}; try { links = JSON.parse(process.env.BETA_DOWNLOADS || '{}'); } catch (e) {}
  // only dates go out, never the file URLs (those stay behind the email unlock)
  if (req.query.dates) { res.setHeader('Cache-Control', 's-maxage=300'); return res.status(200).json(releaseDates(links)); }
  const url = links[f];
  if (!url) return res.status(404).send('Unknown download.');
  const [body, sig] = String(req.query.w || '').split('.');
  const want = body && crypto.createHmac('sha256', process.env.BETA_SECRET).update('dl:' + body).digest('base64url');
  if (sig && want && sig.length === want.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) {
    let who = '?'; try { who = JSON.parse(Buffer.from(body, 'base64url').toString()).w || '?'; } catch (e) {}
    const when = new Date().toLocaleString('en-GB', { timeZone: 'America/New_York' }) + ' (New York)';
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    try {
      await Promise.race([
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: 'Dub Chords 106 <beta@dubchords106.com>', to: [NOTIFY],
            subject: `⬇ Download: ${f} (${who})`,
            html: `<p><b>${esc(who)}</b> downloaded <b>${esc(f)}</b> at ${esc(when)}.</p>` }),
        }),
        new Promise(r => setTimeout(r, 2500)),
      ]);
    } catch (e) {}
  }
  res.setHeader('Cache-Control', 'no-store');
  res.writeHead(302, { Location: url }); res.end();
};
