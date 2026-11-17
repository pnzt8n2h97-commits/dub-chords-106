// POST {email} -> saves to Resend audience, returns download links.
// Env: RESEND_API_KEY, RESEND_AUDIENCE_ID, BETA_DOWNLOADS (JSON {key:url})
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const email = String((req.body && req.body.email) || '').trim().toLowerCase();
  if (!/^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/.test(email) || email.length > 254)
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  if (req.body.website) return res.status(200).json({ links: {} }); // honeypot
  try {
    const r = await fetch(`https://api.resend.com/audiences/${process.env.RESEND_AUDIENCE_ID}/contacts`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, unsubscribed: false }),
    });
    if (!r.ok && r.status !== 409) return res.status(502).json({ error: 'Could not save your email. Try again.' });
  } catch (e) {
    return res.status(502).json({ error: 'Could not save your email. Try again.' });
  }
  let links = {};
  try { links = JSON.parse(process.env.BETA_DOWNLOADS || '{}'); } catch (e) {}
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ links });
};
