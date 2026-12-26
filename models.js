// Kerb Kings: car bodies, all drawn by code. Cars point along +x.
const Models = (() => {
  // b: body stations [x, half width, bottom, top]; c: cabin stations [x, half width, top]; roof: from/to x
  // eye: where the driver's head is
  const SHAPES = {
    hatch: { eye: [-.35, 1.22, -.34], r: .31, ax: [1.22, -1.22], w: .84, b: [[-1.86,.6,.34,.72],[-1.78,.78,.24,.92],[-1.1,.85,.2,.95],[0,.85,.18,.92],[1,.84,.2,.88],[1.6,.78,.24,.76],[1.86,.6,.32,.6]],
      c: [[-1.78,.6,.92],[-1.5,.68,1.4],[-.8,.7,1.5],[.1,.69,1.47],[.6,.66,1.2],[1.05,.62,.86]], roof: [-1.55,.2], lamp: .66, tail: .76 },
    roadster: { eye: [-.42, 1.14, -.34], from: .12, seats: true, r: .32, ax: [1.28, -1.22], w: .87, b: [[-1.95,.6,.32,.66],[-1.8,.8,.22,.82],[-1.1,.88,.17,.88],[0,.86,.15,.8],[1,.88,.17,.82],[1.65,.78,.2,.66],[1.96,.55,.28,.48]],
      c: [[-.2,.6,.78],[.15,.64,.98],[.3,.64,1.14],[.42,.62,1.12],[.75,.58,.8]], open: true, lamp: .57, tail: .7 },
    muscle: { eye: [-.45, 1.19, -.36], r: .37, ax: [1.45, -1.4], w: .95, b: [[-2.3,.75,.4,.78],[-2.2,.9,.28,.98],[-1.3,.97,.22,1.02],[0,.94,.2,.95],[1.2,.95,.22,1],[2.1,.9,.26,.94],[2.3,.78,.36,.78]],
      c: [[-1.75,.62,.96],[-.95,.7,1.36],[-.4,.72,1.42],[.1,.7,1.38],[.75,.66,.94]], roof: [-1.05,.15], scoop: true, stripes: true, lamp: .74, tail: .84 },
    coupe: { eye: [-.4, 1.09, -.34], r: .35, ax: [1.36, -1.32], w: .92, b: [[-2.12,.65,.36,.76],[-2,.86,.24,.92],[-1.3,.94,.18,.96],[0,.9,.16,.84],[1.2,.93,.18,.84],[1.85,.82,.2,.66],[2.15,.55,.28,.48]],
      c: [[-1.9,.5,.9],[-1.1,.64,1.2],[-.4,.68,1.31],[.1,.67,1.27],[.9,.62,.8]], roof: [-1,.1], lip: true, lamp: .6, tail: .8 },
    wedge: { eye: [-.25, 1.08, -.34], r: .36, ax: [1.42, -1.42], w: .96, b: [[-2.2,.78,.4,.9],[-2.1,.92,.26,1.02],[-1.4,.97,.18,1.02],[0,.94,.16,.86],[1.3,.95,.17,.76],[2,.84,.19,.56],[2.25,.6,.24,.42]],
      c: [[-2,.6,1],[-1,.68,1.24],[-.2,.7,1.3],[.4,.68,1.16],[1.35,.6,.74]], roof: [-.9,.05], bar: true, lamp: .5, tail: .9 },
    gt: { eye: [-.4, 1.03, -.32], r: .36, ax: [1.42, -1.38], w: 1.0, b: [[-2.2,.82,.34,.8],[-2.1,.97,.2,.92],[-1.4,1.01,.12,.96],[0,.93,.1,.8],[1.4,1.0,.1,.84],[2.05,.92,.1,.6],[2.35,.7,.1,.34]],
      c: [[-1.9,.5,.9],[-1.1,.62,1.12],[-.35,.67,1.24],[.15,.66,1.2],[.95,.6,.78]], roof: [-1,.15], wing: [1.34,1.0], stripes: true, lamp: .58, tail: .78 },
    proto: { eye: [-.25, .95, 0], r: .36, ax: [1.55, -1.5], w: 1.0, b: [[-2.4,.85,.3,.62],[-2.2,.98,.14,.8],[-1.5,1.0,.08,.84],[-.2,.84,.07,.56],[.6,.84,.07,.54],[1.55,1.0,.07,.8],[2.2,.95,.07,.52],[2.5,.8,.08,.22]],
      c: [[-2.1,.12,.84],[-1.1,.34,1.04],[-.3,.5,1.1],[.15,.5,1.04],[.95,.4,.56]], roof: [-1.2,-.05], wing: [1.12,.98], fin: true, lamp: .58, tail: .66 },
    van: { eye: [.35, 1.62, -.4], r: .33, ax: [1.4, -1.35], w: .9, b: [[-2.2,.8,.34,1],[-2.1,.9,.24,1.1],[0,.92,.22,1.1],[1.3,.9,.22,1.08],[1.9,.84,.26,.96],[2.1,.66,.34,.72]],
      c: [[-2.15,.78,1.1],[-2.02,.84,1.95],[-1,.86,2.05],[.5,.84,2],[1,.78,1.65],[1.6,.72,1.06]], roof: [-2,.6], panel: [-2.15,-.15], lamp: .78, tail: .9, num: [.72,.3] },
    classic: { eye: [-.6, 1.08, -.3], from: -.15, round: 2.6, r: .36, ax: [1.35, -1.2], w: .5, b: [[-1.95,.3,.4,.6],[-1.6,.62,.25,.86],[-.9,.78,.2,.9],[0,.74,.18,.86],[1,.7,.2,.84],[1.7,.6,.24,.74],[2.05,.34,.32,.58]],
      c: [[-.15,.4,.82],[.03,.44,1],[.13,.44,1.05],[.35,.4,.82]], open: true, track: .82, lamp: .66, tail: .66, num: [.56,.22] },
    suv: { eye: [-.2, 1.54, -.38], r: .43, ax: [1.38, -1.32], w: .93, b: [[-2.1,.78,.5,1],[-2,.92,.42,1.14],[-1,.95,.4,1.16],[0,.94,.4,1.14],[1.2,.94,.4,1.12],[1.95,.9,.44,1.04],[2.1,.78,.5,.9]],
      c: [[-2.02,.7,1.14],[-1.85,.78,1.72],[-1,.8,1.82],[.1,.78,1.78],[.45,.74,1.5],[.85,.7,1.12]], roof: [-1.85,.2], rack: 1.92, lamp: .88, tail: 1.02, num: [.8,.24] },
    rally: { eye: [-.35, 1.2, -.35], r: .35, ax: [1.32, -1.28], w: .92, b: [[-2.05,.74,.36,.86],[-1.95,.9,.24,1],[-1.2,.95,.2,1],[0,.91,.2,.94],[1.2,.95,.2,.92],[1.85,.88,.24,.8],[2.08,.7,.32,.62]],
      c: [[-1.85,.62,.98],[-1.5,.68,1.36],[-.8,.7,1.47],[0,.69,1.44],[.4,.67,1.24],[.9,.63,.88]], roof: [-1.5,.1], wing: [1.34,.9], stripes: true, lamp: .7, tail: .84 },
    hyper: { eye: [-.15, 1, -.3], r: .37, ax: [1.45, -1.42], w: .98, b: [[-2.2,.84,.34,.78],[-2.1,.98,.18,.9],[-1.4,1.02,.12,.96],[-.1,.9,.1,.74],[1.4,1,.1,.8],[2.1,.88,.11,.5],[2.35,.6,.16,.32]],
      c: [[-1.7,.3,.92],[-.9,.54,1.12],[-.1,.64,1.17],[.35,.62,1.06],[1.15,.54,.72]], roof: [-.9,0], bar: true, lip: true, lamp: .5, tail: .76, num: [.5,.2] },
    formula: { eye: [-.35, .86, 0], r: .34, ax: [1.5, -1.5], w: .2, b: [[-2.3,.2,.3,.55],[-1.6,.3,.12,.72],[-.7,.62,.08,.62],[0,.6,.08,.58],[.6,.34,.1,.56],[1.5,.22,.14,.46],[2.35,.12,.18,.3]],
      open: true, mono: true, track: .86, wing: [.98,1], tail: .5, num: [.36,.17] }
  };
  const lerpS = (st, x) => { // smooth value between stations
    let i = 0; while (i < st.length - 2 && st[i + 1][0] < x) i++;
    const a = st[i], b = st[i + 1], p = st[i - 1] || a, q = st[i + 2] || b, t = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))), h = b[0] - a[0];
    return a.map((v, k) => {
      const m0 = i ? (b[k] - p[k]) / (b[0] - p[0]) * h : b[k] - v, m1 = q !== b ? (q[k] - v) / (q[0] - a[0]) * h : b[k] - v, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * m1;
    });
  };
  function loft(st, from, to, e, ring = 28, steps = 40, grow = 0, thin = 0) {
    const pos = [], idx = [];
    for (let i = 0; i <= steps; i++) {
      const x = from + (to - from) * i / steps, [, w, y0, y1] = lerpS(st, x), lo = thin ? y1 - thin : y0, hi = y1 + grow, my = (lo + hi) / 2, hh = Math.max(.01, (hi - lo) / 2);
      for (let j = 0; j < ring; j++) { const a = j / ring * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pos.push(x, my + Math.sign(s) * Math.abs(s) ** (2 / e) * hh, Math.sign(c) * Math.abs(c) ** (2 / e) * (w + grow)); }
    }
    for (let i = 0; i < steps; i++) for (let j = 0; j < ring; j++) { const a = i * ring + j, b = i * ring + (j + 1) % ring; idx.push(a, a + ring, b, b, a + ring, b + ring); }
    for (const [row, flip] of [[0, 1], [steps, 0]]) { const m = pos.length / 3; pos.push(from + (to - from) * row / steps, pos[(row * ring + ring / 4 | 0) * 3 + 1] - .05, 0); for (let j = 0; j < ring; j++) { const a = row * ring + j, b = row * ring + (j + 1) % ring; flip ? idx.push(m, a, b) : idx.push(m, b, a); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const std = (color, rough = .5, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
  const M = { glass: std('#0c1218', .08, .5, { transparent: true, opacity: .55, depthWrite: false }), black: std('#15171a', .8), rubber: std('#1b1b1d', .95), rim: std('#b9bec4', .3, .8), white: std('#f4f1e8', .5) };
  // join all meshes of a group that share a material, so the graphics card has less to do
  function merge(group) {
    const by = new Map(); for (const m of [...group.children]) if (m.isMesh) { by.has(m.material) || by.set(m.material, []); by.get(m.material).push(m); group.remove(m); }
    for (const [mat, list] of by) {
      const P = [], N = [], U = [];
      for (const m of list) { m.updateMatrix(); const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix), n = g.attributes.position.count; P.push(g.attributes.position.array); N.push(g.attributes.normal.array); U.push(g.attributes.uv ? g.attributes.uv.array : new Float32Array(n * 2)); }
      const g = new THREE.BufferGeometry(); for (const [k, A, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) { const out = new Float32Array(A.reduce((t, a) => t + a.length, 0)); let o = 0; for (const a of A) { out.set(a, o); o += a.length; } g.setAttribute(k, new THREE.BufferAttribute(out, s)); }
      const r = new THREE.Mesh(g, mat); r.castShadow = list[0].castShadow; group.add(r);
    }
  }
  const num = {};
  function numberTex(n) {
    if (num[n]) return num[n];
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#f4f1e8'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = '#14171c'; g.font = 'bold 84px Bahnschrift, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 64, 70);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return num[n] = t;
  }

  const cols = {}, flat = c => cols[c] || (cols[c] = std(c, .55));
  const part = (geo, mat, x, y, z, to) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m; };
  function helmet(d, r = .145) { // looks along +x
    const g = new THREE.Group(); part(new THREE.SphereGeometry(r, 20, 14), flat(d.suit), 0, 0, 0, g).scale.set(1.08, 1, .95);
    const v = part(new THREE.SphereGeometry(r * .98, 18, 8, -.95 + Math.PI, 1.9, 1.15, .65), M.black, .018, 0, 0, g); v.scale.set(1.12, 1, 1);
    part(new THREE.TorusGeometry(r, .018, 6, 24), flat(d.trim), 0, 0, 0, g).scale.set(1.08, 1, 1); return g;
  }
  function person(d) { // the whole driver, standing, looking along +x
    const g = new THREE.Group(), suit = flat(d.suit), trim = flat(d.trim), skin = flat(d.skin), hair = flat(d.hair);
    for (const z of [.11, -.11]) { part(new THREE.CapsuleGeometry(.085, .62, 4, 10), suit, 0, .48, z, g); part(new THREE.BoxGeometry(.27, .1, .13), M.black, .05, .05, z, g); }
    const t = part(new THREE.CapsuleGeometry(.19, .34, 6, 14), suit, 0, 1.12, 0, g); t.scale.set(.75, 1, 1.05); part(new THREE.BoxGeometry(.3, .07, .4), trim, 0, .92, 0, g); part(new THREE.BoxGeometry(.03, .34, .07), trim, .145, 1.16, 0, g);
    const a = part(new THREE.CapsuleGeometry(.06, .46, 4, 8), suit, 0, 1.1, .27, g); a.rotation.x = -.18; part(new THREE.SphereGeometry(.065, 10, 8), trim, .01, .82, .32, g);
    const b = part(new THREE.CapsuleGeometry(.06, .2, 4, 8), suit, 0, 1.22, -.28, g); b.rotation.x = .3; const c = part(new THREE.CapsuleGeometry(.055, .2, 4, 8), suit, .11, 1.05, -.32, g); c.rotation.z = -1.3; part(new THREE.SphereGeometry(.065, 10, 8), trim, .26, 1.02, -.32, g);
    part(new THREE.CylinderGeometry(.055, .06, .12, 10), skin, 0, 1.47, 0, g); part(new THREE.SphereGeometry(.135, 20, 16), skin, .01, 1.63, 0, g).scale.set(.95, 1.12, .92);
    part(new THREE.SphereGeometry(.148, 20, 12, 0, 6.3, 0, 1.45), hair, -.02, 1.655, 0, g).rotation.z = .35; if (d.long) part(new THREE.CapsuleGeometry(.1, .16, 4, 10), hair, -.09, 1.55, 0, g).scale.set(.6, 1, 1.15);
    for (const z of [.05, -.05]) part(new THREE.SphereGeometry(.017, 8, 6), M.black, .134, 1.65, z, g); const m = part(new THREE.TorusGeometry(.035, .008, 6, 10, Math.PI), M.black, .128, 1.59, 0, g); m.rotation.set(Math.PI, Math.PI / 2, 0, 'YXZ');
    const h = helmet(d); h.position.set(.14, 1.13, -.42); g.add(h); g.traverse(o => { o.castShadow = o.isMesh; }); return g;
  }
  // the inside of the car, seen from the driver: x right, y up, camera at 0 looking along -z
  function interior(shape, color, d) {
    const S = SHAPES[shape], g = new THREE.Group(), fix = new THREE.Group(), w = S.mono ? .3 : lerpS(S.c, Math.max(S.eye[0] + .3, S.from || -9))[1], cx = -S.eye[2], paint = scratchy(std(color, .4)), dark = std('#17191d', .9), soft = std('#23262b', .95);
    g.position.set(...S.eye); g.rotation.y = -Math.PI / 2; g.add(fix);
    const bar = (a, b, t, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), q = part(new THREE.BoxGeometry(t, t, A.distanceTo(B)), m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, fix); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), B.sub(A).normalize()); };
    part(new THREE.BoxGeometry(2 * w + .1, .5, .34), dark, cx, -.57, -.86, fix); part(new THREE.CylinderGeometry(.06, .06, 2 * w + .1, 12), soft, cx, -.345, -.7, fix).rotation.z = Math.PI / 2;
    part(new THREE.BoxGeometry(2 * w + .08, .035, .02), paint, cx, -.43, -.682, fix);
    part(new THREE.BoxGeometry(.4, .2, .08), dark, 0, -.25, -.71, fix); part(new THREE.BoxGeometry(.44, .025, .16), soft, 0, -.145, -.68, fix);
    if (!S.mono) { for (const x of [cx - .09, cx + .09, cx + w - .12]) for (const k of [0, 1, 2]) part(new THREE.BoxGeometry(.13, .012, .02), M.rim, x, -.365 - k * .022, -.668 + k * .004, fix); for (const s of [1, -1]) part(new THREE.BoxGeometry(.07, .3, 1), dark, cx + s * (w + .06), -.5, -.3, fix); }
    if (!S.open) { for (const s of [1, -1]) bar([cx + s * (w + .02), -.32, -1], [cx + s * w * .92, .27, -.42], .055, soft); bar([cx - w, .27, -.45], [cx + w, .27, -.45], .06, soft); }
    else if (!S.mono) { for (const s of [1, -1]) bar([cx + s * w, -.32, -.95], [cx + s * w * .95, .1, -.72], .03, M.rim); bar([cx - w * .95, .1, -.72], [cx + w * .95, .1, -.72], .022, M.rim); }
    merge(fix); fix.children.forEach(m => { m.castShadow = true; });
    // the bonnet you see through the windscreen
    const holder = new THREE.Group(), x0 = S.eye[0] + (S.mono ? .62 : .78); holder.add(g); const hood = part(loft(S.b, x0, S.b[S.b.length - 1][0], S.round || 4.2, 28, 24).toNonIndexed(), paint, 0, 0, 0, holder); hood.castShadow = true; let nose = null; if (S.stripes) part(stripes(S, x0 + .2), M.white, 0, 0, 0, holder);
    if (S.mono) nose = part(new THREE.BoxGeometry(.45, .04, 1.7), M.black, 2.22, .15, 0, holder);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 240; const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    part(new THREE.PlaneGeometry(.32, .15), new THREE.MeshBasicMaterial({ map: tex }), 0, -.235, -.668, g);
    const tilt = new THREE.Group(), wheel = new THREE.Group(); tilt.position.set(0, -.32, -.5); tilt.rotation.x = -.3; tilt.add(wheel); g.add(tilt);
    if (S.mono || shape === 'proto') { part(new THREE.BoxGeometry(.24, .13, .03), M.black, 0, 0, 0, wheel); for (const s of [1, -1]) part(new THREE.CapsuleGeometry(.02, .12, 4, 8), M.rubber, s * .14, 0, 0, wheel); part(new THREE.BoxGeometry(.05, .02, .01), paint, 0, .04, .02, wheel); }
    else { part(new THREE.TorusGeometry(.2, .016, 10, 40), shape === 'classic' ? flat('#7a4a28') : M.rubber, 0, 0, 0, wheel); for (const r of [0, Math.PI, -Math.PI / 2]) { const s = part(new THREE.BoxGeometry(.19, .028, .012), shape === 'classic' ? M.rim : M.black, Math.cos(r) * .1, Math.sin(r) * .1, 0, wheel); s.rotation.z = r; } part(new THREE.CylinderGeometry(.045, .05, .03, 18), paint, 0, 0, .005, wheel).rotation.x = Math.PI / 2; part(new THREE.BoxGeometry(.03, .036, .036), flat('#ffc82e'), 0, .2, 0, wheel); }
    const arms = [1, -1].map(s => { const h = part(new THREE.SphereGeometry(.043, 12, 10), flat(d.trim), s * (S.mono ? .14 : .195), .02, .015, wheel); h.scale.set(.85, 1.2, 1); return { h, s, arm: part(new THREE.CylinderGeometry(.036, .055, 1, 10).rotateX(Math.PI / 2), flat(d.suit), 0, 0, 0, g) }; });
    const V = new THREE.Vector3(), Q = new THREE.Vector3();
    holder.userData = { hood, nose, cv, tex, turn(steer) {
      wheel.rotation.z = -steer * (S.mono ? 1.1 : 1.5); tilt.updateMatrix(); wheel.updateMatrix();
      for (const { h, s, arm } of arms) { V.copy(h.position).applyMatrix4(wheel.matrix).applyMatrix4(tilt.matrix); Q.set(s * .3, -.55, -.02); arm.position.copy(V).add(Q).multiplyScalar(.5); arm.scale.z = V.distanceTo(Q); const dir = V.sub(Q).normalize(); arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), dir); }
    } }; holder.userData.turn(0); return holder;
  }

  // car paint that can get scratches: the attribute dmg says how much, the pattern is drawn in the shader
  function scratchy(m) {
    m.onBeforeCompile = s => {
      s.vertexShader = 'attribute float dmg; varying float vDm; varying vec3 vOb;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDm = dmg; vOb = position;');
      s.fragmentShader = `varying float vDm; varying vec3 vOb;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
        ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        if (vDm > .01) { float a = vOb.x + vOb.z, l = n2(vec2(a * 3., vOb.y * 60. + a * 5.)) * .65 + n2(vec2(a * 9., vOb.y * 24.)) * .35, k = 1. - vDm * .62; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .2, .21), smoothstep(k, k + .07, l) * .9); }`);
    }; m.customProgramCacheKey = () => 'scratch'; return m;
  }
  // push the metal in around the place that was hit
  function dent(meshes, h) {
    const depth = h.v < 3 ? 0 : Math.min(.3, (h.v - 2) * .024), R = Math.min(1.1, .55 + h.v * .03), l = Math.hypot(h.dx, h.dz) || 1, ux = -h.dx / l, uz = -h.dz / l;
    for (const m of meshes) {
      const g = m.geometry, p = g.attributes.position, n = g.attributes.normal; if (!g.userData.o) { g.userData.o = p.array.slice(); g.setAttribute('dmg', new THREE.BufferAttribute(new Float32Array(p.count), 1)); }
      const o = g.userData.o, d = g.attributes.dmg.array, P = p.array, N = n.array; let any = false;
      for (let t = 0; t < p.count; t += 3) {
        let hit = false;
        for (let k = t; k < t + 3; k++) {
          const i = k * 3, x = o[i], y = o[i + 1], z = o[i + 2], q = Math.hypot(x - h.x, (y - .58) * .8, z - h.z) / R; if (q >= 1) continue;
          hit = true; const f = (1 - q * q) ** 1.5; d[k] = Math.min(1, d[k] + f * (h.v < 3 ? .22 : .25 + h.v * .05));
          if (!depth) continue; const w = depth * f * (.75 + .45 * Math.sin(x * 15 + y * 19) * Math.sin(z * 14 + y * 9)), nx = P[i] - x + ux * w, nz = P[i + 2] - z + uz * w, s = Math.min(1, .34 / (Math.hypot(nx, nz) || 1));
          P[i] = x + nx * s; P[i + 2] = z + nz * s; P[i + 1] += depth * f * .22 * Math.sin(x * 11 + z * 17);
        }
        if (hit && depth) { // new edges in the light
          const a = t * 3, ax = P[a + 3] - P[a], ay = P[a + 4] - P[a + 1], az = P[a + 5] - P[a + 2], bx = P[a + 6] - P[a], by = P[a + 7] - P[a + 1], bz = P[a + 8] - P[a + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const L = Math.hypot(x, y, z);
          if (L > 1e-7) for (let k = a; k < a + 9; k += 3) { N[k] = x / L; N[k + 1] = y / L; N[k + 2] = z / L; }
        }
        any = any || hit;
      }
      if (any) { p.needsUpdate = n.needsUpdate = g.attributes.dmg.needsUpdate = true; }
    }
  }
  function stripes(S, from) { // two stripes that follow the bonnet
    const x1 = S.b[S.b.length - 1][0], pos = [], idx = []; let o = 0;
    for (const z of [.2, -.2]) { for (let i = 0; i <= 14; i++) { const x = from + (x1 - .12 - from) * i / 14, y = lerpS(S.b, x)[3] + .008; pos.push(x, y, z - .1, x, y, z + .1); if (i < 14) { const k = o + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } o += 30; }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); return q;
  }
  function car(shape, color, number, ghost, driver) {
    const S = SHAPES[shape], g = new THREE.Group(), body = new THREE.Group(), cabin = new THREE.Group(); g.add(body); body.add(cabin); // cabin: everything that is hidden in the cockpit view
    const paint = ghost ? std(color) : scratchy(std(color, .28, .25)), parts = {}, piece = k => { if (!parts[k]) { parts[k] = new THREE.Group(); body.add(parts[k]); } return parts[k]; };
    const add = (geo, mat, x = 0, y = 0, z = 0, to = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !ghost; to.add(m); return m; };
    const box = (w, h, d, mat, x, y, z) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
    const x0 = S.b[0][0], x1 = S.b[S.b.length - 1][0];
    add(loft(S.b, x0, x1, S.round || 4.2), paint);
    const cab = (S.c || []).map(([x, w, y]) => [x, w, Math.min(.6, y - .06), y]);
    if (S.open) {
      if (S.c) add(loft(cab, S.from, S.c[S.c.length - 1][0], 3.4), M.glass, 0, 0, 0, cabin);
      const deck = lerpS(S.b, S.eye[0])[3]; if (S.seats) box(.8, .06, 1.1, M.black, -.35, .86, 0); else { box(.62, .05, .5, M.black, S.eye[0] + .05, deck + .005, S.eye[2]); box(.14, .3, .34, S.mono ? paint : M.black, S.eye[0] - .3, deck + .12, S.eye[2]); }
      if (S.mono) { box(.9, .2, .16, paint, -1.05, .78, 0); add(new THREE.BoxGeometry(.45, .04, 1.7), M.black, 2.22, .15, 0, piece('front')); for (const z of [.85, -.85]) add(new THREE.BoxGeometry(.5, .2, .03), paint, 2.2, .22, z, piece('front')); for (const x of S.ax) for (const u of [.12, -.12]) box(.05, .03, 1.5, M.black, x + u, .36, 0); }
      if (S.seats) for (const z of [.34, -.34]) { box(.14, .42, .42, M.black, -.62, .98, z); add(new THREE.TorusGeometry(.2, .035, 8, 16, Math.PI), M.rim, -.82, 1.02, z).rotation.y = Math.PI / 2; }
    } else {
      const cx0 = S.c[0][0], cx1 = S.c[S.c.length - 1][0], floor = S.c.map(([x, w]) => { const y = lerpS(S.b, x)[3]; return [x, w - .02, y - .1, y + .02]; });
      add(loft(floor, cx0, cx1, 4), M.black, 0, 0, 0, cabin); add(loft(cab, cx0, cx1, 3.6), M.glass, 0, 0, 0, cabin);
      add(loft(cab, S.roof[0], S.roof[1], 5, 28, 14, .015, .07), paint, 0, 0, 0, cabin);
      if (S.panel) add(loft(cab, ...S.panel, 3.6, 28, 16, .012), paint, 0, 0, 0, cabin);
      if (S.rack) { for (const z of [.6, -.6]) add(new THREE.BoxGeometry(1.7, .04, .04), M.black, -.85, S.rack, z, cabin); for (const x of [-1.5, -.85, -.2]) add(new THREE.BoxGeometry(.04, .04, 1.2), M.black, x, S.rack, 0, cabin); }
      // pillars
      for (const z of [1, -1]) for (const x of [S.roof[0] + .1, (S.roof[0] + S.roof[1]) / 2 + .15]) { const q = lerpS(cab, x); const p = add(new THREE.BoxGeometry(.07, .5, .03), paint, x, q[3] - .26, z * (q[1] + .005), cabin); p.rotation.x = z * -.06; }
    }
    if (driver) { const h = helmet(driver); h.position.set(...S.eye); for (const m of [...h.children]) { m.position.add(h.position); cabin.add(m); } const b = part(new THREE.CapsuleGeometry(.17, .16, 4, 10), flat(driver.suit), S.eye[0] - .04, S.eye[1] - .34, S.eye[2], cabin); b.scale.set(.8, 1, 1.15); }
    if (S.stripes) add(stripes(S, .95), M.white);
    if (S.scoop) box(.6, .12, .5, M.black, 1.15, 1.04, 0);
    if (S.lip) add(new THREE.BoxGeometry(.22, .05, 1.5), paint, -1.98, .97, 0, piece('wing'));
    if (!S.mono) { // bumpers and mirrors
      const low = S.b.map(([x, w, a, b]) => [x, w + .025, a - .02, a + (b - a) * .42]), r = S.round || 4.2, my = S.eye[0] + .7, q = lerpS(S.b, my);
      add(loft(low, x1 - .3, x1, r, 28, 8), M.black, .03, 0, 0, piece('front')); add(loft(low, x0, x0 + .26, r, 28, 8), M.black, -.03, 0, 0, piece('rear'));
      for (const [k, s] of [['right', 1], ['left', -1]]) { add(new THREE.BoxGeometry(.1, .13, .2), paint, my, q[3] + .1, s * (q[1] + .08), piece(k)); add(new THREE.BoxGeometry(.05, .05, .14), M.black, my + .02, q[3] + .03, s * (q[1] - .03), piece(k)); }
    }
    if (S.wing) { const W = piece('wing'), bx = (w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, W); bx(.34, .04, 1.86, M.black, x0 + .2, S.wing[0], 0); for (const z of [.93, -.93]) bx(.42, .24, .03, paint, x0 + .2, S.wing[0] - .02, z); for (const z of [.45, -.45]) bx(.12, S.wing[0] - .72, .04, M.black, x0 + .3, (S.wing[0] + .72) / 2, z); }
    if (S.fin) box(1.1, .3, .03, paint, -1.6, .96, 0);
    // lower lip, grille and lights
    box(.12, .06, S.w * 1.5, M.black, x1 - .16, S.b[S.b.length - 1][2] + .02, 0);
    const lampM = std('#fff', .2, 0, { emissive: '#fff3d0', emissiveIntensity: .9 }), tailM = std('#7a0c0c', .4, 0, { emissive: '#ff1a10', emissiveIntensity: .35 });
    if (S.bar) { box(.05, .05, 1.3, lampM, x1 - .08, S.lamp - .06, 0); box(.05, .06, 1.62, tailM, x0 + .04, S.tail, 0); }
    else if (S.mono) box(.05, .14, .12, tailM, x0 + .02, S.tail - .1, 0);
    else for (const z of [1, -1]) {
      const l = add(new THREE.SphereGeometry(.14, 14, 10), lampM, x1 - .3, S.lamp, z * S.w * .66); l.scale.set(1.2, .6, 1.15);
      box(.08, .11, .34, tailM, x0 + .05, S.tail, z * S.w * .62);
    }
    if (number) for (const z of [1, -1]) { const d = add(new THREE.CircleGeometry(S.num ? S.num[1] : .24, 24), new THREE.MeshStandardMaterial({ map: numberTex(number), roughness: .5 }), -.12, S.num ? S.num[0] : .56, z * (lerpS(S.b, -.12)[1] + .012)); if (z < 0) d.rotation.y = Math.PI; }
    // wheels
    const wheels = [], tyre = new THREE.CylinderGeometry(S.r, S.r, .25, 26), rim = new THREE.CylinderGeometry(S.r * .68, S.r * .68, .26, 20), arch = new THREE.CylinderGeometry(S.r + .07, S.r + .07, .1, 28), spoke = new THREE.BoxGeometry(S.r * 1.25, .27, .05);
    S.ax.forEach((x, i) => { for (const z of [1, -1]) {
      const w = S.track ? S.track + .1 : lerpS(S.b, x)[1]; if (!S.track) add(arch, M.black, x, S.r + .02, z * (w - .043)).rotation.x = Math.PI / 2;
      const turn = new THREE.Group(), spin = new THREE.Group(); turn.position.set(x, S.r, z * (w - .1)); turn.add(spin); g.add(turn);
      const t = add(tyre, M.rubber, 0, 0, 0, spin); t.rotation.x = Math.PI / 2; add(rim, M.black, 0, 0, 0, spin).rotation.x = Math.PI / 2;
      for (let k = 0; k < 5; k++) { const s = add(spoke, M.rim, 0, 0, 0, spin); s.rotation.set(Math.PI / 2, k * Math.PI / 5, 0, 'YXZ'); s.rotation.set(Math.PI / 2, 0, 0); s.rotation.order = 'ZXY'; s.rotation.z = k * Math.PI / 5; }
      wheels.push({ turn, spin, front: i === 0 });
    } });
    merge(body); merge(cabin); Object.values(parts).forEach(merge); wheels.forEach(w => merge(w.spin));
    if (ghost) g.traverse(o => { if (o.isMesh) o.material = Models.ghostMat; });
    const skin = [...body.children, ...cabin.children].filter(m => m.isMesh && !Object.values(cols).includes(m.material));
    g.userData = { parts, skin, body, cabin, eye: S.eye, wheels, paint, tailM, lampM, r: S.r, len: x1 };
    return g;
  }
  return { dent, merge, car, person, interior, std, SHAPES, ghostMat: new THREE.MeshBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: .28, depthWrite: false }) };
})();
