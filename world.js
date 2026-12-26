// Kerb Kings: builds the landscape around a track
const World = (() => {
  const THEMES = {
    alps: { sky: ['#3f7fc4', '#cfe4ee'], fog: '#c3d8e2', grass: ['#5f9440', '#548a39'], land: '#5b8a3e', sun: '#fff1d6', sunI: 1.25, amb: .5, dir: [.5, .75, .4], rail: '#d9dde0' },
    desert: { sky: ['#4a86b8', '#f3d2a4'], fog: '#e8c79c', grass: ['#c98f56', '#c1864e'], land: '#c58850', sun: '#ffd9a0', sunI: 1.3, amb: .42, dir: [-.6, .5, .5], rail: '#efe3cf' },
    coast: { sky: ['#2f8fd0', '#d8f0f2'], fog: '#cbe6ea', grass: ['#86a84a', '#7c9f43'], land: '#93a955', sun: '#fff4dc', sunI: 1.25, amb: .5, dir: [.3, .8, .5], rail: '#ffffff' },
    city: { sky: ['#4a86bd', '#d3dfe6'], fog: '#c6d2d9', grass: ['#3a3d47', '#363943'], land: '#2b2e38', sun: '#fff1d6', sunI: 1.2, amb: .5, dir: [-.4, .8, -.3], rail: '#c9ccd4', night: true }
  };
  // colours of sky and light. t: 0 day, .5 sunset, 1 night; rain: 0 to 1
  const C = c => new THREE.Color(c), mix3 = (a, b, c, t) => t < .5 ? C(a).lerp(C(b), t * 2) : C(b).lerp(C(c), t * 2 - 1), num3 = (a, b, c, t) => t < .5 ? a + (b - a) * t * 2 : b + (c - b) * (t * 2 - 1);
  function palette(th, t, rain = 0) {
    const grey = mix3('#7d8a94', '#5c5560', '#0d111f', t), low = mix3('#a9b4ba', '#8f7f80', '#1c2032', t), r = rain * .88;
    return { top: mix3(th.sky[0], '#34488a', '#070b1c', t).lerp(grey, r), low: mix3(th.sky[1], '#f5925a', '#2b2748', t).lerp(low, r), fog: mix3(th.fog, '#d9906c', '#1d1c36', t).lerp(low, r), sun: mix3(th.sun, '#ff9a5a', '#9fb4ff', t), sunI: num3(th.sunI, 1, .85, t) * .62 * (1 - .6 * rain), hemi: mix3(th.sky[1], '#d8a0a0', '#363a66', t), amb: num3(th.amb, .5, 1, t) * (1 + .1 * rain), dark: Math.min(1, Math.max(0, (t - .42) / .4)) };
  }
  let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const std = Models.std, V = (x, y, z) => new THREE.Vector3(x, y, z);

  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
  const roadTex = night => canvasTex(512, 512, g => {
    g.fillStyle = night ? '#5a5d68' : '#55575c'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) { const v = Math.random() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},.06)`; g.fillRect(Math.random() * 512, Math.random() * 512, 2, 3); }
    for (const x of [175, 337]) { const q = g.createLinearGradient(x - 60, 0, x + 60, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.5, 'rgba(0,0,0,.2)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - 60, 0, 120, 512); }
    g.fillStyle = '#f2efe6'; g.fillRect(6, 0, 11, 512); g.fillRect(495, 0, 11, 512);
  });

  // strip of triangles along the whole track between two side offsets
  function ribbon(T, a, b, opt = {}) {
    const pos = [], col = [], uv = [], nor = [], c = new THREE.Color();
    const pt = (i, f) => { const p = T.at(i), [l, y] = f(p); return [p.x + p.nx * l, p.y + y, p.z + p.nz * l]; };
    for (let i = 0; i < T.n; i++) {
      const A = pt(i, a), B = pt(i, b), C = pt(i + 1, a), D = pt(i + 1, b); pos.push(...A, ...B, ...C, ...B, ...D, ...C);
      const v = i * T.ds / 14, w = (i + 1) * T.ds / 14; uv.push(0, v, 1, v, 0, w, 1, v, 1, w, 0, w);
      if (opt.color) { c.set(opt.color(i, T.S[i])); for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b); }
      if (!opt.side) for (let k = 0; k < 6; k++) nor.push(0, 1, 0);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (opt.color) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    if (opt.side) g.computeVertexNormals(); else g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    const m = new THREE.Mesh(g, opt.mat || std('#fff', .95, 0, { vertexColors: true, side: opt.side ? THREE.DoubleSide : THREE.FrontSide })); m.receiveShadow = true; return m;
  }
  function instances(geo, mat, list, shadow = false) { // list of {p:[x,y,z], r, s:[x,y,z], c}
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)), o = new THREE.Object3D(), c = new THREE.Color(); m.count = list.length;
    list.forEach((e, i) => { o.position.set(...e.p); o.rotation.set(0, e.r || 0, 0); o.scale.set(...(e.s || [1, 1, 1])); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (e.c) m.setColorAt(i, c.set(e.c)); });
    m.castShadow = shadow; m.frustumCulled = false; return m;
  }
  function sky(pal) {
    const g = new THREE.SphereGeometry(2600, 32, 20), p = g.attributes.position, a = new THREE.Float32BufferAttribute(p.count * 3, 3), c = new THREE.Color(); g.setAttribute('color', a);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    m.paint = q => { for (let i = 0; i < p.count; i++) { c.copy(q.low).lerp(q.top, Math.min(1, Math.max(0, p.getY(i) / 2600 * 1.8)) ** .7); a.setXYZ(i, c.r, c.g, c.b); } a.needsUpdate = true; }; m.paint(pal); return m;
  }

  // spectators: a simple body with raised arms and a head. They jump in the shader, so it costs almost nothing
  const clock = { value: 0 };
  function jumpy(m, sway = 0) {
    m.onBeforeCompile = s => { s.uniforms.uT = clock; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3; transformed.y += max(0., sin(uT * (5. + fract(ph)) + ph)) * .2; transformed.x += sin(uT * 4. + ph) * ${sway.toFixed(2)} * max(0., position.y - 1.2);
      #endif`); }; m.customProgramCacheKey = () => 'jump' + sway; return m;
  }
  const bodyGeo = (() => {
    const g = new THREE.Group(), m = std('#fff', .9), add = (geo, x, y, z, r = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.z = r; g.add(q); };
    add(new THREE.CylinderGeometry(.23, .15, 1.35, 6), 0, .68, 0); for (const s of [1, -1]) add(new THREE.BoxGeometry(.09, .62, .09), s * .34, 1.5, 0, s * -.4); Models.merge(g); return g.children[0].geometry;
  })();
  const headGeo = new THREE.SphereGeometry(.15, 7, 5); headGeo.translate(0, 1.52, 0);
  const flagGeo = (() => { const g = new THREE.Group(), m = std('#fff'); const p = new THREE.Mesh(new THREE.BoxGeometry(.04, 1.5, .04), m), f = new THREE.Mesh(new THREE.BoxGeometry(1, .62, .02), m); p.position.set(.45, 2.2, 0); f.position.set(.95, 2.65, 0); g.add(p, f); Models.merge(g); return g.children[0].geometry; })();
  const SKIN = ['#f0c4a0', '#c98d62', '#7a4c30', '#e3ae86', '#5e3a25'];

  function build(T) {
    seed = 77 + T.n; const id = T.def.theme, th = THEMES[id], W = new THREE.Group(), S = T.S;
    const dome = sky(palette(th, 0)); dome.renderOrder = -2; W.add(dome); const nightly = [];
    { const pos = []; for (let i = 0; i < 500; i++) { const a = rnd() * 6.283, h = .08 + rnd() * .9, r = Math.sqrt(1 - h * h); pos.push(Math.cos(a) * r * 2400, h * 2400, Math.sin(a) * r * 2400); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#dfe6ff', size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); m.renderOrder = -1; W.add(m); nightly.push((d, r) => { m.material.opacity = d * (1 - r) * .8; m.visible = d > .02; }); }
    const hemi = new THREE.HemisphereLight(th.sky[1], th.land, th.amb); W.add(hemi);
    const road = std('#fff', .92, 0, { map: roadTex(th.night) });
    W.add(ribbon(T, () => [-T.hw, 0], () => [T.hw, 0], { mat: road }));
    const pit = i => i * T.ds > 54 && i * T.ds < 188, PG = '#50535a';
    const kerb = side => (i, p) => { let k = 0; for (let j = -4; j <= 4; j++) k = Math.max(k, Math.abs(T.at(i + j).k)); return k > .0075 ? (i % 2 ? '#d8322a' : '#f4f1e8') : th.grass[i >> 2 & 1]; };
    for (const s of [1, -1]) {
      const wall = p => s > 0 ? p.wr : p.wl, order = (a, b, o) => s > 0 ? ribbon(T, a, b, o) : ribbon(T, b, a, o);
      W.add(order(() => [s * T.hw, 0], () => [s * (T.hw + 1.2), .03], { color: (i, p) => s > 0 && pit(i) ? PG : kerb(s)(i, p) }));
      W.add(order(() => [s * (T.hw + 1.2), .03], p => [s * wall(p), 0], { color: i => s > 0 && pit(i) ? PG : th.grass[i >> 2 & 1] }));
      W.add(order(p => [s * wall(p), 0], p => [s * (wall(p) + 9), -3.5], { color: () => th.land }));
      W.add(ribbon(T, p => [s * wall(p), .28], p => [s * wall(p), .95], { side: true, color: i => id === 'city' ? (i % 6 < 3 ? '#ffc82e' : '#24262c') : (i % 10 === 0 ? '#d8322a' : th.rail) }));
      W.add(ribbon(T, p => [s * wall(p), -.1], p => [s * wall(p), .28], { side: true, color: () => '#5b5f63' }));
    }
    // nearest point of the track
    const near = (x, z) => { let d = 1e9, y = 0, lo = 1e9; for (let i = 0; i < T.n; i += 3) { const p = S[i], q = Math.hypot(p.x - x, p.z - z); if (q < d) { d = q; y = p.y; } if (q < 34) lo = Math.min(lo, p.y); } return { d, y: Math.min(y, lo) }; };
    const hills = (x, z) => {
      const n = Math.sin(x * .011 + 1) * Math.cos(z * .013) + .5 * Math.sin(x * .027 + z * .021), cx = x + 40, cz = z + (id === 'alps' || id === 'coast' ? 200 : -200), far = Math.max(0, Math.hypot(cx, cz) - 420);
      if (id === 'alps') return 4 + n * 9 + Math.min(260, far * .42) * (1 + .45 * Math.sin(x * .017) * Math.cos(z * .015)) + far * .1 * Math.abs(Math.sin(x * .045 + z * .03));
      if (id === 'desert') return n * 5 + far * .02;
      if (id === 'coast') return z > 40 ? -18 : 3 + n * 8 + (z < -480 ? Math.min(120, (-480 - z) * .4) : 0);
      return z < -70 ? -9 : 0;
    };
    const height = (x, z, q = near(x, z)) => { const f = Math.min(1, Math.max(0, (q.d - 32) / 90)), u = f * f * (3 - 2 * f); return (q.y - 3) * (1 - u) + hills(x, z) * u; };
    { // land
      const g = new THREE.PlaneGeometry(2200, 2200, 150, 150); g.rotateX(-Math.PI / 2); g.translate(-30, 0, id === 'alps' || id === 'coast' ? -200 : 200);
      const p = g.attributes.position, col = [], c = new THREE.Color(), land = new THREE.Color(th.land), rock = new THREE.Color('#7d7f7c'), snow = new THREE.Color('#f5f8fa'), sand = new THREE.Color('#ead9a6');
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = height(x, z); p.setY(i, y); c.copy(land).multiplyScalar(.93 + rnd() * .12); if (id === 'alps' && y > 45) c.lerp(y > 105 + rnd() * 30 ? snow : rock, Math.min(1, (y - 45) / 25)); if (id === 'coast' && y < 0) c.lerp(sand, .9); col.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, std('#fff', 1, 0, { vertexColors: true, flatShading: id !== 'city' })); m.receiveShadow = true; W.add(m);
    }
    if (id === 'coast' || id === 'city') { const m = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std(id === 'city' ? '#10182e' : '#1e8fae', .15, .3)); m.rotation.x = -Math.PI / 2; m.position.y = -4.6; W.add(m); }
    // where the grandstands are: both sides of the start, and outside the sharpest corners
    const stands = [[-12, 1], [-3, 1], [6, 1], [-8, -1], [1, -1]], sharp = S.map((p, i) => i).filter(i => i > 30 && i < T.n - 40).sort((a, b) => Math.abs(S[b].k) - Math.abs(S[a].k)), zones = [0];
    for (const i of sharp) {
      if (stands.length >= 9) break; const p = S[i], s = p.k > 0 ? -1 : 1, w = s > 0 ? p.wr : p.wl; if (zones.some(z => Math.abs(z - i) < 45)) continue;
      if ([-14, 0, 14].some(u => near(p.x + p.nx * s * (w + 15) + p.tx * u, p.z + p.nz * s * (w + 15) + p.tz * u).d < T.hw + 14)) continue;
      stands.push([i, s]); zones.push(i);
    }
    const mid = stands.map(([i, s]) => { const p = T.at(i), w = (s > 0 ? p.wr : p.wl) + 8; return [p.x + p.nx * s * w, p.z + p.nz * s * w]; });
    for (const m of [80, 105, 130, 155]) { const p = T.at(Math.round(m / T.ds)); mid.push([p.x + p.nx * (p.wr + 7), p.z + p.nz * (p.wr + 7)]); }
    const spots = (n, min, max, fn) => { let k = 0, tries = 0; while (k < n && tries++ < n * 12) { const p = S[rnd() * T.n | 0], a = rnd() * 6.283, r = min + rnd() * (max - min), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, q = near(x, z); if (q.d < min || mid.some(m => Math.hypot(m[0] - x, m[1] - z) < (id === 'city' ? 34 : 23))) continue; const y = height(x, z, q); if (y < -4) continue; fn(x, y, z, q.d); k++; } };

    if (id === 'alps') {
      const tr = [], lo = [], hi = [], greens = ['#2f5f35', '#37693a', '#28552f', '#477a3c'];
      spots(900, 26, 210, (x, y, z) => { const s = .8 + rnd() * .9, c = greens[rnd() * 4 | 0], r = rnd() * 6; tr.push({ p: [x, y + s, z], s: [s, s, s] }); lo.push({ p: [x, y + 4 * s, z], s: [s, s, s], r, c }); hi.push({ p: [x, y + 7 * s, z], s: [s, s, s], r, c }); });
      W.add(instances(new THREE.CylinderGeometry(.3, .4, 3, 6), std('#5a4030', 1), tr), instances(new THREE.ConeGeometry(2.5, 5.5, 8), std('#fff', 1), lo), instances(new THREE.ConeGeometry(1.8, 4.6, 8), std('#fff', 1), hi));
      const wl = [], rf = []; spots(26, 34, 150, (x, y, z) => { const r = rnd() * 6; wl.push({ p: [x, y + 2, z], r, s: [9, 6, 7], c: rnd() < .5 ? '#f1e9d8' : '#9a6a3f' }); rf.push({ p: [x, y + 6.6, z], r: r + Math.PI / 4, s: [1, 1, .82] }); });
      W.add(instances(new THREE.BoxGeometry(1, 1, 1), std('#fff', .9), wl), instances(new THREE.ConeGeometry(7.6, 3.6, 4), std('#6b3426', .9), rf));
    }
    if (id === 'desert') {
      const rock = [], cap = [], cac = [], arm = [];
      spots(42, 75, 420, (x, y, z) => { const r = 14 + rnd() * 34, h = 22 + rnd() * 60, c = ['#b5653a', '#a85a35', '#c0754a'][rnd() * 3 | 0], a = rnd() * 6; if (near(x, z).d < r * 1.5 + 22) return; rock.push({ p: [x, y + h / 2 - 3, z], s: [r, h, r * .8], r: a, c }); cap.push({ p: [x, y + h - 1, z], s: [r * .82, 4, r * .66], r: a, c: '#dd9a62' }); });
      W.add(instances(new THREE.CylinderGeometry(.8, 1.25, 1, 9), std('#fff', 1, 0, { flatShading: true }), rock), instances(new THREE.CylinderGeometry(1, 1.02, 1, 9), std('#fff', 1, 0, { flatShading: true }), cap));
      spots(220, 24, 160, (x, y, z) => { const s = .7 + rnd() * .7, r = rnd() * 6; cac.push({ p: [x, y + 2.2 * s, z], s: [s, s, s] }); arm.push({ p: [x + Math.cos(r) * .8 * s, y + 3 * s, z - Math.sin(r) * .8 * s], s: [s, s, s] }); });
      W.add(instances(new THREE.CylinderGeometry(.4, .45, 5, 8), std('#5c7d43', 1), cac), instances(new THREE.CylinderGeometry(.24, .24, 1.8, 7), std('#66884b', 1), arm));
      const st = []; spots(350, 21, 200, (x, y, z) => { const s = .5 + rnd() * 2; st.push({ p: [x, y + s * .2, z], s: [s, s * .7, s], r: rnd() * 6, c: rnd() < .5 ? '#a9683f' : '#8c5636' }); });
      W.add(instances(new THREE.DodecahedronGeometry(1, 0), std('#fff', 1), st));
    }
    if (id === 'coast') {
      const tr = [], lf = [], wl = [], rf = [], leaf = new THREE.ConeGeometry(.55, 4.2, 4); leaf.scale(1, 1, .18); leaf.translate(0, 2.1, 0); leaf.rotateX(1.95);
      spots(330, 22, 150, (x, y, z) => { const s = .8 + rnd() * .5; tr.push({ p: [x, y + 4 * s, z], s: [s, s, s] }); for (let k = 0; k < 7; k++) lf.push({ p: [x, y + 8 * s, z], r: k * .9 + rnd() * .3, s: [s, s, s], c: k % 2 ? '#3f8a45' : '#4f9c4a' }); });
      W.add(instances(new THREE.CylinderGeometry(.2, .34, 8.2, 7), std('#8d6f4e', 1), tr), instances(leaf, std('#fff', .9, 0, { side: THREE.DoubleSide }), lf));
      spots(70, 40, 190, (x, y, z) => { const h = 6 + rnd() * 7, r = rnd() * 6, w = 8 + rnd() * 6; wl.push({ p: [x, y + h / 2 - 1, z], r, s: [w, h, 9], c: ['#fbf4e4', '#f3cfa8', '#f0b8a0', '#bfe0dc'][rnd() * 4 | 0] }); rf.push({ p: [x, y + h - .6, z], r, s: [w + 1, .9, 10], c: '#c8603c' }); });
      W.add(instances(new THREE.BoxGeometry(1, 1, 1), std('#fff', .9), wl), instances(new THREE.BoxGeometry(1, 1, 1), std('#fff', .9), rf));
      const hull = [], sail = [], tri = new THREE.ConeGeometry(3.2, 11, 3); tri.scale(1, 1, .08);
      for (let i = 0; i < 16; i++) { const x = -600 + rnd() * 1200, z = 130 + rnd() * 500, r = rnd() * 6; hull.push({ p: [x, -4, z], r, s: [8, 1.6, 2.4] }); sail.push({ p: [x, 2.8, z], r, c: rnd() < .5 ? '#fff' : '#f2a65a' }); }
      W.add(instances(new THREE.BoxGeometry(1, 1, 1), std('#fff', .6), hull), instances(tri, std('#fff', .9), sail));
    }
    if (id === 'city') {
      const win = canvasTex(128, 256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 256); for (let y = 4; y < 256; y += 12) for (let x = 4; x < 128; x += 12) if (Math.random() < .42) { g.fillStyle = ['#ffd890', '#ffe9bf', '#a8d4ff', '#ffb469'][Math.random() * 4 | 0]; g.fillRect(x, y, 7, 7); } });
      const b = [], tops = [];
      spots(230, 40, 330, (x, y, z, d) => { const w = 16 + rnd() * 16, dd = 16 + rnd() * 16, h = 18 + rnd() ** 2 * 120; if (d < Math.max(w, dd) * .72 + 22 || z < -60) return; b.push({ p: [x, y + h / 2 - 2, z], s: [w, h, dd], c: ['#3a4060', '#4a4358', '#30425a', '#564a50'][rnd() * 4 | 0] }); if (h > 70) tops.push({ p: [x, y + h - 1, z], s: [w + .5, 1.2, dd + .5], c: ['#ff4d6d', '#38d6ff', '#ffc82e'][rnd() * 3 | 0] }); });
      const box = new THREE.BoxGeometry(1, 1, 1), winM = std('#fff', .6, 0, { emissiveMap: win, emissive: '#fff', emissiveIntensity: .85 }); nightly.push(d => { winM.emissiveIntensity = .12 + .73 * d; });
      W.add(instances(box, winM, b), instances(box, new THREE.MeshBasicMaterial({ color: '#fff' }), tops, false));
      // cranes and ships on the water side
      const cr = []; for (let i = 0; i < 7; i++) { const x = -420 + i * 140; cr.push({ p: [x - 6, 18, -95], s: [2, 48, 2] }, { p: [x + 6, 18, -95], s: [2, 48, 2] }, { p: [x, 42, -105], s: [3, 3, 62] }); }
      W.add(instances(box, std('#d86a2c', .8, 0, { emissive: '#d86a2c', emissiveIntensity: .12 }), cr));
      const con = []; for (let i = 0; i < 90; i++) { const x = -430 + rnd() * 860; con.push({ p: [x, 1.3 + (rnd() * 3 | 0) * 2.6 - 3, -42 - (rnd() * 3 | 0) * 4], s: [12, 2.6, 3], c: ['#b83a2e', '#2d6fa8', '#d9a02c', '#3c8a5c'][rnd() * 4 | 0] }); }
      W.add(instances(box, std('#fff', .8), con));
    }
    { // street lamps
      const box = new THREE.BoxGeometry(1, 1, 1), pole = [], lamp = [], pool = [], gap = id === 'city' ? 9 : 14;
      for (let i = 0; i < T.n; i += gap) { const p = S[i], s = i / gap % 2 ? 1 : -1, w = (s > 0 ? p.wr : p.wl) + .6; const x = p.x + p.nx * s * w, z = p.z + p.nz * s * w; pole.push({ p: [x, p.y + 4, z] }); const lx = p.x + p.nx * s * (w - 2.4), lz = p.z + p.nz * s * (w - 2.4); lamp.push({ p: [lx, p.y + 8, lz], r: -Math.atan2(p.tz, p.tx), s: [.6, .15, 4.4] }); pool.push({ p: [p.x + p.nx * s * 3.5, p.y + .05, p.z + p.nz * s * 3.5] }); }
      const lampM = new THREE.MeshBasicMaterial({ color: '#ffe6b5' });
      const glow = canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,214,150,.55)'); q.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
      const pg = new THREE.PlaneGeometry(26, 26); pg.rotateX(-Math.PI / 2);
      W.add(instances(new THREE.CylinderGeometry(.09, .13, 8.4, 6), std('#6b7080', .6), pole), instances(box, lampM, lamp, false), instances(pg, new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), pool, false));
      const pools = W.children[W.children.length - 1]; nightly.push(d => { lampM.color.set('#8d9096').lerp(C('#ffe6b5'), d); pools.material.opacity = d; pools.visible = d > .02; });
    }

    // arrow boards on the outside of the corners
    const arrow = s => canvasTex(128, 128, g => { g.fillStyle = '#d8322a'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#fff'; g.lineWidth = 24; g.beginPath(); g.moveTo(64 - 24 * s, 14); g.lineTo(64 + 24 * s, 64); g.lineTo(64 - 24 * s, 114); g.stroke(); });
    const am = [1, -1].map(s => new THREE.MeshStandardMaterial({ map: arrow(s), emissiveMap: arrow(s), emissive: '#fff', emissiveIntensity: th.night ? .5 : .15, side: THREE.DoubleSide }));
    for (let i = 0; i < T.n; i += 5) { const p = S[i]; if (Math.abs(p.k) < .012) continue; const s = p.k > 0 ? -1 : 1, w = (s > 0 ? p.wr : p.wl) + .4, m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), am[p.k > 0 ? 0 : 1]); m.position.set(p.x + p.nx * s * w, p.y + 1.7, p.z + p.nz * s * w); m.lookAt(m.position.x - p.tx - p.nx * s * .5, m.position.y, m.position.z - p.tz - p.nz * s * .5); W.add(m); }

    // start line, gate and grandstands
    const place = (o, i, lat, y) => { const p = T.at(i); o.position.set(p.x + p.nx * lat, p.y + y, p.z + p.nz * lat); o.rotation.y = -Math.atan2(p.tz, p.tx); W.add(o); return o; };
    const chk = canvasTex(256, 64, g => { for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#14171c' : '#f4f1e8'; g.fillRect(x * 16, y * 16, 16, 16); } });
    const lg = new THREE.PlaneGeometry(T.hw * 2, 3); lg.rotateX(-Math.PI / 2); lg.rotateY(Math.PI / 2);
    const line = new THREE.Mesh(lg, std('#fff', .8, 0, { map: chk, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); line.receiveShadow = true; place(line, 0, 0, .02);
    const gate = new THREE.Group(), gm = std('#24262c', .5, .4), p0 = S[0], R0 = p0.wr + .5, L0 = p0.wl + .5;
    for (const z of [R0, -L0]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.8, 8, .8), gm); m.position.set(0, 4, z); m.castShadow = true; gate.add(m); }
    const sign = canvasTex(1024, 128, g => { g.fillStyle = '#ffc82e'; g.fillRect(0, 0, 1024, 128); for (let x = 0; x < 6; x++) for (let y = 0; y < 4; y++) if ((x + y) % 2) { g.fillStyle = '#14171c'; g.fillRect(x * 32, y * 32, 32, 32); g.fillRect(832 + x * 32, y * 32, 32, 32); } g.fillStyle = '#14171c'; g.font = 'bold 92px Bahnschrift, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KERB KINGS', 512, 70); });
    const sm = new THREE.MeshStandardMaterial({ map: sign, emissiveMap: sign, emissive: '#fff', emissiveIntensity: th.night ? .7 : .2 });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(R0 + L0, 2.4, .7), [gm, gm, gm, gm, sm, sm]); beam.rotation.y = Math.PI / 2; beam.position.set(0, 7.2, (R0 - L0) / 2); beam.castShadow = true; gate.add(beam);
    const lamps = []; for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.42, 16, 12), new THREE.MeshBasicMaterial({ color: '#331010' })); m.position.set(-.45, 5.4, (k - 2) * 1.25); gate.add(m); lamps.push(m); }
    place(gate, 2, 0, 0);
    const seats = [], fans = [], cols = ['#d8322a', '#ffc82e', '#2d6fa8', '#f4f1e8', '#3c8a5c', '#e07ba0'];
    const fan = (x, y, z, r, k = .92 + rnd() * .2) => fans.push({ p: [x, y, z], s: [k, k, k], r, c: cols[rnd() * 6 | 0] });
    for (const [i0, s] of stands) {
      const p = T.at(i0), q = -Math.atan2(p.tz, p.tx), w = s > 0 ? p.wr : p.wl;
      for (let k = 0; k < 7; k++) { const l = s * (w + 3 + k * 1.5); seats.push({ p: [p.x + p.nx * l, p.y - 1.5 + k * .45, p.z + p.nz * l], r: q, s: [30, 4 + k * .9, 1.5] });
        for (let j = 0; j < 26; j++) if (rnd() < .8) { const u = -14 + j * 1.12 + rnd() * .3; fan(p.x + p.nx * l + p.tx * u, p.y + .5 + k * .9, p.z + p.nz * l + p.tz * u, q); } }
      const rf = new THREE.Mesh(new THREE.BoxGeometry(31, .3, 12), std(s > 0 ? '#d8322a' : '#ffc82e', .6)); rf.castShadow = true; place(rf, i0, s * (w + 8), 10.5);
      for (const u of [-14, 14]) { const c = new THREE.Mesh(new THREE.BoxGeometry(.4, 12, .4), gm); c.position.set(p.x + p.nx * s * (w + 13) + p.tx * u, p.y + 4.5, p.z + p.nz * s * (w + 13) + p.tz * u); W.add(c); }
    }
    { // pit: garages, yellow boxes and a sign
      const lift = [], roofs = [], doors = [], lines = [], flat = { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 };
      for (let k = 0; k < 7; k++) { const i = Math.round((82 + k * 13) / T.ds), p = T.at(i), r = -Math.atan2(p.tz, p.tx), at = (l, y) => [p.x + p.nx * l, p.y + y, p.z + p.nz * l]; lift.push({ p: at(p.wr + 5, 1.2), r, s: [12.9, 5.6, 8], c: k % 2 ? '#e6e2d8' : '#d3d0c8' }); roofs.push({ p: at(p.wr + 4.4, 4.2), r, s: [13.2, .5, 10], c: '#d8322a' }); doors.push({ p: at(p.wr + .98, 1.7), r, s: [8, 3, .1], c: '#2a2e35' });
        const c = T.hw + 5; for (const [l, w, d, o] of [[c - 1.5, 7, .14, 0], [c + 1.5, 7, .14, 0], [c, .14, 3, 3.5], [c, .14, 3, -3.5]]) lines.push({ p: [p.x + p.nx * l + p.tx * o, p.y + .035, p.z + p.nz * l + p.tz * o], r, s: [w, 1, d], c: '#ffc82e' }); }
      const bx = new THREE.BoxGeometry(1, 1, 1), pl = new THREE.PlaneGeometry(1, 1); pl.rotateX(-Math.PI / 2);
      for (let m = 62; m < 180; m += 6) { const p = T.at(Math.round(m / T.ds)); lines.push({ p: [p.x + p.nx * (T.hw + 1.3), p.y + .035, p.z + p.nz * (T.hw + 1.3)], r: -Math.atan2(p.tz, p.tx), s: [3.4, 1, .16], c: '#f4f1e8' }); }
      W.add(instances(bx, std('#fff', .8), lift), instances(bx, std('#fff', .7), roofs), instances(bx, std('#fff', .5), doors), instances(pl, std('#fff', .8, 0, flat), lines));
      const tx = canvasTex(256, 128, g => { g.fillStyle = '#ffc82e'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#14171c'; g.font = 'bold 110px Bahnschrift, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PIT', 128, 72); }), i = Math.round(60 / T.ds), p = T.at(i);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: '#fff', emissiveIntensity: .35, side: THREE.DoubleSide })); s.position.set(p.x + p.nx * (p.wr + 1), p.y + 3.4, p.z + p.nz * (p.wr + 1)); s.lookAt(s.position.x - p.tx, s.position.y, s.position.z - p.tz); W.add(s);
    }
    // people standing behind the barriers around the whole track
    for (let i = 18; i < T.n - 14; i++) for (const s of [1, -1]) {
      if (s > 0 && pit(i - 2)) continue; if (Math.sin(i * .19 + s * 2) + Math.sin(i * .071 + s) < .55 || stands.some(([k, t]) => t === s && Math.abs(k - i) < 7)) continue;
      const p = S[i], w = s > 0 ? p.wr : p.wl; if (near(p.x + p.nx * s * (w + 3), p.z + p.nz * s * (w + 3)).d < T.hw + 3) continue;
      for (let j = 0; j < 3; j++) { const o = 1 + rnd() * 1.8, u = (rnd() - .5) * 4; fan(p.x + p.nx * s * (w + o) + p.tx * u, p.y - o * .39, p.z + p.nz * s * (w + o) + p.tz * u, -Math.atan2(p.tz, p.tx)); }
    }
    const crowd = new THREE.Group(); crowd.add(instances(bodyGeo, jumpy(std('#fff', .9)), fans), instances(headGeo, jumpy(std('#fff', .8)), fans.map(f => ({ ...f, c: SKIN[rnd() * 5 | 0] }))), instances(flagGeo, jumpy(std('#fff', .8), .12), fans.filter(() => rnd() < .09).map(f => ({ ...f, c: cols[rnd() * 6 | 0] }))));
    W.add(instances(new THREE.BoxGeometry(1, 1, 1), std('#8f9499', .9), seats), crowd);
    // change time of day and weather
    function mood(scene, sun, t, rain, wet) {
      const q = palette(th, t, rain); dome.paint(q); hemi.color.copy(q.hemi); hemi.intensity = q.amb; sun.color.copy(q.sun); sun.intensity = q.sunI;
      scene.fog.color.copy(q.fog); scene.fog.near = (250 - 130 * q.dark) * (1 - .8 * rain); scene.fog.far = (1700 - 700 * q.dark) * (1 - .62 * rain);
      road.color.setScalar(1 - .42 * wet); road.roughness = .92 - .66 * wet; road.envMapIntensity = .22 + .6 * wet; nightly.forEach(f => f(q.dark, rain)); return q.dark;
    }
    return { mood, group: W, th, lamps, crowd, zones, people: fans.length, clock };
  }
  return { build, THEMES, sky, palette };
})();
