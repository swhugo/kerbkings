// Corsa Octane: Neon Boulevard. Sunset by the sea, pastel hotels with neon lights, palms, and a wet road that really mirrors everything
const Strip = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c), lin = c => C(c).convertSRGBToLinear(), BOX = new THREE.BoxGeometry(1, 1, 1), sm = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  const DUSK = V(.86, .15, .33).normalize(), MIR = 3; // layer 3: what you can see in the wet road

  // ---- the sky: t .5 is sunset, 1 is night ----
  function sky(t = .5) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(2600, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: { value: t }, uS: { value: DUSK }, tNoise: Models.noise },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uT; uniform vec3 uS; varying vec3 vD; ${Models.NOISE}
        void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.), n = smoothstep(.55, 1., uT), s = max(dot(d, uS), 0.), side = .5 + .5 * dot(normalize(d.xz + 1e-4), normalize(uS.xz));
          vec3 lo = mix(vec3(.62, .16, .30), vec3(1.25, .44, .16), side * side), mi = mix(vec3(.30, .075, .30), vec3(.80, .17, .28), side), hi = vec3(.075, .035, .20);
          vec3 c = mix(lo, mi, smoothstep(0., .16, y)); c = mix(c, hi, smoothstep(.1, .62, y));
          vec2 q = d.xz / (d.y + .12); float k = gF(q * vec2(.55, 1.5) + 4.) * .65 + gF(q * vec2(1.3, 3.6)) * .35, cl = smoothstep(.5, .74, k) * smoothstep(.015, .1, d.y); // long thin clouds, lit from below
          c = mix(c, mix(vec3(.42, .10, .26), vec3(1.7, .52, .24), side * (1. - smoothstep(.1, .55, y))), cl * .75);
          c *= vec3(.40, .40, .46); c += vec3(1., .36, .10) * (pow(s, 7.) * .2 + pow(s, 60.) * .7); c += vec3(4., 1.7, .45) * smoothstep(.99945, .9996, dot(d, uS));
          vec3 ni = mix(vec3(.17, .045, .16), vec3(.006, .007, .022), smoothstep(0., .42, y)); ni += vec3(.05, .02, .06) * cl; c = mix(c, ni, n);
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` })); m.frustumCulled = false; return m;
  }
  function env(pm, t) { // what shines in the paint of the cars
    const s = new THREE.Scene(); s.add(sky(t)); const add = (c, k, x, y, z, a, b, d) => { const m = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k) })); m.position.set(x, y, z); m.scale.set(a, b, d); s.add(m); };
    add('#19151d', 1, 0, -6, 0, 900, .1, 900); for (let i = 0; i < 16; i++) { const x = -150 + i * 20; add(['#8a5a62', '#5f6f78', '#8a7258'][i % 3], .5, x, 4, -34, 17, 20, 8); add(NEON[i % 6], 6, x, 14.4, -29.6, 17, .5, .4); add(NEON[(i + 2) % 6], 6, x + 6, 6, -29.6, .4, 14, .4); } return pm.fromScene(s, .01, .5, 3000).texture;
  }

  const NEON = ['#ff1f8f', '#10d8ff', '#ff6a14', '#9a3dff', '#1fffa0', '#ffc020'], PASTEL = ['#e8a9a4', '#a9d5cf', '#f0d3a2', '#c9b3dc', '#f1c3b0', '#b4cfe6', '#efe6d4', '#e7b6c8'], NAMES = ['FLAMINGO', 'HOTEL SOLA', 'NEON CAFE', 'PALMERA', 'BLUE WAVE', 'MOTEL 88', 'SUNSET BAR', 'ARCADE'];
  function signs() { // all names in one picture: a bright line with light around it
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    NAMES.forEach((n, i) => { const y = i * 128 + 66, col = NEON[i % 6]; g.font = (i % 2 ? 'italic 900 86px "Segoe Script", "Brush Script MT", cursive' : '900 84px "Arial Black", Arial'); const w = Math.min(960, g.measureText(n).width); g.save(); g.beginPath(); g.rect(0, i * 128 + 2, 1024, 124); g.clip(); for (const [b, l, a] of [[26, 9, .55], [12, 7, .8]]) { g.shadowColor = col; g.shadowBlur = b; g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = l; g.strokeText(n, 512, y, 960); } g.shadowBlur = 0; g.globalAlpha = 1; g.lineWidth = 2.6; g.strokeStyle = '#fff'; g.strokeText(n, 512, y, 960); g.restore(); n.w = w; });
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
  }
  function mesh(P, U) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (U) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g; }
  // a parked car: the side view, pulled wide
  function parked(list) {
    const pull = (pts, w, b) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); const g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, steps: 1 }); g.translate(0, 0, -(w - 2 * b) / 2); return g; }, std = Models.std, G = new THREE.Group();
    const body = pull([[-2.1, .34], [2.15, .34], [2.2, .62], [2.05, .78], [1, .92], [-1.55, .96], [-2.15, .9], [-2.2, .6]], 1.8, .08), top = pull([[-1.7, .92], [1, .9], [.25, 1.36], [-1.1, 1.38]], 1.5, .1), wheel = new THREE.CylinderGeometry(.33, .33, .24, 18).rotateX(Math.PI / 2), at = (e, x, y, z) => [e.p[0] + Math.cos(e.r) * x + Math.sin(e.r) * z, e.p[1] + y, e.p[2] - Math.sin(e.r) * x + Math.cos(e.r) * z];
    G.add(Land.many(body, std('#fff', .3, .25), list), Land.many(top, std('#10151c', .12, .4), list.map(e => ({ p: e.p, r: e.r }))), Land.many(wheel, std('#15161a', .7), list.flatMap(e => [[-1.35, .82], [-1.35, -.82], [1.35, .82], [1.35, -.82]].map(([x, z]) => ({ p: at(e, x, .33, z), r: e.r })))), Land.many(BOX, new THREE.MeshBasicMaterial({ color: '#c01812' }), list.map(e => ({ p: at(e, -2.27, .74, 0), r: e.r, s: [.04, .09, 1.5] })), { cast: false })); return G;
  }

  const beachY = z => -.3 - 10 * sm(34, 118, z), hills = (x, z) => beachY(z);

  function build(T, W, { rnd, ribbon, real, clock, near }) {
    const all = new THREE.Group(), glow = [], S = T.S, std = Models.std, lit = new THREE.MeshBasicMaterial({ color: '#fff' }), tubeM = (c, k) => { const m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }); glow.push([m, lin(c), k]); return m; }; glow.push([lit, C('#fff'), 2.6]); W.add(all);
    const wallOf = (p, s) => s > 0 ? p.wr : p.wl, room = (p, s, w) => { const k = p.k * s; return k > 0 ? Math.min(w, Math.max(wallOf(p, s) + .5, .8 / k)) : w; }; // on the inside of a corner there is less room
    // a low white wall with a line of light, then grass for the palms, then a wide pavement
    for (const s of [1, -1]) {
      const w = p => wallOf(p, s), rib = (a, b, o) => s > 0 ? ribbon(T, a, b, o) : ribbon(T, b, a, o), white = std('#ddd3c8', .85, 0, { side: THREE.DoubleSide });
      for (const [a, b] of [[[-.06, 0], [0, .62]], [[0, .62], [.3, .62]], [[.3, .62], [.34, 0]]]) { const m = ribbon(T, p => [s * (w(p) + a[0]), a[1]], p => [s * (w(p) + b[0]), b[1]], { side: true, mat: white }); m.castShadow = true; all.add(m); }
      all.add(ribbon(T, p => [s * (w(p) - .05), .47], p => [s * (w(p) - .04), .56], { side: true, mat: tubeM(s > 0 ? '#10d8ff' : '#ff1f8f', 2.4) }));
      all.add(rib(p => [s * (w(p) + .3), .05], p => [s * room(p, s, w(p) + 4), .05], { mat: std('#35501f', 1) }), rib(p => [s * room(p, s, w(p) + 4), .04], p => [s * room(p, s, w(p) + 15), .04], { mat: std('#8f857f', .8) }));
    }
    { const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), L = []; for (let m = 8; m < T.L - 6; m += 10) { const p = T.at(Math.round(m / T.ds)); for (const o of [-1, 1]) L.push({ p: [p.x + p.nx * o * T.hw * .34, .012, p.z + p.nz * o * T.hw * .34], r: -Math.atan2(p.tz, p.tx), s: [3.4, 1, .16] }); } all.add(Land.many(g, std('#cfc8bd', .7, 0, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), L, { cast: false })); }
    // hotels: on the left of the beach road, and on both sides in the town
    const body = [], ledge = [], tube = [], halo = [], sp = [], su = [], cars = [], taken = [], hit = (x, z, r) => taken.some(e => Math.hypot(e[0] - x, e[1] - z) < e[2] + r); let k = 0;
    for (const s of [-1, 1]) for (let m = 6, sNext = 0; m < T.L - 6; m += 2) {
      if (m < sNext) continue; const p = T.at(Math.round(m / T.ds)), w = 16 + rnd() * 11, d = 13 + rnd() * 4, off = wallOf(p, s) + 13.5 + d / 2, x = p.x + p.nx * s * off, z = p.z + p.nz * s * off; if (z > -16 || Math.abs(p.k) > .02) continue;
      const R = Math.hypot(w, d) / 2; if (near(x, z).d < off - 1.5 || hit(x, z, R * .74) || [-1, 1].some(a => [-1, 1].some(b => near(x + p.tx * a * w / 2 + p.nx * b * d / 2, z + p.tz * a * w / 2 + p.nz * b * d / 2).d < T.hw + 12))) continue;
      taken.push([x, z, R * .74]); sNext = m + w * .5 + 9; const h = 3.4 * (3 + (rnd() * 5 | 0)), r = -Math.atan2(p.tz, p.tx), f = -s, at = (u, y, v) => [x + p.tx * u + p.nx * v * f, y, z + p.tz * u + p.nz * v * f], c = C(PASTEL[k % 8]).lerp(lin(PASTEL[k % 8]), .6), n1 = lin(NEON[k * 5 % 6]), n2 = lin(NEON[(k * 5 + 2 + k % 3) % 6]), F = d / 2, tw = w * (.2 + rnd() * .1), tu = k % 3 === 0 ? 0 : (k % 3 === 1 ? -1 : 1) * w * .3, th = h + 3 + rnd() * 4;
      const add = (to, u, y, v, a, b, q, col) => to.push({ p: at(u, y, v), r, s: [a, b, q], c: col }), shine = (u, y, v, a, b, col) => halo.push({ p: at(u, y, v), r: f > 0 ? r : r + Math.PI, s: [a, b, 1], c: col });
      add(body, 0, h / 2, 0, w, h, d, c); add(body, tu, th / 2, .35, tw, th, d + .7, '#efe6d8'); if (k % 2) add(body, tu, th + 1, .35, tw * .55, 2, d * .5, c);
      for (let y = 4.05; y < h - 1; y += 3.4) add(ledge, 0, y, F + .3, w + .5, .16, .75, '#f0e8dc'); add(ledge, 0, h + .2, 0, w + .6, .45, d + .6, '#f0e8dc'); add(ledge, 0, 3.35, F + 1.1, w * .82, .2, 2.4, '#e9dfd2');
      add(tube, 0, h + .48, F + .34, w + .7, .13, .13, n1); add(tube, 0, 3.32, F + 2.34, w * .82, .13, .13, n2); for (const q of [-1, 1]) add(tube, tu + q * (tw / 2 + .06), th / 2 + 1.9, F + .76, .13, th - 4.2, .13, n2); add(tube, tu, th + .06, F + .74, tw + .25, .13, .13, n2); if (k % 4 === 1) for (let y = 7.45; y < h - 1; y += 3.4) add(tube, 0, y + .14, F + .7, w + .5, .08, .08, n1); for (const q of [-1, 1]) add(tube, q * (w / 2 + .32), h + .48, 0, .13, .13, d + .7, n1);
      shine(0, h + .1, F + .74, w + 3.4, 4.4, n1); shine(0, 2.6, F + 2.42, w * .82 + 3, 3.6, n2); for (const q of [-1, 1]) shine(tu + q * (tw / 2 + .06), th / 2 + 1.9, F + .8, 3.4, th - 1.2, n2);
      { const n = k % NAMES.length, L = Math.min(w * .9, 13), H = L * .125 * 1.5, y0 = k % 2 ? 4.5 : h + 1, v = k % 2 ? F + .84 : F + .3, A = at(L / 2 * f, y0, v), B = at(-L / 2 * f, y0, v), D = at(L / 2 * f, y0 + H, v), E = at(-L / 2 * f, y0 + H, v), v0 = 1 - (n + 1) / 8, v1 = 1 - n / 8; sp.push(...B, ...A, ...E, ...A, ...D, ...E); su.push(0, v0, 1, v0, 0, v1, 1, v0, 1, v1, 0, v1); }
      if (rnd() < .85) for (let u = -w / 2 + 3; u < w / 2 - 2; u += 5.6) if (rnd() < .75) cars.push({ p: at(u, .05, F + 6.2), r: r + (rnd() < .5 ? 0 : Math.PI), c: ['#c81f2a', '#e8b11c', '#e9e6e0', '#2a6fb0', '#22252b', '#3aa39a', '#d86aa0'][rnd() * 7 | 0] }); k++;
    }
    const sign = new THREE.MeshBasicMaterial({ map: signs(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }); glow.push([sign, C('#fff'), 1.5]);
    { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), im = g.createImageData(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const a = Math.abs(x - 31.5) / 31.5, b = Math.abs(y - 31.5) / 31.5, v = 255 * (1 - sm(.55, 1, Math.max(a, b))) * Math.exp(-Math.min(1, Math.min(a, b) + .0) * 1.2) * (1 - sm(0, 1, b)) * (1 - sm(0, 1, a) * .85); im.data.set([v, v, v, 255], (y * 64 + x) * 4); } g.putImageData(im, 0, 0); const hm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }); glow.push([hm, C('#fff'), .55]); all.add(Land.many(new THREE.PlaneGeometry(1, 1), hm, halo, { cast: false, get: false })); }
    const hotels = Land.many(BOX, Land.skin('deco'), body); all.add(hotels, Land.many(BOX, std('#fff', .8), ledge), Land.many(BOX, lit, tube, { cast: false, get: false }), new THREE.Mesh(mesh(sp, su), sign), parked(cars));
    // big towers behind the hotels and at the end of the beach road
    const tw = []; for (let i = 0; i < 260 && tw.length < 120; i++) { const back = i % 3, w = 20 + rnd() * 18, d = 20 + rnd() * 16, x = back === 0 ? 720 + rnd() * 800 : back === 1 ? -720 - rnd() * 700 : -700 + rnd() * 1500, z = back === 2 ? -370 - rnd() * 500 : -20 - rnd() * 420, h = 34 + rnd() ** 2 * 150; if (near(x, z).d < 62 || hit(x, z, w) || tw.some(e => Math.hypot(e.x - x, e.z - z) < (e.w + w) * .62)) continue; tw.push({ x, y: 0, z, w, d, h, r: 0 }); }
    for (let i = 0; i < 60; i++) { const x = -470 + rnd() * 960, z = -60 - rnd() * 110, w = 18 + rnd() * 8; if (near(x, z).d < 50 || hit(x, z, w * .75) || tw.some(e => Math.hypot(e.x - x, e.z - z) < (e.w + w) * .62)) continue; tw.push({ x, y: 0, z, w, d: w, h: 24 + rnd() * 34, r: 0 }); } const tg = Land.towers(tw, rnd); all.add(tg);
    // palms on both sides, a few more on the beach
    if (real) { const pl = []; for (const s of [1, -1]) for (let i = s > 0 ? 0 : 1; i < T.n; i += Math.round(15 / T.ds)) { const p = S[i], o = wallOf(p, s) + 1.7 + rnd() * .8, x = p.x + p.nx * s * o, z = p.z + p.nz * s * o; if (near(x, z).d < T.hw + 3) continue; const c = rnd() * 3 | 0; pl.push({ p: [x, 0, z], s: [1.75, 1.45, 1.95][c] * (.88 + rnd() * .22), cell: c, flip: rnd() < .5, c: ['#ffffff', '#f0f4dc', '#e4ecd0'][rnd() * 3 | 0] }); }
      for (let i = 0; i < 70; i++) { const x = -650 + rnd() * 1300, z = 31 + rnd() * 26, c = rnd() * 3 | 0; if (near(x, z).d < 26) continue; pl.push({ p: [x, beachY(z), z], s: 1.2 + rnd() * .5, cell: c, flip: rnd() < .5, c: '#f0f4dc' }); } const q = Real.plants('med', pl, true); all.add(q); }
    // the beach: sand down to the sea, umbrellas and houses for the lifeguards
    { const g = new THREE.PlaneGeometry(2600, 130, 260, 26); g.rotateX(-Math.PI / 2); g.translate(0, 0, 91.5); const q = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i); q.setY(i, beachY(z) + .24 + .22 * Land.vn(x * .13, z * .13) * sm(27, 36, z)); uv.setXY(i, x / 9, z / 9); } g.computeVertexNormals(); const map = real ? Real.tex.sand : null; const m = new THREE.Mesh(g, std('#f0d9b4', .95, 0, { map })); m.receiveShadow = true; all.add(m); }
    const um = [], pole = [], hut = [], roof = []; for (let i = 0; i < 90; i++) { const x = -640 + rnd() * 1280, z = 42 + rnd() * 26, y = beachY(z) + .2; um.push({ p: [x, y + 2.3, z], c: ['#ff5a7a', '#ffd23c', '#35c8e0', '#f4efe6'][rnd() * 4 | 0] }); pole.push({ p: [x, y + 1.2, z], s: [.06, 2.4, .06], c: '#e9e2d6' }); }
    for (let i = 0; i < 6; i++) { const x = -500 + i * 200, z = 47, y = beachY(z) + .2, c = ['#ff6f91', '#38c6d9', '#ffb23c'][i % 3]; for (const a of [-1.3, 1.3]) for (const b of [-1.3, 1.3]) pole.push({ p: [x + a, y + 1, z + b], s: [.16, 2.2, .16], c: '#f4efe6' }); hut.push({ p: [x, y + 3.2, z], s: [3, 2.2, 3], c }, { p: [x, y + 2.05, z], s: [4.4, .16, 4.4], c: '#f4efe6' }); roof.push({ p: [x, y + 4.9, z], r: Math.PI / 4, c: '#f4efe6' }); }
    all.add(Land.many(new THREE.ConeGeometry(1.5, .6, 10, 1, true), std('#fff', .9, 0, { side: THREE.DoubleSide }), um), Land.many(BOX, std('#fff', .85), [...pole, ...hut]), Land.many(new THREE.ConeGeometry(2.9, 1.3, 4), std('#fff', .8), roof));
    const bt = []; for (let i = 0; i < 16; i++) bt.push({ p: [-700 + rnd() * 1500, -4.6, 165 + rnd() * 380], r: rnd() * 6.28 }); all.add(Land.boats(bt));
    all.traverse(o => o.layers.enable(MIR));
    return { glow, towers: tg };
  }

  // ---- the wet road: the world is drawn a second time, upside down and small, and the road shows it ----
  let rt = null; const cam = new THREE.PerspectiveCamera(), U = { tRef: { value: null }, uRM: { value: new THREE.Matrix4() }, uK: { value: 0 }, uWet: { value: 0 } }, BIAS = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  function wet(m) {
    const f = m.onBeforeCompile, k = m.customProgramCacheKey; m.onBeforeCompile = s => { if (f) f(s); Object.assign(s.uniforms, U); if (!s.fragmentShader.includes('varying vec3 vWp')) return;
      s.fragmentShader = 'uniform sampler2D tRef; uniform mat4 uRM; uniform float uK, uWet;\n' + s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
        if (uK > .01) { vec3 vv = normalize(cameraPosition - vWp); float fr = .03 + .97 * pow(1. - clamp(vv.y, 0., 1.), 5.5), pud = max(smoothstep(.56, .68, gF(vWp.xz * .075 + 3.)), uWet * .8), w = mix(.55, 1., pud); vec4 q = uRM * vec4(vWp, 1.); vec2 uv = q.xy / q.w + gBump.xy * .03 * (1. - .8 * pud); float b = mix(.085, .012, pud), j = gH(gl_FragCoord.xy) - .5; vec3 c = vec3(0.);
          for (int i = -3; i <= 3; i++) c += min(texture2D(tRef, uv + vec2(j * .003, (float(i) + j) * b * .33)).rgb, vec3(5.)); c /= 7.; float a = clamp(fr * w * uK, 0., .68); reflectedLight.directDiffuse *= 1. - .6 * a - .22 * uK; reflectedLight.indirectDiffuse *= 1. - .6 * a - .22 * uK; reflectedLight.indirectSpecular *= .15; totalEmissiveRadiance = totalEmissiveRadiance * (1. - a) + c * a; }`); };
    m.customProgramCacheKey = () => (k ? k.call(m) : '') + 'wet';
  }
  function reflect(renderer, G, main, w, h, q) { // before every picture
    if (!q || !q.post) { U.uK.value = 0; return; } const rw = Math.max(64, Math.round(w * renderer.getPixelRatio() * (q.post > 2 ? .5 : .36))), rh = Math.max(64, Math.round(h * renderer.getPixelRatio() * (q.post > 2 ? .5 : .36)));
    if (!rt || rt.width !== rw || rt.height !== rh) { if (rt) rt.dispose(); rt = new THREE.WebGLRenderTarget(rw, rh, { type: THREE.HalfFloatType }); U.tRef.value = rt.texture; }
    main.updateMatrixWorld(); const e = main.matrixWorld.elements, p = V(e[12], -e[13], e[14]), d = V(-e[8], e[9], -e[10]), up = V(e[4], -e[5], e[6]); cam.position.copy(p); cam.up.copy(up); cam.lookAt(p.clone().add(d)); cam.projectionMatrix.copy(main.projectionMatrix); cam.projectionMatrixInverse.copy(main.projectionMatrixInverse); cam.far = main.far; cam.layers.set(MIR); cam.updateMatrixWorld();
    U.uRM.value.copy(BIAS).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); for (const o of G.w.scene.children) if (o.isLight) o.layers.enable(MIR); for (const c of G.cars) if (c.mesh.userData.far) for (const o of c.mesh.userData.far) o.layers.enable(MIR);
    const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.setViewport(0, 0, rw, rh); renderer.setScissorTest(false); renderer.clear(); renderer.render(G.w.scene, cam); renderer.setRenderTarget(null); renderer.setScissorTest(true); renderer.shadowMap.autoUpdate = auto;
  }

  // light at this time of day. t: 0 day, .5 sunset, 1 night
  function mood(b, { scene, sun, hemi, dome, photo, th, LK, road, W }, t, rain, wetness) {
    const e = sm(.05, .4, t), n = sm(.52, .95, t), on = sm(.2, .48, t), mix = (a, b2, c) => C(a).lerp(C(b2), e).lerp(C(c), n), dir = V(...LK.sun).lerp(DUSK, e).lerp(V(-.25, .94, .2), n).normalize();
    dome.material.uniforms.uT.value = Math.max(.5, t); if (photo) { const u = photo.material.uniforms; u.uA.value = (1 - e) * (1 - rain); u.uTint.value.setScalar(LK.gain || 1); photo.visible = u.uA.value > .01; } W.userData.photo = 0;
    if (th.dir.some((v, i) => Math.abs(v - dir.getComponent(i)) > .01)) { th.dir = dir.toArray(); Real.SUN.copy(dir); W.userData.moved = true; }
    const grey = C('#6d6470'); sun.color.copy(mix(LK.light[0], '#ff8a4a', '#8e9cff')); sun.intensity = ((1.5 * (1 - e) + 1.5 * e) * (1 - n) + .22 * n) * (1 - .75 * rain); hemi.color.copy(mix('#d6e4f0', '#c98ac0', '#6a5aa8')); hemi.groundColor.copy(mix('#8a8378', '#7a4a55', '#40284f')); hemi.intensity = (.16 + .11 * e) * (1 - n) + .3 * n;
    scene.fog.color.copy(mix(LK.haze, '#94463f', '#150b26').lerp(grey.multiplyScalar(1 - .8 * n), rain * .5)); scene.fog.near = 110 * (1 - .5 * rain); scene.fog.far = (2300 - 500 * n) * (1 - .5 * rain);
    for (const [m, c, k] of b.glow) m.color.copy(c).multiplyScalar(.12 + (k * (1 + .15 * n) - .12) * on); Land.night.value = on * (.6 + .4 * n); Real.lamps.on.value = on * (.6 + .35 * n); b.towers.lights.visible = on > .3; road.envMapIntensity = .25 + .3 * (1 - on); road.roughness = .9 - .2 * wetness; road.color.setScalar(1 - .4 * Math.max(on * .8, wetness)); U.uK.value = Math.max(on, .25, wetness); U.uWet.value = wetness; return Math.max(n, .3 * on);
  }
  return { sky, env, build, hills, wet, reflect, mood, DUSK, MIR };
})();
