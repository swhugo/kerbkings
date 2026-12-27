// Kerb Kings: builds the landscape around a track
const World = (() => {
  const THEMES = {
    alps: { sky: ['#3f7fc4', '#cfe4ee'], fog: '#c3d8e2', grass: ['#5f9440', '#548a39'], land: '#5b8a3e', sun: '#fff1d6', sunI: 1.25, amb: .5, dir: [.5, .75, .4], rail: '#d9dde0' },
    desert: { sky: ['#4a86b8', '#f3d2a4'], fog: '#e8c79c', grass: ['#c98f56', '#c1864e'], land: '#c58850', sun: '#ffd9a0', sunI: 1.3, amb: .42, dir: [-.6, .5, .5], rail: '#efe3cf' },
    coast: { sky: ['#2f8fd0', '#d8f0f2'], fog: '#cbe6ea', grass: ['#86a84a', '#7c9f43'], land: '#93a955', sun: '#fff4dc', sunI: 1.25, amb: .5, dir: [.3, .8, .5], rail: '#ffffff' },
    city: { sky: ['#4a86bd', '#d3dfe6'], fog: '#c6d2d9', grass: ['#3a3d47', '#363943'], land: '#2b2e38', sun: '#fff1d6', sunI: 1.2, amb: .5, dir: [-.4, .8, -.3], rail: '#c9ccd4', night: true, nite: { top: '#06080f', low: '#2a2430', fog: '#17151b', sun: '#ffeedd', hemi: '#54545c', amb: .45 } }
  };
  // colours of sky and light. t: 0 day, .5 sunset, 1 night; rain: 0 to 1
  const C = c => new THREE.Color(c), mix3 = (a, b, c, t) => t < .5 ? C(a).lerp(C(b), t * 2) : C(b).lerp(C(c), t * 2 - 1), num3 = (a, b, c, t) => t < .5 ? a + (b - a) * t * 2 : b + (c - b) * (t * 2 - 1);
  function palette(th, t, rain = 0) {
    const N = { top: '#070b1c', low: '#2b2748', fog: '#1d1c36', sun: '#9fb4ff', hemi: '#363a66', amb: 1, ...th.nite }, grey = mix3('#7d8a94', '#5c5560', '#0d111f', t), low = mix3('#a9b4ba', '#8f7f80', '#1c2032', t), r = rain * .88;
    return { top: mix3(th.sky[0], '#34488a', N.top, t).lerp(grey, r), low: mix3(th.sky[1], '#f5925a', N.low, t).lerp(low, r), fog: mix3(th.fog, '#d9906c', N.fog, t).lerp(low, r), sun: mix3(th.sun, '#ff9a5a', N.sun, t), sunI: num3(th.sunI, 1, .85, t) * .62 * (1 - .6 * rain), hemi: mix3(th.sky[1], '#d8a0a0', N.hemi, t), amb: num3(th.amb, .5, N.amb, t) * (1 + .1 * rain), dark: Math.min(1, Math.max(0, (t - .42) / .4)) };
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
  function ribbon(T, a, b, opt = {}) { // only: from sample, to sample
    const pos = [], col = [], uv = [], nor = [], c = new THREE.Color();
    const pt = (i, f) => { const p = T.at(i), [l, y] = f(p); return [p.x + p.nx * l, p.y + y, p.z + p.nz * l]; };
    for (let i = opt.only ? opt.only[0] : 0, end = opt.only ? opt.only[1] : T.n; i < end; i++) {
      const A = pt(i, a), B = pt(i, b), C = pt(i + 1, a), D = pt(i + 1, b); pos.push(...A, ...B, ...C, ...B, ...D, ...C);
      const v = i * T.ds / 14, w = (i + 1) * T.ds / 14; uv.push(0, v, 1, v, 0, w, 1, v, 1, w, 0, w);
      if (opt.color) { c.set(opt.color(i, T.S[i])); for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b); }
      if (!opt.side) for (let k = 0; k < 6; k++) nor.push(0, 1, 0);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (opt.color) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    if (opt.side) g.computeVertexNormals(); else g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    const own = opt.mat || std('#fff', .95, 0, { vertexColors: true, side: opt.side ? THREE.DoubleSide : THREE.FrontSide }); if (opt.real) Real.ground(own, opt.real); else if (opt.ground) Models.ground(own, opt.ground); const m = new THREE.Mesh(g, own); m.receiveShadow = true; return m;
  }
  function instances(geo, mat, list, shadow = false) { // list of {p:[x,y,z], r, s:[x,y,z], c}
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)), o = new THREE.Object3D(), c = new THREE.Color(); m.count = list.length;
    list.forEach((e, i) => { o.position.set(...e.p); o.rotation.set(0, e.r || 0, 0); o.scale.set(...(e.s || [1, 1, 1])); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (e.c) m.setColorAt(i, c.set(e.c)); });
    m.castShadow = shadow; m.frustumCulled = false; return m;
  }
  function sky(pal) {
    const g = new THREE.SphereGeometry(2600, 32, 20), p = g.attributes.position, a = new THREE.Float32BufferAttribute(p.count * 3, 3), c = new THREE.Color(); g.setAttribute('color', a);
    const air = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
    air.onBeforeCompile = s => { s.uniforms.tNoise = Models.noise; // clouds
      s.vertexShader = 'varying vec3 vSky;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSky = position;');
      s.fragmentShader = 'varying vec3 vSky;\n' + Models.NOISE + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 kD = normalize(vSky); if (kD.y > .01) { vec2 kP = kD.xz / (kD.y + .16) * 1.5; float kF = gF(kP + gN(kP * 1.7) * .5), kT = smoothstep(.5, .78, kF) * smoothstep(.01, .16, kD.y), kL = sqrt(dot(diffuseColor.rgb, vec3(.3, .55, .15)));
          vec3 kC = mix(vec3(kL * 1.35), diffuseColor.rgb * 1.5, .35) * (1.12 - .45 * smoothstep(.62, .95, kF)); diffuseColor.rgb = mix(diffuseColor.rgb, kC, kT * .85); }`);
    }; air.customProgramCacheKey = () => 'clouds';
    const m = new THREE.Mesh(g, air);
    m.paint = q => { for (let i = 0; i < p.count; i++) { c.copy(q.low).lerp(q.top, Math.min(1, Math.max(0, p.getY(i) / 2600 * 1.8)) ** .7); a.setXYZ(i, c.r, c.g, c.b); } a.needsUpdate = true; }; m.paint(pal); return m;
  }

  // spectators: a simple body with raised arms and a head. They jump in the shader, so it costs almost nothing
  const clock = { value: 0 };
  function jumpy(m, sway = 0) {
    m.onBeforeCompile = s => { s.uniforms.uT = clock; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3; transformed.y += max(0., sin(uT * (5. + fract(ph)) + ph)) * .2; transformed.x += sin(uT * 4. + ph) * ${sway.toFixed(2)} * max(0., position.y - 1.2); transformed.z += sin(position.x * 7. - uT * 9. + ph) * .09 * smoothstep(-.25, .3, position.x);
      #endif`); }; m.customProgramCacheKey = () => 'jump' + sway; return m;
  }
  const flagGeo = (() => { const g = new THREE.Group(), m = std('#fff'); const p = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, 1.5, 6), m), f = new THREE.Mesh(new THREE.PlaneGeometry(1, .62, 10, 2), m); p.position.set(-.27, 2.25, .09); f.position.set(.24, 2.68, .09); g.add(p, f); Models.merge(g); return g.children[0].geometry; })();
  // a bridge: the edges of the deck, pillars, and towers with cables or a steel frame
  function bridge(T, W, id, bed, nightly) {
    const [a, b] = T.br, n = b - a, box = new THREE.BoxGeometry(1, 1, 1), con = [], steel = [], lamp = [], w = T.hw + 1.9, red = id === 'coast' ? '#c8391f' : '#8a3b26';
    const at = (i, l, y) => { const k = Math.floor(i), f = i - k, p = T.at(k), q = T.at(k + 1), m = v => p[v] + (q[v] - p[v]) * f; return [m('x') + m('nx') * l, m('y') + y, m('z') + m('nz') * l]; }, rot = i => { const p = T.at(Math.round(i)); return -Math.atan2(p.tz, p.tx); };
    for (const s of [1, -1]) W.add(ribbon(T, () => [s * (w + .1), .3], () => [s * (w + .1), -1.8], { side: true, only: T.br, color: () => id === 'coast' ? red : '#a9a79f' }));
    W.add(ribbon(T, () => [-w, -1.8], () => [w, -1.8], { side: true, only: T.br, color: () => '#55575c' }));
    const pillar = (i, W2, D) => { const c = at(i, 0, 0), h = c[1] - 1.8 - bed + 4; con.push({ p: [c[0], bed - 4 + h / 2, c[2]], r: rot(i), s: [D, h, W2] }); };
    for (const i of [a, b]) { const c = at(i, 0, -9.1); con.push({ p: c, r: rot(i), s: [9, 17.6, w * 2 + .1] }); } // the ends stand on land
    // round steel rods between two points
    const rods = [], rod = (p, q, r) => rods.push([p, q, r]);
    if (id === 'coast') { // towers and hanging cables
      const t1 = a + n * .22, t2 = a + n * .78, H = 38, y0 = i => at(i, 0, 0)[1], top1 = y0(t1) + H, top2 = y0(t2) + H;
      for (const t of [t1, t2]) { pillar(t, w * 2 + 7, 6); for (const s of [1, -1]) steel.push({ p: at(t, s * (w + 1.7), H / 2 - 1), r: rot(t), s: [2.6, H + 4, 2] }); for (const y of [9.5, 22, H - 1]) steel.push({ p: at(t, 0, y), r: rot(t), s: [1.8, 2.2, w * 2 + 4] }); lamp.push({ p: at(t, w + 1.7, H + 2), s: [.8, .8, .8] }, { p: at(t, -w - 1.7, H + 2), s: [.8, .8, .8] }); }
      const line = i => { if (i < t1) { const f = (i - a) / (t1 - a); return y0(a) + 1.5 + (top1 - y0(a) - 1.5) * f ** 1.45; } if (i > t2) { const f = (b - i) / (b - t2); return y0(b) + 1.5 + (top2 - y0(b) - 1.5) * f ** 1.45; } const f = (i - t1) / (t2 - t1), m = y0((t1 + t2) / 2) + 3.5; return m + ((f < .5 ? top1 : top2) - m) * (2 * f - 1) ** 2; };
      for (const s of [1, -1]) { let last = null; for (let i = a; i <= b; i++) { const c = at(i, s * (w + 1.2), 0), p = [c[0], line(i), c[2]]; if (last) rod(last, p, .3); last = p; if (i % 3 === 0 && p[1] - c[1] > 2) rod([c[0], c[1] - 1, c[2]], p, .07); if (i % 6 === 0) lamp.push({ p: [p[0], p[1] + .4, p[2]], s: [.35, .35, .35] }); } }
    } else if (id === 'desert') { // steel frame over the road
      const step = 3, H = 8.5; for (let i = a, k = 0; i + step <= b; i += step, k++) for (const s of [1, -1]) { const l = s * (w + .7), A = at(i, l, 0), B = at(i + step, l, 0), Bt = at(i + step, l, H), At = at(i, l, H); rod(A, At, .22); rod(At, Bt, .26); rod(k % 2 ? A : At, k % 2 ? Bt : B, .16); if (s > 0) rod(At, at(i, -l, H), .2); if (i + step * 2 > b) { rod(B, Bt, .22); rod(Bt, at(i + step, -l, H), .2); } }
      for (let k = 1; k < 4; k++) pillar(a + n * k / 4, w * 1.5, 4);
    } else { // stone arches between tall pillars
      const N = Math.max(3, Math.round(n * T.ds / 38)); for (let k = 0; k <= N; k++) { const i = a + n * k / N; if (k && k < N) pillar(i, w * 1.5, 4.5); if (k === N) break; for (const s of [1, -1]) { let last = null; for (let j = 0; j <= 14; j++) { const f = j / 14, p = at(i + n / N * f, s * (w - 1.4), -2.6 - 13 * (2 * f - 1) ** 2); if (last) rod(last, p, 1.15); last = p; if (j % 2 && j > 1 && j < 13) rod(p, [p[0], at(i + n / N * f, 0, -1.8)[1], p[2]], .5); } } }
    }
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 7), im = new THREE.InstancedMesh(cyl, std(id === 'alps' ? '#b9b5aa' : red, .7), rods.length), o = new THREE.Object3D(), U = V(0, 1, 0);
    rods.forEach(([p, q, r], i) => { const A = V(...p), d = V(...q).sub(A), L = d.length(); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(U, d.normalize()); o.scale.set(r, L + r * .6, r); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = true; im.frustumCulled = false;
    const lm = new THREE.MeshBasicMaterial({ color: '#fff' }); nightly.push(d => lm.color.set('#a8a090').lerp(C('#ffd98a'), d));
    W.add(im, instances(box, std('#b3b0a6', .95), con, true), instances(box, std(red, .6), steel, true), instances(box, lm, lamp));
  }
  // a tunnel: a round tube with lamps, and a hill on top of it
  function tunnel(T, W, id, th) {
    const [a, b] = T.tn, w = T.hw + 2, K = 12, tube = [[-w, 0], [-w, 3.2]]; for (let k = 1; k < K; k++) { const u = k / K * Math.PI; tube.push([-w * Math.cos(u), 3.2 + 4.2 * Math.sin(u)]); } tube.push([w, 3.2], [w, 0]);
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), c = new THREE.Color();
    for (let k = 0; k < tube.length - 1; k++) { const low = tube[k][1] + tube[k + 1][1] < 6.5, m = ribbon(T, () => tube[k], () => tube[k + 1], { mat: glow, only: T.tn, color: i => { const e = Math.min(i - a, b - 1 - i), day = Math.max(0, 1 - e / 5) * .16; return c.set(low ? '#8f8a78' : '#5d564a').multiplyScalar((i % 2 ? .5 : .85) + day); } }); m.castShadow = true; m.receiveShadow = false; W.add(m); }
    const lamps = [], pool = [], rail = []; for (let i = a; i < b; i += 2) { const p = T.at(i), r = -Math.atan2(p.tz, p.tx); for (const s of [1, -1]) lamps.push({ p: [p.x + p.nx * s * w * .42, p.y + 6.85, p.z + p.nz * s * w * .42], r, s: [3, .14, .5] }); pool.push({ p: [p.x, p.y + .06, p.z] }); }
    for (let i = a + 2; i < b - 2; i += 5) for (const s of [1, -1]) { const p = T.at(i); rail.push({ p: [p.x + p.nx * s * (w - .12), p.y + 1.7, p.z + p.nz * s * (w - .12)], r: -Math.atan2(p.tz, p.tx), s: [1.2, .55, .08] }); }
    const tex = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,205,130,.5)'); q.addColorStop(1, 'rgba(255,205,130,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), pg = new THREE.PlaneGeometry(w * 1.9, w * 1.9); pg.rotateX(-Math.PI / 2); const box = new THREE.BoxGeometry(1, 1, 1);
    W.add(instances(box, new THREE.MeshBasicMaterial({ color: '#ffe2ab' }), lamps), instances(box, new THREE.MeshBasicMaterial({ color: '#25b060' }), rail), instances(pg, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), pool));
    // the hill. Its two ends are steep walls with the round hole in them
    const H = [[0, 20], [6, 19], [w + 2, 16.5], [w + 8, 13], [w + 17, 7], [w + 28, 0], [w + 42, -9], [w + 58, -26]], prof = [...H.slice(1).reverse().map(([l, y]) => [-l, y]), ...H], rock = { alps: '#7f827c', coast: '#a08a68', desert: '#b5653a' }[id];
    const hy = (i, j) => { const [l, y] = prof[j], e = Math.min(i - a, b - i), f = .72 + .28 * Math.min(1, e / 7), nz = Math.sin(i * .9 + j * 2.1) * 1.3 + Math.sin(i * .37 + j * 1.3) * 1.8; return Math.max(Math.abs(l) < w + 3 ? 9.2 : -99, y > 0 ? y * f + nz : y + nz); }, pos = [], col = [], pt = (i, j) => { const p = T.at(i), l = prof[j][0]; return [p.x + p.nx * l, p.y + hy(i, j), p.z + p.nz * l]; }, green = C(th.land), stone = C(rock);
    for (let i = a; i < b; i++) for (let j = 0; j < prof.length - 1; j++) { const A = pt(i, j), B = pt(i, j + 1), D = pt(i + 1, j), E = pt(i + 1, j + 1), st = Math.abs(A[1] - B[1]) / Math.abs(prof[j][0] - prof[j + 1][0]); pos.push(...A, ...D, ...B, ...B, ...D, ...E); c.copy(green).lerp(stone, Math.min(1, st * .9 + rnd() * .2)).multiplyScalar(.9 + rnd() * .2); for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const real = !!Real.has[id], hill = new THREE.Mesh(g, real ? Real.ground(std('#fff', 1, 0, { side: THREE.DoubleSide }), 'hills') : Models.ground(std('#fff', 1, 0, { vertexColors: true, side: THREE.DoubleSide }), 'grass')); hill.receiveShadow = true; hill.renderOrder = 1; W.add(hill);
    const hole = out => { const h = new THREE.Path(); h.moveTo(-w - out, -.4); tube.slice(1, -1).forEach(([l, y]) => h.lineTo(l * (1 + out / w), y + (y > 3.2 ? out * (y - 3.2) / 4.2 : 0))); h.lineTo(w + out, -.4); h.closePath(); return h; };
    for (const [i, d] of [[a, -1], [b, 1]]) {
      const p = T.at(i), face = new THREE.Shape(); prof.forEach(([l], j) => face[j ? 'lineTo' : 'moveTo'](l, hy(i, j))); face.lineTo(prof[prof.length - 1][0], -30); face.lineTo(prof[0][0], -30); face.closePath(); face.holes.push(hole(0));
      const front = new THREE.ShapeGeometry(face); { const n = front.attributes.position.count, k = new Float32Array(n * 3); for (let q = 0; q < n; q++) k.set([green.r, green.g, green.b], q * 3); front.setAttribute('color', new THREE.BufferAttribute(k, 3)); }
      const M = new THREE.Matrix4().makeBasis(V(p.nx, 0, p.nz), V(0, 1, 0), V(-p.tx, 0, -p.tz)); M.setPosition(p.x, p.y, p.z);
      const ring = new THREE.Shape(hole(1.5).getPoints()); ring.holes.push(hole(0)); const rg = new THREE.ExtrudeGeometry(ring, { depth: 1.6, bevelEnabled: false }); if (d > 0) rg.translate(0, 0, -1.6);
      for (const [geo, mat] of [[front, real ? hill.material : std(rock, 1, 0, { side: THREE.DoubleSide })], [rg, std('#c9c5ba', .9)]]) { const m = new THREE.Mesh(geo, mat); m.applyMatrix4(M); m.castShadow = m.receiveShadow = true; W.add(m); }
    }
  }

  function build(T) {
    seed = 77 + T.n; const id = T.def.theme, R = !!Real.has[id]; Real.use(id); const LK = Real.LOOKS[id], th = R ? { ...THEMES[id], ...{ alps: { grass: ['#637a35', '#5a7031'], land: '#5d6f35', fog: '#b4c0cb' }, desert: { grass: ['#8c5c38', '#865735'], land: '#85552f', fog: '#c4b0a2' }, coast: { grass: ['#6b7434', '#656e30'], land: '#666d33', fog: '#b4c4d0' }, city: { grass: ['#555555', '#505050'], land: '#4c4c4c', fog: '#aab4bc' } }[id], dir: Real.SUN.toArray(), rail: '#a9adb0' } : THEMES[id], W = new THREE.Group(), S = T.S;
    const dome = sky(palette(th, 0)); dome.renderOrder = -2; W.add(dome); const photo = R ? Real.sky() : null; if (R) W.add(photo); const nightly = [];
    { const pos = []; for (let i = 0; i < 500; i++) { const a = rnd() * 6.283, h = .08 + rnd() * .9, r = Math.sqrt(1 - h * h); pos.push(Math.cos(a) * r * 2400, h * 2400, Math.sin(a) * r * 2400); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#dfe6ff', size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); m.renderOrder = -1; W.add(m); nightly.push((d, r) => { m.material.opacity = d * (1 - r) * .8; m.visible = d > .02; }); }
    const hemi = new THREE.HemisphereLight(th.sky[1], th.land, th.amb); W.add(hemi);
    const road = R ? Real.ground(std('#fff', .92), 'road') : Models.ground(std('#fff', .92, 0, { map: roadTex(th.night) }), 'road');
    W.add(ribbon(T, () => [-T.hw, 0], () => [T.hw, 0], { mat: road }));
    const PIT = P.PIT, pit = i => T.pit && i * T.ds > PIT.e - 6 && i * T.ds < PIT.x, DECK = '#74777d';
    // steel rail on posts, and boards with adverts behind it here and there
    const fence = (s, wall) => {
      const town = id === 'city', up = town ? .95 : 0;
      if (town) { const t = Real.tex.concrete.clone(); t.needsUpdate = true; t.repeat.set(.3, 4.7); const cm = std('#d8d4cc', .9, 0, { map: t, side: THREE.DoubleSide }); for (const [a, b] of [[[-.32, 0], [-.3, .1]], [[-.3, .1], [-.12, .4]], [[-.12, .4], [-.08, .95]], [[-.08, .95], [.12, .95]], [[.12, .95], [.2, 0]]]) { const m = ribbon(T, p => [s * (wall(p) + a[0]), a[1]], p => [s * (wall(p) + b[0]), b[1]], { side: true, mat: cm }); m.castShadow = true; W.add(m); }
        const net = canvasTex(64, 64, g => { g.strokeStyle = 'rgba(190,196,200,.95)'; g.lineWidth = 3; for (const k of [-64, 0, 64]) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.moveTo(k + 64, 0); g.lineTo(k, 64); g.stroke(); } }); net.repeat.set(24, 120); W.add(ribbon(T, p => [s * (wall(p) + .1), .95], p => [s * (wall(p) + .1), 3.3], { side: true, mat: std('#aab0b4', .5, .5, { map: net, transparent: true, depthWrite: false, side: THREE.DoubleSide }) })); W.add(ribbon(T, p => [s * (wall(p) + .08), 3.28], p => [s * (wall(p) + .08), 3.36], { side: true, color: () => '#8a8f93' })); }
      const steel = std('#a4a9ad', .42, .75), prof = [[.0, .34], [-.07, .40], [-.07, .46], [0, .53], [0, .57], [-.07, .64], [-.07, .70], [0, .76]]; if (!town) for (let j = 0; j < prof.length - 1; j++) for (const lift of [0, .4]) if (!lift || j < 8) W.add(ribbon(T, p => [s * (wall(p) + prof[j][0]), prof[j][1] + lift], p => [s * (wall(p) + prof[j + 1][0]), prof[j + 1][1] + lift], { side: true, mat: Object.assign(steel, { side: THREE.DoubleSide }) }));
      const post = []; for (let i = 0; i < T.n; i++) { const p = S[i], w = wall(p) + .1; post.push({ p: [p.x + p.nx * s * w, p.y + (town ? 1.7 : .5), p.z + p.nz * s * w], r: -Math.atan2(p.tz, p.tx), s: [town ? .08 : .12, town ? 3.4 : 1.4, town ? .08 : .1] }); } W.add(instances(new THREE.BoxGeometry(1, 1, 1), std('#7d8285', .6, .5), post, true));
      const ads = canvasTex(2048, 128, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; [['#b3261e', '#f4f1e8', 'KERB KINGS'], ['#f0ece2', '#1c4a8a', 'MOONBOLT'], ['#1d2226', '#e9c412', 'NITRO+'], ['#1f5c3a', '#f4f1e8', 'BANANA TYRES'], ['#f0ece2', '#b3261e', 'TURBO TEA'], ['#17305a', '#f4f1e8', T.def.name.toUpperCase()]].forEach(([a, b, t], i) => { const x = i * 341.33; g.fillStyle = a; g.fillRect(x, 0, 342, 128); g.fillStyle = b; g.font = 'italic 900 58px "Arial Black", Arial'; g.fillText(t, x + 171, 68, 300); }); for (let i = 0; i < 2600; i++) { g.fillStyle = 'rgba(60,50,35,' + Math.random() * .12 + ')'; g.fillRect(Math.random() * 2048, 128 - Math.random() ** 2 * 128, 3, 3); } }), am = std('#fff', .55, 0, { map: ads, emissiveMap: ads, emissive: '#fff', emissiveIntensity: 0, side: THREE.DoubleSide });
      const ps = [], uv = []; for (let i = 0; i < T.n; i++) { const p = T.at(i), q = T.at(i + 1); if (Math.sin(i * .071 + s * 1.7) < .25 || p.br || p.tn || q.br || q.tn || pit(i) && s > 0) continue; const a = wall(p) + (town ? -.02 : .35), b = wall(q) + (town ? -.02 : .35), A = y => [p.x + p.nx * s * a, p.y + y, p.z + p.nz * s * a], B = y => [q.x + q.nx * s * b, q.y + y, q.z + q.nz * s * b], u = (i % 6) / 6, v = u + 1 / 6, [k, l] = s > 0 ? [v, u] : [u, v]; ps.push(...A(.1 + up), ...B(.1 + up), ...A(1.3 + up), ...B(.1 + up), ...B(1.3 + up), ...A(1.3 + up)); uv.push(k, 0, l, 0, k, 1, l, 0, l, 1, k, 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, am); m.castShadow = m.receiveShadow = true; W.add(m); nightly.push(d => { am.emissiveIntensity = (town ? .5 : .1) * d; });
    };
    const kerb = side => (i, p) => { let k = 0; for (let j = -4; j <= 4; j++) k = Math.max(k, Math.abs(T.at(i + j).k)); return k > .0075 ? (i % 2 ? '#d8322a' : '#f4f1e8') : th.grass[i >> 2 & 1]; };
    for (const s of [1, -1]) {
      const wall = p => s > 0 ? p.wr : p.wl, order = (a, b, o) => s > 0 ? ribbon(T, a, b, o) : ribbon(T, b, a, o);
      W.add(order(() => [s * T.hw, 0], () => [s * (T.hw + 1.2), .03], { ground: 'grass', real: R && 'kerb', color: (i, p) => p.br || p.tn ? DECK : kerb(s)(i, p) }));
      W.add(order(() => [s * (T.hw + 1.2), .03], p => [s * wall(p), 0], { ground: 'grass', real: R && 'grass', color: (i, p) => p.br || p.tn ? DECK : th.grass[i >> 2 & 1] }));
      W.add(order(p => [s * wall(p), 0], p => p.br ? [s * (wall(p) + .3), 0] : [s * (wall(p) + 9), -3.5], { ground: 'grass', real: R && 'grass', color: (i, p) => p.br ? DECK : th.land }));
      if (R) fence(s, wall); else W.add(ribbon(T, p => [s * wall(p), .28], p => [s * wall(p), .95], { side: true, color: i => id === 'city' ? (i % 6 < 3 ? '#ffc82e' : '#24262c') : (i % 10 === 0 ? '#d8322a' : th.rail) }));
      if (!R) W.add(ribbon(T, p => [s * wall(p), -.1], p => [s * wall(p), .28], { side: true, color: () => '#5b5f63' }));
    }
    // the pit road: its own lane, a paved yard with the boxes, and a wall towards the track
    const G2 = R ? Real.ground : Models.ground, lane = G2(std('#fff', .92, 0, { map: R ? null : roadTex(th.night), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'road'), on = p => p.s > PIT.e - 3 && p.s < PIT.x, rim = (p, o) => T.hw + (on(p) ? Math.max(0, P.pitLane(p.s) + o) : 0);
    if (T.pit) W.add(ribbon(T, p => [rim(p, -2.9), .05], p => [rim(p, 2.9), .05], { mat: lane }));
    const yard = std('#fff', .95, 0, { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), yards = p => p.s > 100 && p.s < 206; G2(yard, 'road');
    if (T.pit) W.add(ribbon(T, p => [rim(p, 2.9), .045], p => [yards(p) ? p.wr : rim(p, 2.9), .045], { mat: yard, color: () => '#74777d' }));
    if (T.pit) { const block = [], n = Math.round((PIT.b - PIT.a) / 2); for (let k = 0; k < n; k++) { const s = PIT.a + 1 + k * 2, a = T.at(Math.floor(s / T.ds)), b = T.at(Math.floor(s / T.ds) + 1), f = s / T.ds % 1, l = T.hw + PIT.wall, m = q => a[q] + (b[q] - a[q]) * f, edge = k < 3 || k >= n - 3; block.push({ p: [m('x') + m('nx') * l, m('y') + .5, m('z') + m('nz') * l], r: -Math.atan2(a.tz, a.tx), s: [2.04, 1.05, .5], c: edge ? (k % 2 ? '#24262c' : '#ffc82e') : k % 6 < 3 ? '#d9dcdf' : '#c4202c' }); } W.add(instances(new THREE.BoxGeometry(1, 1, 1), std('#fff', .8), block, true)); }
    // nearest point of the track
    const near = (x, z) => { let d = 1e9, y = 0, lo = 1e9, firm = 1e9, br = 1e9, tn = 1e9; for (let i = 0; i < T.n; i += 3) { const p = S[i], q = Math.hypot(p.x - x, p.z - z); if (q < d) { d = q; y = p.y; } if (q < 34) lo = Math.min(lo, p.y); if (p.br) br = Math.min(br, q); else firm = Math.min(firm, q); if (p.tn) tn = Math.min(tn, q); } return { d, y: Math.min(y, lo), firm, br, tn }; };
    const s01 = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, BED = { alps: -24, coast: -18, desert: -30 }[id], WATER = { alps: -15, coast: -4.6, city: -4.6, desert: -27.5 }[id];
    // real mountains have ridges: noise folded over, three sizes
    const vh = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = s01(x - i), g = s01(z - j); return (vh(i, j) * (1 - f) + vh(i + 1, j) * f) * (1 - g) + (vh(i, j + 1) * (1 - f) + vh(i + 1, j + 1) * f) * g; }, fold = (x, z) => (1 - Math.abs(2 * vn(x, z) - 1)) ** 1.6;
    const hills = (x, z) => {
      const n = Math.sin(x * .011 + 1) * Math.cos(z * .013) + .5 * Math.sin(x * .027 + z * .021), cx = x + 40, cz = z + (id === 'alps' || id === 'coast' ? 200 : -200), far = Math.max(0, Math.hypot(cx, cz) - 420);
      if (R && id === 'desert') return n * 4 + Math.min(1, far / 900) * 70 * fold(x * .0021, z * .0021);
      if (R && id === 'coast') { const wx = x + 40 * vn(x * .008, z * .008), k = s01((-390 - z) / 700), r = fold(wx * .0031, z * .0031) * .62 + fold(wx * .009 + 5, z * .009) * .28 + fold(wx * .024, z * .024 + 3) * .1; return 3 + n * 7 + k * (30 + 230 * r) - 24 * s01((z - 5) / 120) + (z > 1100 ? s01((z - 1100) / 300) * Math.max(0, fold(x * .0011 + 3, z * .0016) - .45) * 420 : 0); }
      if (R && id === 'city') return z < -70 ? -9 : 0;
      if (R) { const wx = x + 40 * vn(x * .008, z * .008), wz = z + 40 * vn(x * .008 + 9, z * .008), r = fold(wx * .0034, wz * .0034) * .6 + fold(wx * .0085 + 5, wz * .0085) * .27 + fold(wx * .021, wz * .021 + 3) * .13; return 4 + n * 8 + Math.min(1, far / 620) ** 1.15 * (60 + 300 * r) + Math.min(1, far / 200) * 10 * vn(x * .02, z * .02); }
      if (id === 'alps') return 4 + n * 9 + Math.min(260, far * .42) * (1 + .45 * Math.sin(x * .017) * Math.cos(z * .015)) + far * .1 * Math.abs(Math.sin(x * .045 + z * .03));
      if (id === 'desert') return n * 5 + far * .02;
      if (id === 'coast') return z > 40 ? -18 : 3 + n * 8 + (z < -480 ? Math.min(120, (-480 - z) * .4) : 0);
      return z < -70 ? -9 : 0;
    };
    const height = (x, z, q = near(x, z)) => { const f = Math.min(1, Math.max(0, (q.d - 32) / 90)), u = f * f * (3 - 2 * f); const y = (q.y - 3) * (1 - u) + hills(x, z) * u, c = T.br ? s01((q.firm - 22) / 48) * (1 - s01((q.br - 110) / 90)) : 0; return c ? y + (Math.min(y, BED) - y) * c : y; }; // under a bridge there is a deep valley
    { // land
      const g = new THREE.PlaneGeometry(2200, 2200, R ? 230 : 150, R ? 230 : 150); g.rotateX(-Math.PI / 2); g.translate(-30, 0, id === 'alps' || id === 'coast' ? -200 : 200);
      if (R && id !== 'alps') { const q = g.attributes.position, cz = id === 'coast' ? -200 : 200, out = v => Math.abs(v) < 900 ? v : Math.sign(v) * (900 + (Math.abs(v) - 900) * 14); for (let i = 0; i < q.count; i++) q.setXYZ(i, out(q.getX(i) + 30) - 30, 0, out(q.getZ(i) - cz) + cz); }
      const p = g.attributes.position, col = [], c = new THREE.Color(), land = new THREE.Color(th.land), rock = new THREE.Color('#7d7f7c'), snow = new THREE.Color('#f5f8fa'), sand = new THREE.Color('#ead9a6');
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = height(x, z); p.setY(i, y); c.copy(land).multiplyScalar(.93 + rnd() * .12); if (id === 'alps' && y > 45) c.lerp(y > 105 + rnd() * 30 ? snow : rock, Math.min(1, (y - 45) / 25)); if (id === 'coast' && y < 0) c.lerp(sand, .9); if (T.br && id !== 'coast' && y < -8) c.lerp(id === 'alps' ? rock : C('#8f4a2a'), Math.min(1, (-8 - y) / 6)); if (R && id !== 'alps') c.set(th.land); col.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); if (R && (id === 'coast' || id === 'city' || T.br)) W.add(Land.sea(g, WATER, { coast: '#04283f', city: '#071a22', desert: '#1d3a30', alps: '#0a2c30' }[id], { coast: '#1f8f92', city: '#143338', desert: '#5d6a48', alps: '#2f6a62' }[id], clock));
      const m = new THREE.Mesh(g, R ? Real.ground(std('#fff', 1), 'hills') : Models.ground(std('#fff', 1, 0, { vertexColors: true }), 'grass')); m.receiveShadow = true; m.renderOrder = 1; W.add(m);
    }
    if (!R && (id === 'coast' || id === 'city' || T.br)) { const m = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std({ city: '#10182e', alps: '#2b7f96', desert: '#3f8f8a' }[id] || '#1e8fae', .15, .3)); m.rotation.x = -Math.PI / 2; m.position.y = WATER; W.add(m); }
    // where the grandstands are: both sides of the start, and outside the sharpest corners
    const stands = [[-12, 1], [-3, 1], [6, 1], [-8, -1], [1, -1]], sharp = S.map((p, i) => i).filter(i => i > 30 && i < T.n - 40).sort((a, b) => Math.abs(S[b].k) - Math.abs(S[a].k)), zones = [0];
    for (const i of sharp) {
      if (stands.length >= 9) break; const p = S[i], s = p.k > 0 ? -1 : 1, w = s > 0 ? p.wr : p.wl; if ([-10, -5, 0, 5, 10].some(o => T.at(i + o).br || T.at(i + o).tn)) continue; if (zones.some(z => Math.abs(z - i) < 45)) continue;
      if ([-14, 0, 14].some(u => near(p.x + p.nx * s * (w + 15) + p.tx * u, p.z + p.nz * s * (w + 15) + p.tz * u).d < T.hw + 14)) continue;
      stands.push([i, s]); zones.push(i);
    }
    const mid = stands.map(([i, s]) => { const p = T.at(i), w = (s > 0 ? p.wr : p.wl) + 8; return [p.x + p.nx * s * w, p.z + p.nz * s * w]; });
    for (const m of T.pit ? [60, 85, 110, 135, 160, 185, 210, 235] : []) { const p = T.at(Math.round(m / T.ds)); mid.push([p.x + p.nx * (p.wr + 7), p.z + p.nz * (p.wr + 7)]); }
    const spots = (n, min, max, fn) => { let k = 0, tries = 0; while (k < n && tries++ < n * 12) { const p = S[rnd() * T.n | 0], a = rnd() * 6.283, r = min + rnd() * (max - min), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, q = near(x, z); if (q.d < min || q.tn < 66 || q.br < 45 || mid.some(m => Math.hypot(m[0] - x, m[1] - z) < (id === 'city' ? 34 : 23))) continue; const y = height(x, z, q); if (y < -4) continue; fn(x, y, z, q.d); k++; } };

    const near2 = []; // short grass beside the road, in pieces so only the near ones are drawn
    if (R && id !== 'city') {
      const list = [], tones = { desert: ['#ffcf8a', '#ffc070', '#e8b070', '#ffd9a0'], coast: ['#d8dd82', '#e6de90', '#c0cc70', '#f0dc94'] }[id] || ['#c3dd82', '#d2de90', '#b0cc70', '#dcd694']; if (id === 'alps') spots(1500, 27, 240, (x, y, z) => { const s = (1.05 + rnd() ** 2 * 1.5); list.push({ p: [x, y, z], s, w: .95 + rnd() * .3, cell: rnd() * 6 | 0, flip: rnd() < .5, c: ['#b7cfa0', '#c4cfa0', '#a3bd8c', '#cfcda2'][rnd() * 4 | 0] }); }); if (list.length) W.add(Real.plants('fir', list, true));
      const step = 12; for (let i = 0; i < T.n; i += step) { const t = []; for (let j = i; j < Math.min(T.n, i + step); j++) { const p = S[j]; if (p.br || p.tn) continue; for (const s of [1, -1]) { const w = s > 0 ? p.wr : p.wl, a = T.hw + 1.45; if (s > 0 && pit(j)) continue; const n = Math.min(110, (w - a) * 11) * (id === 'desert' ? .22 : 1) | 0; for (let k = 0; k < n; k++) { const edge = rnd() < .3, l = edge ? w - rnd() * .7 : a + rnd() * (w - a), u = (rnd() - .5) * T.ds; t.push({ p: [p.x + p.nx * s * l + p.tx * u, p.y - .02 + .0 * l, p.z + p.nz * s * l + p.tz * u], s: (edge ? .7 + rnd() * .7 : .22 + rnd() * .22), w: edge ? 1.3 : 2.2, cell: rnd() * 4 | 0, flip: rnd() < .5, c: tones[rnd() * 4 | 0] }); } } } if (t.length) { const m = Real.plants('tuft', t, false); m.receiveShadow = true; near2.push({ i: i + step / 2, m }); W.add(m); } }
    }
    const chalets = list => { // wide roofs, a balcony and windows
      const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-5.4, -.4); s.lineTo(0, 2.9); s.lineTo(5.4, -.4); s.lineTo(5.4, -.05); s.lineTo(0, 3.3); s.lineTo(-5.4, -.05); s.closePath(); const e = new THREE.Shape(); e.moveTo(-4.4, 0); e.lineTo(0, 2.75); e.lineTo(4.4, 0); e.closePath(); const at = (o, m) => { const r = new THREE.InstancedMesh(o, m, list.length), q = new THREE.Object3D(); list.forEach((w, i) => { q.position.set(w.p[0], w.p[1] + 2.4, w.p[2]); q.rotation.y = w.r; q.updateMatrix(); r.setMatrixAt(i, q.matrix); }); r.castShadow = r.receiveShadow = true; r.frustumCulled = false; g.add(r); };
      const wood = std('#6a4426', .85), box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z); at(new THREE.ExtrudeGeometry(s, { depth: 9.6, bevelEnabled: false }).translate(0, 0, -4.8), std('#4a403a', .9)); at(new THREE.ExtrudeGeometry(e, { depth: 8, bevelEnabled: false }).translate(0, 0, -4), wood); at(box(8.8, 2.4, 8, 0, -1.2, 0), wood); at(box(8.9, 4, 8.1, 0, -4.2, 0), std('#e6ddcb', .9)); at(box(9.2, .9, 1.2, 0, -1.9, 4.6), std('#54341c', .9)); at(box(9.2, .12, 1.3, 0, -2.4, 4.6), std('#54341c', .9)); const m = new THREE.Group(); for (const x of [-2.6, 0, 2.6]) for (const y of [-.7, -4]) for (const z of [4.03, -4.03]) { const k = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, .1), wood); k.position.set(x, y, z); m.add(k); } Models.merge(m); at(m.children[0].geometry, std('#2a3540', .15, .4)); return g;
    };
    if (id === 'alps') {
      if (!R) { const tr = [], lo = [], hi = [], greens = ['#2f5f35', '#37693a', '#28552f', '#477a3c'];
      spots(900, 26, 210, (x, y, z) => { const s = .8 + rnd() * .9, c = greens[rnd() * 4 | 0], r = rnd() * 6; tr.push({ p: [x, y + s, z], s: [s, s, s] }); lo.push({ p: [x, y + 4 * s, z], s: [s, s, s], r, c }); hi.push({ p: [x, y + 7 * s, z], s: [s, s, s], r, c }); });
      W.add(instances(new THREE.CylinderGeometry(.3, .4, 3, 6), std('#5a4030', 1), tr), instances(new THREE.ConeGeometry(2.5, 5.5, 8), std('#fff', 1), lo), instances(new THREE.ConeGeometry(1.8, 4.6, 8), std('#fff', 1), hi)); }
      const wl = [], rf = []; spots(26, 34, 150, (x, y, z) => { const r = rnd() * 6; wl.push({ p: [x, y + 2, z], r, s: [9, 6, 7], c: rnd() < .5 ? '#f1e9d8' : '#9a6a3f' }); rf.push({ p: [x, y + 6.6, z], r: r + Math.PI / 4, s: [1, 1, .82] }); });
      W.add(R ? new THREE.Group() : instances(new THREE.BoxGeometry(1, 1, 1), std('#fff', .9), wl), R ? chalets(wl) : instances(new THREE.ConeGeometry(7.6, 3.6, 4), std('#6b3426', .9), rf));
    }
    if (R && id === 'desert') {
      const rockM = Real.ground(std('#fff', 1), 'rock'), cx = -30, sets = [[], [], [], [], []], put = (x, z, y, r, h, k) => { sets[k].push({ p: [x, y - h * .06 - 2, z], r: rnd() * 6.28, s: [r, h, r * (.7 + rnd() * .6)] }); }, taken = [];
      spots(26, 80, 420, (x, y, z) => { const k = rnd() * 5 | 0, r = k > 2 ? 9 + rnd() * 8 : 24 + rnd() * 34, h = k > 2 ? 46 + rnd() * 44 : 38 + rnd() * 50; if (near(x, z).d < r * 2.3 + 20 || taken.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + r)) return; taken.push([x, z, r]); put(x, z, y, r, h, k); });
      for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283 + rnd() * .15, d = 760 + rnd() * 900, x = cx + Math.cos(a) * d, z = 200 + Math.sin(a) * d, k = rnd() * 5 | 0; put(x, z, height(x, z), (k > 2 ? 28 : 90) + rnd() * 70, 95 + rnd() * 110, k); }
      sets.forEach((l, k) => { if (l.length) W.add(Land.many(Land.mesa(k * 3.7 + 1, k > 2), rockM, l)); });
      const st = [[], [], []]; spots(330, 21, 170, (x, y, z) => { const s = .25 + rnd() ** 3 * 2.6; st[rnd() * 3 | 0].push({ p: [x, y + s * .15, z], s: [s * (.8 + rnd() * .5), s, s], r: rnd() * 6 }); }); st.forEach((l, k) => W.add(Land.many(Land.stone(k + 1), rockM, l)));
      const pl = []; spots(230, 22, 190, (x, y, z) => { const k = rnd(), cell = k < .4 ? 0 : k < .72 ? 1 : k < .92 ? 2 : 5, s = cell === 5 ? .4 + rnd() * .25 : [.93, .75, .75][cell] * (.65 + rnd() * .5); pl.push({ p: [x, y, z], s, cell, flip: rnd() < .5, c: ['#ffffff', '#f0ecd8', '#e6e8cc'][rnd() * 3 | 0] }); }); spots(900, 18, 150, (x, y, z) => pl.push({ p: [x, y, z], s: .16 + rnd() * .2, w: 1.1, cell: rnd() < .7 ? 3 : 4, flip: rnd() < .5, c: ['#ffe9c0', '#f4e2b4', '#ffffff'][rnd() * 3 | 0] })); W.add(Real.plants('dry', pl, true));
    }
    if (R && id === 'coast') {
      const pl = [], vl = [], homes = []; spots(95, 34, 210, (x, y, z) => { if (y < 0 || homes.some(([a, b]) => Math.hypot(a - x, b - z) < 19)) return; homes.push([x, z]); vl.push({ p: [x, y, z], r: Math.round(rnd() * 4) * 1.5708 + (rnd() - .5) * .5, w: 8 + rnd() * 5, d: 7 + rnd() * 2, h: rnd() < .3 ? 3.2 : rnd() < .75 ? 6.1 : 9.1, c: ['#efe4cc', '#e9cfa4', '#dda883', '#f2ece0', '#e3b98f', '#d9c6a6'][rnd() * 6 | 0] }); }); W.add(Land.villas(vl)); mid.push(...homes);
      const free = (x, z, r) => !homes.some(([a, b]) => Math.hypot(a - x, b - z) < r); spots(300, 21, 130, (x, y, z) => { if (free(x, z, 9)) pl.push({ p: [x, y, z], s: [1.41, 1.07, 1.63][k0 = rnd() * 3 | 0] * (.65 + rnd() * .3), cell: k0, flip: rnd() < .5, c: ['#ffffff', '#f0f4dc', '#e4ecd0'][rnd() * 3 | 0] }); }); var k0;
      spots(420, 21, 260, (x, y, z) => { if (!free(x, z, 9) || y < .5) return; const k = rnd(), cell = k < .5 ? 3 : k < .75 ? 4 : 5; pl.push({ p: [x, y, z], s: cell === 3 ? 1 + rnd() * .7 : cell === 4 ? .35 + rnd() * .3 : .45 + rnd() * .35, cell, flip: rnd() < .5, c: ['#ffffff', '#f4f0dc', '#e4e8cc'][rnd() * 3 | 0] }); }); W.add(Real.plants('med', pl, true));
      const bt = []; for (let i = 0; i < 90 && bt.length < 22; i++) { const x = -650 + rnd() * 1300, z = 120 + rnd() * 560, q = near(x, z); if (q.d > 45 && height(x, z, q) < -9) bt.push({ p: [x, WATER, z], r: rnd() * 6.28 }); } W.add(Land.boats(bt)); if (T.br) W.add(Land.cargo([{ p: [-60, WATER, 620], r: .2 }], rnd));
    }
    if (R && id === 'city') {
      const tw = []; spots(230, 40, 330, (x, y, z, d) => { const w = 16 + rnd() * 16, dd = 16 + rnd() * 16, h = 16 + rnd() ** 2 * 110; if (d < Math.max(w, dd) * .72 + 22 || z < -60 || tw.some(e => Math.hypot(e.x - x, e.z - z) < (e.w + w) * .62)) return; tw.push({ x, y, z, w, d: dd, h, r: Math.round(rnd() * 3) * 1.5708 }); });
      for (let i = 0; i < 150; i++) { const x = -1000 + rnd() * 2000, z = 420 + rnd() * 700, w = 26 + rnd() * 30; if (near(x, z).d > 330) tw.push({ x, y: 0, z, w, d: 24 + rnd() * 26, h: 40 + rnd() ** 2 * 190, r: 0 }); } const tg = Land.towers(tw, rnd); W.add(tg); nightly.push(d => { tg.lights.visible = d > .3; });
      const con = []; for (let i = 0; i < 26; i++) for (let k = 0; k < 3; k++) { if (rnd() < .2) continue; const h = 1 + (rnd() * 4 | 0), x = -430 + i * 33 + (rnd() * 2 | 0) * 12.6, z = -46 - k * 5; if (near(x, z).d < 24) continue; for (let y = 0; y < h; y++) con.push({ p: [x, 1.3 + y * 2.62, z], s: [12.2, 2.6, 2.45], c: Land.CON[rnd() * 8 | 0] }); }
      const quay = []; for (let x = -1000; x < 1000; x += 40) quay.push({ p: [x + 20, -5, -84], s: [40, 9.8, 30], c: '#8d8a84' }); W.add(Land.many(new THREE.BoxGeometry(1, 1, 1), Real.ground(std('#fff', .95), 'grass'), quay.map(q => ({ ...q, c: 0 }))), Land.many(new THREE.BoxGeometry(1, 1, 1), Land.skin('box'), con));
      const cr = Land.cranes([-380, -250, -130, 60, 190, 330].map(x => ({ x, y: 0, z: -94 })), 1); W.add(cr, Land.cargo([{ p: [-300, WATER, -124], r: 0 }, { p: [130, WATER, -124], r: 3.1416 }, { p: [420, WATER, -330], r: .5 }], rnd)); nightly.push(d => { cr.lamp.color.set('#8d9096').lerp(C('#fff0d8').multiplyScalar(6), d); });
      const pl = []; spots(130, 17, 34, (x, y, z) => { if (z > -36 && !tw.some(e => Math.hypot(e.x - x, e.z - z) < e.w * .75 + 3)) pl.push({ p: [x, y, z], s: .9 + rnd() * .5, cell: 3, flip: rnd() < .5, c: '#ffffff' }); }); W.add(Real.plants('med', pl, true));
    }
    if (!R && id === 'desert') {
      const rock = [], cap = [], cac = [], arm = [];
      spots(42, 75, 420, (x, y, z) => { const r = 14 + rnd() * 34, h = 22 + rnd() * 60, c = ['#b5653a', '#a85a35', '#c0754a'][rnd() * 3 | 0], a = rnd() * 6; if (near(x, z).d < r * 1.5 + 22) return; rock.push({ p: [x, y + h / 2 - 3, z], s: [r, h, r * .8], r: a, c }); cap.push({ p: [x, y + h - 1, z], s: [r * .82, 4, r * .66], r: a, c: '#dd9a62' }); });
      W.add(instances(new THREE.CylinderGeometry(.8, 1.25, 1, 9), std('#fff', 1, 0, { flatShading: true }), rock), instances(new THREE.CylinderGeometry(1, 1.02, 1, 9), std('#fff', 1, 0, { flatShading: true }), cap));
      spots(220, 24, 160, (x, y, z) => { const s = .7 + rnd() * .7, r = rnd() * 6; cac.push({ p: [x, y + 2.2 * s, z], s: [s, s, s] }); arm.push({ p: [x + Math.cos(r) * .8 * s, y + 3 * s, z - Math.sin(r) * .8 * s], s: [s, s, s] }); });
      W.add(instances(new THREE.CylinderGeometry(.4, .45, 5, 8), std('#5c7d43', 1), cac), instances(new THREE.CylinderGeometry(.24, .24, 1.8, 7), std('#66884b', 1), arm));
      const st = []; spots(350, 21, 200, (x, y, z) => { const s = .5 + rnd() * 2; st.push({ p: [x, y + s * .2, z], s: [s, s * .7, s], r: rnd() * 6, c: rnd() < .5 ? '#a9683f' : '#8c5636' }); });
      W.add(instances(new THREE.DodecahedronGeometry(1, 0), std('#fff', 1), st));
    }
    if (!R && id === 'coast') {
      const tr = [], lf = [], wl = [], rf = [], leaf = new THREE.ConeGeometry(.55, 4.2, 4); leaf.scale(1, 1, .18); leaf.translate(0, 2.1, 0); leaf.rotateX(1.95);
      spots(330, 22, 150, (x, y, z) => { const s = .8 + rnd() * .5; tr.push({ p: [x, y + 4 * s, z], s: [s, s, s] }); for (let k = 0; k < 7; k++) lf.push({ p: [x, y + 8 * s, z], r: k * .9 + rnd() * .3, s: [s, s, s], c: k % 2 ? '#3f8a45' : '#4f9c4a' }); });
      W.add(instances(new THREE.CylinderGeometry(.2, .34, 8.2, 7), std('#8d6f4e', 1), tr), instances(leaf, std('#fff', .9, 0, { side: THREE.DoubleSide }), lf));
      spots(70, 40, 190, (x, y, z) => { const h = 6 + rnd() * 7, r = rnd() * 6, w = 8 + rnd() * 6; wl.push({ p: [x, y + h / 2 - 1, z], r, s: [w, h, 9], c: ['#fbf4e4', '#f3cfa8', '#f0b8a0', '#bfe0dc'][rnd() * 4 | 0] }); rf.push({ p: [x, y + h - .6, z], r, s: [w + 1, .9, 10], c: '#c8603c' }); });
      W.add(instances(new THREE.BoxGeometry(1, 1, 1), std('#fff', .9), wl), instances(new THREE.BoxGeometry(1, 1, 1), std('#fff', .9), rf));
      const hull = [], sail = [], tri = new THREE.ConeGeometry(3.2, 11, 3); tri.scale(1, 1, .08);
      for (let i = 0; i < 16; i++) { const x = -600 + rnd() * 1200, z = 130 + rnd() * 500, r = rnd() * 6; hull.push({ p: [x, -4, z], r, s: [8, 1.6, 2.4] }); sail.push({ p: [x, 2.8, z], r, c: rnd() < .5 ? '#fff' : '#f2a65a' }); }
      W.add(instances(new THREE.BoxGeometry(1, 1, 1), std('#fff', .6), hull), instances(tri, std('#fff', .9), sail));
    }
    if (!R && id === 'city') {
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
      for (let i = 0; i < T.n; i += gap) { const p = S[i]; if (p.tn || p.br && id === 'coast') continue; const s = i / gap % 2 ? 1 : -1, w = (s > 0 ? p.wr : p.wl) + .6; const x = p.x + p.nx * s * w, z = p.z + p.nz * s * w; pole.push({ p: [x, p.y + 4, z] }); const lx = p.x + p.nx * s * (w - 2.4), lz = p.z + p.nz * s * (w - 2.4); lamp.push({ p: [lx, p.y + 8, lz], r: -Math.atan2(p.tz, p.tx), s: [.6, .15, 4.4] }); pool.push({ p: [p.x + p.nx * s * 3.5, p.y + .05, p.z + p.nz * s * 3.5] }); }
      const lampM = new THREE.MeshBasicMaterial({ color: '#ffe6b5' }); if (R) { Real.lamps.set.value.set(gap * T.ds, Math.floor((T.n - 1) / gap) * gap * T.ds, T.n * T.ds, T.hw); pool.length = 0; }
      const glow = canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,214,150,.55)'); q.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
      const pg = new THREE.PlaneGeometry(26, 26); pg.rotateX(-Math.PI / 2);
      W.add(instances(new THREE.CylinderGeometry(.09, .13, 8.4, 6), std('#6b7080', .6), pole), instances(box, lampM, lamp, false), instances(pg, new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), pool, false));
      const pools = W.children[W.children.length - 1]; nightly.push(d => { lampM.color.set('#8d9096').lerp(C(R ? '#ffd9a0' : '#ffe6b5').multiplyScalar(R ? 7 : 1), d); if (R) Real.lamps.on.value = d * (id === 'city' ? 2.6 : 1.9); Land.night.value = d; pools.material.opacity = d; pools.visible = d > .02; });
    }

    // arrow boards on the outside of the corners
    const arrow = s => canvasTex(128, 128, g => { g.fillStyle = '#d8322a'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#fff'; g.lineWidth = 24; g.beginPath(); g.moveTo(64 - 24 * s, 14); g.lineTo(64 + 24 * s, 64); g.lineTo(64 - 24 * s, 114); g.stroke(); });
    const am = [1, -1].map(s => new THREE.MeshStandardMaterial({ map: arrow(s), emissiveMap: arrow(s), emissive: '#fff', emissiveIntensity: th.night ? .5 : .15, side: THREE.DoubleSide }));
    for (let i = 0; i < T.n; i += 5) { const p = S[i]; if (Math.abs(p.k) < .012 || p.tn || p.br) continue; const s = p.k > 0 ? -1 : 1, w = (s > 0 ? p.wr : p.wl) + .4, m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), am[p.k > 0 ? 0 : 1]); m.position.set(p.x + p.nx * s * w, p.y + 1.7, p.z + p.nz * s * w); m.lookAt(m.position.x - p.tx - p.nx * s * .5, m.position.y, m.position.z - p.tz - p.nz * s * .5); W.add(m); }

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
    const seats = [], fans = [], cols = ['#d8322a', '#ffc82e', '#2d6fa8', '#f4f1e8', '#3c8a5c', '#e07ba0', '#23262d', '#8d949c', '#e8742a', '#5b3f8c'];
    const fan = (x, y, z, r, k = rnd() < .1 ? .7 + rnd() * .1 : .93 + rnd() * .14) => fans.push({ p: [x, y, z], s: [k, k, k], r: r + (rnd() - .5) * .5, c: cols[rnd() * cols.length | 0], v: rnd() * 6 | 0, flag: rnd() < .09 });
    for (const [i0, s] of stands) {
      const p = T.at(i0), q = -Math.atan2(p.tz, p.tx), w = s > 0 ? p.wr : p.wl;
      for (let k = 0; k < 7; k++) { const l = s * (w + 3 + k * 1.5); seats.push({ p: [p.x + p.nx * l, p.y - 1.5 + k * .45, p.z + p.nz * l], r: q, s: [30, 4 + k * .9, 1.5] });
        for (let j = 0; j < 26; j++) if (rnd() < .8) { const u = -14 + j * 1.12 + rnd() * .3; fan(p.x + p.nx * l + p.tx * u, p.y + .5 + k * .9, p.z + p.nz * l + p.tz * u, q + (s > 0 ? Math.PI : 0)); } }
      const rf = new THREE.Mesh(new THREE.BoxGeometry(31, .3, 12), std(s > 0 ? '#d8322a' : '#ffc82e', .6)); rf.castShadow = true; place(rf, i0, s * (w + 8), 10.5);
      for (const u of [-14, 14]) { const c = new THREE.Mesh(new THREE.BoxGeometry(.4, 12, .4), gm); c.position.set(p.x + p.nx * s * (w + 13) + p.tx * u, p.y + 4.5, p.z + p.nz * s * (w + 13) + p.tz * u); W.add(c); }
    }
    if (T.pit) { // pit: garages, yellow boxes and a sign
      const lift = [], roofs = [], doors = [], lines = [], flat = { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 };
      for (let k = 0; k < 7; k++) { const i = Math.round((PIT.first + k * 13) / T.ds), p = T.at(i), r = -Math.atan2(p.tz, p.tx), at = (l, y) => [p.x + p.nx * l, p.y + y, p.z + p.nz * l]; lift.push({ p: at(p.wr + 5, 1.2), r, s: [12.9, 5.6, 8], c: k % 2 ? '#e6e2d8' : '#d3d0c8' }); roofs.push({ p: at(p.wr + 4.4, 4.2), r, s: [13.2, .5, 10], c: '#d8322a' }); doors.push({ p: at(p.wr + .98, 1.7), r, s: [8, 3, .1], c: '#2a2e35' });
        const c = T.hw + PIT.box; for (const [l, w, d, o] of [[c - 1.3, 7, .14, 0], [c + 1.5, 7, .14, 0], [c + .1, .14, 2.8, 3.5], [c + .1, .14, 2.8, -3.5]]) lines.push({ p: [p.x + p.nx * l + p.tx * o, p.y + .06, p.z + p.nz * l + p.tz * o], r, s: [w, 1, d], c: '#ffc82e' }); }
      const bx = new THREE.BoxGeometry(1, 1, 1), pl = new THREE.PlaneGeometry(1, 1); pl.rotateX(-Math.PI / 2);
      W.add(instances(bx, std('#fff', .8), lift), instances(bx, std('#fff', .7), roofs), instances(bx, std('#fff', .5), doors), instances(pl, std('#fff', .8, 0, flat), lines));
      const tx = canvasTex(256, 128, g => { g.fillStyle = '#ffc82e'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#14171c'; g.font = 'bold 92px Bahnschrift, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PIT', 88, 72); g.beginPath(); g.moveTo(172, 28); g.lineTo(236, 64); g.lineTo(172, 100); g.fill(); }), i = Math.round((PIT.a + 1) / T.ds), p = T.at(i);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: '#fff', emissiveIntensity: .35, side: THREE.DoubleSide })); s.position.set(p.x + p.nx * (T.hw + PIT.wall), p.y + 2.7, p.z + p.nz * (T.hw + PIT.wall)); s.lookAt(s.position.x - p.tx, s.position.y, s.position.z - p.tz); W.add(s);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 2, 8), gm); place(pole, i, T.hw + PIT.wall, 1.3);
      // letters on the road where the pit road begins
      const paint = canvasTex(128, 256, g => { g.fillStyle = '#ffc82e'; g.font = 'bold 72px Bahnschrift, Arial'; g.textAlign = 'center'; g.save(); g.translate(64, 230); g.scale(.95, 2.1); g.fillText('PIT', 0, 0); g.restore(); g.beginPath(); g.moveTo(64, 0); g.lineTo(100, 50); g.lineTo(28, 50); g.fill(); });
      for (const m of [72, 92]) { const q = T.at(Math.round(m / T.ds)), a = P.pitLane(q.s), b = P.pitLane(q.s + 4), lg = new THREE.PlaneGeometry(3, 7); lg.rotateX(-Math.PI / 2); lg.rotateY(-Math.PI / 2); const o = new THREE.Mesh(lg, std('#fff', .8, 0, { map: paint, transparent: true, depthWrite: false, ...flat })); place(o, Math.round(m / T.ds), T.hw + a, .07); o.rotation.order = 'YZX'; o.rotation.y -= Math.atan2(b - a, 4); o.rotation.z = Math.atan(q.slope); }
    }
    if (T.br) bridge(T, W, id, BED, nightly);
    if (T.tn) tunnel(T, W, id, th);
    // people standing behind the barriers around the whole track
    for (let i = 18; i < T.n - 14; i++) for (const s of [1, -1]) {
      if (s > 0 && pit(i - 2)) continue; if (Math.sin(i * .19 + s * 2) + Math.sin(i * .071 + s) < .55 || stands.some(([k, t]) => t === s && Math.abs(k - i) < 7)) continue;
      const p = S[i], w = s > 0 ? p.wr : p.wl; if ([-3, 0, 3].some(o => T.at(i + o).br || T.at(i + o).tn)) continue; if (near(p.x + p.nx * s * (w + 3), p.z + p.nz * s * (w + 3)).d < T.hw + 3) continue;
      for (let j = 0; j < 3; j++) { const o = 1 + rnd() * 1.8, u = (rnd() - .5) * 4; fan(p.x + p.nx * s * (w + o) + p.tx * u, p.y - o * .39, p.z + p.nz * s * (w + o) + p.tz * u, -Math.atan2(p.tz, p.tx) + (s > 0 ? Math.PI : 0)); }
    }
    const crowd = new THREE.Group(); fm = Human.crowdMat(clock), groups = new Map(), near3 = [];
    for (const f of fans) { const id = Math.floor(f.p[0] / 30) + '|' + Math.floor(f.p[2] / 30); if (!groups.has(id)) groups.set(id, []); groups.get(id).push(f); }
    let kind = 0; for (const list of groups.values()) { // people in small groups: fine bodies near the car, simple ones far away
      const mid = V(0, 0, 0); list.forEach(f => mid.add(V(...f.p))); mid.divideScalar(list.length); const r = Math.max(...list.map(f => mid.distanceTo(V(...f.p)))) + 2.4, three = [kind, kind + 1, kind + 3].map(k => k % 6); kind++; const hi = new THREE.Group(), lo = new THREE.Group(), far = new THREE.Group();
      const v = f => f.flag ? 2 : list.length > 24 ? f.v : three[f.v % 3], w = f => three[f.v % 2]; for (let k = 0; k < 6; k++) for (const [g, n] of [[hi, true], [lo, false], [far, 'far']]) { const sub = list.filter(f => (n === 'far' ? w : v)(f) === k); if (sub.length) { const src = Human.fan(k, n), geo = new THREE.BufferGeometry(); Object.assign(geo.attributes, src.attributes); geo.setIndex(src.index); geo.boundingSphere = new THREE.Sphere(mid.clone().add(V(0, 1.2, 0)), r); const m = instances(geo, fm, sub); m.frustumCulled = true; m.receiveShadow = n === true; g.add(m); } }
      hi.visible = lo.visible = false; crowd.add(hi, lo, far); near3.push({ x: mid.x, z: mid.z, r, hi, lo, far });
    }
    crowd.add(instances(flagGeo, jumpy(std('#fff', .8, 0, { side: THREE.DoubleSide }), .12), fans.filter(f => f.flag).map(f => ({ ...f, c: cols[rnd() * 6 | 0] }))));
    W.add(instances(new THREE.BoxGeometry(1, 1, 1), std('#8f9499', .9), seats), crowd);
    // change time of day and weather
    function mood(scene, sun, t, rain, wet) {
      const q = palette(th, t, rain); dome.paint(q); hemi.color.copy(q.hemi); hemi.intensity = q.amb; sun.color.copy(q.sun); sun.intensity = q.sunI;
      scene.fog.color.copy(q.fog); scene.fog.near = (250 - 130 * q.dark) * (1 - .8 * rain); scene.fog.far = (1700 - 700 * q.dark) * (1 - .62 * rain);
      for (const m of [lane, yard]) { m.color.setScalar(1 - .42 * wet); m.roughness = .92 - .6 * wet; } road.color.setScalar(1 - .42 * wet); road.roughness = .92 - .66 * wet; road.envMapIntensity = .22 + .6 * wet; nightly.forEach(f => f(q.dark, rain));
      if (R) { if (id === 'city') { const l = LK.sun, k = q.dark, s = Real.SUN.set(l[0] * (1 - k) - .28 * k, l[1] * (1 - k) + .94 * k, l[2] * (1 - k) + .2 * k).normalize(); if (th.dir.some((v, i) => Math.abs(v - s.getComponent(i)) > .02)) { th.dir = s.toArray(); W.userData.moved = true; } sun.intensity *= 1 - .45 * k; }
        const a = (1 - rain) * (1 - Math.min(1, Math.max(0, (t - .55) / .25))), k = Math.min(1, t * 2), u = photo.material.uniforms; u.uA.value = a; u.uTint.value.setRGB(1 + .35 * k, 1 - .12 * k, 1 - .42 * k).multiplyScalar((1 - .35 * k) * (LK.gain || 1)); photo.visible = a > .01; W.userData.photo = a;
        sun.color.lerp(C(LK.light[0]).lerp(C('#ff9450'), k), a); sun.intensity += (LK.light[1] * (1 - .33 * k) - sun.intensity) * a; hemi.intensity *= 1 - .92 * a; scene.fog.color.lerp(C(LK.haze).lerp(C('#c08a72'), k), a); scene.fog.near += (120 - scene.fog.near) * a; scene.fog.far += (2600 - scene.fog.far) * a; road.envMapIntensity = 1; }
      return q.dark;
    }
    return { mood, real: R, near2, fans: near3, stands, group: W, th, lamps, crowd, zones, people: fans.length, clock };
  }
  return { build, THEMES, sky, palette };
})();
