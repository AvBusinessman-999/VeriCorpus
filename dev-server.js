const http = require('http');
const fs = require('fs');
const path = require('path');

if (fs.existsSync('.env')) {
  fs.readFileSync('.env', 'utf8').split('\n').forEach(line => {
    const [k, ...v] = line.split('=');
    if (k && v.length) process.env[k.trim()] = v.join('=').trim();
  });
}

const loginFn = require('./api/login');
const consoleFn = require('./api/console');
const pilotFn = require('./api/pilot');
const specialistFn = require('./api/specialist');
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };

function runJsonPost(req, res, fn) {
  let raw = '';
  req.on('data', chunk => raw += chunk);
  req.on('end', () => {
    try { req.body = JSON.parse(raw); } catch { req.body = {}; }
    fn(req, res);
  });
}

http.createServer((req, res) => {
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (obj) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)); };
  res.send = (body) => { res.end(body); };

  const url = req.url.split('?')[0];
  if (url === '/api/login' && req.method === 'POST') return runJsonPost(req, res, loginFn);
  if (url === '/api/records') return require('./api/records')(req, res);
  if (url === '/api/pilot' && req.method === 'POST') return runJsonPost(req, res, pilotFn);
  if (url === '/api/specialist' && req.method === 'POST') return runJsonPost(req, res, specialistFn);
  if (url === '/api/console' || url === '/console' || url === '/dashboard.html') return consoleFn(req, res);

  const filePath = path.join(process.cwd(), url === '/' ? 'index.html' : url);
  if (filePath.includes('_private')) { res.statusCode = 403; return res.end('Forbidden'); }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    res.setHeader('Content-Type', mime[path.extname(filePath)] || 'application/octet-stream');
    return fs.createReadStream(filePath).pipe(res);
  }
  res.statusCode = 404; res.end('Not Found');
}).listen(3000, () => console.log('VeriCorpus local server running at http://localhost:3000'));
