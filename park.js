// Corsa Octane: how the stunt park looks. The shapes and rules are in stunt.js
const Park = (() => {
  const PI = Math.PI, TAU = PI * 2, COL = ['#2d6fa8', '#d8322a', '#7a2fc0', '#e8742a'];
  const std = (c, r = .6, m = 0, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...x });
  const pic = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const geo = (pos, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };
  const quad = (pos, uv, a, b, c, d, u0, v0, u1, v1) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); };

  function build(T, W, { nightly, clock, bare }) {
    const S = T.def.set, { R, HW, B } = Stunt, town = T.def.theme === 'city', all = new THREE.Group(); W.add(all); const add = (m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; all.add(m); return m; };
    // the floor
    const shape = new THREE.Shape(); T.S.forEach((p, i) => { const x = p.x - p.nx * (HW + 1.1), y = p.z - p.nz * (HW + 1.1); i ? shape.lineTo(x, -y) : shape.moveTo(x, -y); });
    const fg = new THREE.ShapeGeometry(shape); fg.rotateX(-PI / 2); { const p = fg.attributes.position, u = fg.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, .2, 1000); } // the picture of the road is made from the place, .2: no lines and no sand
    const fm = std('#fff', .92); fm.userData.floor = 1; bare(fm); add(new THREE.Mesh(fg, fm), false);
    // painted lanes: a wide stripe to follow, and arrows
    const paint = (map, x = {}) => std('#fff', .8, 0, { map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, ...x });
    const lane = pic(128, 256, (g, w, h) => { g.fillStyle = 'rgba(244,241,232,.85)'; g.fillRect(4, 0, 5, h); g.fillRect(w - 9, 0, 5, h); g.fillStyle = 'rgba(255,200,46,.9)'; g.beginPath(); g.moveTo(64, 40); g.lineTo(96, 100); g.lineTo(74, 100); g.lineTo(74, 190); g.lineTo(54, 190); g.lineTo(54, 100); g.lineTo(32, 100); g.fill(); }), lp = [], lu = [];
    const strip = (x0, x1, z, w, y = 0) => { const d = Math.sign(x1 - x0), n = Math.round(Math.abs(x1 - x0) / 22) || 1; y += .015; quad(lp, lu, [x0, y, z - d * w / 2], [x0, y, z + d * w / 2], [x1, y, z + d * w / 2], [x1, y, z - d * w / 2], 0, 0, 1, n); };
    for (const l of S.lanes) strip(...l); for (const o of S.THINGS) if (o.roof && !o.plain) { const up = S.THINGS.find(q => q.on === o.roof && q.t === 'up'), west = up.c0 < 0; west ? strip(o.x + o.L - 2, up.x, o.z, 12, o.H + .02) : strip(o.x + 2, up.x, o.z, 12, o.H + .02); }
    add(new THREE.Mesh(geo(lp, lu), paint(lane)), false);
    const ringT = pic(512, 512, g => { g.strokeStyle = 'rgba(244,241,232,.9)'; g.lineWidth = 9; for (const r of [246, 120]) { g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); } g.fillStyle = 'rgba(216,50,42,.9)'; g.font = 'bold 84px Bahnschrift, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DRIFT', 256, 262); });
    if (S.drift) { const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-PI / 2), paint(ringT)); m.position.set(S.drift[0], .015, S.drift[1]); add(m, false); }

    // ---- ramps ----
    const steel = std('#3b4048', .55, .5), edge = std('#fff', .6, 0, { map: pic(64, 64, g => { g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#d8322a'; g.fillRect(0, 0, 64, 32); }) });
    const deck = COL.map(c => std('#fff', .7, .05, { map: pic(256, 256, g => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.06)`; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); } g.strokeStyle = 'rgba(244,241,232,.92)'; g.lineWidth = 26; g.beginPath(); g.moveTo(60, 170); g.lineTo(128, 86); g.lineTo(196, 170); g.stroke(); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, 252, 256, 4); }) }));
    for (const o of S.THINGS) {
      if (o.t === 'box') continue; const n = o.t === 'hump' ? 90 : 26, w = o.W / 2, P = (u, l, y) => [o.x + u * o.c0 - l * o.s0, y, o.z + u * o.s0 + l * o.c0], h = u => o.b + Stunt.rise(o, u / o.L), lo = o.b - (o.b ? .05 : .2), hi = o.b + o.H - .02, a = [[], []], b = [[], []], e = [[], []];
      for (let i = 0; i < n; i++) {
        const u = o.L * i / n, v = o.L * (i + 1) / n, y = h(u), z = h(v), rep = Math.round(o.L / 5) || 1, t0 = i / n * rep, t1 = (i + 1) / n * rep; quad(...a, P(u, -w, y), P(u, w, y), P(v, w, z), P(v, -w, z), 0, t0, 1, t1);
        for (const s of [1, -1]) { const A = P(u, s * w, lo), B = P(v, s * w, lo), C = P(v, s * w, z - .02), D = P(u, s * w, y - .02); s > 0 ? quad(...b, A, B, C, D, 0, 0, 1, 1) : quad(...b, B, A, D, C, 0, 0, 1, 1); const k = s * (w - .28), g = s * w; s < 0 ? quad(...e, P(u, g, y + .012), P(u, k, y + .012), P(v, k, z + .012), P(v, g, z + .012), 0, u / 2, 1, v / 2) : quad(...e, P(u, k, y + .012), P(u, g, y + .012), P(v, g, z + .012), P(v, k, z + .012), 0, u / 2, 1, v / 2); }
      }
      if (o.t === 'up') quad(...b, P(o.L, w, lo), P(o.L, -w, lo), P(o.L, -w, hi), P(o.L, w, hi), 0, 0, 1, 1); if (o.t === 'down') quad(...b, P(0, -w, lo), P(0, w, lo), P(0, w, hi), P(0, -w, hi), 0, 0, 1, 1);
      add(new THREE.Mesh(geo(...a), deck[o.c])); add(new THREE.Mesh(geo(...b), steel)); add(new THREE.Mesh(geo(...e), edge), false);
      if (o.roll) { const m = new THREE.Mesh(new THREE.TorusGeometry(1.5, .16, 10, 40, 5), new THREE.MeshBasicMaterial({ color: '#ffc82e' })); m.position.set(...P(-1, w + 2.4, o.b + 2.2)); m.rotation.y = PI / 2; all.add(m); const c = new THREE.Mesh(new THREE.ConeGeometry(.45, .9, 14), m.material); c.position.set(1.5 * Math.cos(5), 1.5 * Math.sin(5), 0); c.rotation.z = 5; if (o.roll < 0) m.scale.x = -1; m.add(c); const p = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 2.2, 8), steel); p.position.set(...P(-1, w + 2.4, o.b)); add(p); }
    }

    // ---- speed arrows: they glow and run forward ----
    const arrows = ['#25d6ff', '#ff4a1e'].map((c, turbo) => {
      const map = pic(128, 128, g => { g.clearRect(0, 0, 128, 128); g.fillStyle = 'rgba(8,12,20,.6)'; g.fillRect(0, 0, 128, 128); g.strokeStyle = c; g.lineWidth = 20; for (const y of [-64, 0, 64, 128]) { g.beginPath(); g.moveTo(14, y + 62); g.lineTo(64, y + 20); g.lineTo(114, y + 62); g.stroke(); } g.fillStyle = c; g.fillRect(0, 0, 5, 128); g.fillRect(123, 0, 5, 128); }), a = [[], []];
      for (const o of S.PADS) { if (!!o.turbo !== !!turbo) continue; const P = (u, l, y) => [o.x + u * o.c0 - l * o.s0, y, o.z + u * o.s0 + l * o.c0], n = 14, u0 = -Stunt.PAD, h = u => o.b + (u > 0 ? Stunt.rise(o, u / o.L) : 0) + .035; for (let i = 0; i < n; i++) { const u = u0 + (o.L - u0) * i / n, v = u0 + (o.L - u0) * (i + 1) / n; quad(...a, P(u, -2.9, h(u)), P(u, 2.9, h(u)), P(v, 2.9, h(v)), P(v, -2.9, h(v)), 0, u / 5, 1, v / 5); } }
      const m = new THREE.Mesh(geo(...a), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); m.frustumCulled = false; m.renderOrder = 2; all.add(m); return map;
    });

    // ---- loops ----
    const inside = std('#fff', .75, 0, { map: pic(256, 128, (g, w, h) => { g.fillStyle = '#4a4e57'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f1e8'; g.fillRect(14, 0, 8, h); g.fillRect(w - 22, 0, 8, h); g.fillStyle = '#ffc82e'; g.fillRect(w / 2 - 4, 0, 8, h / 2); }), side: THREE.DoubleSide });
    for (const l of S.LOOPS) {
      const N = 88, hw = l.W / 2, out = std('#fff', .5, .1, { map: pic(64, 64, g => { g.fillStyle = l.big ? '#7a2fc0' : '#d8322a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, 64, 20); }), side: THREE.DoubleSide }), a = [[], []], b = [[], []];
      const P = (k, w, r) => { const t = k / N * TAU, u = r * Math.sin(t), y = l.b + l.r - r * Math.cos(t), q = -l.d / 2 + l.d * k / N + w; return [l.x + u * l.c - q * l.s, y, l.z + u * l.s + q * l.c]; };
      for (let k = 0; k < N; k++) { const r = l.r, q = l.r + .35; quad(...a, P(k, hw, r), P(k, -hw, r), P(k + 1, -hw, r), P(k + 1, hw, r), 1, k / 4, 0, (k + 1) / 4); quad(...b, P(k, -hw, q), P(k, hw, q), P(k + 1, hw, q), P(k + 1, -hw, q), 0, k / 2, 1, (k + 1) / 2); for (const s of [1, -1]) quad(...b, P(k, s * hw, r - .28), P(k, s * hw, q), P(k + 1, s * hw, q), P(k + 1, s * hw, r - .28), 0, k / 2, 1, (k + 1) / 2); }
      add(new THREE.Mesh(geo(...a), inside)); add(new THREE.Mesh(geo(...b), out));
      const beam = (p, q, r = .16) => { const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), steel); m.position.copy(A).lerp(B, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); add(m); };
      for (const [k, s] of [[N * .27, 1], [N * .4, 1], [N * .6, -1], [N * .73, -1]]) for (const w of [hw - .2, -hw + .2]) { if (l.small && (w * s > 0 || k < N * .3 || k > N * .7)) continue; const p = P(k, w, l.r + .35), e = s * (k > N * .3 && k < N * .7 ? l.r * .95 : l.r * 1.35), q0 = -l.d / 2 + l.d * k / N + w, q = s > 0 ? Math.min(q0, -.1) : Math.max(q0, .1); /* the feet stay out of the way in and the way out */ beam(p, [l.x + e * l.c - q * l.s, l.b - .2, l.z + e * l.s + q * l.c], l.big ? .24 : .16); }
      if (l.small) continue; const sg = pic(256, 128, g => { g.fillStyle = '#14171c'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#ffc82e'; g.textAlign = 'center'; g.font = 'bold 74px Bahnschrift, Arial'; g.fillText(l.need, 128, 72); g.font = 'bold 34px Bahnschrift, Arial'; g.fillText('km/h or more', 128, 112); }), m = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), std('#fff', .6, 0, { map: sg, emissiveMap: sg, emissive: '#fff', emissiveIntensity: .35, side: THREE.DoubleSide })), u = -l.r - 16, q = -l.d / 2 - 6;
      m.position.set(l.x + u * l.c - q * l.s, l.b + 2.9, l.z + u * l.s + q * l.c); m.rotation.y = l.c > 0 ? -PI / 2 : PI / 2; add(m); beam([m.position.x + .06 * l.c, l.b, m.position.z], [m.position.x + .06 * l.c, l.b + 2.4, m.position.z], .08);
    }

    // ---- houses to drive on, and towers ----
    let traffic = null;
    if (town) {
      // the streets under the jumps, with cars that drive there
      const sp = [], su = [], road = pic(256, 256, (g, w, h) => { g.fillStyle = 'rgba(20,22,26,.5)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(244,241,232,.9)'; g.fillRect(8, 0, 5, h); g.fillRect(w - 13, 0, 5, h); g.fillStyle = 'rgba(255,200,46,.95)'; g.fillRect(w / 2 - 3, 30, 6, h - 110); });
      for (const x of S.streets) quad(sp, su, [x - 10, .015, 136], [x + 10, .015, 136], [x + 10, .015, -136], [x - 10, .015, -136], 0, 0, 1, 17); for (const z of [74, 24, -24, -74]) quad(sp, su, [-290, .01, z - 5], [-290, .01, z + 5], [290, .01, z + 5], [290, .01, z - 5], 0, 0, 1, 36); add(new THREE.Mesh(geo(sp, su), paint(road)), false);
      const N = S.streets.length * 8, list = Array.from({ length: N }, (_, i) => { const d = i % 2 ? 1 : -1; return { x: S.streets[i / 8 | 0] - d * 4.5, d, z0: (i % 8 >> 1) * 66 + (i * 17 % 13), v: d * (9 + (i / 8 | 0) * 1.5) }; }), inst = (g, m) => { const q = new THREE.InstancedMesh(g, m, N); q.frustumCulled = false; return q; }, bx = (w, h, l, y, z) => new THREE.BoxGeometry(w, h, l).translate(0, y, z);
      const white = new THREE.MeshBasicMaterial({ color: '#fff3d6' }), red = new THREE.MeshBasicMaterial({ color: '#d8201a' }), parts = [inst(bx(1.85, .75, 4.3, .75, 0), std('#fff', .4, .2)), inst(bx(1.6, .6, 2.2, 1.42, -.2), std('#1d2a36', .3, .2)), inst(bx(1.5, .16, .05, .85, 2.17), white), inst(bx(1.5, .16, .05, .85, -2.17), red)], cols = ['#d9dcdf', '#2d6fa8', '#24262c', '#c4202c', '#8f9498', '#e0b02a']; list.forEach((q, i) => parts[0].setColorAt(i, new THREE.Color(cols[i * 5 % 6]))); parts.forEach(p => all.add(p));
      const o3 = new THREE.Object3D(); traffic = time => { list.forEach((q, i) => { const z = ((q.z0 + time * q.v) % 266 + 266) % 266 - 133; o3.position.set(q.x, 0, z); o3.rotation.y = q.d > 0 ? 0 : PI; o3.updateMatrix(); for (const p of parts) p.setMatrixAt(i, o3.matrix); }); for (const p of parts) p.instanceMatrix.needsUpdate = true; }; traffic(0);
      const rails = S.THINGS.filter(o => o.rail), glass = std('#a9c4d4', .15, .1, { transparent: true, opacity: .32, depthWrite: false }); { const m = Land.many(new THREE.BoxGeometry(1, 1, 1), glass, rails.map(o => ({ p: [o.x + o.L / 2, o.b + 1, o.z], s: [Math.max(.1, o.L - .9), 1.9, Math.max(.1, o.W - .9)] })), { cast: false }); all.add(m, Land.many(new THREE.BoxGeometry(1, 1, 1), std('#d8322a', .5, .2), rails.map(o => ({ p: [o.x + o.L / 2, o.b + 2, o.z], s: [Math.max(.2, o.L - .8), .14, Math.max(.2, o.W - .8)] })))); }
      const box = new THREE.BoxGeometry(1, 1, 1), roofs = S.THINGS.filter(o => o.roof), units = S.THINGS.filter(o => o.unit), rnd = (k => () => (k = (k * 16807) % 2147483647) / 2147483647)(4711), mid = (o, y, h, x) => ({ p: [o.x + o.L / 2, y, o.z], s: [o.L, h, o.W], ...x });
      all.add(Land.many(box, Land.skin('tower'), roofs.map((o, i) => mid(o, o.H / 2 - .5, o.H + .98, { c: ['#b9ad98', '#a4553f', '#8f9aa3', '#c9b483', '#d8d2c4', '#7f8f86', '#b0705a'][i * 3 % 7] })))); const tg = Land.towers(S.THINGS.filter(o => o.tall).map(o => ({ x: o.x + o.L / 2, y: 0, z: o.z, w: o.L, d: o.W, h: o.H, r: 0 })), rnd); all.add(tg); nightly.push(d => { tg.lights.visible = d > .3; });
      const rp = [], ru = [], ep = [], eu = [], cap = std('#fff', .92, 0, { map: pic(256, 256, g => { g.fillStyle = '#6d7075'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.05)`; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); } g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256); }) });
      for (const o of roofs) { const x0 = o.x, x1 = o.x + o.L, z0 = o.z - o.W / 2, z1 = o.z + o.W / 2, y = o.H + .008; quad(rp, ru, [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], 0, 0, o.W / 7, o.L / 7); for (const [a, b] of [[z0, z0 + .5], [z1 - .5, z1]]) quad(ep, eu, [x0, y + .01, a], [x0, y + .01, b], [x1, y + .01, b], [x1, y + .01, a], 0, 0, 1, o.L / 2); }
      add(new THREE.Mesh(geo(rp, ru), cap), false); add(new THREE.Mesh(geo(ep, eu), edge), false); nightly.push(d => { cap.emissive.set('#5f7096'); cap.emissiveIntensity = .12 * d; });
      all.add(Land.many(box, std('#fff', .7, .2), units.flatMap(o => [mid(o, o.b + o.H / 2, o.H, { c: '#8f9498' }), { p: [o.x + 1, o.b + o.H + .08, o.z], s: [1.5, .16, 1.5], c: '#3b4048' }, { p: [o.x + 3, o.b + o.H + .08, o.z], s: [1.5, .16, 1.5], c: '#3b4048' }])));
    }

    // ---- buses in a row ----
    { const side = pic(512, 128, g => { g.fillStyle = '#f0b51e'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#14171c'; g.fillRect(0, 96, 512, 10); for (let i = 0; i < 7; i++) { g.fillStyle = '#1d2a36'; g.fillRect(14 + i * 71, 18, 60, 42); g.fillStyle = 'rgba(200,225,240,.35)'; g.fillRect(16 + i * 71, 20, 24, 38); } }), end = pic(128, 128, g => { g.fillStyle = '#f0b51e'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#1d2a36'; g.fillRect(12, 16, 104, 44); g.fillStyle = '#fff3c8'; g.fillRect(12, 84, 20, 14); g.fillRect(96, 84, 20, 14); }), sm = std('#fff', .4, .1, { map: side }), em = std('#fff', .4, .1, { map: end }), tm = std('#f4f1e8', .6), tyre = new THREE.CylinderGeometry(.48, .48, .3, 18).rotateZ(PI / 2), wl = [], bl = S.THINGS.filter(o => o.bus);
      const b = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 2.6, 10.5), [sm, sm, tm, tm, em, em], bl.length), m4 = new THREE.Matrix4(); bl.forEach((o, i) => { b.setMatrixAt(i, m4.makeTranslation(o.x + 1.3, o.b + 1.7, o.z)); for (const x of [.2, 2.4]) for (const z of [-3.4, 3.2]) wl.push([o.x + x, o.b + .48, o.z + z]); }); b.frustumCulled = false; add(b);
      const w = new THREE.InstancedMesh(tyre, std('#17181b', .9), wl.length); wl.forEach((p, i) => w.setMatrixAt(i, m4.makeTranslation(...p))); w.frustumCulled = false; add(w); }

    // ---- rings, some of them on fire ----
    const flames = [], hoops = T.park.rings.map(r => { const m = new THREE.Mesh(new THREE.TorusGeometry(r.r, .22, 12, 56), std(r.fire ? '#3a2a22' : '#ffc82e', .5, .2, { emissive: r.fire ? '#ff5a10' : '#ffa81e', emissiveIntensity: r.fire ? 1.3 : .35 })); m.rotation.y = PI / 2; m.position.set(r.x, r.y, r.z); add(m); if (r.fire) for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; flames.push(r.x, r.y + Math.sin(a) * r.r, r.z + Math.cos(a) * r.r, Math.random(), .8 + Math.random() * .6); }
      for (const s of [1, -1]) if (r.y - r.r > 0) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.11, .16, r.y + .2, 8), steel); p.position.set(r.x, r.y / 2 - .1, r.z + s * (r.r + .25)); add(p); } return m; });
    { const g = new THREE.BufferGeometry(), b = new THREE.InterleavedBuffer(new Float32Array(flames), 5); g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('seed', new THREE.InterleavedBufferAttribute(b, 2, 3));
      const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: clock }, vertexShader: 'attribute vec2 seed; uniform float uT; varying float vL; void main(){ float l = fract(uT * 1.5 * seed.y + seed.x * 7.); vL = l; vec3 p = position; p.y += l * 1.5 * seed.y; p.x += sin(uT * 7. + seed.x * 40.) * .16 * l; vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = clamp(900. * seed.y * (1.05 - l) / -q.z, 1., 110.); }', fragmentShader: 'varying float vL; void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .1, r) * (1. - vL) * .5; gl_FragColor = vec4(mix(vec3(1., .72, .25), vec3(1., .2, .03), smoothstep(.1, .8, vL)) * a, a); }' })); m.frustumCulled = false; all.add(m); }

    // ---- boxes ----
    const card = pic(128, 128, g => { g.fillStyle = '#b98a55'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#d9c193'; g.fillRect(54, 0, 20, 128); g.strokeStyle = '#8a6238'; g.lineWidth = 4; g.strokeRect(2, 2, 124, 124); g.fillStyle = '#7a4f28'; g.font = 'bold 22px Bahnschrift, Arial'; g.fillText('CRASH ME', 8, 104); }), boxes = add(new THREE.InstancedMesh(new THREE.BoxGeometry(B, B, B), std('#fff', .9, 0, { map: card }), T.park.boxes.length)); boxes.frustumCulled = false;
    const ob = new THREE.Object3D(); let last = -1;
    function update(time, eyes) {
      if (traffic) traffic(time); arrows.forEach((m, i) => { m.offset.y = -(time * (i ? 2.6 : 1.5) % 1); });
      const moving = T.park.boxes.some(b => b.on); if (moving || last !== 0) { T.park.boxes.forEach((b, i) => { ob.position.set(b.x, b.y, b.z); ob.rotation.set(b.rx, b.ry, b.rz); ob.scale.setScalar(b.on && eyes.some(e => Math.hypot(e.x - b.x, e.y - b.y, e.z - b.z) < 4.5) ? .001 : 1); ob.updateMatrix(); // a box in front of the camera would cover everything
        boxes.setMatrixAt(i, ob.matrix); }); boxes.instanceMatrix.needsUpdate = true; last = moving ? 1 : 0; }
      hoops.forEach((m, i) => { const r = T.park.rings[i], got = r.got !== undefined && time - r.got < 6 && time >= r.got; m.material.emissive.set(got ? '#25e05a' : r.fire ? '#ff5a10' : '#ffa81e'); });
    }
    // light at night: lamps on high poles, and everything painted shines a little
    const glow = [...deck, inside, edge], poles = []; for (const m of glow) { m.emissive.set('#fff'); m.emissiveMap = m.map; m.emissiveIntensity = 0; } const lamp = new THREE.MeshBasicMaterial({ color: '#8d9096' });
    for (const [x, z, y = 0] of S.lamps) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.14, .22, 16, 8), steel), h = new THREE.Mesh(new THREE.BoxGeometry(.7, .5, 3.2), lamp); p.position.set(x, y + 8, z); h.position.set(x, y + 16, z); add(p); all.add(h); poles.push([x, z]); }
    nightly.push(d => { glow.forEach(m => { m.emissiveIntensity = .3 * d; }); fm.emissive.set(town ? '#5f7096' : '#8a7a5c'); fm.emissiveIntensity = .03 * d; lamp.color.set('#8d9096').lerp(new THREE.Color('#fff0d8').multiplyScalar(5), d); });
    all.traverse(o => { if (o.isMesh && !o.isInstancedMesh) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
    return { update };
  }
  // for the little map: what stands where
  function map(g, f, S) {
    const line = (o, u0, u1, w, col) => { const [x, y] = f({ x: o.x + u0 * Math.cos(o.a), z: o.z + u0 * Math.sin(o.a) }), [q, r] = f({ x: o.x + u1 * Math.cos(o.a), z: o.z + u1 * Math.sin(o.a) }); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(q, r); g.stroke(); };
    for (const o of S.THINGS) if (o.tall || o.roof) { const [x, y] = f({ x: o.x, z: o.z - o.W / 2 }), [q, v] = f({ x: o.x + o.L, z: o.z + o.W / 2 }); g.fillStyle = o.tall ? '#0008' : '#8d96a2cc'; g.fillRect(x, y, q - x, v - y); }
    for (const o of S.THINGS) if (o.t !== 'box' || o.bus) line(o, 0, Math.max(6, o.L), 7, o.bus ? '#f0b51e' : COL[o.c]); for (const l of S.LOOPS) { const [x, y] = f(l); g.strokeStyle = l.big ? '#b56cff' : '#ff6a5a'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, l.big ? 9 : 6, 0, 7); g.stroke(); }
  }
  return { build, map };
})();
