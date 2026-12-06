const fs = require('fs');
const path = require('path');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { email, domain, rows, criteria, tier } = req.body || {};
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Please enter a valid work email.' });
  }

  const lead = {
    id: 'VC-PILOT-' + Date.now().toString(36).toUpperCase(),
    timestamp: new Date().toISOString(),
    email: String(email).trim(),
    tier: String(tier || '20-Row Validation Pilot').trim(),
    domain: String(domain || 'General').trim(),
    rows: Number(rows) || 20,
    criteria: String(criteria || '').trim().slice(0, 2000),
    status: 'NEW_PILOT_REQUEST'
  };

  try {
    const dir = path.join(process.cwd(), '_private');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'leads.json');
    const existing = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
    existing.unshift(lead);
    fs.writeFileSync(file, JSON.stringify(existing, null, 2));
  } catch (e) {
    // Serverless read-only fallback: still succeeds if webhook configured
  }

  if (process.env.LEAD_WEBHOOK_URL) {
    try {
      await fetch(process.env.LEAD_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: `🚀 **New VeriCorpus Pilot Request (${lead.id})**\n• **Email:** ${lead.email}\n• **Tier:** ${lead.tier}\n• **Domain:** ${lead.domain}\n• **Est. Volume:** ${lead.rows} rows\n• **Criteria:** ${lead.criteria || 'N/A'}`
        })
      });
    } catch (_) {}
  }

  return res.status(200).json({ ok: true, id: lead.id });
};
