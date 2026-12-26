// Kerb Kings: the pit crew. They wait at the box, lift the car, change the wheels, fill up fuel and repair.
const Crew = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ease = t => t * t * (3 - 2 * t), span = (t, a, b) => ease(clamp((t - a) / (b - a)));
  // a figure made of rounded limbs in one single mesh. S, the suit, takes the team colour
  function figure(parts) {
    const P = [], N = [], C = [];
    for (const [geo, col] of parts) { const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(col === S || col === T ? team : col); if (col === T) c.lerp(new THREE.Color('#1b1e24'), .95); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
  }
  const limb = (a, b, r, col, seg = 7) => { const A = V(...a), B = V(...b), g = new THREE.CapsuleGeometry(r, A.distanceTo(B), 3, seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize())); const m = A.add(B).multiplyScalar(.5); return [g.translate(m.x, m.y, m.z), col]; };
  const ball = (x, y, z, r, col, sx = 1) => [new THREE.SphereGeometry(r, 12, 9).scale(sx, 1, 1).translate(x, y, z), col], block = (x, y, z, w, h, d, col) => [new THREE.BoxGeometry(w, h, d).translate(x, y, z), col];
  const S = 'suit', T = 'legs', W = '#f4f1e8', D = '#15171a', Y = '#ffc82e'; let team = '#d8322a';
  // hip, chest and head positions, then legs [hip z, knee, foot] and arms [elbow, hand]
  function pose(hip, chest, legs, arms, extra = []) {
    const [cx, cy] = chest, [hx, hy] = hip, l = [];
    l.push(limb([hx, hy + .06, 0], [cx, cy, 0], .165, S, 10), limb([cx, cy + .02, .13], [cx, cy + .02, -.13], .1, S), limb([hx, hy + .02, .07], [hx, hy + .02, -.07], .125, D));
    const X = cx + (cx - hx) * .25 + .03, H = cy + .33; l.push(ball(X, H, 0, .145, W, 1.1), limb([cx - .17, cy - .05, .1], [cx - .17, cy - .05, -.1], .03, W), ball(X + .045, H - .005, 0, .125, D, 1.05), limb([cx, cy + .1, 0], [X, H - .1, 0], .06, D));
    legs.forEach(([k, f], i) => { const z = i ? -.1 : .1; l.push(limb([hx, hy, z], [k[0], k[1], z], .085, T), limb([k[0], k[1], z], [f[0], f[1] + .08, z], .068, T), block(f[0] + .06, f[1] + .05, z, .27, .1, .11, D)); });
    arms.forEach(([e, h], i) => { const s = i ? -1 : 1; l.push(limb([cx, cy + .04, s * .22], [e[0], e[1], s * e[2]], .058, S), limb([e[0], e[1], s * e[2]], [h[0], h[1], s * h[2]], .05, S), ball(h[0], h[1], s * h[2], .06, D)); }); return figure([...l, ...extra]);
  }
  const poses = () => ({
    stand: pose([0, .86], [.02, 1.28], [[[.02, .47], [0, 0]], [[.02, .47], [0, 0]]], [[[.08, 1.06, .29], [.34, 1.02, .2]], [[.08, 1.06, .29], [.34, 1.02, .2]]]),
    runA: pose([0, .84], [.12, 1.24], [[[.26, .56], [.3, .12]], [[-.08, .46], [-.42, .2]]], [[[-.12, 1.04, .28], [.1, .92, .24]], [[.3, 1.04, .28], [.46, 1.24, .2]]]),
    runB: pose([0, .84], [.12, 1.24], [[[-.08, .46], [-.42, .2]], [[.26, .56], [.3, .12]]], [[[.3, 1.04, .28], [.46, 1.24, .2]], [[-.12, 1.04, .28], [.1, .92, .24]]]),
    kneel: pose([-.05, .5], [.12, .88], [[[.34, .5], [.32, 0]], [[.08, .1], [-.34, 0]]], [[[.3, .68, .24], [.5, .46, .1]], [[.3, .68, .24], [.5, .46, .1]]]),
    gun: pose([-.05, .5], [.12, .88], [[[.34, .5], [.32, 0]], [[.08, .1], [-.34, 0]]], [[[.3, .66, .22], [.46, .42, .05]], [[.3, .66, .22], [.4, .3, .04]]], [limb([.42, .36, 0], [.62, .36, 0], .055, D), limb([.62, .36, 0], [.72, .36, 0], .035, '#c9cdd0'), limb([.43, .36, 0], [.42, .2, 0], .032, Y)]),
    bend: pose([-.1, .82], [.22, 1.08], [[[.02, .46], [-.05, 0]], [[.02, .46], [-.05, 0]]], [[[.42, .86, .24], [.56, .68, .12]], [[.42, .86, .24], [.56, .68, .12]]]),
    sign: pose([0, .86], [.02, 1.28], [[[.02, .47], [0, 0]], [[.02, .47], [0, 0]]], [[[.2, 1.12, .2], [.38, 1.28, .04]], [[.18, 1.0, .2], [.38, 1.02, .04]]], [limb([.38, .7, 0], [.38, 1.75, 0], .02, '#c9cdd0')])
  }), teams = {};
  const people = color => { team = color; return teams[color] || (teams[color] = poses()); };
  const jackGeo = figure([limb([0, .1, 0], [1.0, .1, 0], .045, '#c4202c'), limb([0, .12, 0], [-.42, .95, 0], .028, '#c9cdd0'), limb([-.42, .95, .16], [-.42, .95, -.16], .028, D), limb([0, .08, .2], [0, .08, -.2], .07, D), block(.95, .15, 0, .16, .07, .5, D)]);
  const rigGeo = figure([block(0, .55, 0, .8, .9, .6, '#e6e2d8'), block(0, 1.05, 0, .84, .12, .64, '#c4202c'), block(-.41, .6, 0, .02, .5, .4, Y), ...[.28, -.28].flatMap(x => [.24, -.24].map(z => ball(x, .09, z, .09, D)))]);
  const plain = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .55, vertexColors: true });
  const board = (t, bg) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.font = '900 38px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 64, 67, 96); const x = new THREE.CanvasTexture(c); x.encoding = THREE.sRGBEncoding; return new THREE.MeshBasicMaterial({ map: x, side: THREE.DoubleSide }); };
  const STOP = board('STOP', '#c4202c'), GO = board('GO', '#1f9d49'), bands = {};
  const band = kind => bands[kind] || (bands[kind] = new THREE.MeshStandardMaterial({ color: kind === 'rain' ? '#2f7fe6' : '#ffd21c', roughness: .6 }));
  function mark(spin, kind, r) { // coloured ring on the tyre: yellow is dry, blue is rain
    let b = spin.getObjectByName('band'); if (!b) { b = new THREE.Group(); b.name = 'band'; for (const z of [.127, -.127]) { const m = new THREE.Mesh(new THREE.TorusGeometry(r * .8, .011, 5, 30), band(kind)); m.position.z = z; b.add(m); } spin.add(b); }
    b.children.forEach(m => { m.material = band(kind); });
  }

  const discGeo = new THREE.CircleGeometry(.3, 24);
  // one crew for one car
  function make(scene, c, spot, room) { // spot: { x, y, z, h, slope } of the box; room: metres from the middle of the car to the garage wall
    const u = c.mesh.userData, g = new THREE.Group(), G = people(c.color), suit = plain, men = [], hubs = u.wheels.map(w => w.turn.position.clone()), wall = Math.max(2, room - .5), L = u.len; scene.add(g);
    // work: where he works, wait: where he waits, face: the point he looks at
    const man = (role, geo, work, wait, face, extra = {}) => { const m = new THREE.Mesh(G.stand, suit); m.castShadow = true; m.position.set(wait[0], 0, wait[1]); g.add(m); const o = { m, role, geo, work, wait, face, step: Math.random() * 6, ...extra }; men.push(o); return o; };
    hubs.forEach((h, i) => {
      const s = Math.sign(h.z), z = Math.abs(h.z), out = s > 0 ? .7 : .45; man('gun', 'gun', [h.x, s * (z + .86)], [h.x, s * (z + .86 + out)], [h.x, 0], { i });
      man('on', 'bend', [h.x + .98, s * (z + .72)], [h.x + 1.0, s * (z + 1.15 + out)], [h.x, h.z], { i }); man('off', 'bend', [h.x - .98, s * (z + .72)], [h.x - 1.0, s * (z + 1.1 + out)], [h.x, h.z], { i });
    });
    const front = man('jackF', 'bend', [L + 1.5, 0], [L + 1.9, .9], [0, 0]), rear = man('jackR', 'bend', [-L - 1.55, 0], [-L - 1.3, 2], [0, 0]);
    man('sign', 'sign', [L + 1.5, 1.7], [L + 1.5, 1.7], [L - 3, .2]); man('fuel', 'bend', [-.05, 1.62], [-.05, Math.min(2.7, wall)], [-.05, 0]);
    const fixers = [1, -1].map(s => man('fix', 'kneel', [L + .55, s * .8], [L + .2 + s * .5, Math.min(3.4, wall)], [L - .4, s * .5]));
    const jacks = [1, -1].map(s => { const j = new THREE.Mesh(jackGeo, plain); j.castShadow = true; j.rotation.y = s > 0 ? Math.PI : 0; g.add(j); return j; });
    const lolly = new THREE.Group(), disc = [0, Math.PI].map(a => { const d = new THREE.Mesh(discGeo, STOP); d.rotation.y = a; d.position.z = a ? -.006 : .006; lolly.add(d); return d; }), rig = new THREE.Mesh(rigGeo, plain); g.add(lolly, rig); rig.position.set(-.05, 0, wall); rig.castShadow = true;
    const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.05, 1, wall - .2), V(.25, .5, wall * .55 + .7), V(.2, .55, 1.75), V(-.05, .72, .92)]), 22, .045, 7), new THREE.MeshStandardMaterial({ color: '#1b1d21', roughness: .8 })); hose.visible = false; g.add(hose);
    const fresh = u.wheels.map(w => { const n = new THREE.Group(); n.add(w.spin.clone()); n.children[0].rotation.set(0, 0, 0); g.add(n); return n; }), old = u.wheels.map(w => { const n = new THREE.Group(); n.add(w.spin.clone()); n.visible = false; g.add(n); return n; });
    const C = { c, g, t: 0, lift: 0, gone: 0, phase: 'wait', shot: 0 };
    const put = q => { g.position.set(q.x, q.y, q.z); g.rotation.order = 'YZX'; g.rotation.set(0, -q.h, q.slope); }; put(spot);
    C.update = (dt, ev) => {
      const car = c.mesh, here = !!c.menu || c.serv > 0, job = c.work || {}, el = c.serv > 0 ? job.time - c.serv : 0; C.t += dt;
      if (here && C.phase === 'wait') { C.phase = 'work'; C.lit = false; put({ x: c.x, y: c.y, z: c.z, h: c.h, slope: car.rotation.z }); }
      if (C.phase === 'work' && !here) { C.phase = 'home'; ev('go'); }
      if (C.phase === 'home') { C.gone += dt; }
      const on = c.serv > 0, tyres = on && job.t, fuel = on && job.f, fix = on && job.r;
      // the four wheels: guns, off, on, guns. All within 2.5 seconds
      const up = tyres ? span(el, .05, .35) * (1 - span(el, 2.2, 2.45)) : 0; C.lift = up * .13; car.position.y += C.lift;
      if (tyres) for (const [k, at] of [[1, .05], [2, .3], [4, 1.55], [8, 2.42]]) if (el >= at && !(C.shot & k)) { C.shot |= k; ev(k === 1 || k === 8 ? 'jack' : 'gun'); }
      if (!on) C.shot = 0;
      const offP = tyres ? span(el, .62, 1.0) : 0, onP = tyres ? span(el, 1.0, 1.5) : 0;
      u2().forEach((w, i) => {
        const h = hubs[i], s = Math.sign(h.z), out = s * (Math.abs(h.z) + .62), a = men.find(m => m.role === 'on' && m.i === i), b = men.find(m => m.role === 'off' && m.i === i);
        if (job.t && on) { w.spin.visible = !tyres || offP <= 0 || onP >= 1; if (onP >= 1) mark(w.spin, job.t, u.r); } else w.spin.visible = true;
        old[i].visible = tyres && offP > 0 || C.phase === 'home' && C.changed; if (tyres) C.changed = true;
        if (tyres) { const k = offP, side = span(el, .85, 1.25); old[i].position.set(h.x - .62 * side, u.r + C.lift * (1 - side) + .1 * Math.sin(k * 3.14), h.z + (out - h.z) * k); old[i].children[0].rotation.z = w.spin.rotation.z; }
        else if (old[i].visible) old[i].position.set(b.m.position.x + .1, u.r, b.m.position.z - s * .3);
        const hold = C.phase === 'work' ? [a.m.position.x - .52, a.m.position.z - s * .02] : [a.m.position.x - .36, a.m.position.z];
        fresh[i].visible = C.phase !== 'home' && onP < 1 || C.phase === 'home' && !C.changed; if (tyres && onP >= 1) fresh[i].visible = false;
        fresh[i].position.set(hold[0] + (h.x - hold[0]) * onP, u.r + .28 * (1 - onP) + C.lift * onP, hold[1] + (h.z - hold[1]) * onP); if (C.kind !== (job.t || '') && on && job.t) mark(fresh[i].children[0], job.t, u.r);
      }); if (on && job.t) C.kind = job.t;
      // people
      for (const o of men) {
        const busy = C.phase === 'work' && (on ? { gun: job.t, on: job.t, off: job.t, jackF: job.t, jackR: job.t, fuel: job.f, fix: job.r, sign: true }[o.role] : ['gun', 'on', 'off', 'sign'].includes(o.role)), to = busy ? o.work : o.wait, m = o.m, dx = to[0] - m.position.x, dz = to[1] - m.position.z, d = Math.hypot(dx, dz), v = 4.6 * dt;
        if (o.role === 'jackR' && busy && !o.around && m.position.z > 1.2 && m.position.x > -L - 1) o.around = true;
        if (d > .04) { const k = Math.min(1, v / d); m.position.x += dx * k; m.position.z += dz * k; o.step += dt * 13; }
        const move = d > .3, f = o.face; m.geometry = move ? (Math.sin(o.step) > 0 ? G.runA : G.runB) : busy || o.role === 'sign' || o.role === 'gun' && C.phase === 'wait' ? G[o.geo] : G.stand; m.rotation.y = move ? -Math.atan2(dz, dx) : -Math.atan2(f[1] - m.position.z, f[0] - m.position.x);
        m.position.y = move ? Math.abs(Math.sin(o.step)) * .05 : 0; const shoot = o.role === 'gun' && tyres && (el > .3 && el < .62 || el > 1.55 && el < 2.05); if (shoot || o.role === 'fix' && fix && !move) { m.position.x += (Math.random() - .5) * .02; m.position.y = Math.random() * .015; }
      }
      const sg = men.find(m => m.role === 'sign').m; disc.forEach(d => { d.material = C.phase === 'home' ? GO : STOP; }); lolly.position.set(sg.position.x + Math.cos(-sg.rotation.y) * .38, 1.98, sg.position.z + Math.sin(-sg.rotation.y) * .38); lolly.rotation.y = -Math.PI / 2 + sg.rotation.y + Math.PI;
      jacks.forEach((j, i) => { const m = (i ? rear : front).m, s = i ? -1 : 1; j.position.set(m.position.x - s * .5, up * .1, m.position.z); j.rotation.z = -up * .08; });
      const fl = men.find(m => m.role === 'fuel').m; hose.visible = !!fuel && Math.abs(fl.position.z - 1.62) < .12 && c.serv > .25;
      if (fix && Math.random() < dt * 22) ev('spark', fixers[Math.random() * 2 | 0].m);
      return C.gone < 3.2;
    };
    const u2 = () => c.mesh.userData.wheels;
    C.clear = () => { scene.remove(g); hose.geometry.dispose(); c.mesh.userData.wheels.forEach(w => { w.spin.visible = true; }); };
    return C;
  }
  return { make, mark };
})();
