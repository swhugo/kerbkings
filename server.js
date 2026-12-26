const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3010;
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8' };
const FILES = ['index.html', 'three.min.js', 'physics.js', 'looks.js', 'cockpit.js', 'models.js', 'crew.js', 'world.js', 'game.js'];

http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  const name = url === '/' ? 'index.html' : url.slice(1);
  if (!FILES.includes(name)) { res.writeHead(404); return res.end('Not found'); }
  fs.readFile(path.join(__dirname, name), (err, data) => {
    if (err) { res.writeHead(500); return res.end('Error'); }
    res.writeHead(200, { 'Content-Type': TYPES[name.split('.').pop()], 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`Kerb Kings: http://localhost:${PORT}`));
