// IPI חדשות — contact box relay.
// Browser -> /api/contact (this function) -> existing n8n workflow "IPI | Investor and contact form" -> email to the editor.
// The n8n webhook URL and the recipient address never reach the browser: the URL lives in the
// Vercel env var N8N_CONTACT_WEBHOOK, the recipient lives only inside n8n.
const TOPICS = ['יצירת קשר', 'השקעה ותמיכה', 'הגשת כתבה'];
const LIMITS = { name: 90, email: 254, phone: 30, topic: 24, message: 2000, headline: 180, link: 1500, sources: 3000, credit: 180, note: 800, consent: 3, rights: 3, website: 200 };

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false, error: 'method' }); }
  const hook = process.env.N8N_CONTACT_WEBHOOK;
  if (!hook) return res.status(503).json({ ok: false, error: 'not_configured' });

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  if (!b || typeof b !== 'object') return res.status(400).json({ ok: false, error: 'invalid' });
  if (b.website) return res.status(200).json({ ok: true }); // honeypot: silently accept bots, deliver nothing

  const out = {};
  for (const [k, max] of Object.entries(LIMITS)) {
    if (b[k] === undefined || b[k] === null) continue;
    if (typeof b[k] !== 'string' || b[k].length > (k === 'message' && b.topic === 'הגשת כתבה' ? 40000 : max)) return res.status(400).json({ ok: false, error: 'invalid' });
    out[k] = b[k].trim();
  }
  if (!TOPICS.includes(out.topic) || !out.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.email || '') || out.consent !== 'yes')
    return res.status(400).json({ ok: false, error: 'invalid' });

  try {
    const r = await fetch(hook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(out), signal: AbortSignal.timeout(15000) });
    let j = null; try { j = await r.json(); } catch (e) {}
    if (r.ok && j && j.ok === true) return res.status(200).json({ ok: true });
    return res.status(502).json({ ok: false, error: 'delivery' });
  } catch (e) {
    return res.status(502).json({ ok: false, error: 'delivery' });
  }
};
