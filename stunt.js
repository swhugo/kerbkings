// Corsa Octane: the stunt park. Ramps, loops, rings, boxes, flying and tricks. No graphics in here (they are in park.js), so it can be tested with node.
(function (root) {
  const G = 9.81, A = 200, R = 150, HW = 8, TAU = Math.PI * 2, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const TIME = 240, PAD = 7, MEDALS = [['Gold', 60000, 5000], ['Silver', 30000, 2500], ['Bronze', 10000, 1000]];
  const way = []; { // the road around the park: two straights and two half circles
    for (let x = 0; x < A; x += 4) way.push([x, R]); for (let k = 0; k < 120; k++) { const a = PI / 2 - k / 120 * PI; way.push([A + Math.cos(a) * R, Math.sin(a) * R]); }
    for (let x = A; x > -A; x -= 4) way.push([x, -R]); for (let k = 0; k < 120; k++) { const a = -PI / 2 - k / 120 * PI; way.push([-A + Math.cos(a) * R, Math.sin(a) * R]); } for (let x = -A; x < 0; x += 4) way.push([x, R]);
  }
  // special tricks: one press does the whole trick. p, r, s: how often it turns over its nose, over its side and around itself. T: seconds
  const MOVES = [
    { name: 'Corkscrew', short: 'Screw', p: 1, r: 1, s: 0, T: 1.15, pts: 1200 }, { name: 'Helicopter', short: 'Heli', p: 0, r: 0, s: 2, T: 1, pts: 900 }, { name: 'Tornado', short: 'Tornado', p: 0, r: 2, s: 1, T: 1.35, pts: 1500 },
    { name: 'Double backflip', short: 'Double', p: 2, r: 0, s: 0, T: 1.4, pts: 1600 }, { name: 'Rocket', short: 'Rocket', up: 1.45, T: 1.2, pts: 800 }, { name: 'Wiggle', short: 'Wiggle', wig: .75, T: .9, pts: 500 }];
  // everything you can drive on. x, z: where it begins, a: direction (0 is to the right on the map), L long, W wide, H high, b: how high it stands
  // up: a ramp to jump from, down: a ramp to land on, slope: a way up to a roof, box: something solid (roof: a house to drive on, tall: a tower), hump: waves
  // the middle lane: a loop, boxes, then over the buses. A loop comes out 7 or 8 m beside the place where it goes in
  const E = 0, WEST = PI, B = 1.5, BUS = 8, buses = Array.from({ length: BUS }, (_, i) => ({ t: 'box', bus: i + 1, x: 17.5 + i * 4, z: 7, a: E, L: i < BUS - 1 ? 4 : 2.6, W: 10.5, H: 3 })) /* no gap between two buses, a slow car would get stuck in it */;
  const rise = (o, t) => o.t === 'up' ? o.H * t ** 1.7 : o.t === 'down' ? o.H * (1 - t) ** 1.35 : o.t === 'slope' ? o.H * t * t * (3 - 2 * t) : o.t === 'hump' ? o.H * (1 - Math.cos(t * o.n * TAU)) / 2 : o.H;
  function place(id, o) {
    const S = { def: { id, hw: HW, hill: 0, park: true, smooth: 4, pts: [], way, ...o.def }, THINGS: o.things, LOOPS: o.loops, SOLID: [], BOXES: [], start: o.start, lamps: o.lamps, lanes: o.lanes, drift: o.drift, easy: 1, per: 10, medals: MEDALS }; S.def.set = S;
    for (const l of S.LOOPS) { l.W = 5; l.b = l.b || 0; l.need = Math.ceil(Math.sqrt(5 * G * l.r) * 3.6 / 10) * 10; l.c = Math.cos(l.a); l.s = Math.sin(l.a); }
    for (const q of S.THINGS) { q.b = q.b || 0; q.c0 = Math.cos(q.a); q.s0 = Math.sin(q.a); q.rad = Math.hypot(q.L, q.W); if (q.t === 'up') q.push = q.aim ? Math.hypot(q.aim.x - q.x - q.c0 * q.L, q.aim.z - q.z - q.s0 * q.L) / q.aim.T * 1.12 : 38; }
    S.PADS = S.THINGS.filter(q => q.push); // speed arrows on every ramp and 7 m before it. push: how fast they make you, m/s
    // a loop is solid at the foot, but only there
    for (const l of S.LOOPS) for (const s of [1, -1]) S.SOLID.push({ x: l.x, z: l.z, c0: l.c, s0: l.s, u0: s > 0 ? l.r * .5 : -l.r - .5, u1: s > 0 ? l.r + .5 : -l.r * .5, w0: -s * l.d / 2 - l.W / 2, w1: -s * l.d / 2 + l.W / 2 });
    S.SOLID.push({ x: 8, z: R - HW - 2.5, c0: 1, s0: 0, u0: -.5, u1: .5, w0: -.5, w1: .5 }); // the foot of the start gate
    // rings: r big. Fire makes no difference, it only looks good
    const over = (k, d, r, fire) => { const o = S.THINGS[k], s = 1.7 * o.H / o.L, v = 38, vy = Math.min(17, s * v), t = d / v; return [o.x + Math.cos(o.a) * (o.L + d), o.b + o.H + vy * t - G / 2 * t * t + .7, o.z, r, fire]; }; // where a car flies after a ramp
    S.RINGS = o.rings(over).map(([x, y, z, r, fire], i) => ({ x, y, z, r, fire: !!fire, a: 0, i, off: 0 }));
    // stacks of boxes to drive through
    for (const [x, z] of o.boxes) { const b = heightIn(S, x, z); for (let row = 0; row < 4; row++) for (let k = 0; k < 5 - row; k++) S.BOXES.push({ hx: x, hz: z + (k - (4 - row) / 2) * (B + .06), hy: b + B / 2 + row * B, st: x + '|' + z }); }
    return S;
  }
  let top = null; // the thing height() found last
  function heightIn(S, x, z) {
    let y = 0; top = null;
    for (const o of S.THINGS) { const dx = x - o.x, dz = z - o.z; if (dx > o.rad || dx < -o.rad || dz > o.rad || dz < -o.rad) continue; const u = dx * o.c0 + dz * o.s0, w = dz * o.c0 - dx * o.s0; if (u < 0 || u > o.L || w > o.W / 2 || w < -o.W / 2) continue; const h = o.b + rise(o, u / o.L); if (h > y) { y = h; top = o; } }
    return y;
  }
  const park = place('park', { def: { name: 'Stunt Park', theme: 'desert', text: 'Ramps, loops and rings of fire' }, start: [[-312, 0], [-318, 70]], lamps: [-240, -80, 80, 240].flatMap(x => [[x, -94], [x, 52]]), drift: [195, 40],
    lanes: [[-300, -226, 0, 5], [-206, -4, 7, 5], [74, 300, 7, 9], [322, 178, -75, 12], [120, -170, -75, 5], [-300, -240, 70, 5], [-186, -122, 84, 5], [-60, 108, 84, 9], [230, 150, 118, 9], [40, -40, 118, 9], [-262, -185, -112, 9], [-150, -62, -112, 9], [-28, 68, -112, 9], [250, 62, -36, 12]],
    things: [
    { t: 'up', x: -4, z: 7, a: E, L: 17, W: 10, H: 4.2, c: 1 }, { t: 'down', x: 48.05, z: 7, a: E, L: 22, W: 12, H: 3.1, c: 1 },
    { t: 'up', x: 178, z: -75, a: WEST, L: 42, W: 13, H: 12, c: 2 },
    { t: 'up', x: -122, z: 84, a: E, L: 19, W: 9, H: 4.6, c: 3, roll: 1 }, { t: 'up', x: 108, z: 84, a: E, L: 19, W: 9, H: 4.6, c: 3, roll: -1 },
    { t: 'hump', x: 150, z: 118, a: WEST, L: 110, W: 9, H: 1.3, n: 5, c: 1 }, { t: 'up', x: -40, z: 118, a: WEST, L: 14, W: 9, H: 3.2, c: 0 },
    { t: 'up', x: -185, z: -112, a: E, L: 13, W: 9, H: 3, c: 0 }, { t: 'up', x: -62, z: -112, a: E, L: 14, W: 9, H: 3.5, c: 1 }, { t: 'up', x: 68, z: -112, a: E, L: 16, W: 9, H: 4.2, c: 2 },
    { t: 'up', x: 62, z: -36, a: WEST, L: 24, W: 17, H: 6.2, c: 1 }
      , ...buses],
    loops: [{ x: -215, z: 3.5, a: E, r: 8, d: 7, pts: 700 }, { x: -226, z: 73.5, a: E, r: 8, d: 7, pts: 700 }, { x: -196, z: 80.5, a: E, r: 8, d: 7, pts: 700 }, { x: -190, z: -79, a: WEST, r: 14, d: 8, pts: 1800, big: 1 }],
    rings: over => [over(0, 20, 5, 1), over(2, 24, 6, 1), over(2, 52, 6.5, 1), over(3, 19, 5, 1), over(4, 19, 5, 1), over(6, 20, 4.9), over(7, 19, 4.9), over(8, 20, 4.9), over(9, 22, 5, 1), over(10, 20, 5.2), [-90, 3.2, 7, 3.6], [-60, 3.2, 35, 3.6], [120, 3.2, 35, 3.6]],
    boxes: [[-150, 7], [120, -36], [-150, -36], [30, 40], [262, 7]] });
  // the city: 33 houses of normal size in three rows, a street between all of them. You drive only on the roofs, and every house has a ramp to the next one and something extra.
  // rows z 48 and 0 go to the east, row -48 back to the west, at both ends you turn. aim: where the ramp throws the car, so that every car can reach the next house
  const city = (() => {
    const PITCH = 54, L = 30, W = 22, END = 34, things = [], loops = [], rings = [], boxes = [], lanes = [], go = {}, ids = {}, hs = [16, 19, 15, 18, 21, 17, 20, 16, 19, 15, 18], X = i => (i - 5) * PITCH, H = (i, z) => hs[(i + (z ? z > 0 ? 3 : 7 : 0)) % 11], id = (i, z) => i + 1 + (z ? z > 0 ? 11 : 22 : 0);
    const KIND = { 48: ['boxes', 'roll', 'loop', 'fire', 'buses', 'boxes', 'roll', 'fire', 'boxes'], 0: ['fire', 'loop', 'boxes', 'roll', 'buses', 'fire', 'boxes', 'roll', 'boxes'], [-48]: ['boxes', 'buses', 'roll', 'fire', 'loop', 'boxes', 'roll', 'buses', 'fire'] };
    const TURBO = { 48: [4, 7], 0: [4, 7], [-48]: [9] }; // from these houses you fly over a whole house
    const unit = (x, z, b) => things.push({ t: 'box', unit: 1, b, x, z, a: E, L: 4, W: 2.4, H: 1.7 }), rail = (x, z, l, w, b) => things.push({ t: 'box', rail: 1, b, x, z, a: E, L: l, W: w, H: 2 });
    const ramp = (n, b, x, z, a, w, aim, o) => things.push({ t: 'up', on: n, b, x, z, a, L: 8, W: w, H: 1.7, c: 0, aim, ...o });
    // where a car lands on house i of a row: behind the buses, in front of a loop, else near the edge
    const spot = (i, z) => { const d = z < 0 ? -1 : 1, k = KIND[z][i - 1], y = H(i, z), x0 = X(i) - d * (k ? L : END) / 2; return { x: x0 + d * (k === 'buses' ? 16 : k === 'loop' ? 6 : 10), z: z - (k === 'loop' ? 3 * d : 0), y, T: k === 'loop' ? 1.42 : k ? 1.5 : 1.9, w: k === 'loop' ? 1.2 : 6 }; };
    for (const z of [48, 0, -48]) for (let i = 0; i < 11; i++) {
      const n = id(i, z), y = H(i, z), x = X(i), d = z < 0 ? -1 : 1, a = d > 0 ? E : WEST, k = KIND[z][i - 1], l = k ? L : END, w = k ? W : END, next = i + d; things.push({ t: 'box', roof: n, plain: 1, x: x - l / 2, z, a: E, L: l, W: w, H: y });
      if (k) {
        const kz = k === 'loop' ? z + 3 * d : z, x0 = x - d * l / 2, tb = TURBO[z].includes(i), aim = tb ? { ...spot(next + d, z), T: 2.6 } : spot(next, z), D = Math.abs(aim.x - (x + d * l / 2)), vy = (aim.y - y - 1.7) / aim.T + G / 2 * aim.T, t = aim.T * .45; ramp(n, y, x + d * (l / 2 - 8), kz, a, 11, aim, tb ? { turbo: 1, c: 1 } : k === 'roll' ? { roll: d, c: 3 } : { c: (i + (z ? 1 : 0)) % 3 });
        if (i % 2 || k === 'roll' || tb) rings.push([x + d * (l / 2 + D * .45), y + 1.7 + vy * t - G / 2 * t * t + .7, kz + (aim.z - kz) * .45, tb ? 6 : 4.8, tb || k === 'roll' || i % 4 === 1]);
        if (k === 'boxes') boxes.push([x - d, z]); if (k === 'fire') rings.push([x - d, y + 3.2, z, 3.6, 1]); if (k === 'loop') loops.push({ x: x0 + d * 15, z, a, r: 6, d: 6, b: y, pts: 700, small: 1 });
        if (k === 'buses') for (let j = 0; j < 3; j++) things.push({ t: 'box', bus: j + 1, b: y, x: d > 0 ? x0 + 1 + j * 4 : x0 - 1 - (2 - j) * 4 - 2.6, z, a: E, L: j < 2 ? 4 : 2.6, W: 10.5, H: 3 });
        unit(x - 13, z + (i % 2 ? 9.6 : -9.6), y); if (k !== 'loop') { unit(x + 3, z + (i % 2 ? -9.6 : 9.6), y); lanes.push([x0 + d * (k === 'buses' ? 13 : 1), x + d * (l / 2 - 8), z, 8, y]); }
        go[n] = k === 'loop' ? null : [k === 'buses' ? x0 + d * 13.5 : x0 + d * 3, z, a];
      } else { // the houses where you turn have glass walls
        const s1 = i ? 1 : -1, q = z ? Math.sign(z) : 0; rail(i ? x + 16 : x - 17, z, 1, END, y); if (q) rail(x - 17, q * 64.5, END, 1, y); unit(x - s1 * 12, z + 15 * (q || 1) - q, y);
        const across = i ? -1 : 1; if (z !== 48 * across) { const zz = z + 48 * across; ramp(n, y, x + s1 * 6, z + across * (END / 2 - 8), across * PI / 2, 11, { x: x + s1 * 6, z: zz - across * (END / 2 - 8), y: H(i, zz), T: 1.7, w: 5 }, { c: 2 }); go[n] = [x + s1 * 6, z - across * 12, across * PI / 2]; }
        if (i ? z < 0 : z >= 0) { const kz = z + 2 * q; ramp(n, y, x + d * 9, kz, a, 11, spot(next, z), { c: 1 }); go[n] = [x - d * 13, kz, a]; }
      }
    }
    for (const z of [48, 0, -48]) for (let i = 1; i < 10; i++) { const n = id(i, z), p = id(i - (z < 0 ? -1 : 1), z); if (!go[n]) go[n] = go[p]; } // not enough room in front of a loop: one house back
    for (let i = 0; i < 11; i++) for (const q of [1, -1]) things.push({ t: 'box', tall: 1, x: X(i) - 16, z: q * 102, a: E, L: 32, W: 36, H: [34, 58, 30, 72, 40, 62, 32, 50, 36, 66, 28][(i * q + 11 + (q < 0 ? 4 : 0)) % 11] });
    const S = place('city', { def: { name: 'Stunt City', theme: 'city', text: 'Jump from roof to roof' }, things, loops, rings: () => rings, boxes, lanes, start: [[-283, 0], [-283, 50]], lamps: [-162, -54, 54, 162].flatMap(x => [[x, 24], [x, -24]]) });
    return Object.assign(S, { low: 9, easy: .2, per: 40, medals: MEDALS.map((m, i) => [m[0], [240000, 140000, 70000][i], m[2]]), /* here you jump all the time, so only your own tricks count fully */ streets: Array.from({ length: 10 }, (_, i) => (i - 4.5) * PITCH), go });
  })();

  const local = (o, x, z) => { const dx = x - o.x, dz = z - o.z; return [dx * o.c0 + dz * o.s0, dz * o.c0 - dx * o.s0]; };
  const solidIn = (S, x, z) => { for (const o of S.SOLID) { const [u, w] = local(o, x, z); if (u > o.u0 && u < o.u1 && w > o.w0 && w < o.w1) return o; } return null; };
  const wallAt = (x, z) => { const q = Math.max(0, Math.abs(x) - A) * Math.sign(x); return Math.hypot(q, z); };

  function make(T, P) {
    const S = T.def.set, LOOPS = S.LOOPS, RW = T.S[0].wr - 1, height = (x, z) => heightIn(S, x, z), solid = (x, z) => solidIn(S, x, z), boxes = S.BOXES.map(b => ({ ...b })), rings = S.RINGS.map(r => ({ ...r })); // RW: the wall outside of the road, metres from the middle of it
    const reset = () => { park.closed = false; for (const b of boxes) home(b); for (const r of rings) r.off = 0; }, home = b => { Object.assign(b, { x: b.hx, y: b.hy, z: b.hz, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, ry: 0, wx: 0, wz: 0, wait: 0, on: 0 }); };
    const tell = (c, what, a) => { if (park.on) park.on(c, what, a); };
    const upright = c => { c.air = 0; c.flight = c.ride = c.flop = null; c.P = c.Q = 0; c.landed = 0; };
    function put(c, x, z, h) { upright(c); c.x = c.px = x; c.z = c.pz = z; c.h = h; c.y = height(x, z); c.vx = c.vz = c.vy = c.steer = c.speed = c.slope = c.tilt = 0; c.drift = 0; c.nx = -Math.sin(h); c.nz = Math.cos(h); find(c, true); }
    const spawn = (c, k = 0) => { c.roof = 0; put(c, ...S.start[k ? 1 : 0], 0); }; // two players begin in different lanes
    // fallen down between the houses: back to the beginning of the last roof, with enough room to get fast again
    function fell(c) { tell(c, 'fell'); c.combo = c.comboT = 0; put(c, ...(S.go[c.roof] || [...S.start[0], 0])); tell(c, 'up'); }
    function rescue(c) { // on its wheels again, at the same place if there is room
      const h = c.h; for (const d of [0, 6, 12, 18, 26]) for (const a of [PI, 0, PI / 2, -PI / 2]) { const x = c.x + Math.cos(h + a) * d, z = c.z + Math.sin(h + a) * d; const y = height(x, z); let free = y >= (S.low || 0) && wallAt(x, z) < R + RW - 4 && y < c.y + 1.5; for (const [i, j] of [[0, 0], [2.6, 0], [-2.6, 0], [0, 1.6], [0, -1.6]]) if (Math.abs(height(x + i, z + j) - y) > .05 || solid(x + i, z + j)) free = false; if (free) return put(c, x, z, h); }
      if (S.low) return fell(c); spawn(c);
    }
    function find(c, all) { // nearest place on the road around the park, only for the map and the sounds
      if (!all && (c.tick = (c.tick || 0) + 1) % 30) return; let d = 1e9; for (let i = 0; i < T.n; i += 3) { const p = T.S[i], q = (p.x - c.x) ** 2 + (p.z - c.z) ** 2; if (q < d) { d = q; c.idx = i; } } c.s = c.idx * T.ds; c.prog = c.s; c.lat = 0; c.wr = c.wl = 99; c.hw = 99;
    }
    // ---- points: tricks close together count more and more ----
    function award(c, list) {
      if (!list.length || park.closed) return; c.combo = c.comboT > 0 ? Math.min(5, c.combo + 1) : 1; c.comboT = 7; const pts = Math.round(list.reduce((s, q) => s + q[1] * (q[2] ? 1 : S.easy), 0) * c.combo / 10) * 10;
      c.score = (c.score || 0) + pts; tell(c, 'trick', { text: list.map(q => q[0]).join(' + '), pts, combo: c.combo });
    }
    function bounce(c, nx, nz, soft) { const v = c.vx * nx + c.vz * nz; if (v < 0) { if (!soft) P.bump(c, -nx, -nz, -v); c.vx -= 1.3 * v * nx; c.vz -= 1.3 * v * nz; c.hit = Math.max(c.hit, -v); } }
    function face(o, x, z) { // which side of a thing are we on?
      const [u, w] = local(o, x, z), u0 = o.u0 === undefined ? 0 : o.u0, u1 = o.u1 === undefined ? o.L : o.u1, w0 = o.w0 === undefined ? -o.W / 2 : o.w0, w1 = o.w1 === undefined ? o.W / 2 : o.w1, d = [[u0 - u, -1, 0], [u - u1, 1, 0], [w0 - w, 0, -1], [w - w1, 0, 1]].sort((a, b) => b[0] - a[0])[0];
      return [d[1] * o.c0 - d[2] * o.s0, d[1] * o.s0 + d[2] * o.c0];
    }
    function border(c) {
      const d = wallAt(c.x, c.z), m = R + RW - 1; if (d < m) return; const q = Math.max(0, Math.abs(c.x) - A) * Math.sign(c.x), nx = -q / d, nz = -c.z / d; c.x += nx * (d - m); c.z += nz * (d - m); const along = Math.hypot(c.vx, c.vz); bounce(c, nx, nz);
      if (!c.air && along > 4 && c.speed > 0) { const a = Math.atan2(c.vz, c.vx) - c.h; c.h += Math.atan2(Math.sin(a), Math.cos(a)) * .3; }
    }
    function through(c) { // rings and boxes
      const x0 = c.px, y0 = c.py, z0 = c.pz, y = c.y + .7; for (const r of rings) { const a = x0 - r.x, b = c.x - r.x; if (a * b > 0 || a === b || c.time < r.off) continue; const f = a / (a - b), yy = y0 + (y - y0) * f, zz = z0 + (c.z - z0) * f; if (Math.hypot(yy - r.y, zz - r.z) < r.r - .2 && Math.abs(b - a) < 8) { r.off = park.time + 6; if (r.got !== undefined && park.time - r.got < 6) continue; r.got = park.time; if (c.flight) c.flight.rings++; else award(c, [[r.fire ? 'Ring of fire' : 'Ring', r.fire ? 400 : 250]]); tell(c, 'ring', r); } }
      for (const b of boxes) { if (b.on || Math.abs(b.x - c.x) > 3.4 || Math.abs(b.z - c.z) > 3.4 || b.y + B / 2 < c.y || b.y - B / 2 > c.y + 1.3) continue; const cs = Math.cos(c.h), sn = Math.sin(c.h), u = (b.x - c.x) * cs + (b.z - c.z) * sn, w = (b.z - c.z) * cs - (b.x - c.x) * sn; if (Math.abs(u) > 2.9 || Math.abs(w) > 1.7) continue;
        kick(b, c.vx * (.75 + Math.random() * .5) - sn * w * 2, 2 + Math.random() * 3 + Math.hypot(c.vx, c.vz) * .13, c.vz * (.75 + Math.random() * .5) + cs * w * 2); c.vx *= .985; c.vz *= .985; for (const o of boxes) if (o.st === b.st && !o.on && o.y > b.y && Math.abs(o.z - b.z) < 1.7) kick(o, c.vx * .25 + Math.random() - .5, .5, c.vz * .25 + Math.random() - .5);
        c.boxes = (c.boxes || 0) + 1; c.boxT = .5; tell(c, 'box', b); }
    }
    const kick = (b, vx, vy, vz) => { b.on = 1; b.vx = vx; b.vy = vy; b.vz = vz; b.wx = (Math.random() - .5) * 12; b.wz = -vx * .5; b.wait = 12; };

    // ---- in the air, in a loop or on the roof. true: stepCar has nothing more to do ----
    function move(c, dt) {
      c.time = park.time; c.py = c.y + .7; c.px = c.x; c.pz = c.z; c.hit *= .9; if (c.comboT > 0) c.comboT -= dt; if (c.boxT > 0 && (c.boxT -= dt) <= 0) { const n = c.boxes; c.boxes = 0; award(c, [[n > 1 ? n + ' boxes' : 'Box', n * 40]]); }
      if (c.boostT > 0 && c.flight) c.boostT -= dt;
      if (!c.flight && !c.ride && !c.flop) { if (S.low && c.y < S.low) { fell(c); return true; } return false; }
      c.slip = c.acc = c.yaw = 0; c.drift = 0; c.off = c.braking = false; const st = c.inp.steer, rate = (Math.abs(st) < Math.abs(c.steer) ? 7 : 4) * dt; c.steer += clamp(st - c.steer, -rate, rate); c.rpm += ((c.inp.gas ? .97 : .35) - c.rpm) * Math.min(1, dt * 5);
      if (c.ride) loop(c, dt); else if (c.flight) air(c, dt); else roof(c, dt);
      if (S.low && c.y < S.low) { fell(c); return true; }
      find(c); c.speed = c.ride ? c.ride.v : c.vx * Math.cos(c.h) + c.vz * Math.sin(c.h); c.nx = -Math.sin(c.h); c.nz = Math.cos(c.h); through(c); return true;
    }
    function air(c, dt) {
      const f = c.flight, I = c.inp, near = Math.round(f.p / TAU) * TAU, roll = Math.round((f.r + f.wr * .12) / TAU) * TAU, v = Math.hypot(c.vx, c.vz); f.t += dt;
      let wp = clamp((near + Math.atan2(c.vy, Math.max(v, 8)) * .55 - f.p) * 5, -4.5, 4.5), wr = clamp((roll - f.r) * 5, -4.5, 4.5), wy = 0; // without a trick key the car turns its wheels down again
      const pick = I.trick || 0; if (pick && pick !== c.trickKey && !f.move && MOVES[pick - 1]) { f.move = { m: MOVES[pick - 1], t: 0, e: 0 }; f.auto = 0; tell(c, 'move', MOVES[pick - 1]); } if (!f.move || f.move.t < f.move.m.T - .35 || !pick) c.trickKey = pick; // a key pressed shortly before the end of a trick starts the next one
      if (f.move) return special(c, f, dt);
      if (f.auto) { if (Math.abs(f.r) >= TAU - .25) f.auto = 0; else wr = f.auto; }
      if (I.hand) { if (I.steer) { wr = I.steer * 6.4; f.auto = 0; } else wp = I.brake ? 6 : -6; } else if (I.steer) wy = I.steer * 3.6;
      const k = Math.min(1, dt * 9); f.wp += (wp - f.wp) * k; f.wr += (wr - f.wr) * k; f.wy += (wy - f.wy) * k; f.p += f.wp * dt; f.r += f.wr * dt; c.h += f.wy * dt; f.spin += f.wy * dt; c.P = f.p; c.Q = f.r;
      drop(c, f, dt);
    }
    // a special trick turns the car by itself, softly at the beginning and at the end
    function special(c, f, dt) {
      const q = f.move, m = q.m, e0 = q.e; q.t += dt; const t = Math.min(1, q.t / m.T), e = q.e = t * t * (3 - 2 * t), d = e - e0; f.wp = f.wr = f.wy = 0; if (m.up) { const w = Math.sin(Math.min(1, t * 1.6) * PI / 2) * (t > .72 ? 1 - ((t - .72) / .28) ** 2 : 1) * m.up; f.p += w - (q.w || 0); q.w = w; } else if (m.wig) { const w = Math.sin(t * TAU * 3) * Math.sin(t * PI) * m.wig; f.r += w - (q.w || 0); c.h += (w - (q.w || 0)) * .5; q.w = w; } else { f.p += m.p * TAU * d; f.r += m.r * TAU * d; c.h += m.s * TAU * d; }
      c.P = f.p; c.Q = f.r; if (t >= 1) { f.p -= (m.p || 0) * TAU; f.r -= (m.r || 0) * TAU; c.P = f.p; c.Q = f.r; f.done.push(m); f.move = null; } drop(c, f, dt);
    }
    function drop(c, f, dt) {
      const y0 = c.y; c.x += c.vx * dt; c.z += c.vz * dt; c.vy -= G * dt; c.y += c.vy * dt; f.max = Math.max(f.max, c.y); border(c);
      const g = height(c.x, c.z), o = top; if (o && o.bus && c.y > g) f.bus.add(o.bus); if (c.y > g) return;
      if (g - y0 > .9) { const [nx, nz] = face(o, c.px, c.pz); c.x = c.px; c.z = c.pz; bounce(c, nx, nz); c.x += nx * .05; c.z += nz * .05; if (c.y < height(c.x, c.z)) land(c, height(c.x, c.z)); return; } // against the side of something
      land(c, g);
    }
    function land(c, g) {
      const f = c.flight, sl = along(c, 1); height(c.x, c.z); const off = Math.cos(f.p - Math.atan(sl)) * Math.cos(f.r), v0 = c.vx * Math.cos(c.h) + c.vz * Math.sin(c.h), hard = Math.max(0, sl * v0 - c.vy); c.y = g; c.flight = null; c.air = 0; c.thud = hard; c.vy = 0;
      if (off < .42) { c.flop = { t: 0, p: Math.round(f.p / PI) * PI, r: Math.abs(Math.cos(f.p)) < .6 ? f.r : Math.round(f.r / PI) * PI }; if (Math.cos(c.flop.p) * Math.cos(c.flop.r) > 0) c.flop.r += PI; c.combo = 0; c.comboT = 0; P.bump(c, 0, 1, Math.min(8, 3 + hard * .3)); tell(c, 'flop'); return; }
      c.P = c.Q = 0; c.landed = .5; if (f.fall) { tell(c, 'land', hard); return; }
      const L = [], n = Math.round(Math.abs(f.p - f.p0) / TAU), r = Math.round(Math.abs(f.r) / TAU), s = Math.floor((Math.abs(f.spin) + .6) / PI), X = k => k > 1 ? ` ×${k}` : '';
      if (n) L.push([(f.p > f.p0 ? 'Backflip' : 'Front flip') + X(n), 600 * n * n ** .5, 1]); if (r) L.push(['Barrel roll' + X(r), 500 * r * r ** .5, f.auto0 ? 0 : 1]); if (s) L.push([s * 180 + ' spin', 200 * s * s ** .3, 1]);
      const seen = {}; for (const m of f.done) { seen[m.name] = (seen[m.name] || 0) + 1; L.push([m.name, Math.round(m.pts / seen[m.name]), 1]); } // the same trick again in one jump counts less
      const on = top && (top.roof || top.on); if (on && f.from && on !== f.from) L.push(['Roof to roof', 500]);
      if (f.rings) L.push([f.rings > 1 ? f.rings + ' rings' : 'Ring', 350 * f.rings]); if (f.bus.size > 2) L.push([f.bus.size + ' buses', 100 * f.bus.size]);
      if (f.t > .9) L.unshift([f.t.toFixed(1) + ' s in the air', Math.round(f.t * 120)]); if (L.length && off > .985 && f.t > .9) L.push(['Perfect landing', 150]);
      tell(c, 'land', hard); award(c, L);
    }
    function roof(c, dt) { // it slides on the roof for a moment, then it stands on its wheels again
      const f = c.flop, v = Math.hypot(c.vx, c.vz), k = v > .1 ? Math.max(0, v - 9 * dt) / v : 0; f.t += dt; c.vx *= k; c.vz *= k; c.x += c.vx * dt; c.z += c.vz * dt; const g = height(c.x, c.z); if (g - c.y > .6) { c.x = c.px; c.z = c.pz; c.vx = c.vz = 0; } else c.y = Math.max(g, c.y - 9 * dt); border(c);
      c.P += (f.p - c.P) * Math.min(1, dt * 8); c.Q += (f.r - c.Q) * Math.min(1, dt * 8); if (f.t > 1.4) { rescue(c); tell(c, 'up'); }
    }
    function loop(c, dt) {
      const q = c.ride, l = q.l, I = c.inp, sp = c.spec, pm = sp.hp * 640 / sp.mass; q.v += (-G * Math.sin(q.t) + (I.gas ? Math.min(sp.grip * G * .6, pm / Math.max(q.v, 6)) * .8 : 0) - (I.brake ? 7 : 0) - .2) * dt; q.t += q.v / l.r * dt; q.w = clamp(q.w + I.steer * 2 * dt, -1.4, 1.4);
      const u = q.d * l.r * Math.sin(q.t), w = q.d * (-l.d / 2 + l.d * clamp(q.t / TAU, 0, 1)) + q.w * q.d; c.x = l.x + u * l.c - w * l.s; c.z = l.z + u * l.s + w * l.c; c.y = l.b + l.r * (1 - Math.cos(q.t)); c.P = q.t; c.Q = 0;
      const cs = Math.cos(c.h), sn = Math.sin(c.h), out = v => { c.ride = null; c.air = 0; c.P = 0; c.y = l.b; c.vy = 0; c.vx = cs * v; c.vz = sn * v; c.px = c.x; c.pz = c.z; };
      if (q.t >= TAU) { out(q.v); award(c, [[l.big ? 'Giant loop' : 'Loop', l.pts]]); return; } if (q.t <= 0) { c.x -= cs * .1; c.z -= sn * .1; return out(q.v); }
      if (q.t > .9 && q.v * q.v / l.r + G * Math.cos(q.t) < 0) { const v = q.v; c.ride = null; c.vx = cs * v * Math.cos(q.t); c.vz = sn * v * Math.cos(q.t); c.vy = v * Math.sin(q.t); fly(c, q.t); c.flight.fall = true; tell(c, 'slow', l); } // too slow: it falls down
    }
    function fly(c, p) { c.air = 1; c.landed = 0; c.flight = { t: 0, p, p0: 0, r: 0, wp: 0, wr: 0, wy: 0, spin: 0, rings: 0, bus: new Set(), max: c.y, auto: 0, move: null, done: [], from: 0 }; c.P = p; c.Q = 0; }

    function arrows(c, dt) { // faster!
      if (c.boostT > 0) c.boostT -= dt; const cs = Math.cos(c.h), sn = Math.sin(c.h);
      for (const o of S.PADS) { const dx = c.x - o.x, dz = c.z - o.z; if (Math.abs(dx) + Math.abs(dz) > 34) continue; const u = dx * o.c0 + dz * o.s0, w = dz * o.c0 - dx * o.s0; if (u < -PAD || u > o.L || Math.abs(w) > 3.6 || Math.abs(c.y - o.b) > o.H + .5 || cs * o.c0 + sn * o.s0 < .8 || c.inp.brake) continue; const v = c.vx * cs + c.vz * sn;
        if (!(c.boostT > 0)) tell(c, 'boost', o); c.boostT = .45; if (v > 1 && v < o.push) { const a = Math.min(o.push - v, (o.turbo ? 42 : 24) * dt); c.vx += cs * a; c.vz += sn * a; } return; }
    }

    // the ramps of the city: just as fast and as high as needed for the next roof. Slow cars fly higher, and who drives too far to the side still falls down
    function throwTo(c, o) {
      const q = o.aim, dx = q.x - c.x, dz = q.z - c.z, D = dx * o.c0 + dz * o.s0, side = dz * o.c0 - dx * o.s0, u = c.vx * o.c0 + c.vz * o.s0; if (u < 5 || D < 5) return;
      const t = Math.max(q.T, D / u), e = (c.vz * o.c0 - c.vx * o.s0) * t - side, w = (Math.abs(e) < 15 ? clamp(e, -q.w, q.w) + side : e + side) / t, v = D / t; c.vx = o.c0 * v - o.s0 * w; c.vz = o.s0 * v + o.c0 * w; c.vy = Math.min(19, (q.y - c.y) / t + G / 2 * t);
    }

    // ---- on the ground, after stepCar moved the car ----
    function along(c, dir) { // how steep it is under the car, along it (dir 1) or across it (0)
      const m = dir ? 1.3 : .8, cs = dir ? Math.cos(c.h) : -Math.sin(c.h), sn = dir ? Math.sin(c.h) : Math.cos(c.h), g = height(c.x, c.z), f = (height(c.x + cs * m, c.z + sn * m) - g) / m, b = (g - height(c.x - cs * m, c.z - sn * m)) / m; return clamp(Math.abs(f - b) > .55 ? Math.abs(f) < Math.abs(b) ? f : b : (f + b) / 2, -1, 1);
    }
    function ground(c, dt) {
      const v = Math.hypot(c.vx, c.vz), cs = Math.cos(c.h), sn = Math.sin(c.h), x0 = c.px, z0 = c.pz; border(c);
      let g = height(c.x, c.z), o = top, s = solid(c.x, c.z), nose = null; const end = c.speed < 0 ? -2.1 : 2.1, qx = c.x + cs * end, qz = c.z + sn * end;
      if (s && solid(x0, z0)) s = null; if (g - c.y <= .6 + v * dt * .9) { const h = height(qx, qz); if (h - Math.max(g, c.y - .5) > 1.95) nose = top; else { const q = solid(qx, qz); if (q && !solid(x0 + cs * end, z0 + sn * end)) nose = q; } } else nose = o; if (s) nose = s;
      if (nose) { const [nx, nz] = face(nose, x0, z0); c.x = x0; c.z = z0; bounce(c, nx, nz); c.x += nx * .04; c.z += nz * .04; g = height(c.x, c.z); if (g - c.y > .6) g = c.y; }
      for (const l of LOOPS) { // into a loop, from both sides
        const dx = c.x - l.x, dz = c.z - l.z; if (Math.abs(dx) + Math.abs(dz) > 30) continue; const u = dx * l.c + dz * l.s, w = dz * l.c - dx * l.s, u0 = (x0 - l.x) * l.c + (z0 - l.z) * l.s;
        for (const d of [1, -1]) if (u0 * d < 0 && u * d >= 0 && Math.abs(w + d * l.d / 2) < l.W / 2) { const a = l.a + (d < 0 ? PI : 0), q = Math.cos(c.h - a), m = c.vx * Math.cos(a) + c.vz * Math.sin(a); if (q < .8 || m < 5) continue; c.h = a; c.ride = { l, d, t: .001, v: v * .99, w: clamp((w + d * l.d / 2) * d, -1.4, 1.4) }; c.air = 1; c.drift = 0; tell(c, 'loop', l); return; }
      }
      c.vy -= G * dt; const y1 = c.y + c.vy * dt;
      c.trickKey = c.vy > 4 ? 0 : c.inp.trick || 0; /* pressed on the ramp already: the trick starts at take-off, but not at small bumps */ if (y1 > g + .03 && (v > 4 || c.y - g > .7)) { const sl = c.slope; c.y = y1; c.vy = Math.min(c.vy, 17); fly(c, Math.atan(sl)); const f = c.flight, r = c.last3 && c.last3.roll; f.from = c.last3 && (c.last3.roof || c.last3.on) || 0; if (c.last3 && c.last3.aim && c.vy > 1.5) throwTo(c, c.last3); if (r && c.vy > 2) f.auto0 = f.auto = r * TAU / Math.max(.7, (c.vy + Math.sqrt(c.vy * c.vy + 2 * G * Math.max(0, c.y - (c.last3.aim ? c.last3.aim.y : 0)))) / G - .3); }
      else { const h = .02, back = height(c.x - c.vx * h, c.z - c.vz * h); c.y = g; c.vy = v > 1 && Math.abs(g - back) < .6 + v * h ? (g - back) / h : 0; c.slope = along(c, 1); c.tilt = along(c, 0); c.last3 = o; if (o && (o.roof || o.on)) c.roof = o.roof || o.on; }
      arrows(c, dt); c.nx = -sn; c.nz = cs; find(c); through(c);
    }
    function tick(R0, dt) { // the boxes fall, and after a while they stand there again
      park.time = R0.time; for (const b of boxes) if (b.on) {
        const lo = height(b.x, b.z) > b.y ? B / 2 : height(b.x, b.z) + B / 2; if (b.y > lo + .01 || b.vy > 0 || Math.abs(b.vx) + Math.abs(b.vz) > .2) { b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rx += b.wx * dt; b.rz += b.wz * dt; if (b.y < lo) { b.y = lo; b.vy = b.vy < -2 ? -b.vy * .35 : 0; b.vx *= .7; b.vz *= .7; b.wx *= .5; b.wz *= .5; if (!b.vy) { const q = PI / 2; b.rx += (Math.round(b.rx / q) * q - b.rx) * .2; b.rz += (Math.round(b.rz / q) * q - b.rz) * .2; } } }
        if ((b.wait -= dt) <= 0 && !R0.cars.some(c => Math.hypot(c.x - b.hx, c.z - b.hz) < 30)) home(b);
      }
    }
    const park = { set: S, move, ground, tick, reset, spawn, rescue, put, height, boxes, rings, time: 0, on: null }; reset(); return park;
  }
  const api = { PLACES: { park, city }, def: park.def, make, rise, MOVES, PAD, A, R, HW, B, TIME, MEDALS };
  if (typeof module !== 'undefined') module.exports = api; else root.Stunt = api;
})(this);
