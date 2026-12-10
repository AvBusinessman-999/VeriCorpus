const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const POD_MAP = {
  'Clinical Pharmacy & Drug Safety': 'RX',
  'Dental & Surgical Diagnostics': 'DEN',
  'Indian Tax & Financial Reasoning': 'TAX',
  'Code & Indic Multilingual NLP': 'CODE'
};

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { email, phone, password, domain, credential, ndaAccepted } = req.body || {};
  if (!email || !String(email).includes('@')) {
    return res.status(400).json({ error: 'Valid email is required.' });
  }
  if (!phone || String(phone).trim().length < 8) {
    return res.status(400).json({ error: 'Valid phone number is required.' });
  }
  if (!password || String(password).length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }
  if (ndaAccepted !== true) {
    return res.status(400).json({ error: 'Mutual NDA acceptance is mandatory.' });
  }

  const cleanDomain = String(domain || 'Clinical Pharmacy & Drug Safety').trim();
  const prefix = POD_MAP[cleanDomain] || 'GEN';
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = `${salt}:${crypto.scryptSync(String(password), salt, 32).toString('hex')}`;

  const record = {
    specialistId: `VC-SPEC-${Date.now().toString(36).toUpperCase()}`,
    podId: `POD-${prefix}-${rand}`,
    email: String(email).trim().toLowerCase().slice(0, 160),
    phone: String(phone).trim().slice(0, 32),
    passwordHash,
    domain: cleanDomain,
    credential: String(credential || '').trim().slice(0, 180),
    ndaAcceptedAt: new Date().toISOString(),
    ndaVersion: 'VC-MNDA-v1.0',
    ip: (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').toString().split(',')[0].trim(),
    status: 'PENDING_CALIBRATION_10_ROWS'
  };

  try {
    const dir = path.join(process.cwd(), '_private');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'specialists.json');
    const existing = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
    existing.unshift(record);
    fs.writeFileSync(file, JSON.stringify(existing, null, 2));
  } catch (_) {}

  if (process.env.LEAD_WEBHOOK_URL) {
    try {
      await fetch(process.env.LEAD_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: `NDA Signed (${record.specialistId}) | ${record.podId} | ${record.domain} | ${record.credential || 'N/A'}`
        })
      });
    } catch (_) {}
  }

  return res.status(200).json({
    ok: true,
    specialistId: record.specialistId,
    podId: record.podId,
    ndaAcceptedAt: record.ndaAcceptedAt,
    ndaVersion: record.ndaVersion
  });
};
