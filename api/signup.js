// POST {email} -> sends a confirmation email (no contact is saved yet).
// Env: RESEND_API_KEY, BETA_SECRET
const crypto = require('crypto');
const b64 = (b) => Buffer.from(b).toString('base64url');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const email = String((req.body && req.body.email) || '').trim().toLowerCase();
  if (!/^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/.test(email) || email.length > 254)
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  if (req.body.website) return res.status(200).json({ sent: true }); // honeypot
  const body = b64(JSON.stringify({ e: email, x: Date.now() + 48 * 3600e3 }));
  const sig = crypto.createHmac('sha256', process.env.BETA_SECRET).update(body).digest('base64url');
  const link = `https://dubchords106.com/beta?t=${body}.${sig}`;
  const html = `<div style="background:#23262b;color:#e9e9e4;font-family:Helvetica,Arial,sans-serif;padding:28px;max-width:520px">
<div style="height:8px;background:linear-gradient(90deg,#f2b632 25%,#e8672a 25% 50%,#d6372f 50% 75%,#2f7fc1 75%)"></div>
<h1 style="font-style:italic;letter-spacing:.1em;font-size:24px;margin:22px 0 4px">DUB CHORDS 106</h1>
<p style="color:#9aa0a8;letter-spacing:.3em;font-size:10px;margin:0 0 22px">DUAL-CHORUS POLY SYNTHESIZER</p>
<p>Confirm your email to unlock the beta downloads.</p>
<p><a href="${link}" style="display:inline-block;background:#e8672a;color:#fff;padding:12px 22px;border-radius:4px;font-weight:700;text-decoration:none;letter-spacing:.08em">CONFIRM &amp; DOWNLOAD</a></p>
<p style="color:#9aa0a8;font-size:12px">This link works for 48 hours. If you didn't ask for it, ignore this email and nothing happens.</p></div>`;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'Dub Chords 106 <beta@dubchords106.com>', to: [email], reply_to: 'hello@dubchords106.com', subject: 'Confirm your email: Dub Chords 106 beta', html }),
    });
    if (!r.ok) return res.status(502).json({ error: 'Could not send the email. Check the address and try again.' });
  } catch (e) {
    return res.status(502).json({ error: 'Could not send the email. Try again.' });
  }
  res.status(200).json({ sent: true });
};
