// Corsa Octane: the parts from the tuning garage that you can see: wings, coloured wheels, stripes, lights under the car and flames
const Tune = (() => {
  const LOOKS = { rim: { name: 'Wheels', cost: 1500, cols: ['#e6e8ea', '#17181b', '#d4a535', '#d8322a', '#2d6fd0', '#25c05a', '#ff6ac0', '#ff7a1a'] }, stripe: { name: 'Stripes', cost: 1000, cols: ['#f4f1e8', '#14171c', '#ffc82e', '#d8322a', '#3a7be0', '#25c05a'] }, glow: { name: 'Lights under the car', cost: 4000, cols: ['#2f8dff', '#ff2ad0', '#25e06a', '#ff3020', '#ffb020', '#9a4dff'] }, fire: { name: 'Flames from the exhaust', cost: 2500 } };
  const rims = {}, rim = c => rims[c] || (rims[c] = new THREE.MeshStandardMaterial({ color: c, roughness: .3, metalness: .55 }));
  let halo = null; const glowTex = () => { if (halo) return halo; const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.scale(1, .5); const q = g.createRadialGradient(64, 64, 18, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.55, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return halo = new THREE.CanvasTexture(c); };
  // a wing in three sizes on the back of any car. top: how high the body is there
  function wing(add, W, x0, top, half, size, paint, dark) {
    const h = [.17, .33, .56][size - 1], chord = [.26, .38, .46][size - 1], span = Math.min(half, .98) * [1.7, 1.9, 2.06][size - 1], x = x0 + .24, y = top + h; add(Pico.foil(chord, span, .1), size > 1 ? dark : paint, x, y, 0, W); if (size > 2) add(Pico.foil(chord * .55, span, .18), paint, x - .24, y + .17, 0, W).rotation.z = -.3;
    for (const s of [1, -1]) { add(new THREE.BoxGeometry(chord * .55, h + .1, .025), dark, x + .06, top + h / 2 - .06, s * span * .3, W); if (size > 1) add(new THREE.BoxGeometry(chord * 1.35, [0, .16, .36][size - 1], .02), paint, x - .03, y + (size > 2 ? .06 : 0), s * span / 2, W); }
  }
  function extras(car, tune, len, half) { // things that shine: not part of the body, so they never get dents
    const u = car.userData, back = u.back; if (tune.glow) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(len * 2.9, 4.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex(), color: tune.glow, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.position.y = .035; m.renderOrder = 2; car.add(m);
      const t = new THREE.MeshBasicMaterial({ color: new THREE.Color(tune.glow).multiplyScalar(2.2) }); for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(len * .74, .03, .03), t); b.position.set(0, .15, s * (half - .01)); car.add(b); }
    }
    if (tune.fire) { const g = u.fire = new THREE.Group(), a = new THREE.MeshBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending }), b = new THREE.MeshBasicMaterial({ color: '#8ec8ff', transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending }); for (const s of [1, -1]) for (const [m, r, l] of [[a, .11, .8], [b, .06, .36]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(r, l, 12).rotateZ(Math.PI / 2).translate(-l / 2, 0, 0), m); c.position.set(back - .02, .34, s * Math.min(.5, half * .5)); g.add(c); } g.visible = false; car.add(g); }
  }
  // the exhaust spits fire when you change gear or lift the gas
  function burn(c, dt) { const f = c.mesh.userData.fire; if (!f) return; const gas = c.inp.gas > .3; if (c.gear > (c.fg || 0) && c.gear > 1 && c.speed > 8 || c.fgas && !gas && c.rpm > .5) c.fireT = .22; c.fg = c.gear; c.fgas = gas; c.fireT = Math.max(0, (c.fireT || 0) - dt); f.visible = c.fireT > 0 && Math.random() < .85; if (f.visible) f.scale.set(.6 + Math.random() * .8, .8 + Math.random() * .4, 1); }
  return { LOOKS, rim, wing, extras, burn };
})();
