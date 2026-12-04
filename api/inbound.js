// Resend webhook (email.received) -> forwards every email sent to ANY address @dubchords106.com / @dubchords.com to the owner's inbox.
// Env: RESEND_API_KEY, RESEND_WEBHOOK_SECRET (whsec_..., from the webhook). Signature = Svix: HMAC-SHA256 of "id.timestamp.body".
const crypto = require('crypto');
const OWNER = 'dubchords@proton.me';
const API = 'https://api.resend.com';
const MAX_ATTACH = 30 * 1024 * 1024;      // Resend's send limit is 40 MB after base64; bigger files stay in the Resend dashboard

const rawBody = (req) => new Promise((ok, no) => { const c = []; req.on('data', (d) => c.push(d)); req.on('end', () => ok(Buffer.concat(c).toString('utf8'))); req.on('error', no); });

function verify(body, h, secret) {
  const id = h['svix-id'], ts = h['svix-timestamp'], sigs = String(h['svix-signature'] || '');
  if (!id || !ts || !secret || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;      // 5-minute window stops replays
  const want = crypto.createHmac('sha256', Buffer.from(secret.replace(/^whsec_/, ''), 'base64')).update(`${id}.${ts}.${body}`).digest();
  return sigs.split(' ').some((s) => { const b = Buffer.from(s.replace(/^v1,/, ''), 'base64'); return b.length === want.length && crypto.timingSafeEqual(b, want); });
}

const get = async (path) => { const r = await fetch(API + path, { headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` } }); if (!r.ok) throw new Error(`${path} ${r.status}`); return r.json(); };
const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('POST only');
  const body = await rawBody(req);      // never touch req.body: Vercel would parse it and the raw bytes are gone
  if (!verify(body, req.headers, process.env.RESEND_WEBHOOK_SECRET)) return res.status(401).send('bad signature');
  const ev = JSON.parse(body);
  if (ev.type !== 'email.received') return res.status(200).send('ignored');
  const id = ev.data.email_id;
  try {
    const mail = await get(`/emails/receiving/${id}`);
    const from = mail.from || ev.data.from || 'unknown sender', to = [].concat(mail.to || ev.data.to || []).join(', ');
    let attachments = [], skipped = [];
    if ((ev.data.attachments || []).length) {
      const list = (await get(`/emails/receiving/${id}/attachments`)).data || [];
      let total = 0;
      for (const a of list) {
        const r = await fetch(a.download_url); if (!r.ok) { skipped.push(a.filename); continue; }
        const buf = Buffer.from(await r.arrayBuffer()); total += buf.length;
        if (total > MAX_ATTACH) { skipped.push(a.filename); continue; }
        attachments.push({ filename: a.filename, content: buf.toString('base64') });
      }
    }
    const head = `<div style="font:13px Helvetica,Arial,sans-serif;color:#555;border-bottom:1px solid #ddd;padding-bottom:8px;margin-bottom:12px">From <b>${esc(from)}</b> to <b>${esc(to)}</b>${skipped.length ? `<br>Too big to forward, open in Resend: ${esc(skipped.join(', '))}` : ''}</div>`;
    const r = await fetch(API + '/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `fwd-${id}` },      // a webhook retry never sends twice
      body: JSON.stringify({ from: 'Dub Chords mail <mail@dubchords106.com>', to: [OWNER], reply_to: from, subject: `${mail.subject || '(no subject)'} [to ${to}]`,
        html: head + (mail.html || `<pre style="white-space:pre-wrap;font:14px Helvetica,Arial,sans-serif">${esc(mail.text)}</pre>`), text: `From ${from} to ${to}\n\n${mail.text || ''}`,
        ...(attachments.length ? { attachments } : {}) }),
    });
    if (!r.ok) return res.status(500).send('forward failed');      // 500 = Resend retries the webhook later
  } catch (e) {
    return res.status(500).send('fetch failed');
  }
  res.status(200).send('forwarded');
}
module.exports = handler;
module.exports.verify = verify;
module.exports.config = { api: { bodyParser: false } };      // the signature is over the raw body
