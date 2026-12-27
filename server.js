const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3010;
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', jpg: 'image/jpeg' };
const FILES = ['index.html', 'three.min.js', 'physics.js', 'looks.js', 'cockpit.js', 'models.js', 'crew.js', 'world.js', 'game.js', 'real.js', 'pico.js', 'human.js', 'podium.js', 'land.js', 'net.js', 'peerjs.min.js', ...['sky', 'road', 'road_n', 'road_r', 'grass', 'grass_n', 'rock', 'fir', 'fir_a', 'tuft', 'tuft_a', 'sky_dry', 'sky_sea', 'red', 'red_n', 'stony', 'sandrock', 'sand', 'concrete', 'concrete_n', 'dry', 'dry_a', 'med', 'med_a'].map(n => `assets/${n}.jpg`)];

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
