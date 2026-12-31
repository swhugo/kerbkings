// Corsa Octane: the things that stand in the desert, at the coast and in the harbour town
const Land = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), BOX = new THREE.BoxGeometry(1, 1, 1), std = Models.std;
  const vh = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, sm = t => t * t * (3 - 2 * t);
  const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = sm(x - i), g = sm(z - j); return (vh(i, j) * (1 - f) + vh(i + 1, j) * f) * (1 - g) + (vh(i, j + 1) * (1 - f) + vh(i + 1, j + 1) * f) * g; };
  const round = (a, k, s) => vn(Math.cos(a) * k + s * 7.3 + 50, Math.sin(a) * k + s * 3.1 + 50); // noise that closes around a circle

  // ---- table mountains: a slope of rubble, then steep cliffs with cracks, then a flat top ----
  const MESA = [[0, 1.62], [.08, 1.42], [.16, 1.27], [.24, 1.15], [.31, 1.06], [.335, 1.0], [.40, .985], [.47, .972], [.54, .962], [.61, .955], [.67, .95], [.685, .925], [.70, .87], [.715, .845], [.77, .838], [.83, .83], [.89, .824], [.95, .815], [.985, .795], [1, .74], [1.004, .45], [1.01, 0]];
  const TOWER = [[0, 2.3], [.06, 1.9], [.12, 1.6], [.18, 1.36], [.24, 1.2], [.27, 1.0], [.34, .95], [.42, .93], [.50, .9], [.58, .9], [.60, .84], [.68, .82], [.76, .8], [.82, .8], [.84, .72], [.90, .7], [.96, .66], [.99, .58], [1, .3], [1.005, 0]];
  function mesa(seed, tower) {
    const P = tower ? TOWER : MESA, N = 88, pos = [], ix = [];
    P.forEach(([h, r], j) => { for (let i = 0; i < N; i++) { const a = i / N * 6.28318, cliff = Math.min(1, Math.max(0, (h - .2) / .16)), big = .78 + .5 * round(a, 1.1, seed), crack = 1 - Math.abs(2 * round(a, tower ? 2.2 : 3.6, seed + 9) - 1), fine = round(a, 11, seed + 4) - .5, wash = (1 - Math.abs(2 * round(a, 5, seed + 20) - 1)) * (1 - cliff);
      const R = r * big * (1 - (.10 + .16 * cliff) * crack ** 5) * (1 + fine * .10 * cliff - .07 * wash) * (1 + .03 * (vn(a * 9 + seed, h * 26) - .5) * cliff), y = h + (h > .99 ? .02 * (round(a, 2, seed + 2) - .5) : 0) + .03 * (round(a, 1.5, seed + 6) - .5) * cliff; pos.push(Math.cos(a) * R, y, Math.sin(a) * R); } });
    for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, c = a + N, d = b + N; ix.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  function stone(seed) { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .72 + .42 * vn(x * 1.3 + seed * 5 + 9, z * 1.3 + y * 1.7 + 9) + .16 * vn(x * 3.1 + seed + 20, y * 3.1 + z * 2.3 + 20); p.setXYZ(i, x * k, Math.max(-.45, y * k * .8), z * k); } g.computeVertexNormals(); return g; }
  function many(geo, mat, list, o = {}) { // list of {p, r, s, c, t}
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)), q = new THREE.Object3D(), c = new THREE.Color(); m.count = list.length; list.forEach((e, i) => { q.position.set(...e.p); q.rotation.set(e.t || 0, e.r || 0, 0); q.scale.set(...(e.s || [1, 1, 1])); q.updateMatrix(); m.setMatrixAt(i, q.matrix); if (e.c) m.setColorAt(i, c.set(e.c)); }); m.castShadow = o.cast !== false; m.receiveShadow = o.get !== false; m.frustumCulled = false; return m;
  }
  // beams between two points: [from, to, width]
  function beams(list, mat) { const m = new THREE.InstancedMesh(BOX, mat, Math.max(1, list.length)), q = new THREE.Object3D(), U = V(0, 1, 0); m.count = list.length; list.forEach(([a, b, w], i) => { const A = V(...a), d = V(...b).sub(A), l = d.length(); q.position.copy(A).addScaledVector(d, .5); q.quaternion.setFromUnitVectors(U, d.normalize()); q.scale.set(w, l, w); q.updateMatrix(); m.setMatrixAt(i, q.matrix); }); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; return m; }

  // ---- walls with windows, drawn in the shader in real metres. kinds: tower, villa, roof, box ----
  const night = { value: 0 };
  const SKIN = {
    tower: `
      float fl = 3.7, bay = vId < .36 ? 1.7 : vId < .7 ? 3.3 : 2.5; bay = kW / max(1., floor(kW / bay + .5)); vec2 g = vec2(kU / bay, vL.y / fl), c = floor(g), f = fract(g), w = fwidth(g); vec2 a = vId < .36 ? vec2(.05, .13) : vId < .7 ? vec2(.2, .27) : vec2(.0, .3);
      vec2 e = smoothstep(a - w, a + w, f) * (1. - smoothstep(1. - a - w, 1. - a + w, f)); if (a.x < .01) e.x = 1. - .35 * step(.94, f.x); float far = smoothstep(.35, .9, max(w.x, w.y)), win = mix(e.x * e.y, (1. - 2. * a.x) * (1. - 2. * a.y), far);
      float top = step(kH - 1.3, vL.y), shop = step(vL.y, 4.6) * step(9., kH); win *= 1. - top;
      float h1 = gH(c + vId * 91.), h2 = gH(vec2(c.y, vId * 57.)), h3 = gH(vec2(floor(c.x / 3.), c.y) + vId * 13.), on = step(1. - (h2 > .86 ? .8 : h2 < .2 ? .12 : .42), mix(h1, h3, .5) * .5 + h1 * .5); on = mix(on, .34, far);
      vec3 warm = mix(vec3(1., .62, .28), vec3(.82, .92, 1.), step(.62, h2)) * (.35 + .75 * h3); kGlow = warm * on * win * (.45 + .55 * smoothstep(.2, .9, f.y)) * 1.15 * kNi;
      diffuseColor.rgb *= .75 + .4 * gF(vec2(kU * .3, vL.y * .06) + vId * 40.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.02, .028, .035) * (.7 + .6 * h1), win); kRough = mix(.85, .08, win * (1. - far * .6)); kMetal = win * .55;
      if (shop > .5) { float q = kU / 6.; float s = step(.04, fract(q)) * step(fract(q), .96) * step(.5, vL.y) * step(vL.y, 3.5); float id = gH(vec2(floor(q), vId * 33.)); diffuseColor.rgb = mix(vec3(.05), vec3(.03), s); kRough = mix(.7, .1, s); vec3 sc = id < .3 ? vec3(1., .75, .45) : id < .5 ? vec3(.5, .8, 1.) : id < .6 ? vec3(1., .3, .3) : vec3(1., .85, .65); kGlow = sc * kNi * (s * (.35 + .65 * step(.35, id)) * (.5 + .4 * gN(vec2(kU * 1.7, vL.y * 1.4))) + step(3.7, vL.y) * step(vL.y, 4.3) * step(.55, id) * 1.6); }`,
    deco: `
      float fl = 3.4, bay = kW / max(1., floor(kW / 2.7 + .5)); vec2 g = vec2(kU / bay, (vL.y - .65) / fl), c = floor(g), f = fract(g), w = fwidth(g); vec2 a = vId < .5 ? vec2(.1, .24) : vec2(.22, .2);
      vec2 e = smoothstep(a - w, a + w, f) * (1. - smoothstep(1. - a - w, 1. - a + w, f)); float far = smoothstep(.35, .9, max(w.x, w.y)), win = mix(e.x * e.y, (1. - 2. * a.x) * (1. - 2. * a.y), far) * step(vL.y, kH - 1.2) * step(3.9, vL.y) * step(4., kW);
      float h1 = gH(c + vId * 91.), on = mix(step(.56, h1), .44, far), pane = step(.46, f.x) * step(f.x, .54); vec3 warm = mix(vec3(1., .58, .26), vec3(1., .3, .62), step(.88, h1)); kGlow = warm * on * win * (1. - .7 * pane) * (.5 + .5 * f.y) * .6 * kNi;
      diffuseColor.rgb *= (.8 + .3 * gF(vec2(kU, vL.y) * .35 + vId * 40.)) * (1. - .2 * smoothstep(1.2, 0., vL.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .035, .05), win); kRough = mix(.85, .1, win); kMetal = win * .4;
      if (vL.y < 3.3 && kW > 4.) { float q = kU / 4.2, s = step(.05, fract(q)) * step(fract(q), .95) * step(.35, vL.y) * step(vL.y, 2.9), id = gH(vec2(floor(q), vId * 33.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03), s); kRough = mix(.8, .1, s); kGlow = (id < .25 ? vec3(1., .3, .6) : id < .45 ? vec3(.3, .8, 1.) : vec3(1., .72, .42)) * s * (.45 + .55 * gN(vec2(kU * 1.3, vL.y * 1.2))) * .6 * kNi; }`,
    villa: `
      float fl = 3., bay = kW / max(1., floor(kW / 3.1 + .5)); vec2 g = vec2(kU / bay, vL.y / fl), c = floor(g), f = fract(g), w = fwidth(g); float x = (f.x - .5) * bay, y = f.y * fl, pw = max(fwidth(x), .01), base = step(vL.y, 3.) * step(.72, gH(c + vId * 7.));
      float lo = mix(.9, .02, base), hi = mix(2.35, 2.45, base), hw = .52; float in1 = (1. - smoothstep(hw - pw, hw + pw, abs(x))) * smoothstep(lo - pw, lo + pw, y) * (1. - smoothstep(hi - pw, hi + pw, y)), fr = (1. - smoothstep(hw + .12 - pw, hw + .12 + pw, abs(x))) * smoothstep(lo - .14 - pw, lo - .14 + pw, y) * (1. - smoothstep(hi + .12 - pw, hi + .12 + pw, y)), sh = smoothstep(hw + .1 - pw, hw + .1 + pw, abs(x)) * (1. - smoothstep(hw + .62 - pw, hw + .62 + pw, abs(x))) * smoothstep(lo - pw, lo + pw, y) * (1. - smoothstep(hi - pw, hi + pw, y)) * (1. - base);
      float use = step(.14, gH(c + vId * 3.)); in1 *= use; fr *= use; sh *= use; float pane = max(1. - smoothstep(.03, .03 + pw, abs(x)), 1. - smoothstep(.03, .03 + pw, abs(y - 1.75))) * in1;
      float st = gF(vec2(kU, vL.y) * .5 + vId * 40.); diffuseColor.rgb *= (.8 + .32 * st) * (1. - .3 * smoothstep(1.1, 0., vL.y + st)) * (1. - .22 * smoothstep(kH - .9, kH, vL.y));
      vec3 sc = vId < .35 ? vec3(.05, .16, .13) : vId < .65 ? vec3(.06, .13, .24) : vec3(.23, .11, .05); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .58, .5), fr); diffuseColor.rgb = mix(diffuseColor.rgb, sc * (.75 + .4 * step(.5, fract(y * 9.)) * exp(-length(vViewPosition) * .03)), sh); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .04, .05), in1); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6), pane * .8);
      kRough = mix(.92, .1, in1 * (1. - pane)); kMetal = in1 * .3; kGlow = vec3(1., .62, .3) * in1 * (1. - pane) * step(.5, gH(c + vId * 19.)) * .9 * kNi;`,
    roof: `
      vec2 q = vec2(dot(vWq.xz, vAx), vL.y); float pw = fwidth(q.x) * 4., row = fract(q.x * 3.6), k = exp(-length(vViewPosition) * .012); diffuseColor.rgb *= (.55 + .75 * gH(floor(vec2(q.x * 3.6, q.y * 5.)) + vId * 9.) * k + .3 * (1. - k)) * mix(1., .5 + .7 * sin(row * 3.1416), k) * (.75 + .5 * gF(vWq.xz * .4)); kRough = .9;`,
    box: `
      float k = exp(-length(vViewPosition) * .02), rib = sin(kU * 6.2832 / .34); diffuseColor.rgb *= (1. + .28 * rib * k) * (.7 + .45 * gF(vec2(kU * .5, vL.y * .9) + vId * 30.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .06, .03), smoothstep(.6, .8, gF(vec2(kU, vL.y) * .8 + vId * 60.)) * .6); float ed = min(min(kU, kW - kU), min(vL.y, kH - vL.y)); diffuseColor.rgb *= ed < .1 ? .6 : 1.; kRough = .6;`
  };
  function skin(kind, o = {}) {
    const m = std('#fff', .9, 0, o); m.userData.real = true; m.onBeforeCompile = s => { s.uniforms.kNi = night; s.uniforms.tNoise = Models.noise;
      s.vertexShader = 'varying vec3 vL, vNo, vSz, vWq; varying vec2 vAx; varying float vId;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 k = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vSz = k; vL = (position + .5) * k; vNo = normal; vId = fract(sin(dot(floor(instanceMatrix[3].xz), vec2(12.9898, 78.233))) * 4375.85453); vWq = (instanceMatrix * vec4(position, 1.)).xyz; vec3 n = instanceMatrix[0].xyz / k.x, z = instanceMatrix[2].xyz / k.z; vAx = abs(normal.x) > abs(normal.z) ? z.xz : n.xz; }`);
      s.fragmentShader = 'uniform float kNi; varying vec3 vL, vNo, vSz, vWq; varying vec2 vAx; varying float vId;\n' + Models.NOISE + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 kGlow = vec3(0.); float kRough = .95, kMetal = 0.; { bool sx = abs(vNo.x) > .5; float kU = sx ? vL.z : vL.x, kW = sx ? vSz.z : vSz.x, kH = vSz.y; ${kind === 'roof' ? '' : 'if (abs(vNo.y) > .5) { diffuseColor.rgb = ' + (kind === 'box' ? 'diffuseColor.rgb * .8' : 'vec3(.09, .088, .085) * (.7 + .6 * gF(vWq.xz * .3))') + '; } else'} { ${SKIN[kind]} } }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kMetal;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += kGlow;'); }; m.customProgramCacheKey = () => 'skin' + kind; return m;
  }
  // a roof with four slopes: 1 x 1 x 1, hangs over the walls a little
  const roofGeo = (() => { const a = .5, r = .22, q = [[-a, 0, -a], [a, 0, -a], [a, 0, a], [-a, 0, a], [-r, 1, 0], [r, 1, 0]], f = [[3, 2, 5], [3, 5, 4], [1, 0, 4], [1, 4, 5], [0, 3, 4], [2, 1, 5], [0, 1, 2], [0, 2, 3]], p = []; f.forEach(t => t.forEach(i => p.push(...q[i].map((v, k) => k === 1 ? v - .5 : v)))); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; })();

  // houses by the sea: one or two blocks, tiled roofs, a terrace
  function villas(list) { // {p, r, w, d, h, c}
    const wall = [], roof = [], extra = [], at = (e, x, y, z) => [e.p[0] + Math.cos(e.r) * x + Math.sin(e.r) * z, e.p[1] + y, e.p[2] - Math.sin(e.r) * x + Math.cos(e.r) * z];
    list.forEach((e, i) => { const block = (x, z, w, d, h) => { wall.push({ p: at(e, x, h / 2 - 1, z), r: e.r, s: [w, h + 2, d], c: e.c }); roof.push({ p: at(e, x, h + d * .115, z), r: e.r, s: [w + 1.1, d * .23, d + 1.1], c: ['#b5603a', '#a5522f', '#c0714a'][i % 3] }); extra.push({ p: at(e, x, h - .02, z), r: e.r, s: [w + .9, .16, d + .9], c: '#d9cfba' }); };
      block(0, 0, e.w, e.d, e.h); if (i % 3) block(e.w * .5 + 1.6, 1.2, 5.2, e.d * .72, Math.max(3, e.h - 3)); if (i % 2) { const k = e.h > 5 ? e.h - 2.9 : 3; extra.push({ p: at(e, 0, k, e.d / 2 + .7), r: e.r, s: [e.w * .62, .18, 1.5], c: '#cfc6b2' }); for (let u = -4; u <= 4; u++) extra.push({ p: at(e, u * e.w * .077, k + .5, e.d / 2 + 1.38), r: e.r, s: [.05, 1, .05], c: '#2c2f33' }); extra.push({ p: at(e, 0, k + 1, e.d / 2 + 1.38), r: e.r, s: [e.w * .63, .06, .07], c: '#2c2f33' }); }
      extra.push({ p: at(e, e.w * .22, e.h + e.d * .2, 0), r: e.r, s: [.7, 1.8, .7], c: '#d6ccb8' }); });
    const g = new THREE.Group(); g.add(many(BOX, skin('villa'), wall), many(roofGeo, skin('roof'), roof), many(BOX, std('#fff', .85), extra)); return g;
  }
  // towers of the town: blocks with setbacks, machines and masts on the roof
  function towers(list, rnd) { // {x, y, z, w, d, h, r}
    const b = [], top = [], mast = [], red = [], tone = ['#6f6a63', '#7d7468', '#565b62', '#83796c', '#4b5057', '#8a8176', '#5e5550'];
    for (const e of list) { const c = tone[rnd() * tone.length | 0], tall = e.h > 46, add = (w, d, y0, h) => b.push({ p: [e.x, e.y + y0 + h / 2, e.z], r: e.r, s: [w, h, d], c }); let w = e.w, d = e.d, H = e.h - 2; if (tall && rnd() < .7) { const k = .5 + rnd() * .25; add(w, d, -2, H * k + 2); w *= .78; d *= .8; add(w, d, H * k, H * (1 - k)); if (rnd() < .4) { add(w * .6, d * .6, H, 9); H += 9; w *= .6; d *= .6; } } else add(w, d, -2, H + 2);
      top.push({ p: [e.x, e.y + H + .5, e.z], r: e.r, s: [w * .5, 3.4, d * .42], c: '#57595b' }); for (let k = 0; k < 4; k++) top.push({ p: [e.x + (rnd() - .5) * w * .6, e.y + H + .9, e.z + (rnd() - .5) * d * .6], r: e.r, s: [1.6 + rnd() * 2, 1.8, 1.6 + rnd()], c: '#77797a' });
      if (tall) { const l = 7 + rnd() * 12; mast.push([[e.x, e.y + H, e.z], [e.x, e.y + H + l, e.z], .22]); red.push({ p: [e.x, e.y + H + l, e.z], s: [.7, .7, .7] }); } }
    const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, .25, .12), fog: false }), g = new THREE.Group(), r = many(new THREE.SphereGeometry(.6, 8, 6), lamp, red, { cast: false, get: false }); g.add(many(BOX, skin('tower'), b), many(BOX, std('#fff', .8), top), beams(mast, std('#888', .6, .4)), r); g.lights = r; return g;
  }

  // ---- the sea: small waves in the shader, light blue where it is shallow, foam at the beach ----
  function sea(land, level, deep, shallow, clock) { // land: geometry with heights
    const src = land.attributes.position, ix = land.index.array, n = src.count, pos = new Float32Array(n * 3), dep = new Float32Array(n); for (let i = 0; i < n; i++) { pos.set([src.getX(i), level, src.getZ(i)], i * 3); dep[i] = level - src.getY(i); }
    const keep = []; for (let i = 0; i < ix.length; i += 3) if (dep[ix[i]] > -1.5 || dep[ix[i + 1]] > -1.5 || dep[ix[i + 2]] > -1.5) keep.push(ix[i], ix[i + 1], ix[i + 2]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('dep', new THREE.BufferAttribute(dep, 1)); const nor = new Float32Array(n * 3); for (let i = 0; i < n; i++) nor[i * 3 + 1] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(keep);
    const m = std('#fff', .12, 0); m.userData.real = true; m.onBeforeCompile = s => { s.uniforms.uT = clock; s.uniforms.tNoise = Models.noise; s.uniforms.cD = { value: new THREE.Color(deep) }; s.uniforms.cS = { value: new THREE.Color(shallow) };
      s.vertexShader = 'attribute float dep; varying float vDep; varying vec3 vWp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDep = dep; vWp = position;');
      s.fragmentShader = 'varying float vDep; varying vec3 vWp; uniform float uT; uniform vec3 cD, cS;\n' + Models.NOISE + `float wv(vec2 p){ return gNx(p * .16 + vec2(uT * .22, uT * .1)) * 1.3 + gNx(p * .43 - vec2(uT * .3, -uT * .35)) * .5 + gNx(p * 1.3 + vec2(-uT * .6, uT * .5)) * .17; }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float gD = length(vViewPosition), h0 = wv(vWp.xz), sh = exp(-max(vDep, 0.) * .3); vec3 kC = mix(cD * (.8 + .4 * gF(vWp.xz * .008)), cS, sh); float edge = vDep + (gN(vWp.xz * .35) - .5) * 1.1 + sin(uT * .8 + gN(vWp.xz * .05) * 9.) * .35, foam = smoothstep(.75, .1, edge) * smoothstep(.35, .62, gN(vWp.xz * 1.9 + uT * .25) * .6 + gN(vWp.xz * .7) * .4 + .16 * smoothstep(.6, .0, edge)); foam = max(foam, smoothstep(.84, .95, gN(vWp.xz * vec2(.9, 1.5) + uT * .15) * .72 + h0 * .16) * .3 * exp(-gD * .008)); diffuseColor.rgb = mix(kC, vec3(.75, .8, .82), foam);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.1, .34, smoothstep(40., 700., gD)) + .5 * foam;')
        .replace('#include <normal_fragment_maps>', '{ float e = .35, k = 1. / (1. + gD * .012); vec2 d = vec2(wv(vWp.xz + vec2(e, 0.)) - h0, wv(vWp.xz + vec2(0., e)) - h0) / e; normal = normalize((viewMatrix * vec4(-d.x * k * .8, 1., -d.y * k * .8, 0.)).xyz); }'); }; m.customProgramCacheKey = () => 'sea';
    const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; return o;
  }

  // ---- ships ----
  const hullGeo = (() => { const N = 18, pos = [], ix = [], sec = []; for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1, b = .5 * Math.pow(Math.max(0, 1 - Math.max(0, t) ** 2.4), .75) * (t < 0 ? 1 - .18 * t * t : 1), y = .82 + .18 * t * t; sec.push([[t * .5, y, b], [t * .5 * (t > 0 ? .95 : 1), .35, b * .86], [t * .5 * (t > 0 ? .86 : .97), -.35, b * .3], [t * .5 * (t > 0 ? .86 : .97), -.35, -b * .3], [t * .5 * (t > 0 ? .95 : 1), .35, -b * .86], [t * .5, y, -b]]); }
    const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...b, ...d, ...c); for (let i = 0; i < N; i++) { for (let j = 0; j < 5; j++) quad(sec[i][j], sec[i][j + 1], sec[i + 1][j], sec[i + 1][j + 1]); quad(sec[i][5], sec[i][0], sec[i + 1][5], sec[i + 1][0]); } for (let j = 1; j < 5; j++) pos.push(...sec[0][0], ...sec[0][j + 1], ...sec[0][j]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; })();
  const sailGeo = (tall, back) => { const N = 8, P = [], pt = (u, v) => { const w = (1 - v) * tall * .38, x = back ? -u * w : u * w * .95 + .15; return [x, v * tall + 1.2, Math.sin(u * 3.14) * w * .16 * (1 - v * .5)]; }; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = pt(i / N, j / N), b = pt((i + 1) / N, j / N), c = pt(i / N, (j + 1) / N), d = pt((i + 1) / N, (j + 1) / N); P.push(...a, ...b, ...c, ...b, ...d, ...c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };
  function boats(list) { // {p, r}
    const g = new THREE.Group(), tw = THREE.DoubleSide, at = (e, x, y) => [e.p[0] + Math.cos(e.r) * x, e.p[1] + y, e.p[2] - Math.sin(e.r) * x]; g.add(many(hullGeo, std('#f1efe9', .35, 0, { side: tw }), list.map((e, i) => ({ p: e.p, r: e.r, s: [11, 1.3, 3.3], c: ['#f4f2ec', '#f4f2ec', '#22324a', '#8e2b22'][i % 4] }))), many(BOX, std('#fff', .5), list.flatMap(e => [{ p: at(e, .2, 1.4), r: e.r, s: [4, .7, 1.7], c: '#e9e4d8' }, { p: at(e, -.2, 1.1), r: e.r, s: [9, .12, 2.2], c: '#a9835a' }])), beams(list.flatMap(e => [[at(e, .8, 1), at(e, .8, 14.5), .13], [at(e, .8, 2.2), at(e, -4.2, 2.3), .11]]), std('#c9ccce', .4, .6)));
    const cloth = std('#fff', .85, 0, { side: tw }), up = list.filter((e, i) => i % 3 !== 2).map(e => ({ p: at(e, .7, 1.1), r: e.r, c: '#f3efe4' })); g.add(many(sailGeo(12.4, true), cloth, up), many(sailGeo(10.4, false), cloth, up)); return g;
  }
  function cargo(list, rnd) { // big container ships
    const g = new THREE.Group(), con = [], sup = [], at = (e, x, y, z) => [e.p[0] + Math.cos(e.r) * x + Math.sin(e.r) * z, e.p[1] + y, e.p[2] - Math.sin(e.r) * x + Math.cos(e.r) * z];
    for (const e of list) { for (let x = -34; x < 50; x += 12.8) for (let z = -7.5; z <= 7.5; z += 2.6) { const h = 2 + (rnd() * 4 | 0); for (let y = 0; y < h; y++) con.push({ p: at(e, x, 10.4 + y * 2.62, z), r: e.r, s: [12.2, 2.6, 2.45], c: CON[rnd() * CON.length | 0] }); } sup.push({ p: at(e, -50, 18, 0), r: e.r, s: [11, 20, 17], c: '#e4e0d6' }, { p: at(e, -49, 29, 0), r: e.r, s: [7, 3, 21], c: '#e4e0d6' }, { p: at(e, -57, 25, 0), r: e.r, s: [4, 9, 4], c: '#a03524' }); }
    g.add(many(hullGeo, std('#fff', .55, 0, { side: THREE.DoubleSide }), list.map((e, i) => ({ p: e.p, r: e.r, s: [138, 10.5, 21], c: ['#1d2c40', '#6b2018', '#20382f'][i % 3] }))), many(BOX, skin('box'), con), many(BOX, skin('tower'), sup)); return g;
  }
  const CON = ['#8e2f24', '#24527e', '#a8752a', '#2f6a4a', '#7c7f80', '#5a2f4d', '#b5552a', '#2c6f7c'];
  // cranes at the quay: a tall gate with a long arm over the water
  function cranes(list, side) { // {x, y, z}
    const b = [], cab = [], lamp = []; for (const { x, y, z } of list) { const p = (a, h, c) => [x + a, y + h, z + c * side], H = 34, w = 8; for (const a of [-w, w]) for (const c of [0, 16]) b.push([p(a, 0, c), p(a, H, c), 1.3]); for (const h of [11, H]) { for (const c of [0, 16]) b.push([p(-w, h, c), p(w, h, c), 1.2]); for (const a of [-w, w]) b.push([p(a, h, 0), p(a, h, 16), 1.1]); } for (const a of [-w, w]) b.push([p(a, 11, 0), p(a, H, 16), .55], [p(a, H, 0), p(a, 52, 4), 1], [p(a, H, 16), p(a, 52, 4), .8]); b.push([p(-w, 52, 4), p(w, 52, 4), 1]);
      for (const a of [-2.6, 2.6]) { b.push([p(a, H + 1.4, 34), p(a, H + 1.4, -46), .9], [p(a, H + 4, 26), p(a, H + 4, -42), .5]); for (let k = -42; k < 26; k += 5) b.push([p(a, H + 1.4, k), p(a, H + 4, k + 2.5), .26], [p(a, H + 4, k + 2.5), p(a, H + 1.4, k + 5), .26]); b.push([p(a * 2.4, 52, 4), p(a, H + 4, -38), .24], [p(a * 2.4, 52, 4), p(a, H + 4, -18), .24], [p(a * 2.4, 52, 4), p(a, H + 4, 26), .24]); }
      for (let k = -40; k < 32; k += 8) b.push([p(-2.6, H + 1.4, k), p(2.6, H + 1.4, k), .3]); cab.push({ p: p(0, H - 1.6, -10), s: [3, 3, 4], c: '#dfe3e6' }, { p: p(0, H + 4, 20), s: [7, 5, 10], c: '#c9ccd0' }); for (const k of [-34, -14, 8, 26]) lamp.push({ p: p(0, H + .6, k), s: [1.6, .3, .8] }); }
    const g = new THREE.Group(), lm = new THREE.MeshBasicMaterial({ color: '#fff' }); g.add(beams(b, std('#c4511d', .6, .1)), many(BOX, std('#fff', .6), cab), many(BOX, lm, lamp, { cast: false, get: false })); g.lamp = lm; return g;
  }
  return { mesa, stone, many, beams, skin, villas, towers, sea, boats, cargo, cranes, night, CON, vn };
})();
