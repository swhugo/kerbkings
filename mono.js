// Corsa Octane: the Grand Prix cars. Wings, side pods, engine cover, floor and halo, all shaped after photos of real ones.
const Mono = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  // how the teams are different. pod: side pods as [x, half width, bottom, top], fin: shark fin on the engine cover
  const PODS = {
    slide: [[-1.62, .05, .12, .2], [-1.2, .12, .12, .32], [-.6, .21, .14, .5], [0, .235, .2, .585], [.34, .2, .3, .6], [.44, .16, .36, .56]], // the top runs down to the floor
    high: [[-1.62, .06, .14, .36], [-1.2, .13, .13, .48], [-.6, .21, .14, .57], [0, .23, .18, .61], [.34, .2, .28, .61], [.44, .16, .34, .57]],
    slim: [[-1.62, .04, .12, .24], [-1.2, .09, .12, .36], [-.6, .155, .14, .48], [0, .175, .18, .56], [.3, .16, .28, .58], [.4, .13, .34, .55]]
  };
  const COVER = [[-2.3, .035, .34, .47], [-1.95, .07, .34, .62], [-1.5, .115, .36, .82], [-1.05, .15, .42, .99], [-.8, .155, .5, 1.055], [-.66, .13, .6, 1.05]];
  // a wing blade with a rounded front edge. path(u) with u from -1 to 1 gives { x, y, z, c: depth, tilt }
  function blade(path, n = 28, thick = .11) {
    const P = [], U = [], I = [], sec = [[.5, 0], [.46, .5], [.3, .9], [0, 1], [-.3, .6], [-.5, .08], [-.5, -.05], [-.25, .05], [.1, -.15], [.4, -.35]], m = sec.length;
    for (let i = 0; i <= n; i++) { const q = path(i / n * 2 - 1), cs = Math.cos(q.tilt), sn = Math.sin(q.tilt); for (const [a, b] of sec) { const x = a * q.c, y = b * thick * q.c - .05 * q.c * (1 - 4 * a * a); P.push(q.x + x * cs - y * sn, q.y + x * sn + y * cs, q.z); U.push(i / n, a + .5); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I.push(a, b, a + m, b, b + m, a + m); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  const flatShape = (pts, d, b = .004) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2 }); };
  // the front wing: four blades that sweep back and rise to the ends. put(geometry, material, x, y, z)
  function front(put, main, second, dark) {
    for (let k = 0; k < 4; k++) put(blade(u => { const a = Math.abs(u); return { x: 2.5 - .3 * a ** 1.4 - k * .098, y: .105 + k * .043 + .035 * a ** 3 - .02 * Math.exp(-((a / .16) ** 2)) * (k ? 0 : 1), z: u * .95, c: .125 * (1 - .15 * a) * (k ? 1 : 1.25), tilt: -.08 - k * .13 }; }), k === 0 ? dark : k === 3 ? second : main, 0, 0, 0);
    for (const s of [1, -1]) { put(flatShape([[2.3, .07], [2.28, .15], [2.1, .27], [1.83, .33], [1.8, .3], [1.82, .07]], .012), main, 0, 0, s * .955 - .006); put(flatShape([[2.3, .07], [1.82, .07], [1.82, .085], [2.29, .09]], .07), dark, 0, 0, s * .985 - .035); }
  }
  // the halo above the driver, [x, y, z] on the car
  const HALO = [[-.74, .8, .3], [-.6, .915, .31], [-.35, .985, .305], [-.05, .995, .25], [.1, .985, .14], [.15, .98, 0], [.1, .985, -.14], [-.05, .995, -.25], [-.35, .985, -.305], [-.6, .915, -.31], [-.74, .8, -.3]], POST = [[.14, .975, 0], [.24, .86, 0], [.4, .66, 0]];
  const tube = (pts, r, n = 40, ring = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, ring);

  function body({ S, shape, add, piece, loft, lerpS, skinOf, art, paint, M, flat, cabin, pole, fine, box }) {
    const F = S.fan, main = flat(F.main), second = flat(F.second), x0 = S.b[0][0], pods = PODS[S.pods || 'slide'], in1 = x => .175 * soft((-x - .1) / 1.5), side = x => .475 - in1(x);
    // engine cover with the air hole behind the helmet, a fin and the camera
    add(skinOf(loft(COVER, COVER[0][0], COVER[5][0], 2.5, fine ? 40 : 20, fine ? 44 : 20)), art);
    const ring = add(new THREE.TorusGeometry(.1, .021, 10, 30), main, -.655, .925, 0); ring.rotation.y = PI / 2; ring.scale.set(.95, 1.02, 1); const hole = add(new THREE.CircleGeometry(.1, 24), M.black, -.65, .925, 0); hole.rotation.y = PI / 2; add(new THREE.BoxGeometry(.012, .19, .012), M.dark, -.645, .925, 0);
    if (S.fin) add(flatShape([[-1.0, .97], [-1.35, 1.0], [-2.1, .9], [-2.16, .56], [-1.5, .74]], .01, .003), second, 0, 0, -.005);
    add(new THREE.BoxGeometry(.13, .04, .05), M.dark, -.84, 1.1, 0); add(new THREE.CapsuleGeometry(.022, .19, 4, 10).rotateX(PI / 2), flat(S.cam || '#ffd21c'), -.82, 1.13, 0);
    // side pods: under them the car is thinner, at the back they come close to the engine
    for (const s of [1, -1]) {
      const g = loft(pods, pods[0][0], pods[5][0], 3.2, fine ? 34 : 18, fine ? 40 : 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), low = 1 - soft((y - .15) / .3); p.setZ(i, p.getZ(i) * (1 - .3 * low * soft((x + 1) / 1.1)) + s * (side(x) - .05 * low * soft((x + 1) / 1.1))); } g.computeVertexNormals(); add(skinOf(g), art);
      const e = pods[5], hw = e[1] * .86, hh = (e[3] - e[2]) / 2 * .8, h = add(new THREE.CapsuleGeometry(hh, 2 * hw - 2 * hh, 5, 16).rotateX(PI / 2), M.black, e[0] - .035, (e[2] + e[3]) / 2, s * side(e[0])); h.scale.x = .6; for (let i = -1; i < 2; i++) add(new THREE.BoxGeometry(.01, hh * 1.7, .008), M.dark, e[0] + .026, (e[2] + e[3]) / 2, s * side(e[0]) + i * hw * .5);
      if (fine) for (let i = 0; i < 5; i++) { const x = -.5 - i * .1, q = lerpS(pods, x), l = add(new THREE.BoxGeometry(.05, .012, q[1] * .8), M.black, x, q[3] + .002, s * side(x)); l.rotation.z = -.35; } // cooling slits
      // mirror on two thin arms
      const mz = s * .5; add(new THREE.SphereGeometry(.5, 18, 12), paint, .16, .8, mz).scale.set(.1, .085, .2); add(new THREE.BoxGeometry(.006, .055, .16), M.chrome, .115, .8, mz); pole([.16, .79, s * .44], [.2, .62, s * .3], .009, M.dark); pole([.16, .77, s * .53], [.2, .58, s * .45], .008, M.dark);
      // suspension and brakes
      for (const x of S.ax) { const front = x > 0, i = front ? .19 : .13, o = .72, hi = front ? .5 : .46; for (const [dx, y, y2] of [[.3, hi, .47], [-.24, hi, .47], [.26, .21, .23], [-.28, .21, .23]]) pole([x + dx, y, s * i], [x, y2, s * o], .0145, M.dark); pole([x + (front ? -.06 : .1), front ? .24 : .5, s * i], [x, front ? .44 : .22, s * o], .012, M.dark); if (!front) pole([x, .34, s * .1], [x, .35, s * o], .026, M.steel); const b = add(new THREE.CylinderGeometry(S.r * .6, S.r * .6, .07, 26).rotateX(PI / 2), M.black, x, S.r, s * .7); if (fine) add(flatShape([[-.1, -.12], [.13, -.1], [.12, .1], [-.02, .13]], .05), M.dark, x + .16, S.r, s * .63 - .025); }
      // floor edge that curls up, and small guide plates
      add(new THREE.BoxGeometry(1.5, .055, .012), M.dark, -.42, .1, s * .76); for (let i = 0; i < 3; i++) { const v = add(flatShape([[0, 0], [.34, 0], [.26, .17], [.06, .2]], .008, .002), M.dark, .34 + i * .05, .075, s * (.38 + i * .11)); v.rotation.y = s * -.12; }
    }
    { const pts = [[.72, .2], [.62, .52], [.4, .74], [-.95, .77], [-1.12, .6], [-1.9, .5], [-2.32, .5]], s = new THREE.Shape(); [...pts, ...pts.slice().reverse().map(([x, z]) => [x, -z])].forEach(([x, z], i) => s[i ? 'lineTo' : 'moveTo'](x, z)); add(new THREE.ExtrudeGeometry(s, { depth: .024, bevelEnabled: false }).rotateX(PI / 2), M.black, 0, .09, 0); }
    for (const z of [.46, .3, .13, -.13, -.3, -.46]) add(flatShape([[-1.75, .1], [-2.36, .1], [-2.36, .28], [-2.2, .27]], .008, .002), M.dark, 0, 0, z); const dif = add(new THREE.BoxGeometry(.66, .014, .96), M.black, -2.06, .2, 0); dif.rotation.z = -.29;
    // the cockpit opening: soft edge around the driver
    add(tube([[.2, .655, 0], [.13, .665, .19], [-.2, .685, .255], [-.52, .71, .24], [-.66, .73, .1], [-.66, .73, -.1], [-.52, .71, -.24], [-.2, .685, -.255], [.13, .665, -.19], [.2, .655, 0]], .026, 60, 8), M.black); for (const s of [1, -1]) add(new THREE.CapsuleGeometry(.05, .22, 4, 10).rotateZ(PI / 2), M.dark, -.5, .755, s * .215);
    if (fine) add(new THREE.BoxGeometry(.012, .06, .3).translate(0, .03, 0), M.glass, .2, .655, 0).rotation.z = .5;
    add(tube(HALO, .029, 56), S.halo ? main : M.dark, 0, 0, 0, cabin); add(tube(POST, .021, 14), S.halo ? main : M.dark, 0, 0, 0, cabin);
    // wings
    const W = piece('wing'), N = piece('front'); front((g, m, x, y, z) => add(g, m, x, y, z, N), S.lightWing ? second : paint, main, M.black);
    add(blade(u => { const a = Math.abs(u); return { x: x0 + .16, y: .83 - .05 * soft((a - .72) / .28) + .02 * (1 - a * a), z: u * .73, c: .3, tilt: -.12 }; }, 30, .12), M.black, 0, 0, 0, W); add(blade(u => ({ x: x0 + .1, y: .47 + .05 * (1 - u * u), z: u * .7, c: .17, tilt: -.22 }), 20), M.dark, 0, 0, 0, W);
    for (const s of [1, -1]) { add(flatShape([[x0 + .36, .82], [x0 + .33, .99], [x0 + .22, 1.04], [x0 - .16, 1.04], [x0 - .2, .98], [x0 - .17, .72], [x0 - .06, .55], [x0 - .02, .26], [x0 + .14, .26], [x0 + .2, .62]], .014), paint, 0, 0, s * .745 - .007, W); add(flatShape([[x0 + .1, .3], [x0 + .22, .3], [x0 + .24, .8], [x0 + .13, .83]], .014, .003), M.dark, 0, 0, s * .075 - .007, W); }
    const flap = add(blade(u => ({ x: x0 - .055, y: .945, z: u * .73, c: .19, tilt: -.95 }), 12, .1), paint, 0, 0, 0, W); add(new THREE.CapsuleGeometry(.022, .16, 4, 10).rotateZ(PI / 2), M.dark, x0 + .06, .985, 0, W);
    // the name: along the side pods, on the wing and its ends
    if (fine) {
      const mat = kind => new THREE.MeshStandardMaterial({ map: Looks.sign(shape, kind), transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -4 }), put = (g, kind, to) => { const d = add(g, mat(kind), 0, 0, 0, to); d.castShadow = false; return d; };
      const out = (x, y) => { const [, w, a, b] = lerpS(pods, x), low = 1 - soft((y - .15) / .3), k = low * soft((x + 1) / 1.1), t = Math.abs((y - (a + b) / 2) / ((b - a) / 2)); return w * Math.max(.02, 1 - Math.min(1, t) ** 3.2) ** (1 / 3.2) * (1 - .3 * k) + side(x) - .05 * k; };
      for (const s of [1, -1]) { const g = new THREE.PlaneGeometry(.92, .23, 36, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = -.2 + s * p.getX(i), y = .385 + p.getY(i); p.setXYZ(i, x, y, s * (out(x, y) + .007)); } g.computeVertexNormals(); put(g, 'side'); const e = new THREE.PlaneGeometry(.36, .223); if (s < 0) e.rotateY(PI); put(e.translate(x0 + .06, .875, s * .762), 'end', W); }
      const b = new THREE.PlaneGeometry(1.36, .17); b.rotateY(-PI / 2); b.rotateZ(.62); put(b.translate(x0 - .075, .932, 0), 'back', W);
    }
  }
  // what the driver sees of the car: cockpit edges, halo, and the wing in front. Everything hangs in car metres
  function inside(put, S, paint, flat, dark, black) {
    for (const s of [1, -1]) { put(tube([[.3, .62, s * .2], [.1, .66, s * .275], [-.2, .68, s * .31], [-.6, .7, s * .33]], .034, 24), paint); put(tube([[.26, .615, s * .17], [.08, .65, s * .245], [-.2, .665, s * .272], [-.6, .68, s * .29]], .021, 24), black); }
    put(tube(HALO.map(([x, y, z]) => [x, y + .03, z]), .018, 56), S.halo ? flat(S.fan.main) : dark); put(tube([[.15, 1.012, 0], ...POST.slice(1)], .0125, 14), S.halo ? flat(S.fan.main) : dark);
    const n = new THREE.Group(); front((g, m, x, y, z) => { const q = put(g, m, n); q.position.set(x, y, z); }, S.lightWing ? flat(S.fan.second) : paint, flat(S.fan.main), black); return n;
  }
  return { body, inside };
})();
