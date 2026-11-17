// POST {t} -> verifies the emailed token, saves the contact, returns download links.
// Env: RESEND_API_KEY, RESEND_AUDIENCE_ID, BETA_SECRET, BETA_DOWNLOADS
const crypto = require('crypto');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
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
  res.status(200).json({ links });
};
