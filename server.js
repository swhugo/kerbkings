const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3010;
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', jpg: 'image/jpeg', bin: 'application/octet-stream' };
const FILES = ['index.html', 'three.min.js', 'physics.js', 'looks.js', 'cockpit.js', 'models.js', 'crew.js', 'mono.js', 'rescue.js', 'build.js', 'steinhausen.js', 'zentrum.js', 'assets/zentrum.bin', 'place.js', 'assets/steinhausen.bin', 'world.js', 'game.js', 'real.js', 'pico.js', 'human.js', 'podium.js', 'land.js', 'strip.js', 'net.js', 'stunt.js', 'steer.js', 'park.js', 'tune.js', 'peerjs.min.js', ...['sky', 'road', 'road_n', 'road_r', 'grass', 'grass_n', 'rock', 'fir', 'fir_a', 'tuft', 'tuft_a', 'sky_dry', 'sky_sea', 'red', 'red_n', 'stony', 'sandrock', 'sand', 'concrete', 'concrete_n', 'dry', 'dry_a', 'med', 'med_a', 'leaf', 'leaf_a', 'steinhausen', 'steinhausen_m', 'zentrum', 'zentrum_m'].map(n => `assets/${n}.jpg`)];

http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  const name = url === '/' ? 'index.html' : url.slice(1);
  if (!FILES.includes(name)) { res.writeHead(404); return res.end('Not found'); }
  fs.readFile(path.join(__dirname, name), (err, data) => {
    if (err) { res.writeHead(500); return res.end('Error'); }
    res.writeHead(200, { 'Content-Type': TYPES[name.split('.').pop()], 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`Corsa Octane: http://localhost:${PORT}`));
