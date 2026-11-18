// POST {t} (emailed token) or {k} (tester code) -> verifies the emailed token, saves the contact, returns download links.
// Env: RESEND_API_KEY, RESEND_AUDIENCE_ID, BETA_SECRET, BETA_DOWNLOADS, BETA_BYPASS (optional)
const crypto = require('crypto');
// Download links go through /api/dl so the owner gets an email per download (who = email or 'tester link').
function wrapLinks(links, who) {
  const b = Buffer.from(JSON.stringify({ w: who })).toString('base64url');
  const w = b + '.' + crypto.createHmac('sha256', process.env.BETA_SECRET).update('dl:' + b).digest('base64url');
  const out = {}; for (const k of Object.keys(links)) out[k] = `/api/dl?f=${encodeURIComponent(k)}&w=${w}`;
  return out;
}
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  // Friend / tester code: /beta?k=CODE unlocks the downloads without an email (env BETA_BYPASS; delete the env var to switch it off). No contact is saved.
  const k = String((req.body && req.body.k) || '');
  if (k) {
    const h = s => crypto.createHash('sha256').update(String(s)).digest();
    if (!process.env.BETA_BYPASS || !crypto.timingSafeEqual(h(k), h(process.env.BETA_BYPASS)))
      return res.status(400).json({ error: 'This code is not valid.' });
    let links = {}; try { links = JSON.parse(process.env.BETA_DOWNLOADS || '{}'); } catch (e) {}
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ links: wrapLinks(links, 'tester link') });
  }
  const [body, sig] = String((req.body && req.body.t) || '').split('.');
  const want = body && crypto.createHmac('sha256', process.env.BETA_SECRET).update(body).digest('base64url');
  if (!sig || !want || sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want)))
    return res.status(400).json({ error: 'This link is not valid.' });
  let d; try { d = JSON.parse(Buffer.from(body, 'base64url').toString()); } catch (e) { d = null; }
  if (!d || !d.e || Date.now() > d.x) return res.status(400).json({ error: 'This link has expired. Sign up again.' });
  try {
    const r = await fetch(`https://api.resend.com/audiences/${process.env.RESEND_AUDIENCE_ID}/contacts`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: d.e, unsubscribed: false }),
    });
    if (!r.ok && r.status !== 409) return res.status(502).json({ error: 'Could not save your email. Try again.' });
  } catch (e) { return res.status(502).json({ error: 'Could not save your email. Try again.' }); }
  let links = {}; try { links = JSON.parse(process.env.BETA_DOWNLOADS || '{}'); } catch (e) {}
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ links: wrapLinks(links, d.e) });
};
