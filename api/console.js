const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

module.exports = async (req, res) => {
  const secret = process.env.FOUNDER_PASSKEY;
  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader.match(/vc_session=([a-f0-9]+)/);
  const expected = secret ? crypto.createHmac('sha256', secret).update('vericorpus-founder-v1').digest('hex') : null;

  if (!secret || !match || match[1] !== expected) {
    res.writeHead(302, { Location: '/login.html' });
    return res.end();
  }

  const htmlPath = path.join(process.cwd(), '_private', 'dashboard.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  return res.status(200).send(html);
};
