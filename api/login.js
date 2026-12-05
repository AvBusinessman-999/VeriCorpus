const crypto = require('crypto');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { passkey } = req.body || {};
  const secret = process.env.FOUNDER_PASSKEY;

  if (!secret || !passkey || passkey !== secret) {
    return res.status(401).json({ error: 'Unauthorized: Invalid Founder Passkey' });
  }

  const token = crypto.createHmac('sha256', secret).update('vericorpus-founder-v1').digest('hex');
  res.setHeader('Set-Cookie', `vc_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=86400`);
  return res.status(200).json({ ok: true });
};
