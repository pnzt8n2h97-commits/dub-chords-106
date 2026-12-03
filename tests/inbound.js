// node tests/inbound.js : /api/inbound accepts only correctly signed Resend webhooks, forwards the email to the owner with reply-to = sender, never twice
const assert = require('assert');
const crypto = require('crypto');
const { Readable } = require('stream');
const inbound = require('../api/inbound.js');
const SECRET = 'whsec_' + Buffer.from('test-secret-key-123').toString('base64');
const sign = (id, ts, body) => 'v1,' + crypto.createHmac('sha256', Buffer.from(SECRET.slice(6), 'base64')).update(`${id}.${ts}.${body}`).digest('base64');
const call = (body, headers) => new Promise((ok) => {
  const req = Readable.from([Buffer.from(body)]); req.method = 'POST'; req.headers = headers;
  let code = 200; const res = { status(c) { code = c; return this; }, send: (t) => ok({ code, t }) };
  inbound(req, res);
});
(async () => {
  process.env.RESEND_WEBHOOK_SECRET = SECRET; process.env.RESEND_API_KEY = 're_x';
  const sent = [];
  global.fetch = async (u, o = {}) => {
    if (u.endsWith('/emails/receiving/e1')) return { ok: true, json: async () => ({ from: 'Fan <fan@gmail.com>', to: ['helo@dubchords106.com'], subject: 'Hi', html: '<p>love it</p>', text: 'love it' }) };
    if (u.endsWith('/emails')) { sent.push({ h: o.headers, b: JSON.parse(o.body) }); return { ok: true }; }
    throw new Error('unexpected ' + u);
  };
  const body = JSON.stringify({ type: 'email.received', data: { email_id: 'e1', from: 'fan@gmail.com', to: ['helo@dubchords106.com'], attachments: [] } });
  const ts = String(Math.floor(Date.now() / 1000));

  let r = await call(body, { 'svix-id': 'm1', 'svix-timestamp': ts, 'svix-signature': sign('m1', ts, body) });
  assert.deepStrictEqual(r, { code: 200, t: 'forwarded' });
  const m = sent[0].b;
  assert.deepStrictEqual(m.to, ['dubchords@proton.me']); assert.strictEqual(m.reply_to, 'Fan <fan@gmail.com>');
  assert.strictEqual(m.subject, 'Hi [to helo@dubchords106.com]'); assert.ok(m.html.includes('love it') && m.html.includes('fan@gmail.com'));
  assert.strictEqual(sent[0].h['Idempotency-Key'], 'fwd-e1');

  sent.length = 0;      // forged, tampered, old or unsigned requests are refused and nothing is sent
  assert.strictEqual((await call(body, { 'svix-id': 'm1', 'svix-timestamp': ts, 'svix-signature': 'v1,' + Buffer.alloc(32).toString('base64') })).code, 401);
  assert.strictEqual((await call(body.replace('e1', 'e2'), { 'svix-id': 'm1', 'svix-timestamp': ts, 'svix-signature': sign('m1', ts, body) })).code, 401);
  const old = String(Number(ts) - 3600);
  assert.strictEqual((await call(body, { 'svix-id': 'm1', 'svix-timestamp': old, 'svix-signature': sign('m1', old, body) })).code, 401);
  assert.strictEqual((await call(body, {})).code, 401);
  assert.strictEqual(sent.length, 0);

  const other = JSON.stringify({ type: 'email.sent', data: {} });      // other events are ignored
  assert.strictEqual((await call(other, { 'svix-id': 'm2', 'svix-timestamp': ts, 'svix-signature': 'v1,x ' + sign('m2', ts, other) })).t, 'ignored');
  console.log('inbound OK');
})();
