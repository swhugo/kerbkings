// Kerb Kings: car bodies, all drawn by code. Cars point along +x.
if ('enabled' in THREE.ColorManagement) THREE.ColorManagement.enabled = true; else THREE.ColorManagement.legacyMode = false; // real colours instead of pale ones
const Models = (() => {
  // b: body stations [x, half width, bottom, top]; c: cabin stations [x, half width, top]; roof: from/to x
  // eye: where the driver's head is
  const SHAPES = {
    hatch: { eye: [-.35, 1.22, -.34], r: .31, ax: [1.22, -1.22], w: .84, b: [[-1.86,.72,.3,.9],[-1.8,.8,.23,.97],[-1.1,.85,.2,.98],[0,.85,.18,.95],[.95,.85,.2,.9],[1.5,.83,.23,.81],[1.78,.74,.27,.7],[1.86,.64,.31,.64]],
      c: [[-1.84,.68,.94],[-1.7,.7,1.2],[-1.5,.71,1.46],[-.9,.72,1.54],[0,.71,1.51],[.5,.68,1.26],[1.05,.64,.88]], roof: [-1.55,.12], lamp: .66, tail: .84, hatch: true },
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
      open: true, mono: true, track: .86, wing: [.98,1], tail: .5, num: [.36,.17] },
    poster: { eye: [-.3, .97, -.32], round: 6, r: .34, ax: [1.32, -1.2], w: .97, b: [[-2.12,.9,.3,.84],[-2.04,.97,.2,.93],[-1.2,.99,.14,.94],[-.1,.95,.13,.76],[1.25,1.0,.13,.78],[1.7,.98,.14,.67],[2.1,.9,.17,.47],[2.22,.8,.2,.38]],
      c: [[-1.95,.62,.95],[-1.1,.64,1.06],[-.35,.64,1.13],[.05,.62,1.1],[1.05,.58,.74]], roof: [-1.45, 0], lamp: .5, tail: .7 },
    bull: { eye: [-.18, .97, -.32], round: 5, r: .37, ax: [1.42, -1.36], w: .98, b: [[-2.3,.86,.42,.84],[-2.2,.97,.26,.95],[-1.45,1.02,.16,.97],[-.2,.95,.13,.79],[1.4,1.04,.13,.81],[1.82,1.0,.13,.68],[2.2,.86,.15,.46],[2.42,.62,.18,.32]],
      c: [[-2.0,.45,.95],[-1.1,.58,1.07],[-.35,.64,1.14],[.05,.63,1.11],[1.32,.58,.72]], roof: [-1.0, 0], lamp: .5, tail: .75 },
    drop: { eye: [-.1, 1.0, -.3], round: 3.4, r: .37, ax: [1.4, -1.32], w: .96, b: [[-2.15,.8,.36,.82],[-2.05,.95,.2,.93],[-1.32,1.01,.13,.97],[-.1,.88,.11,.72],[1.38,1.03,.11,.91],[1.78,.98,.12,.8],[2.12,.8,.14,.56],[2.3,.56,.17,.4]],
      c: [[-1.9,.2,.94],[-1.0,.5,1.13],[-.2,.63,1.19],[.3,.61,1.1],[1.22,.54,.76]], roof: [-1.3, .02], lamp: .55, tail: .8 },
    royal: { eye: [-.2, 1.05, -.33], round: 3.3, r: .38, ax: [1.36, -1.36], w: 1, b: [[-2.2,.84,.34,.84],[-2.1,.97,.2,.97],[-1.4,1.03,.13,1.03],[-.1,.95,.11,.86],[1.32,1.06,.11,.95],[1.78,1.02,.12,.85],[2.1,.86,.15,.69],[2.27,.62,.18,.57]],
      c: [[-1.95,.34,1.0],[-1.1,.58,1.17],[-.3,.66,1.22],[.2,.65,1.17],[1.1,.6,.86]], roof: [-1.6, .08], lamp: .62, tail: .74 }
  };
  for (const k in SHAPES) Object.assign(SHAPES[k], Looks.EXTRA[k]);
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
  const gloss = (color, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .42, metalness: .12, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .5, ...extra }); // car paint with a clear, shiny coat
  const M = { glass: std('#0c1218', .08, .5, { transparent: true, opacity: .55, depthWrite: false }), black: std('#15171a', .8), rubber: std('#1b1b1d', .95), rim: std('#b9bec4', .3, .8), white: std('#f4f1e8', .5), star: std('#e6e8ea', .35, .3), chrome: std('#dfe3e6', .12, .95), dark: std('#2b2e33', .35, .7), gold: std('#c9962c', .32, .75), steel: std('#c9cdd0', .5, .35) };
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

  // ---- race paint for the Pico: one picture with both sides, the back, the front and the top ----
  const CUP = '#cf1f27', PX = 2048 / 3.8; let cupTex = null;
  function cupPaint() {
    if (cupTex) return cupTex; const RED = CUP, INK = '#121316', W = '#f6f3ec', c = document.createElement('canvas'); c.width = c.height = 2048; const g = c.getContext('2d');
    const font = (s, i = '') => { g.font = `${i} 900 ${s}px "Arial Black", Bahnschrift, Arial`; }, word = (t, x, y, s, col = W, i = 'italic', max) => { font(s, i); g.fillStyle = col; g.fillText(t, x, y, max); };
    const tag = (t, x, y, w, h, bg, col, s) => { g.fillStyle = bg; g.fillRect(x - w / 2, y - h / 2, w, h); word(t, x, y + 1, s, col, '', w - 10); };
    const plate = (x, y, w) => { const h = w * 1.18; g.fillStyle = W; g.fillRect(x - w / 2, y - h / 2, w, h); g.strokeStyle = RED; g.lineWidth = w * .035; g.strokeRect(x - w * .44, y - h * .455, w * .88, h * .91); word('90', x, y - h * .05, w * .62, '#121316', '', w * .78); word('PICO CUP', x, y + h * .36, w * .13, RED, 'italic'); };
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const s of [0, 1]) { // 0: left side, the nose points left; 1: right side
      g.save(); g.beginPath(); g.rect(0, s * 512, 2048, 512); g.clip(); g.translate(0, s * 512); const X = x => s ? (x + 1.9) * PX : (1.9 - x) * PX, Y = y => (1.1 - y) * PX, line = (...p) => { g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); };
      g.fillStyle = RED; g.fillRect(0, 0, 2048, 512); g.fillStyle = INK; line([1.95, 1.2], [-.52, 1.2], [-.86, .1], [1.95, .1]); g.fill();
      g.fillStyle = RED; for (const a of [.18, -.2]) { line([a, 1.2], [a - .17, 1.2], [a - .51, .1], [a - .34, .1]); g.fill(); } // the slanted stripes
      g.strokeStyle = '#00000088'; g.lineWidth = 4; line([.78, .98], [.74, .3], [-.42, .3], [-.5, .98]); g.stroke(); g.fillStyle = '#d9dcde'; g.fillRect(X(-.3) - 32, Y(.85), 64, 9); // door and handle
      plate(X(.6), Y(.65), 146); word('KERB KINGS', X(-.18), Y(.68), 96, W, 'italic', 520);
      tag('ZOOM', X(-1.5), Y(.86), 96, 34, W, INK, 26); g.fillStyle = '#e8a01c'; g.fillRect(X(-1.5) - 48, Y(.86) + 17, 96, 62); g.fillStyle = W; g.beginPath(); g.arc(X(-1.5), Y(.86) + 56, 15, 0, 7); g.lineTo(X(-1.5), Y(.86) + 23); g.fill();
      tag('NITRO+', X(-.44), Y(.51), 130, 34, INK, W, 27); tag('BANANA TYRES', X(-.47), Y(.425), 150, 32, W, RED, 20); tag('MOONBOLT', X(.62), Y(.425), 130, 36, '#2b4fa3', W, 22);
      ['DRIFTWOOD', 'MIRA', 'V-MAX', 'LAPTIME', 'TURBO TEA'].forEach((t, i) => word(t, X(.62 - i * .31), Y(.335), 24, W, 'italic', 150)); g.restore();
    }
    g.save(); g.translate(0, 1024); const Y = y => (1.1 - y) * PX; g.fillStyle = RED; g.fillRect(0, 0, 2048, 512); // the back
    word('KERB KINGS', 512, Y(.7), 62, W, 'italic', 330); word('PICO', 250, Y(.6), 28); word('TURBO', 770, Y(.6), 28); plate(812, Y(.44), 84); tag('BANANA', 300, Y(.5), 110, 32, W, RED, 22); g.fillStyle = '#8e1219'; g.fillRect(420, Y(.52), 184, 66);
    g.fillStyle = INK; g.fillRect(1024, 0, 1024, 512); g.fillStyle = RED; g.fillRect(1024, Y(.36), 1024, 200); word('PICO CUP', 1536, Y(.51), 36); g.restore(); // the front
    g.save(); g.translate(0, 1536); g.scale(.5, .5); const T = x => (1.9 - x) * PX; g.fillStyle = RED; g.fillRect(0, 0, 2048, 1024); g.fillStyle = INK; g.fillRect(0, 0, T(-.55), 1024); g.fillStyle = RED; for (const a of [.13, -.25]) g.fillRect(T(a), 0, .17 * PX, 1024); // the top, the nose points left
    g.translate(T(1.32), 512); g.rotate(Math.PI / 2); word('KERB KINGS', 0, 0, 100, W, 'italic', 560); g.restore();
    cupTex = new THREE.CanvasTexture(c); cupTex.encoding = THREE.sRGBEncoding; cupTex.anisotropy = 8; return cupTex;
  }
  function wrapCup(geo, L = 1.9, top = 1.1) { // lay the picture around the car, each piece takes the side it faces
    const PX = 1024 / L, h = L / 2, g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let t = 0; t < p.count; t += 6) { // two triangles make one flat piece, so the edges stay straight
      const end = Math.min(t + 6, p.count); let nx = 0, ny = 0, nz = 0; for (let k = t; k < end; k++) { nx += n.getX(k); ny += n.getY(k); nz += n.getZ(k); } const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
      for (let k = t; k < end; k++) {
        const x = Math.max(.01 - L, Math.min(L - .01, p.getX(k))), y = Math.max(top - h + .01, Math.min(top - .01, p.getY(k))), z = p.getZ(k), v = (top - y) * PX; let a, b;
        if (az >= ax && az > ay * .62) { a = (nz > 0 ? x + L : L - x) * PX; b = v + (nz > 0 ? 512 : 0); }
        else if (ax > ay) { a = nx < 0 ? (z + h) * PX : 1024 + (h - z) * PX; b = 1024 + v; }
        else { a = (L - x) * PX / 2; b = 1536 + (h - z) * PX / 2; }
        uv[k * 2] = a / 2048; uv[k * 2 + 1] = 1 - b / 2048;
      }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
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
    const S = SHAPES[shape], g = new THREE.Group(), fix = new THREE.Group(), w = S.mono ? .3 : lerpS(S.c, Math.max(S.eye[0] + .3, S.from || -9))[1], cx = -S.eye[2], cup = S.hatch && color === CUP;
    g.position.set(...S.eye); g.rotation.y = -Math.PI / 2; g.add(fix);
    const cock = Cockpit.build({ shape, S, color, d, w, cx, g, fix, merge, part }); // dashboard, wheel, doors and hands: see cockpit.js
    // the bonnet you see through the windscreen
    const holder = new THREE.Group(), x0 = S.eye[0] + (S.mono ? .62 : .78); holder.add(g); const bonnet = loft(S.b, x0, S.b[S.b.length - 1][0], S.round || 4.2, 28, 24).toNonIndexed(), look = cup ? null : Looks.art(shape, S, color, 1), hood = part(cup ? wrapCup(bonnet) : wrapCup(bonnet, look.L, look.top), scratchy(std('#fff', .4, 0, { map: cup ? cupPaint() : look.tex })), 0, 0, 0, holder); hood.castShadow = true; part(loft(S.b, x0 - .015, x0 - .004, S.round || 4.2, 28, 2), Cockpit.shelf(shape), 0, 0, 0, holder); let nose = null; if (S.stripes) part(stripes(S, x0 + .2), M.white, 0, 0, 0, holder);
    if (S.mono) nose = part(new THREE.BoxGeometry(.45, .04, 1.7), M.black, 2.22, .15, 0, holder);
    holder.userData = { hood, nose, ...cock }; holder.userData.turn(0); return holder;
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
  const tyreGeo = r => new THREE.LatheGeometry([[r * .66, -.112], [r * .9, -.126], [r * .975, -.115], [r, -.088], [r, .088], [r * .975, .115], [r * .9, .126], [r * .66, .112]].map(([a, b]) => new THREE.Vector2(a, b)), 30);
  function car(shape, color, number, ghost, driver) {
    const S = SHAPES[shape], g = new THREE.Group(), body = new THREE.Group(), cabin = new THREE.Group(); g.add(body); body.add(cabin); // cabin: everything that is hidden in the cockpit view
    const paint = ghost ? std(color) : scratchy(gloss(color)), parts = {}, piece = k => { if (!parts[k]) { parts[k] = new THREE.Group(); body.add(parts[k]); } return parts[k]; };
    const add = (geo, mat, x = 0, y = 0, z = 0, to = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !ghost; to.add(m); return m; };
    const box = (w, h, d, mat, x, y, z) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
    const x0 = S.b[0][0], x1 = S.b[S.b.length - 1][0];
    const cup = S.hatch && color === CUP && !ghost, look = ghost || cup ? null : Looks.art(shape, S, color, number || 1), art = ghost ? paint : scratchy(gloss('#fff', { map: cup ? cupPaint() : look.tex })), skinOf = geo => ghost ? geo : cup ? wrapCup(geo) : wrapCup(geo, look.L, look.top);
    // where the surface of the body is, so lamps sit exactly on it
    const rnd = S.round || 4.2, inside = (x, y, z) => { const [, w, a, b] = lerpS(S.b, x); return Math.abs(z / w) ** rnd + Math.abs((y - (a + b) / 2) / ((b - a) / 2)) ** rnd < 1; };
    const surf = (dir, y, z) => { let x = dir > 0 ? S.b[S.b.length - 1][0] : S.b[0][0]; for (let i = 0; i < 90 && !inside(x, y, z); i++) x -= dir * .012; return x; };
    const lens = (dir, [y, z, w, h, round], m) => { for (const s of [1, -1]) { const x = surf(dir, y, z), x2 = surf(dir, y, z + .06), r = Math.max(-1.1, Math.min(1.1, Math.atan2(x - x2, .06))) * s, geo = round ? new THREE.SphereGeometry(.5, 18, 12) : new THREE.CapsuleGeometry(.36, .55, 6, 14).rotateX(Math.PI / 2).scale(1, 1.3, .8); const a = add(geo, M.black, x, y, s * z), b = add(geo, m, x + dir * .012, y, s * z); a.scale.set(.09, h * 1.22, w * 1.12); b.scale.set(.09, h, w * .96); a.rotation.y = b.rotation.y = dir * r; } };
    add(skinOf(loft(S.b, x0, x1, S.round || 4.2)), art);
    const cab = (S.c || []).map(([x, w, y]) => [x, w, Math.min(.6, y - .06), y]);
    if (S.open) {
      if (S.c) add(loft(cab, S.from, S.c[S.c.length - 1][0], 3.4), M.glass, 0, 0, 0, cabin);
      const deck = lerpS(S.b, S.eye[0])[3]; if (S.seats) box(.8, .06, 1.1, M.black, -.35, .86, 0); else { box(.62, .05, .5, M.black, S.eye[0] + .05, deck + .005, S.eye[2]); box(.14, .3, .34, S.mono ? paint : M.black, S.eye[0] - .3, deck + .12, S.eye[2]); }
      if (S.mono) { box(.9, .2, .16, paint, -1.05, .78, 0); add(new THREE.BoxGeometry(.45, .04, 1.7), M.black, 2.22, .15, 0, piece('front')); for (const z of [.85, -.85]) add(new THREE.BoxGeometry(.5, .2, .03), paint, 2.2, .22, z, piece('front')); for (const x of S.ax) for (const u of [.12, -.12]) box(.05, .03, 1.5, M.black, x + u, .36, 0); }
      if (S.seats) for (const z of [.34, -.34]) { box(.14, .42, .42, M.black, -.62, .98, z); add(new THREE.TorusGeometry(.2, .035, 8, 16, Math.PI), M.rim, -.82, 1.02, z).rotation.y = Math.PI / 2; }
    } else {
      const cx0 = S.c[0][0], cx1 = S.c[S.c.length - 1][0], floor = S.c.map(([x, w]) => { const y = lerpS(S.b, x)[3]; return [x, w - .02, y - .1, y + .02]; });
      add(loft(floor, cx0, cx1, 4), M.black, 0, 0, 0, cabin); add(loft(cab, cx0, cx1, 3.6), M.glass, 0, 0, 0, cabin);
      add(loft(cab, S.roof[0], S.roof[1], 5, 28, 14, .015, .07), S.roofCol === 'black' && !ghost ? M.dark : paint, 0, 0, 0, cabin);
      if (S.panel) add(loft(cab, ...S.panel, 3.6, 28, 16, .012), paint, 0, 0, 0, cabin);
      if (S.rack) { for (const z of [.6, -.6]) add(new THREE.BoxGeometry(1.7, .04, .04), M.black, -.85, S.rack, z, cabin); for (const x of [-1.5, -.85, -.2]) add(new THREE.BoxGeometry(.04, .04, 1.2), M.black, x, S.rack, 0, cabin); }
      // pillars
      const post = S.roofCol === 'black' && !ghost ? M.dark : paint, tube = (from, to, s, r) => { const pts = []; for (let i = 0; i <= 8; i++) { const x = from + (to - from) * i / 8, [, w, a, b] = lerpS(cab, x), y = (a + b) / 2 + .84 * (b - a) / 2; pts.push(new THREE.Vector3(x, y + .004, s * (w * .84 + .008))); } add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, r, 7), post, 0, 0, 0, cabin); };
      for (const z of [1, -1]) {
        tube(S.roof[1] - .12, cx1 - .02, z, .032); if (!S.panel && !S.hatch) tube(S.roof[0] + .12, cx0 + .02, z, .05);
        const mid = (S.roof[0] + S.roof[1]) / 2 + .1; if (!S.panel) { const q = lerpS(cab, mid), p = add(new THREE.BoxGeometry(.075, q[3] - lerpS(S.b, mid)[3], .03), M.black, mid, (q[3] + lerpS(S.b, mid)[3]) / 2 - .02, z * (q[1] * .985), cabin); p.rotation.x = z * -.05; }
      }
    }
    if (driver) { const h = helmet(driver); h.position.set(...S.eye); for (const m of [...h.children]) { m.position.add(h.position); cabin.add(m); } const b = part(new THREE.CapsuleGeometry(.17, .16, 4, 10), flat(driver.suit), S.eye[0] - .04, S.eye[1] - .34, S.eye[2], cabin); b.scale.set(.8, 1, 1.15); }
    if (S.stripes) add(stripes(S, .95), M.white);
    if (S.scoop) box(.6, .12, .5, M.black, 1.15, 1.04, 0);
    if (S.lip) add(new THREE.BoxGeometry(.24, .035, 1.4), paint, x0 + .16, lerpS(S.b, x0 + .16)[3] + .05, 0, piece('wing'));
    if (!S.mono) { // bumpers and mirrors
      const low = S.b.map(([x, w, a, b]) => [x, w + .025, a - .02, a + (b - a) * .42]), r = S.round || 4.2, my = S.eye[0] + .7, q = lerpS(S.b, my);
      const bump = S.hatch || S.bump === 'art' ? art : S.bump === 'chrome' ? M.chrome : M.black; if (S.bump === 'none') { piece('front'); piece('rear'); } else { add(skinOf(loft(low, x1 - .3, x1, r, 28, 8)), bump, .03, 0, 0, piece('front')); add(skinOf(loft(low, x0, x0 + .26, r, 28, 8)), bump, -.03, 0, 0, piece('rear')); }
      for (const [k, s] of [['right', 1], ['left', -1]]) { add(new THREE.SphereGeometry(.5, 14, 10).scale(.16, .15, .24), paint, my, q[3] + .1, s * (q[1] + .08), piece(k)); add(new THREE.BoxGeometry(.05, .05, .14), M.black, my + .02, q[3] + .03, s * (q[1] - .03), piece(k)); }
    }
    if (S.wing) { const W = piece('wing'), bx = (w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, W); bx(.34, .04, 1.86, M.black, x0 + .2, S.wing[0], 0); for (const z of [.93, -.93]) bx(.42, .24, .03, paint, x0 + .2, S.wing[0] - .02, z); for (const z of [.45, -.45]) bx(.12, S.wing[0] - .72, .04, M.black, x0 + .3, (S.wing[0] + .72) / 2, z); }
    if (S.hatch) { // the little race hatchback: roof spoiler, cage, wiper, aerial, exhausts
      const W = piece('wing'), blade = add(new THREE.CapsuleGeometry(.05, 1.3, 4, 12), paint, -1.74, 1.585, 0, W); blade.rotation.set(Math.PI / 2, 0, 0); blade.scale.set(2.5, 1, .5); for (const z of [.62, .22, -.22, -.62]) { const p = add(new THREE.BoxGeometry(.2, .1, .05), paint, -1.62, 1.53, z, W); p.rotation.z = -.2; }
      const rod = (a, b, r, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), q = add(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), m, 0, 0, 0, cabin); q.position.copy(A).add(B).multiplyScalar(.5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); };
      for (const z of [.56, -.56]) { rod([-.78, .9, z], [-.78, 1.44, z], .022, paint); rod([-.78, 1.42, z], [-1.5, .95, z], .022, paint); } rod([-.78, 1.44, -.56], [-.78, 1.44, .56], .022, paint); rod([-.78, .92, -.56], [-.78, 1.42, .56], .022, paint);
      for (const z of [1, -1]) for (const [a, b] of [[-1.82, -1.5]]) { const p = lerpS(cab, a), q = lerpS(cab, b); rod([a, p[3], z * (p[1] - .02)], [b, q[3], z * (q[1] - .04)], .05, paint); }
      rod([-1.85, 1.0, .05], [-1.68, 1.28, -.2], .011, M.black); rod([-1.3, 1.53, .3], [-1.42, 1.78, .3], .007, M.black);
      for (const z of [.44, .56]) { const e = add(new THREE.CylinderGeometry(.045, .045, .2, 14), M.rim, x0 - .02, .235, z, piece('rear')); e.rotation.z = Math.PI / 2; const o = add(new THREE.CylinderGeometry(.034, .034, .204, 12), M.black, x0 - .021, .235, z, piece('rear')); o.rotation.z = Math.PI / 2; }
      for (const z of [.36, -.36]) add(new THREE.BoxGeometry(.02, .09, .26), M.black, x0 - .05, .4, z, piece('rear'));
    }
    if (S.fin) box(1.1, .3, .03, paint, -1.6, .96, 0);
    // lower lip, grille and lights
    box(.12, .06, S.w * 1.5, M.black, x1 - .16, S.b[S.b.length - 1][2] + .02, 0);
    const lampM = std('#fff', .2, 0, { emissive: '#fff3d0', emissiveIntensity: .9 }), tailM = std('#7a0c0c', .4, 0, { emissive: '#ff1a10', emissiveIntensity: .35 });
    if (S.bar) { box(.05, .05, 1.3, lampM, x1 - .08, S.lamp - .06, 0); box(.05, .06, 1.62, tailM, x0 + .04, S.tail, 0); }
    else if (S.mono) box(.05, .14, .12, tailM, x0 + .02, S.tail - .1, 0);
    else if (S.hatch) for (const z of [1, -1]) {
      const l = add(new THREE.SphereGeometry(.14, 14, 10), lampM, x1 - .03, S.lamp - .09, z * S.w * .56); l.scale.set(.45, .55, 1.15);
      box(.09, .13, .26, tailM, x0 + .035, S.tail - .03, z * .57); box(.092, .045, .26, flat('#d9822b'), x0 + .035, S.tail - .12, z * .57);
    } else { for (const l of S.lamps || []) lens(1, l, lampM); for (const l of S.tails || []) lens(-1, l, tailM); }
    // special parts
    const pole = (a, b, r, m, to = body) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), q = add(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), m, 0, 0, 0, to); q.position.copy(A).add(B).multiplyScalar(.5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return q; };
    if (S.pipes) for (const z of S.pipes[1]) for (const d of [.055, -.055]) { pole([x0 - .07, S.pipes[0], z + d], [x0 + .16, S.pipes[0], z + d], .045, M.rim, piece('rear')); pole([x0 - .073, S.pipes[0], z + d], [x0 - .05, S.pipes[0], z + d], .034, M.black, piece('rear')); }
    if (S.scoop2) { const s = add(new THREE.SphereGeometry(.5, 16, 10), paint, 1.12, lerpS(S.b, 1.12)[3] + .01, 0); s.scale.set(.6, .2, .62); box(.03, .055, .46, M.black, 1.4, lerpS(S.b, 1.35)[3] + .035, 0); add(new THREE.BoxGeometry(.3, .07, .34), paint, -.35, S.c[2][2] + .035, 0, cabin); }
    if (S.pod) for (const z of [.36, .13, -.13, -.36]) { const x = x1 - .12, y = lerpS(S.b, x1 - .1)[3] + .07, a = add(new THREE.CylinderGeometry(.095, .08, .09, 18), M.black, x, y, z, piece('front')); a.rotation.z = -Math.PI / 2; const b = add(new THREE.CylinderGeometry(.078, .078, .1, 18), lampM, x + .006, y, z, piece('front')); b.rotation.z = -Math.PI / 2; }
    if (S.flaps) for (const x of S.ax) for (const z of [1, -1]) box(.02, .26, .24, flat('#c4202c'), x - S.r - .09, .24, z * .8);
    if (S.spare) { const s = add(tyreGeo(S.r * .92), M.rubber, x0 - .12, 1.02, .12, piece('rear')); s.rotation.z = Math.PI / 2; const h = add(new THREE.CylinderGeometry(S.r * .6, S.r * .6, .2, 20), M.steel, x0 - .14, 1.02, .12, piece('rear')); h.rotation.z = Math.PI / 2; }
    if (S.bar4) { const F = piece('front'), X = x1 + .1; for (const z of [.36, -.36]) { pole([X, .5, z], [X, 1.02, z], .03, M.black, F); pole([X, .56, z], [x1 - .15, .56, z], .03, M.black, F); } for (const y of [.62, 1.02]) pole([X, y, -.62], [X, y, .62], .03, M.black, F); for (const z of [.2, -.2]) { const a = pole([X, .9, z], [X + .07, .9, z], .085, M.black, F), b = pole([X + .01, .9, z], [X + .078, .9, z], .068, lampM, F); } for (const z of [.5, .17, -.17, -.5]) { pole([.02, S.rack + .08, z], [.1, S.rack + .08, z], .085, M.black, cabin); pole([.03, S.rack + .08, z], [.108, S.rack + .08, z], .068, lampM, cabin); } }
    if (S.wing2) { const W = piece('wing'); const w = add(new THREE.BoxGeometry(.36, .03, 1.7), M.dark, x0 + .2, 1.12, 0, W); w.rotation.z = .1; for (const z of [.4, -.4]) add(new THREE.BoxGeometry(.2, .3, .03), M.dark, x0 + .3, .97, z, W); add(new THREE.BoxGeometry(1.2, .26, .025), M.dark, -1.35, 1.02, 0, cabin); }
    if ((S.wing || S.wing2 || S.aero) && !S.mono && shape !== 'rally') { { box(.34, .025, S.aero || shape === 'drop' ? 1.5 : 2 * S.b[S.b.length - 2][1], M.black, x1 - (S.aero || shape === 'drop' ? .22 : .16), .1, 0); for (const z of [1, -1]) box(1.9, .05, .12, M.black, 0, .12, z * (lerpS(S.b, 0)[1] - .02)); for (const z of [.6, .3, 0, -.3, -.6]) box(.34, .16, .02, M.black, x0 + .06, .2, z); } }
    if (S.panel && !ghost) { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const q = c.getContext('2d'); q.textAlign = 'center'; q.fillStyle = '#8a4b20'; q.font = 'italic 900 118px "Arial Black", Arial'; q.fillText('Semmel', 256, 120, 480); q.font = '700 44px Arial'; q.fillText('warm since 5 o\u2019clock', 256, 180, 440); q.fillStyle = '#d9822b'; q.fillRect(70, 206, 372, 12); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const mt = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -4 }); for (const z of [1, -1]) { const d = add(new THREE.PlaneGeometry(1.5, .75), mt, -1.12, 1.62, z * .895, cabin); d.castShadow = false; if (z < 0) d.rotation.y = Math.PI; } }
    if (S.side) { for (const s of [1]) { pole([1.0, .5, s * .78], [-1.7, .46, s * .74], .05, M.chrome); for (const x of [.95, .75, .55, .35]) pole([x, .62, .6], [x - .12, .5, .77], .03, M.chrome); } for (const x of S.ax) for (const d of [.13, -.13]) pole([x + d, .4, -.8], [x + d, .4, .8], .02, M.chrome); const m = add(new THREE.TorusGeometry(.17, .022, 8, 28), M.chrome, x1 + .0, .46, 0); m.rotation.y = Math.PI / 2; }
    if (S.mono) { // halo, air box, side pods, wings and suspension of the formula car
      const halo = add(new THREE.TorusGeometry(.33, .028, 8, 24, Math.PI), M.dark, -.3, .93, 0, cabin); halo.rotation.set(-Math.PI / 2, 0, -Math.PI / 2, 'XYZ'); halo.scale.set(.9, 1.35, 1); pole([.14, .93, 0], [.36, .56, 0], .025, M.dark, cabin); for (const z of [.3, -.3]) pole([-.3, .93, z], [-.72, .74, z], .028, M.dark, cabin);
      const air = add(new THREE.SphereGeometry(.5, 16, 12), paint, -1.15, .8, 0); air.scale.set(1.5, .56, .34); const hole = add(new THREE.CylinderGeometry(.1, .1, .05, 16), M.black, -.5, .99, 0); hole.rotation.z = Math.PI / 2; box(.7, .3, .02, paint, -1.75, .84, 0);
      for (const s of [1, -1]) { const pod = add(new THREE.SphereGeometry(.5, 18, 12), M.dark, -.55, .33, s * .5); pod.scale.set(1.9, .44, .52); box(.05, .2, .3, M.black, .33, .36, s * .5);
        for (const x of S.ax) { pole([x + .22, .42, s * .15], [x, .44, s * .8], .017, M.dark); pole([x - .22, .42, s * .15], [x, .44, s * .8], .017, M.dark); pole([x + .18, .2, s * .15], [x, .22, s * .8], .017, M.dark); } }
      box(3, .03, 1.35, M.black, -.45, .07, 0); const F = piece('front'); for (const [x, y, d] of [[2.05, .21, .16], [1.94, .27, .14]]) for (const s of [1, -1]) { const w = add(new THREE.BoxGeometry(d, .018, .64), paint, x, y, s * .5, F); w.rotation.z = -.22; } const W = piece('wing'); const u = add(new THREE.BoxGeometry(.2, .03, 1.5), paint, x0 + .02, S.wing[0] + .1, 0, W); u.rotation.z = -.35;
    }
    // the supercars. sz: how far out the side of the car is at that place
    const sz = (x, y) => { const q = lerpS(S.b, x); if (y < q[3] - .02) { let z = q[1]; for (let i = 0; i < 90 && !inside(x, y, z); i++) z -= .01; return z; } const [, w, a, b] = lerpS(cab, x); return w * Math.max(.05, 1 - Math.min(1, Math.abs((y - (a + b) / 2) / ((b - a) / 2))) ** 3.6) ** (1 / 3.6); };
    const strip = (pts, r, m, to = body) => { for (const s of [1, -1]) add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, s * (z === undefined ? sz(x, y) + .014 : z)))), pts.length * 6, r, 6), m, 0, 0, 0, to); };
    const nose = (y, z) => surf(1, y, z) + .012, back = (y, z) => surf(-1, y, z) - .012;
    const zig = (dir, pts, r, m) => { for (const s of [1, -1]) for (let i = 1; i < pts.length; i++) { const e = ([y, z]) => [dir > 0 ? nose(y, z) : back(y, z), y, s * z]; pole(e(pts[i - 1]), e(pts[i]), r, m); } };
    if (shape === 'poster') { // square wing, lamps behind glass, three pipes in the middle
      const W = piece('wing'); for (const s of [1, -1]) { const e = new THREE.Shape(); e.moveTo(-.02, .9); e.lineTo(.62, .92); e.lineTo(.3, 1.24); e.lineTo(-.06, 1.24); e.closePath(); add(new THREE.ExtrudeGeometry(e, { depth: .05, bevelEnabled: false }), paint, x0, 0, s * .93 - .025, W); }
      const q = add(new THREE.BoxGeometry(.36, .045, 1.9), paint, x0 + .13, 1.24, 0, W); q.rotation.z = .04;
      for (const s of [1, -1]) { const X = 1.86, y = lerpS(S.b, X)[3], a = add(new THREE.BoxGeometry(.4, .03, .36), M.dark, X, y - .008, s * .6); a.rotation.z = -.36; const b = add(new THREE.BoxGeometry(.13, .03, .28), lampM, X + .06, y - .022, s * .6); b.rotation.z = -.36; }
      for (const z of [-.12, 0, .12]) { pole([x0 - .08, .26, z], [x0 + .14, .26, z], .05, M.rim, piece('rear')); pole([x0 - .083, .26, z], [x0 - .05, .26, z], .038, M.black, piece('rear')); }
    }
    if (shape === 'bull') { // Y lamps, slats over the engine, one six-sided pipe
      zig(1, [[.44, .5], [.4, .7], [.47, .84]], .014, lampM); zig(1, [[.4, .7], [.33, .74]], .014, lampM); zig(-1, [[.77, .48], [.72, .64], [.78, .84]], .02, tailM); zig(-1, [[.72, .64], [.64, .68]], .02, tailM);
      for (let i = 0; i < 5; i++) { const x = -1.12 - i * .17, b = add(new THREE.BoxGeometry(.13, .02, .78 - i * .07), i % 2 ? M.dark : paint, x, lerpS(S.c, x)[2] + .012, 0, cabin); b.rotation.z = .12; }
      for (const s of [1, -1]) { const f = add(new THREE.BoxGeometry(.5, .12, .03), paint, -1.08, .98, s * .74); f.rotation.z = .1; } add(new THREE.BoxGeometry(.24, .03, 1.5), M.dark, x0 + .18, 1.0, 0, piece('wing'));
      const e = add(new THREE.CylinderGeometry(.12, .12, .2, 6), M.rim, x0 - .02, .34, 0, piece('rear')); e.rotation.z = Math.PI / 2; e.scale.z = 1.6; const h = add(new THREE.CylinderGeometry(.09, .09, .204, 6), M.black, x0 - .025, .34, 0, piece('rear')); h.rotation.z = Math.PI / 2; h.scale.z = 1.6;
    }
    if (shape === 'drop') { zig(-1, [[.5, .87], [.72, .84], [.81, .7], [.8, .4]], .016, tailM); zig(1, [[.53, .52], [.5, .68], [.58, .8]], .011, lampM); const a = add(new THREE.SphereGeometry(.5, 16, 10), M.dark, -.62, 1.17, 0, cabin); a.scale.set(.9, .16, .34); box(.03, .06, .2, M.black, -.2, 1.21, 0); }
    if (shape === 'royal') { // horseshoe grille, silver curve, four small lamps on each side and one long red lamp
      strip([[.55, 1.02], [.15, 1.13], [-.35, 1.15], [-.8, 1.07], [-1.03, .9], [-1.08, .72], [-.99, .5], [-.7, .32], [-.2, .24], [.5, .21], [.92, .2]], .026, M.chrome);
      const X = x1 + .015, shoe = r => { const e = new THREE.Shape(); e.moveTo(-.13 - r, .17); e.lineTo(-.19 - r, .4); e.absarc(0, .4, .19 + r, Math.PI, 0, true); e.lineTo(.13 + r, .17); e.closePath(); return new THREE.ExtrudeGeometry(e, { depth: .06, bevelEnabled: false }); }, F = piece('front');
      for (const [r, m, o] of [[.035, M.chrome, 0], [0, M.black, .012]]) add(shoe(r), m, X - .04 + o, 0, 0, F).rotation.y = Math.PI / 2;
      for (let i = -2; i < 3; i++) box(.012, .3, .008, M.rim, X + .036, .36, i * .06); box(.014, .045, .11, flat('#c4202c'), X + .038, .51, 0);
      for (const s of [1, -1]) { zig(1, [[.665, .48], [.69, .84]], .045, M.black); for (let k = 0; k < 4; k++) { const z = .52 + k * .095, y = .668 + k * .006; box(.05, .042, .06, lampM, nose(y, z) + .028, y, s * z); } }
      zig(-1, [[.75, 0], [.75, .4], [.75, .7], [.75, .86]], .022, tailM); add(new THREE.BoxGeometry(.26, .03, 1.5), M.dark, x0 + .2, 1.03, 0, piece('wing'));
      for (const z of [.13, -.13]) { const e = add(new THREE.BoxGeometry(.18, .1, .22), M.rim, x0 - .03, .3, z, piece('rear')); add(new THREE.BoxGeometry(.184, .07, .18), M.black, x0 - .033, .3, z, piece('rear')); }
    }
    if (number && ghost) for (const z of [1, -1]) { const d = add(new THREE.CircleGeometry(S.num ? S.num[1] : .24, 24), new THREE.MeshStandardMaterial({ map: numberTex(number), roughness: .5 }), -.12, S.num ? S.num[0] : .56, z * (lerpS(S.b, -.12)[1] + .012)); if (z < 0) d.rotation.y = Math.PI; }
    // wheels
    const wheels = [], tyre = tyreGeo(S.r), R = S.r * .67, rimM = M[{ chrome: 'chrome', dark: 'dark', gold: 'gold' }[S.rimCol] || (S.rim === 'steel' ? 'steel' : 'star')], lip = .075;
    S.ax.forEach((x, i) => { for (const z of [1, -1]) {
      const w = S.track ? S.track + .1 : lerpS(S.b, x)[1]; if (!S.track) { add(new THREE.CylinderGeometry(S.r + .045, S.r + .045, .1, 28), M.black, x, S.r + .02, z * (w - .043)).rotation.x = Math.PI / 2; add(new THREE.TorusGeometry(S.r + .055, .03, 7, 26, Math.PI), S.cladding ? M.black : S.hatch && !cup ? paint : S.hatch ? (i ? paint : M.black) : shape === 'royal' && i && !ghost ? M.dark : paint, x, S.r + .01, z * (w + .002)); }
      const turn = new THREE.Group(), spin = new THREE.Group(); turn.position.set(x, S.r, z * (w - .1)); turn.add(spin); g.add(turn);
      add(tyre, M.rubber, 0, 0, 0, spin).rotation.x = Math.PI / 2; add(new THREE.CylinderGeometry(R, R, .2, 24), M.black, 0, 0, 0, spin).rotation.x = Math.PI / 2;
      for (const e of [.122, -.122]) add(new THREE.TorusGeometry(R, .018, 7, 28), rimM, 0, 0, e, spin); add(new THREE.CylinderGeometry(.055, .055, .27, 14), rimM, 0, 0, 0, spin).rotation.x = Math.PI / 2;
      if (S.ring) for (const e of [.128, -.128]) add(new THREE.TorusGeometry(S.r * .84, .012, 5, 28), flat(S.ring), 0, 0, e, spin);
      const arm = (a, len, wide, deep) => { const s = add(new THREE.BoxGeometry(len, wide, deep), rimM, Math.cos(a) * len / 2, Math.sin(a) * len / 2, 0, spin); s.rotation.z = a; }, TAU = Math.PI * 2;
      if (S.rim === 'steel') { add(new THREE.CylinderGeometry(R * .97, R * .97, .235, 24), rimM, 0, 0, 0, spin).rotation.x = Math.PI / 2; for (let k = 0; k < 8; k++) add(new THREE.CylinderGeometry(R * .13, R * .13, .245, 10), M.black, Math.cos(k * TAU / 8) * R * .68, Math.sin(k * TAU / 8) * R * .68, 0, spin).rotation.x = Math.PI / 2; add(new THREE.CylinderGeometry(R * .3, R * .3, .255, 14), M.black, 0, 0, 0, spin).rotation.x = Math.PI / 2; }
      else if (S.rim === 'wire') for (let k = 0; k < 18; k++) arm(k * TAU / 18, R, .012, .225 + (k % 2) * .02);
      else if (S.rim === 'mesh') for (let k = 0; k < 10; k++) { arm(k * TAU / 10 + .09, R, .026, .245); arm(k * TAU / 10 - .09, R, .026, .25); }
      else if (S.rim === 'turbine') { add(new THREE.CylinderGeometry(R * .97, R * .97, .226, 24), M.dark, 0, 0, 0, spin).rotation.x = Math.PI / 2; for (let k = 0; k < 6; k++) arm(k * TAU / 6, R, .1, .245); }
      else if (S.rim === 'race') for (let k = 0; k < 5; k++) { arm(k * TAU / 5 + .16, R, .04, .25); arm(k * TAU / 5 - .16, R, .04, .255); }
      else if (S.rim === 'seven') for (let k = 0; k < 7; k++) arm(k * TAU / 7, R, .055, .25);
      else for (let k = 0; k < 5; k++) arm(k * TAU / 5, R, .085, .25);
      if (S.caliper && !ghost) add(new THREE.BoxGeometry(.07, .17, .225), flat(S.caliper), -R * .62, .02, 0, turn);
      wheels.push({ turn, spin, front: i === 0 });
    } });
    merge(body); merge(cabin); Object.values(parts).forEach(merge); wheels.forEach(w => merge(w.spin));
    if (ghost) g.traverse(o => { if (o.isMesh) o.material = Models.ghostMat; });
    const skin = [...body.children, ...cabin.children].filter(m => m.isMesh && !Object.values(cols).includes(m.material));
    g.userData = { parts, skin, body, cabin, eye: S.eye, wheels, paint, tailM, lampM, r: S.r, len: x1 };
    return g;
  }
  // natural surfaces: the colour changes from place to place, close up you see the grain
  const NOISE = `float gH(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
    float gN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gH(i), gH(i + vec2(1., 0.)), f.x), mix(gH(i + vec2(0., 1.)), gH(i + vec2(1., 1.)), f.x), f.y); }
    float gF(vec2 p){ return gN(p) * .5 + gN(p * 2.1 + 7.) * .27 + gN(p * 4.3 + 3.) * .15 + gN(p * 8.7) * .08; }
`;
  function ground(m, kind) {
    m.onBeforeCompile = s => {
      s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = 'varying vec3 vWp;\n' + NOISE + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float gD = length(vViewPosition), gK = exp(-gD * .03), gA = gF(vWp.xz * .06);\n' + (kind === 'road'
        ? 'diffuseColor.rgb *= (.6 + .4 * gA) * (1. + (gN(vWp.xz * 9.) - .5) * .4 * gK); float gC = abs(gF(vWp.xz * .35 + 20.) - .5); diffuseColor.rgb *= 1. - .13 * (1. - smoothstep(0., .01, gC)) * gK;'
        : 'float gB = gN(vWp.xz * 1.1), gG = gN(vWp.xz * vec2(7., 9.)); diffuseColor.rgb *= (.62 + .76 * gA) * (1. + (gB - .5) * .3 + (gG - .5) * .75 * gK); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35, 1.08, .7), smoothstep(.45, .85, gN(vWp.xz * .03 + 9.)) * .6);'));
    }; m.customProgramCacheKey = () => 'ground' + kind; return m;
  }
  return { NOISE, ground, CUP, dent, merge, car, person, interior, std, SHAPES, ghostMat: new THREE.MeshBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: .28, depthWrite: false }) };
})();
