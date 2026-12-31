// Corsa Octane: menus, racing, cameras, sound
(() => {
  const $ = s => document.querySelector(s), { CARS, DRIVERS, TRACKS, CAREER, clamp } = P;
  const menu = $('#menu'), over = $('#over'), box = $('#over>div');
  const fmt = t => t == null ? '–' : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
  const cr = n => n.toLocaleString('en') + ' cr', nth = n => n + (['st', 'nd', 'rd'][n - 1] || 'th');
  const COLORS = ['#e8b820', '#d8322a', '#e8742a', '#2f8f83', '#3a62b5', '#6b3fa0', '#e07ba0', '#3c8a4a', '#f0ece2', '#23262b'];
  const LEAGUES = [
    { id: 0, name: 'Rookie', text: 'Slow cars, friendly drivers', prize: 1800, cars: [0, 7, 1, 0, 0], skill: [.7, .84] },
    { id: 1, name: 'Pro', text: 'You need a stronger car', prize: 4500, cars: [2, 3, 9, 10, 8], skill: [.8, .92] },
    { id: 2, name: 'Elite', text: 'Race cars, no mercy', prize: 11000, cars: [5, 4, 11, 6, 5], skill: [.86, .96] }];
  const SHARE = [1, .6, .4, .28, .2, .15], POINTS = [10, 7, 5, 3, 2, 1], LIST = [...CARS].sort((a, b) => a.price - b.price), VIEWS = ['Behind the car', 'Cockpit', 'Front bumper'];
  const DRIFT = [['Gold', 3000, 3000], ['Silver', 1500, 1500], ['Bronze', 500, 800]], DRIFT_TIME = 90;
  const MEDALS = [['Gold', 1, 3000], ['Silver', 1.06, 1500], ['Bronze', 1.14, 800]];

  // ---------- saved game ----------
  let save = { cr: 2000, owned: { pico: { up: {}, color: Models.CUP } }, cur: 'pico', medals: {}, best: {}, ghost: {}, cups: {}, drift: {}, sound: true, driver: 'mira', cam: 0, custom: [], career: {} };
  try { save = Object.assign(save, JSON.parse(localStorage.kerbkings || '{}')); } catch { }
  if (!save.cupPaint) { save.cupPaint = true; if (save.owned.pico) save.owned.pico.color = Models.CUP; } // everybody gets the new race paint once
  if (save.owned.safety) { // this car is not in the game any more: the money comes back
    const up = save.owned.safety.up || {}; save.cr += 75000; for (const k in up) for (let l = 0; l < up[k]; l++) save.cr += P.upgradePrice({ price: 75000 }, l); delete save.owned.safety; if (save.cur === 'safety') save.cur = Object.keys(save.owned)[0]; if (save.netCar === 'safety') delete save.netCar;
  } delete save.safety;
  save.tracks = save.tracks || {}; const hasTrack = i => !TRACKS[i].price || !!save.tracks[TRACKS[i].id];
  const seen = () => LIST.filter(c => !c.own || save.owned[c.id]), BOTS = LIST.filter(c => !c.own), level = id => BOTS.filter(c => c.price <= carOf(id).price).length - 1; // the friends' cars are secret, and computer drivers do not get them
  const store = () => { try { localStorage.kerbkings = JSON.stringify(save); } catch { } };
  const SKILLS = DRIVERS.slice(); // the built-in drivers, their skills can be used for your own drivers
  const useSkill = (d, id) => { const k = SKILLS.find(s => s.id === id) || SKILLS[0]; d.skill = k.id; d.perk = k.perk; d.b = k.b; return d; };
  save.custom.forEach(d => DRIVERS.push(useSkill(d, d.skill)));
  const driverOf = id => DRIVERS.find(d => d.id === id) || DRIVERS[0], carOf = id => CARS.find(c => c.id === id), mine = () => save.owned[save.cur];
  const tuneOf = o => o ? { wing: o.up && o.up.wing || 0, ...o.look } : {}; // the bought parts you can see
  const trackOf = i => Stunt.PLACES[i] ? Stunt.PLACES[i].def : TRACKS[i];

  // ---------- graphics ----------
  const renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: true });
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.45; // light like in a camera
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setScissorTest(true); Models.shadows(renderer);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const pm = new THREE.PMREMGenerator(renderer);
  const envs = {};
  function envOf(theme, t) { const k = theme + t; if (envs[k]) return envs[k]; const s = new THREE.Scene(); s.add(World.sky(World.palette(World.THEMES[theme], t))); const g = new THREE.Mesh(new THREE.CircleGeometry(2000, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(World.THEMES[theme].land).multiplyScalar(1 - .8 * t) })); g.rotation.x = -Math.PI / 2; g.position.y = -30; s.add(g); return envs[k] = pm.fromScene(s, 0, 1, 3000).texture; }
  function envReal(k) { const n = 'real' + Real.now + k; if (envs[n]) return envs[n]; const s = new THREE.Scene(), d = Real.sky(), t = Real.LOOKS[Real.now].tint; d.material.uniforms.uTint.value.setRGB(...(k ? [t[0] * .72, t[1] * .49, t[2] * .36] : t)); s.add(d); return envs[n] = pm.fromScene(s, 0, 1, 3000).texture; }
  function envTown() { // the harbour at night: dark sky, a warm glow, rows of lamps and windows to shine in the paint
    if (envs.town) return envs.town; const s = new THREE.Scene(); s.add(World.sky(World.palette(World.THEMES.city, 1))); const box = new THREE.BoxGeometry(1, 1, 1), add = (c, k, x, y, z, a, b, d, r) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.scale.set(a, b, d); m.rotation.y = r || 0; s.add(m); };
    add('#2b2723', 1, 0, -12, 0, 900, .1, 900); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 70 + i % 7 * 9, h = 14 + (i * 37 % 40); add('#0c0d10', 1, Math.cos(a) * r, h / 2 - 8, Math.sin(a) * r, 13, h, 13, -a); for (let k = 0; k < 5; k++) add(k % 3 ? '#ffb060' : '#bcd8ff', 2.2, Math.cos(a) * (r - 7), -4 + (k * 13 + i * 5) % h, Math.sin(a) * (r - 7), .3, 1.4, 3 + k, -a); } for (const x of [-5, 5]) for (let z = -60; z <= 60; z += 20) add('#ffd9a0', 16, x, 8, z, 1.2, .2, 2.6); return envs.town = pm.fromScene(s, .01, .5, 3000).texture;
  }
  function envRain() { // grey clouds all around, so a wet road shines grey and not blue
    if (envs.rain) return envs.rain; const s = new THREE.Scene(), g = new THREE.SphereGeometry(500, 32, 20), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 500, v = y < 0 ? .16 : .55 + .55 * Math.min(1, y * 1.6); c.set([v * .97, v, v * 1.04], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); return envs.rain = pm.fromScene(s, 0, 1, 3000).texture;
  }
  const mkCam = () => new THREE.PerspectiveCamera(62, 1, .25, 5200);

  // showroom
  const room = new THREE.Scene(), roomCam = mkCam(); room.background = new THREE.Color('#2a2e35'); room.fog = new THREE.Fog('#2a2e35', 12, 34);
  {
    const s = new THREE.Scene(); s.background = new THREE.Color('#3a3f47'); const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.8, 4.5) });
    for (const x of [-3, 0, 3]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, .1, 9), lm); m.position.set(x, 5, 0); s.add(m); } room.environment = pm.fromScene(s, .03).texture;
    const f = new THREE.Mesh(new THREE.CircleGeometry(40, 48), Models.std('#2a2e35', .6, .1)); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; room.add(f);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.4, .12, 64), Models.std('#7d8187', .5)); ring.position.y = .06; ring.receiveShadow = true; room.add(ring);
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, m = new THREE.Mesh(new THREE.BoxGeometry(.3, .1, .55), Models.std(i % 2 ? '#d8322a' : '#f4f1e8', .6)); m.position.set(Math.cos(a) * 3.6, .05, Math.sin(a) * 3.6); m.rotation.y = -a; room.add(m); }
    const l = new THREE.SpotLight('#fff3df', .9, 30, .6, .6, 1); l.position.set(5, 9, 6); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.0005; room.add(l, l.target);
  }
  const table = new THREE.Group(); table.position.y = .12; room.add(table); let shown = '';
  function show(id, color, dr = save.driver) { const tune = !two ? tuneOf(save.owned[id]) : {}, k = id + color + dr + JSON.stringify(tune); if (k === shown) return; shown = k; table.clear(); table.add(Models.car(carOf(id).shape, color, undefined, false, undefined, tune)); const p = Models.person(driverOf(dr)); p.position.set(.9, 0, 1.75); p.rotation.y = -Math.PI / 2; table.add(p); }
  // small pictures of cars and drivers for the menus, each drawn once
  const pics = {};
  const EMPTY = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="160"/>') + '#', todo = [];
  function pic(kind, id) { if (pics[id]) return pics[id]; const s = EMPTY + kind + '.' + id; if (!todo.some(q => q[0] === s)) { todo.push([s, kind, id]); if (todo.length === 1) setTimeout(nextPic, 30); } return s; } // empty first, drawn a moment later, so the menus open at once
  function nextPic() {
    if (!todo.length) return; if (G) return void setTimeout(nextPic, 500); const [s, kind, id] = todo[0], im = [...document.querySelectorAll('img')].filter(i => i.getAttribute('src') === s);
    if (im.length) { try { const u = drawPic(kind, id); im.forEach(i => { i.src = u; }); } catch (e) { console.warn(e); } } todo.shift(); if (todo.length) setTimeout(nextPic, im.length ? 30 : 0);
  }
  function drawPic(kind, id) {
    const o = kind === 'car' ? Models.car(carOf(id).shape, save.owned[id] ? save.owned[id].color : carOf(id).color, undefined, false, undefined, tuneOf(save.owned[id])) : Models.person(driverOf(id)), cam = new THREE.PerspectiveCamera(kind === 'car' ? 19 : 24, 1.6, .1, 60), r = renderer.getPixelRatio();
    if (kind === 'car') { cam.position.set(8.5, 3.6, 9); cam.lookAt(0, .72, 0); } else { cam.position.set(2.6, 1.6, .7); cam.lookAt(0, 1.45, 0); }
    cam.aspect = 1.6; cam.updateProjectionMatrix(); table.visible = false; o.position.y = kind === 'car' ? .12 : 0; room.add(o); const w = 256, h = 160;
    size(); renderer.setViewport(0, 0, w / r, h / r); renderer.setScissor(0, 0, w / r, h / r); renderer.render(room, cam); room.remove(o); table.visible = true;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const src = renderer.domElement; c.getContext('2d').drawImage(src, 0, src.height - h, w, h, 0, 0, w, h); return pics[id] = c.toDataURL('image/jpeg', .85);
  }

  // ---------- keys ----------
  const keys = {}, touch = [{}, {}]; let two = false;
  const MAPS = {
    solo: { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], gas: ['ArrowUp', 'KeyW'], brake: ['ArrowDown', 'KeyS'], hand: ['Space'], cam: ['KeyC'], reset: ['KeyR'], trick: 'GHJKLB' },
    p1: { left: ['KeyA'], right: ['KeyD'], gas: ['KeyW'], brake: ['KeyS'], hand: ['Space'], cam: ['KeyC'], reset: ['KeyR'], trick: 'FGHVBN' },
    p2: { left: ['ArrowLeft'], right: ['ArrowRight'], gas: ['ArrowUp'], brake: ['ArrowDown'], hand: ['ShiftRight', 'Enter'], cam: ['Period'], reset: ['Comma'], trick: 'JKLUIO' }
  };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (G && !paused && /^(Arrow|Space|Enter)/.test(e.code)) e.preventDefault();
    if (e.repeat) return; keys[e.code] = 1; audioOn();
    if (e.code === 'KeyM') { save.sound = !save.sound; store(); }
    if (!G) return;
    if (e.code === 'Escape' && !G.over) return paused ? resume() : pause();
    if (!paused) for (const v of G.views) { if (v.map.cam.includes(e.code)) nextCam(v); if (v.map.reset.includes(e.code) && G.go && !v.car.done && !v.car.menu && !v.car.serv) P.rescue(G.T, v.car); }
  });
  addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; if (G && !paused && !G.over && G.mode !== 'net') pause(); });
  for (const t of ['pointerdown', 'pointerup', 'click']) addEventListener(t, () => audioOn()); // an iPad only allows sound after the finger goes up
  // ---------- finger buttons (iPad): one set for each player ----------
  let fingers = matchMedia('(pointer:coarse)').matches, device = ''; // device: what you chose at the beginning, ipad or laptop
  addEventListener('pointerdown', e => { const f = e.pointerType !== 'mouse' || device === 'ipad'; if (f !== fingers) { fingers = f; if (G) pads(true); } }, true);
  for (const t of ['touchstart', 'touchmove']) $('#touch').addEventListener(t, e => e.preventDefault(), { passive: false });
  const tapKey = code => { for (const t of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(t, { code, bubbles: true })); };
  // how to steer with the fingers. Two players cannot tilt one iPad, and without the sensor the wheel takes over
  const steerWay = () => { const w = save.steer || 'buttons'; return w === 'tilt' && (two || Steer.tilt.state !== 'ok') ? 'wheel' : w; }, steerFeel = () => save.steerFeel || 'normal';
  addEventListener('click', () => { if (save.steer === 'tilt' && fingers && !Steer.tilt.state) Steer.ask(); }); // an iPad asks again after every visit, and only after a tap
  Steer.onchange(() => { if (G) { pads(true); if (Steer.tilt.state !== 'ok' && fingers && !two) say(G.views[0], 'Tilting does not work here<small>Use the steering wheel on the screen</small>', 3); } if (steerPage) steerPage(); });
  let steerPage = null;
  function pads(on) {
    const box = $('#touch'); on = on && fingers; box.innerHTML = ''; box.hidden = !on; document.body.classList.toggle('touch', on); const way = steerWay(); document.body.classList.toggle('wheely', on && way === 'wheel'); document.body.classList.toggle('tilty', on && way === 'tilt'); touch[0] = {}; touch[1] = {}; if (!on) return;
    G.views.forEach((v, i) => {
      const d = document.createElement('div'), b0 = 18; d.className = 'tp'; d.style.top = (two ? (i + 1) * 50 : 100) + '%'; box.append(d);
      const add = (name, css, down, up, small) => { const b = document.createElement('button'); b.textContent = name; b.style.cssText = css; if (small) b.className = 's'; b.onpointerdown = e => { b.setPointerCapture(e.pointerId); b.classList.add('down'); down(); }; b.onpointerup = b.onpointercancel = () => { b.classList.remove('down'); if (up) up(); }; d.append(b); };
      const hold = (name, k, css) => add(name, css, () => { touch[i][k] = 1; }, () => { touch[i][k] = 0; });
      if (way === 'buttons') { hold('Left', 'left', `left:18px;bottom:${b0}px`); hold('Right', 'right', `left:114px;bottom:${b0}px`); }
      if (way === 'wheel') d.append(Steer.wheel(two ? `left:16px;bottom:12px;width:150px;height:150px` : `left:22px;bottom:20px;width:210px;height:210px`, steerFeel, x => { touch[i].steer = x; }));
      // the pedals: brake left, gas right. When you tilt, your left thumb is free, so the brake goes to the left side of the screen
      const gw = two ? 84 : 108, bw = two ? 88 : 118, bh = two ? 92 : 122, side = 18 + gw + 12;
      d.append(Steer.pedal({ id: 'pb' + i, name: 'Brake', color: '#d8322a', w: bw, h: bh, css: `${way === 'tilt' ? 'left:18' : 'right:' + side}px;bottom:${b0}px` }, x => { touch[i].brake = x; }),
        Steer.pedal({ id: 'pg' + i, name: 'Gas', color: '#c98a00', w: gw, h: two ? 128 : 176, up: G.stunt ? 'Trick' : 'Drift', uh: two ? 62 : 84, css: `right:18px;bottom:${b0}px` }, (x, top) => { touch[i].gas = x; touch[i].hand = top ? 1 : 0; }));
      const up = way === 'wheel' ? (two ? 148 : 226) : way === 'tilt' ? 18 : 98, row = two || way === 'tilt' ? b0 : b0 + bh + 14, x0 = two ? side + bw + 12 : side, x = [x0, x0 + 72, x0 + 144], tx = way === 'tilt' ? 18 + bw + 14 : 18;
      add('View', `right:${x[0]}px;bottom:${row}px`, () => tapKey(v.map.cam[0]), null, true); add('Reset', `right:${x[1]}px;bottom:${row}px`, () => tapKey(v.map.reset[0]), null, true);
      if (G.stunt) Stunt.MOVES.forEach((m, k) => add(m.short, two ? `left:${18 + k * 80}px;bottom:${way === 'wheel' ? 170 : b0 + 98}px;width:74px` : `left:${tx + k % 3 * 92}px;bottom:${up + (k < 3 ? 72 : 20)}px;width:86px`, () => { touch[i].trick = k + 1; }, () => { touch[i].trick = 0; }, true));
      if (!i) add('Pause', `right:${x[2] + 6}px;bottom:${row}px`, () => tapKey('Escape'), null, true);
    });
  }
  function nextCam(v) { v.mode = (v.mode + 1) % 3; if (!two) { save.cam = v.mode; store(); } if (v.msgT <= 0 || v.camMsg) { say(v, `<small>${VIEWS[v.mode]}</small>`, 1); v.camMsg = true; } }
  function read(v, i) {
    const I = v.car.inp, on = k => v.map[k].some(c => keys[c]) || touch[i][k] ? 1 : 0;
    I.steer = on('right') - on('left'); if (!I.steer && fingers) { const w = steerWay(); if (w === 'wheel') I.steer = touch[i].steer || 0; else if (w === 'tilt') I.steer = Steer.lookTilt(steerFeel(), save.steerTurned); } const press = k => v.map[k].some(c => keys[c]) ? 1 : touch[i][k] || 0, now = performance.now(), sp = Math.min(.1, (now - (v.pedT || now)) / 1000); v.pedT = now; I.gas = press('gas'); I.brake = press('brake'); if (I.brake < 1 || touch[i].brake) I.brake = Math.min(I.brake, (v.ped || 0) + sp * 5); v.ped = I.brake; I.hand = on('hand'); I.trick = G.stunt ? touch[i].trick || [...v.map.trick].findIndex(k => keys['Key' + k]) + 1 : 0; if (touch[i].hand && !G.stunt) { if (!I.brake) I.gas = 1; if (!v.car.drift && Math.abs(I.steer) > .1) I.steer = Math.sign(I.steer) * Math.max(.5, Math.abs(I.steer)); } else if (touch[i].hand && !I.brake) I.gas = 1; // one thumb is enough to drift on an iPad, and a little steering is enough to start it
    if (v.car.menu) { I.nav = Math.sign(on('brake') + on('right') - on('left') + (Math.abs(touch[i].steer || 0) > .6 ? Math.sign(touch[i].steer) : 0) - (v.map.gas.some(c => keys[c]) ? 1 : 0)); I.ok = on('hand') || touch[i].gas || (!two && keys.Enter) ? 1 : 0; }
    const pad = navigator.getGamepads && navigator.getGamepads()[i];
    if (pad && pad.connected) { const a = pad.axes[0], b = n => pad.buttons[n] ? pad.buttons[n].value : 0; if (Math.abs(a) > .12) I.steer = Math.sign(a) * ((Math.abs(a) - .12) / .88) ** 1.4; I.gas = Math.max(I.gas, b(7), b(0)); I.brake = Math.max(I.brake, b(6), b(2)); if (b(1) || b(5)) I.hand = 1; if (G.stunt && !I.trick) I.trick = [12, 15, 14, 13, 4, 10].findIndex(n => b(n)) + 1; if (v.car.menu) { const y = pad.axes[1] || 0; if (b(13) || y > .5) I.nav = 1; else if (b(12) || y < -.5) I.nav = -1; if (b(0)) I.ok = 1; } if (b(3) && !v.y3) nextCam(v); v.y3 = b(3); if (b(9) && !v.y9) { v.y9 = 1; pause(); } else if (!b(9)) v.y9 = 0; }
  }

  // ---------- sound ----------
  let ac, master, noise, cheer, patter, wind, echo, roar = 0, horn = 0; const engines = [], waves = {};
  // every kind of engine. n: which tones are loud (4 cylinders: every 4th, and so on), max: highest revs, low: how dull, pop: bangs when you lift the gas, turbo: whistle
  const ENGINES = {
    i4: { n: { 4: 1, 8: .55, 12: .3, 2: .22, 6: .16, 16: .14 }, max: 7600, vol: 1 }, i4t: { n: { 4: 1, 8: .6, 12: .4, 2: .3, 6: .25, 3: .14, 16: .2 }, max: 7400, pop: 1, turbo: 1, vol: 1 }, i6: { n: { 6: 1, 12: .5, 18: .28, 3: .2, 9: .12 }, max: 7000, vol: 1 },
    van: { n: { 4: 1, 2: .6, 8: .5, 1: .3, 6: .3, 10: .2 }, max: 4300, low: .6, vol: 1 }, v8: { n: { 8: .9, 4: .8, 3: .5, 5: .55, 2: .3, 11: .35, 13: .3, 16: .4 }, max: 6500, pop: .8, low: .85, vol: 1.15 }, f8: { n: { 8: 1, 16: .6, 24: .35, 4: .22, 12: .12 }, max: 8400, pop: .6, vol: 1 },
    f8t: { n: { 8: 1, 16: .5, 4: .4, 24: .2, 12: .16 }, max: 8000, pop: .8, turbo: 1, vol: 1 }, v12: { n: { 12: 1, 24: .6, 6: .22, 36: .35, 18: .12 }, max: 8600, pop: .5, vol: .95 }, v10: { n: { 10: 1, 20: .7, 30: .45, 5: .2, 15: .16 }, max: 13500, pop: 1, vol: .85 }, w16: { n: { 16: 1, 8: .8, 4: .4, 24: .3, 32: .3, 12: .2 }, max: 6700, turbo: 1.5, low: .85, vol: 1.1 }
  }, SOUND = { hatch: 'i4', roadster: 'i4', muscle: 'v8', coupe: 'i6', gt: 'f8', proto: 'f8t', van: 'van', classic: 'i6', suv: 'v8', rally: 'i4t', hyper: 'f8t', formula: 'v10', falke: 'v12', nova: 'v10', mango: 'f8t', sterling: 'v10', verde: 'v12', amy: 'v10', nicolai: 'v10', poster: 'f8t', bull: 'v12', drop: 'f8t', royal: 'w16' };
  function wave(k) { // the tones of an engine as one wave
    if (waves[k]) return waves[k]; const a = new Float32Array(48), b = new Float32Array(48); for (const [n, v] of Object.entries(ENGINES[k].n)) { const p = n * 2.4; a[n] = v * Math.cos(p); b[n] = v * Math.sin(p); } for (let i = 1; i < 48; i++) b[i] += .035 / Math.sqrt(i); return waves[k] = ac.createPeriodicWave(a, b);
  }
  function crowdBuffer() { // four seconds of many people: voices that go up and down, and clapping hands
    const r = ac.sampleRate, N = r * 4, b = ac.createBuffer(1, N, r), d = b.getChannelData(0);
    for (let v = 0; v < 46; v++) { const at = Math.random() * N | 0, len = (.5 + Math.random() * 1.1) * r | 0, f0 = 170 + Math.random() * 330, up = .85 + Math.random() * .4, vol = .3 + Math.random() * .7; let p = 0; for (let i = 0; i < len; i++) { const u = i / len; p += f0 * (1 + (up - 1) * u + .012 * Math.sin(i / r * 34)) / r; const x = p % 1, e = Math.sin(Math.PI * u) ** .7; d[(at + i) % N] += ((x < .32 ? Math.sin(x / .32 * Math.PI) : 0) - .2 + (Math.random() - .5) * .5) * e * vol; } }
    for (let v = 0; v < 260; v++) { const at = Math.random() * N | 0, len = r * .012 | 0, a = .5 + Math.random() * 1.6; for (let i = 0; i < len; i++) d[(at + i) % N] += (Math.random() * 2 - 1) * a * (1 - i / len) ** 2; }
    let m = 0; for (let i = 0; i < N; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < N; i++) d[i] /= m; return b;
  }
  function audioOn() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    ac = new (window.AudioContext || webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0; const cp = ac.createDynamicsCompressor(); master.connect(cp); cp.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    { const r = ac.sampleRate, b = ac.createBuffer(2, r * 1.9 | 0, r); for (const ch of [0, 1]) { const e = b.getChannelData(ch); for (let i = 0; i < e.length; i++) e[i] = (Math.random() * 2 - 1) * Math.exp(-i / r * 3.1) * (i < r * .012 ? 0 : 1); for (let k = 1; k < 9; k++) e[(r * (.021 + ch * .004) * k) | 0] += 1.6 / k; } const c = ac.createConvolver(); c.buffer = b; echo = ac.createGain(); echo.gain.value = 0; master.connect(echo); echo.connect(c); c.connect(cp); } // the echo of a tunnel
    const hiss = (type, f0, q, rate = 1, buf = noise) => { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); g.gain.value = 0; n.buffer = buf; n.loop = true; n.playbackRate.value = rate; f.type = type; f.frequency.value = f0; f.Q.value = q; n.connect(f); f.connect(g); g.connect(master); n.start(); return g; };
    cheer = hiss('bandpass', 1050, .45, 1, crowdBuffer()); patter = hiss('highpass', 2400, 1, .8); wind = hiss('lowpass', 620, .6, .7);
    const curve = new Float32Array(257); for (let i = 0; i < 257; i++) curve[i] = Math.tanh((i / 128 - 1) * 2.2);
    for (let i = 0; i < 3; i++) {
      const osc = t => { const o = ac.createOscillator(); if (t) o.type = t; o.start(); return o; }, o1 = osc('sawtooth'), o2 = osc('sawtooth'), f = ac.createBiquadFilter(), g = ac.createGain(), sh = ac.createWaveShaper(), h = ac.createGain(); sh.curve = curve; f.type = 'lowpass'; f.Q.value = .8; g.gain.value = 0; h.gain.value = .6; o2.detune.value = 9; o1.connect(sh); o2.connect(h); h.connect(sh); sh.connect(f); f.connect(g); g.connect(master);
      const n = ac.createBufferSource(), nf = ac.createBiquadFilter(), ng = ac.createGain(); n.buffer = noise; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 1100; nf.Q.value = 2.5; ng.gain.value = 0; n.connect(nf); nf.connect(ng); ng.connect(master); n.start();
      const q1 = osc('triangle'), q2 = osc('triangle'), qg = ac.createGain(); qg.gain.value = 0; q1.connect(qg); q2.connect(qg); qg.connect(master); const w = osc('sine'), wg = ac.createGain(); wg.gain.value = 0; w.connect(wg); wg.connect(master); // squealing rubber, turbo
      engines.push({ o1, o2, f, g, ng, nf, q1, q2, qg, w, wg, spool: 0 });
    }
  }
  function burst(freq, q, vol, len) { if (!ac || vol < .01) return; const t = ac.currentTime, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(f); f.connect(g); g.connect(master); n.start(t, Math.random()); n.stop(t + len + .02); }
  function airhorn(vol) { if (!ac) return; const t = ac.currentTime, k = .85 + Math.random() * .3, L = .35 + Math.random() * .5; for (const f of [392, 494]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .03); g.gain.setValueAtTime(vol, t + L); g.gain.linearRampToValueAtTime(0, t + L + .08); o.connect(g); g.connect(master); o.start(t); o.stop(t + L + .1); } }
  function beep(freq, len = .15, vol = .25) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = freq; g.gain.setValueAtTime(vol, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + len); o.connect(g); g.connect(master); o.start(); o.stop(ac.currentTime + len); }
  function wheelGun(vol) { // brrrt
    if (!ac || vol < .05) return; const t = ac.currentTime, o = ac.createOscillator(), n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(95, t); o.frequency.linearRampToValueAtTime(210, t + .3); n.buffer = noise; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 1.2; g.gain.setValueAtTime(.22 * vol, t); g.gain.setValueAtTime(.22 * vol, t + .3); g.gain.exponentialRampToValueAtTime(.001, t + .42); o.connect(g); n.connect(f); f.connect(g); g.connect(master); o.start(t); n.start(t, Math.random()); o.stop(t + .45); n.stop(t + .45);
  }
  function whoosh(k) { // the speed arrows
    if (!ac) return; const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; n.buffer = noise; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(1500 + 1500 * k, t + .5); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.5 * k + .1, t + .15); g.gain.exponentialRampToValueAtTime(.001, t + .8); n.connect(f); f.connect(g); g.connect(master); n.start(0, Math.random()); n.stop(t + .85);
  }
  function thump(v) { if (!ac) return; const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; f.type = 'lowpass'; f.frequency.value = 420; g.gain.setValueAtTime(Math.min(.9, v * .09), ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .22); n.connect(f); f.connect(g); g.connect(master); n.start(0, Math.random()); n.stop(ac.currentTime + .25); }
  function sound() {
    if (!ac) return; const t = ac.currentTime; master.gain.setTargetAtTime(save.sound && G && !paused ? .55 : 0, t, .05);
    if (!G) return;
    const list = G.show ? [] : G.views.map(v => ({ c: v.car, vol: v.car.out ? 0 : 1 })), me = G.views[0].car; let n = null, nd = 60;
    for (const c of G.cars) if (!c.out && !G.views.some(v => v.car === c)) { const d = Math.hypot(c.x - me.x, c.z - me.z); if (d < nd) { nd = d; n = c; } }
    { let d = 1e9; for (const z of G.w.zones) { let g = Math.abs(me.idx - z); g = Math.min(g, G.T.n - g) * G.T.ds; d = Math.min(d, g); } const drift = G.views.some(v => v.car.dp > 60) ? .1 : 0, close = Math.max(0, 1 - d / 120); roar = Math.max(0, roar - 1 / 240);
      cheer.gain.setTargetAtTime((G.show ? .42 : .03 + .3 * close ** 1.5 + drift + .4 * roar * (.3 + .7 * close)) * (.85 + .15 * Math.sin(t * 2.3)), t, .25);
      if (close > .35 && t > horn && !paused && save.sound) { horn = t + 2.5 + Math.random() * 7; airhorn(.022 * close); } }
    const tn = !G.show && G.T.S[me.idx].tn, v0 = Math.abs(me.speed), snow = !!G.T.def.snow; echo.gain.setTargetAtTime(tn ? .5 : 0, t, tn ? .08 : .3); wind.gain.setTargetAtTime(G.show ? 0 : Math.min(.16, (v0 / 90) ** 2 * .16) * (tn ? 1.5 : 1), t, .1);
    patter.gain.setTargetAtTime(tn ? 0 : .09 * G.rain, t, .3);
    if (n && !G.show) list.push({ c: n, vol: .5 * (1 - nd / 60) });
    engines.forEach((e, i) => {
      const q = list[i]; if (!q) { for (const g of [e.g, e.ng, e.qg, e.wg]) g.gain.setTargetAtTime(0, t, .05); e.car = null; return; }
      const c = q.c, ev = c.spec.ev, k = SOUND[carOf(c.carId).shape] || 'i4', K = ENGINES[k], gas = G.go ? c.inp.gas : (c.inp.gas ? .6 : 0), rpm = G.go ? c.rpm : .2 + gas * .5, now = ev ? 'ev' : k;
      if (e.kind !== now) { e.kind = now; if (ev) { e.o1.type = 'sine'; e.o2.type = 'triangle'; } else { e.o1.setPeriodicWave(wave(k)); e.o2.setPeriodicWave(wave(k)); } } if (e.car !== c) { e.car = c; e.gear = c.gear; e.gas = gas; e.spool = 0; }
      if (ev) { const f = 150 + rpm * 1150; e.o1.frequency.setTargetAtTime(f, t, .03); e.o2.frequency.setTargetAtTime(f * 1.5, t, .03); e.f.frequency.setTargetAtTime(2600, t, .05); }
      else { const f = K.max * (.06 + .94 * rpm) / 120 * (1 + (Math.random() - .5) * .012); e.o1.frequency.setTargetAtTime(f, t, .025); e.o2.frequency.setTargetAtTime(f, t, .035); e.f.frequency.setTargetAtTime((380 + rpm * 2100 + gas * 2300) * (K.low || 1), t, .05); }
      const shift = c.gear !== e.gear && c.gear > 1 && Math.abs(c.speed) > 6; if (shift && c.gear > e.gear) { e.cut = t + .07; if (K.pop && gas) burst(420, 1, .22 * K.pop * q.vol, .09); } e.gear = c.gear;
      if (!ev && K.pop && rpm > .55 && gas < .3 && Math.random() < .09 * K.pop) burst(260 + Math.random() * 500, 1.4, .2 * q.vol * rpm, .05 + Math.random() * .05); // bangs from the exhaust
      if (K.turbo && !ev) { if (e.gas > .7 && gas < .3 && e.spool > .55) burst(3400, 1.2, .11 * q.vol * e.spool, .32); e.spool += ((gas * (.3 + .7 * rpm)) - e.spool) * .06; e.w.frequency.setTargetAtTime(2400 + 4600 * e.spool, t, .05); e.wg.gain.setTargetAtTime(q.vol * .009 * K.turbo * e.spool ** 2, t, .05); } else e.wg.gain.setTargetAtTime(0, t, .05); e.gas = gas;
      e.g.gain.setTargetAtTime(t < e.cut ? .015 : q.vol * (ev ? .035 : .095 * K.vol) * (.5 + gas * .5), t, t < e.cut ? .01 : .045);
      const slip = Math.max(0, c.skid - .15), loose = c.off || snow; e.nf.frequency.value = c.off ? 380 : snow ? 700 : 1100; e.ng.gain.setTargetAtTime(q.vol * (c.off ? Math.min(.4, Math.abs(c.speed) * .015) : Math.min(snow ? .3 : .2, slip * (snow ? .35 : .25)) + (snow ? Math.min(.05, v0 * .0015) : 0)), t, .04);
      const h = 760 + Math.min(420, slip * 520) + (Math.random() - .5) * 46; e.q1.frequency.setTargetAtTime(h, t, .03); e.q2.frequency.setTargetAtTime(h * 1.47 + 20 * Math.sin(t * 37), t, .03); e.qg.gain.setTargetAtTime(loose || G.wet > .5 ? 0 : q.vol * Math.min(.085, slip * .11), t, .05);
    });
  }

  // ---------- race ----------
  const prizeOf = (track, league) => (TRACKS[track] && TRACKS[track].prize || LEAGUES.map(l => l.prize))[league]; // hard tracks pay more
  let G = null, paused = false, cup = null, setup = { track: 0, laps: 3, league: 0, weather: 'sun', time: '', place: 'city', wear: save.wear !== false }, duo = { cars: ['tarn', 'tarn'], drivers: ['mira', 'otto'], ai: true, drift: false, stunt: false };
  const worlds = {};
  function world(T) {
    const gq = Real.Q[save.gfx] || Real.Q.high; if (worlds.id === T.key + save.gfx) return worlds.w;
    if (worlds.w) worlds.w.scene.traverse(o => { Models.drop(o); if (o.material) for (const m of [].concat(o.material)) { if (m.map) m.map.dispose(); m.dispose(); } });
    const w = World.build(T), scene = new THREE.Scene(); scene.add(w.group);
    // keep outdoor reflections for the cars, but let sun and sky light the ground
    w.group.traverse(o => { if (o.material) for (const m of [].concat(o.material)) if ('envMapIntensity' in m) m.envMapIntensity = w.real ? 1 : .3; });
    scene.fog = new THREE.Fog(w.th.fog, 250, 1700);
    const sun = new THREE.DirectionalLight(w.th.sun, w.th.sunI * .62); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 320 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; scene.add(sun, sun.target); let far = null; if (w.real) { sun.shadow.mapSize.set(gq.near, gq.near); if (gq.far) { Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30 }); far = Real.farSun(gq.far); scene.add(far, far.target); } }
    Object.assign(worlds, { id: T.key + save.gfx, w: { ...w, scene, sun, far, gq } }); return worlds.w;
  }

  // a box of falling rain that follows the camera; the shader moves the drops
  function makeRain() {
    const N = 1100, a = new Float32Array(N * 6), e = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const p = [Math.random() * 36, Math.random() * 18, Math.random() * 36]; a.set([...p, ...p], i * 6); e[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('end', new THREE.BufferAttribute(e, 1));
    const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uV: { value: new THREE.Vector3() }, uA: { value: 0 } },
      vertexShader: 'uniform float uT; uniform vec3 uCam, uV; attribute float end; varying float vA; void main(){ vec3 S = vec3(36., 18., 36.); vec3 p = mod(position + vec3(uT * 1.5, -uT * 21., 0.) - uCam, S) - S * .5; float d = length(p); vA = smoothstep(1.6, 3.5, d) * (1. - smoothstep(13., 18., d)); p += uCam + (vec3(1.5, -21., 0.) - uV * .6) * .024 * end; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
      fragmentShader: 'uniform float uA; varying float vA; void main(){ gl_FragColor = vec4(.82, .88, .95, uA * vA * .5); }' })); m.frustumCulled = false; return m;
  }
  function makeSnow() { // soft flakes that slowly fall
    const N = 1500, a = new Float32Array(N * 3); for (let i = 0; i < N; i++) a.set([Math.random() * 36, Math.random() * 18, Math.random() * 36], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uV: { value: new THREE.Vector3() }, uA: { value: 0 } },
      vertexShader: 'uniform float uT; uniform vec3 uCam, uV; varying float vA; void main(){ vec3 S = vec3(36., 18., 36.), k = position; vec3 p = mod(position + vec3(uT * .7 + sin(uT * .9 + k.z) * .5, -uT * 1.7, cos(uT * .7 + k.x) * .5) - uCam, S) - S * .5; float d = length(p); vA = smoothstep(.7, 2., d) * (1. - smoothstep(12., 18., d)); gl_Position = projectionMatrix * viewMatrix * vec4(p + uCam, 1.); gl_PointSize = clamp((34. + 26. * fract(k.x * 7.)) / d, 1.5, 22.); }',
      fragmentShader: 'uniform float uA; varying float vA; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(.93, .96, 1., uA * vA * smoothstep(.5, .15, r) * .8); }' })); m.frustumCulled = false; return m;
  }
  const TIMES = { day: [0, 0], sunset: [.5, .5], night: [1, 1], fast: [0, 1] };
  const usual = i => trackOf(i).strip ? 'sunset' : trackOf(i).theme === 'city' ? 'night' : 'day';
  function atmosphere(force) {
    G.moodT = (G.moodT || 0) - 1; if (!force && G.moodT > 0) return; G.moodT = 12;
    const u = clamp(G.time / (G.span * .8), 0, 1), t = G.tod[0] + (G.tod[1] - G.tod[0]) * u, ph = t < .3 ? 0 : t < .75 ? .5 : 1;
    G.dark = G.w.mood(G.w.scene, G.w.sun, t, G.rain, G.wet); const real = G.w.real && G.w.group.userData.photo > .5; G.w.scene.environment = G.T.def.strip && !(ph === 0 && G.w.real) ? envs['strip' + ph] = envs['strip' + ph] || Strip.env(pm, Math.max(.5, ph)) : G.T.def.strip ? envReal(0) : real ? envReal(t < .25 ? 0 : 1) : G.w.real && ph < .6 ? envRain() : G.w.real && G.T.def.theme === 'city' ? envTown() : envOf(G.T.def.theme, ph);
    for (const v of G.views) if (v.head) { const c = v.car, t = c.out && c.rescue && c.rescue.truck; v.head.intensity = c.out && !(t && t.visible) ? 0 : 2.2 * G.dark; if (t && t.visible) { const y = t.rotation.y, C = Math.cos(y), S = -Math.sin(y); v.head.position.set(t.position.x + C * 4, t.position.y + 1.4, t.position.z + S * 4); v.head.target.position.set(t.position.x + C * 20, t.position.y + .3, t.position.z + S * 20); } } for (const c of G.cars) if (c.beam) { c.beam.visible = G.dark > .02; c.beam.material.opacity = G.dark * .8; }
  }
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,240,205,.75)'); q.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const beamGeo = new THREE.PlaneGeometry(17, 6).rotateX(-Math.PI / 2);

  // let the graphics card prepare all surfaces at the same time while "loading" is on the screen. One after the other takes much longer the first time
  async function warm() {
    const gl = renderer.getContext(), ext = gl.getExtension('KHR_parallel_shader_compile'), me = G; if (!ext || !me) return; const own = ['linkProgram', 'getProgramParameter'], list = [], mats = new Set(), check = renderer.debug.checkShaderErrors, w = me.w;
    gl.linkProgram = function (p) { list.push(p); return WebGL2RenderingContext.prototype.linkProgram.call(this, p); }; gl.getProgramParameter = function (p, q) { return q === gl.ACTIVE_UNIFORMS || q === gl.ACTIVE_ATTRIBUTES ? 0 : WebGL2RenderingContext.prototype.getProgramParameter.call(this, p, q); }; renderer.debug.checkShaderErrors = false;
    w.scene.traverse(m => { if (m.material) for (const x of [].concat(m.material)) mats.add(x); if (m.customDepthMaterial) mats.add(m.customDepthMaterial); });
    try { size(); if (w.real && w.gq.post) renderer.setRenderTarget(Real.target(renderer, w.gq.post)); renderer.compile(w.scene, me.views[0].cam); } catch (e) { console.warn(e); } finally { renderer.setRenderTarget(null); for (const k of own) delete gl[k]; renderer.debug.checkShaderErrors = check; }
    for (let i = 0; i < 1200 && list.some(p => gl.isProgram(p) && !gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)); i++) await new Promise(r => setTimeout(r, 25));
    mats.forEach(m => m.dispose()); // the real ones are made at the first picture, and then they come out of the memory of the card
  }
  const duoColor = (id, k) => carOf(id).own ? carOf(id).color : k ? '#3a62b5' : '#d8322a';
  function start(o) { $('#load').hidden = false; menu.hidden = true; over.hidden = true; setTimeout(() => Real.need(trackOf(o.track).theme).then(() => Place.need(trackOf(o.track).place)).catch(e => console.warn(e)).then(() => { begin(o); G.hold = true; const me = G; return warm().then(() => { me.hold = false; $('#load').hidden = true; if (me === G && me.mode === 'net') { say(G.views[0], 'Get ready!<small>Waiting for your friends</small>', 99); Net.ready(); if (fr.goAt) { G.goAt = fr.goAt; G.count = G.wait = Math.max(.01, (G.goAt - performance.now()) / 1000); fr.goAt = 0; } } }); }), 60); }
  function begin(o) {
    if (G) cleanup();
    if (trackOf(o.track).place || trackOf(o.track).strip) o = { ...o, wear: false }; const def = trackOf(o.track), pits = !!o.wear && !o.test && !def.park && o.laps !== 0 && o.mode !== 'trial' && o.mode !== 'drift' && !o.drift, T = P.buildTrack(def, pits), w = world(T); two = o.mode === 'duo';
    G = { ...o, T, w, time: 0, stunt: !!def.park, laps: o.mode === 'trial' || o.mode === 'drift' || o.drift || def.park ? 0 : o.laps, flying: o.mode === 'trial', cars: [], views: [], go: false, count: 0, lit: 0, bits: [], acc: 0, fx: effects(w.scene), again: o, drift: o.mode === 'drift' || !!o.drift };
    // weather, time of day, tyres and fuel
    G.span = o.span || (G.stunt ? Stunt.TIME : G.drift ? DRIFT_TIME : (G.laps || 3) * P.lapEstimate(T, P.spec(carOf(two ? o.cars[0] : o.lend || save.cur))));
    G.tod = TIMES[o.time || usual(o.track)]; G.rain = G.wet = 0; G.weather = null;
    if (o.weather === 'rain') { G.weather = { from: -99, to: 1e9 }; G.rain = G.wet = 1; } else if (o.rainAt) G.weather = { from: o.rainAt[0], to: o.rainAt[1] }; else if (o.weather === 'change') { const f = G.span * (.12 + Math.random() * .25); G.weather = { from: f, to: f + G.span * .42 }; }
    if (def.snow) { G.weather = null; G.rain = G.wet = 0; }
    G.wear = !!o.wear && G.laps > 0; G.pits = pits; G.range = G.laps < 3 ? G.laps + 1 : G.laps * .62;
    G.onPit = (c, what) => { if (what === 'done' && c.work.r) repair(c); if (what === 'start' && c.ai && c.me == null) { G.views.forEach(v => { if (!(v.msgT > 0) && !v.car.menu && !v.car.serv) say(v, `<small>${c.name} is in the pit</small>`, 2); }); return; } const v = G.views.find(v => v.car === c); if (v && what === 'done') { say(v, 'Go!<small>' + (c.work.time ? c.work.time.toFixed(1) + ' seconds, ' : '') + jobName(c.work).toLowerCase() + '</small>', 1.8); beep(880, .4); } };
    if (G.weather || def.snow) { G.drops = def.snow ? makeSnow() : makeRain(); w.scene.add(G.drops); }
    const lent = (o.test || o.lend) && carOf(o.test || o.lend), entries = [], mineToo = { me: 0, id: lent ? lent.id : save.cur, color: lent ? lent.color : mine().color, up: lent ? {} : mine().up, tune: lent ? {} : tuneOf(mine()), name: 'You', skill: .95, dr: driverOf(save.driver) };
    const others = o.rivals ? o.rivals.map(driverOf) : DRIVERS.filter(d => two ? !o.drivers.includes(d.id) : d.id !== save.driver);
    if (o.mode === 'net') { G.follow = follow; for (const p of o.grid) { const own = p.id === Net.me, bot = p.id > 9; entries.push({ id: p.car, dr: p.dr, color: p.color, up: {}, name: p.name, skill: p.skill || .9, me: own ? 0 : undefined, cid: p.id, human: !bot, net: !own && !(bot && Net.role === 'host') }); } }
    else if (o.mode === 'trial' || o.mode === 'drift' || o.mode === 'stunt') entries.push(mineToo);
    else {
      const lg = o.mode === 'duo' ? null : LEAGUES[o.league], n = o.rival ? 0 : o.mode === 'duo' ? (o.ai && !o.drift && !def.park ? 4 : 0) : 5;
      const avg = two ? Math.max(...o.cars.map(level)) : 0;
      for (let i = 0; i < n; i++) { const C = o.cars && lg ? carOf(o.cars[i]) : lg ? CARS[lg.cars[i]] : BOTS[Math.max(0, avg - i % 3)], s = o.skill || (lg ? lg.skill : [.84, .95]); entries.push({ id: C.id, dr: others[i], color: C.gp ? C.color : COLORS[(i * 3 + 1 + o.track) % COLORS.length], up: {}, name: others[i].name, skill: s[1] - (s[1] - s[0]) * i / Math.max(1, n - 1) }); }
      if (o.rival) { const d = rivalOf(o.rival); entries.push({ id: o.rival.car, dr: d, color: d.suit, up: {}, name: d.name, skill: o.rival.skill }); }
      if (two) o.cars.forEach((id, k) => entries.push({ me: k, id, dr: driverOf(o.drivers[k]), color: duoColor(id, k), up: {}, name: 'Player ' + (k + 1), skill: .95 }));
      else entries.push(mineToo);
    }
    if (o.order) entries.sort((a, b) => o.order.indexOf(a.name) - o.order.indexOf(b.name)); // the qualifying decides
    entries.forEach((e, i) => {
      const C = carOf(e.id), c = P.newCar(T, P.spec(C, e.up, e.dr), o.mode === 'trial' ? (def.place ? -55 : -170) : -9 - i * 8, o.mode === 'trial' ? 0 : (i % 2 ? 1 : -1) * Math.min(2.7, T.hw - 2.2));
      Object.assign(c, { name: e.name, color: e.color, skill: e.skill, num: e.me != null ? e.me + 1 : i + 11, lapStart: 0, skid: 0, me: e.me, tune: e.tune, hold: e.me != null ? c.spec.hold : 1, dr: e.dr, cid: e.cid, human: e.human, net: e.net, vy: c.y, roll: 0, pitch: 0, carId: e.id });
      c.mesh = Models.car(C.shape, e.color, c.num, false, e.dr, e.tune); Models.simple(c.mesh); w.scene.add(c.mesh); G.cars.push(c); if (e.human && e.me == null) nameTag(c);
      c.slot = i; if (G.wet) c.kind = 'rain';
      if (e.me == null) { if (!e.net) { P.makeAI(T, c, e.skill); c.ai.slot = i; } if (G.tod[1] > .4) { c.beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); c.beam.position.set(9.5, .06, 0); c.mesh.add(c.beam); } }
      else G.views[e.me] = view(c, e.me, two);
    });
    if (o.mode === 'trial') { G.go = true; c0().inp.gas = 1; c0().vx = Math.cos(c0().h) * 22; c0().vz = Math.sin(c0().h) * 22; G.rec = []; G.target = P.lapEstimate(T, c0().spec); const gh = save.ghost[def.id]; if (gh && !o.test && !o.quali) setGhost(gh); }
    if (G.tod[1] > .4) for (const v of G.views) { const s = new THREE.SpotLight('#fff2d0', 2.2, 75, .5, .6, 1.1); w.scene.add(s, s.target); v.head = s; }
    if (T.park) startStunts();
    else if (o.mode === 'net') G.count = 0; else if (o.mode !== 'trial') G.count = G.wait = 5 + Math.random() * 2; else G.views[0].q.lights.hidden = true;
    lights(0); atmosphere(true);
    G.onLap = lapDone; G.onFinish = c => { if (c.me != null) finished(c); };
    $('#split').hidden = !two; pads(true); paused = false; renderer.shadowMap.needsUpdate = true;
  }
  function lights(n) { // on the gate and on the screen: 1 to 5 red, 6 all green
    G.w.lamps.forEach((l, i) => l.material.color.set(n === 6 ? '#25e05a' : i < n ? '#ff2a1a' : '#331010'));
    G.views.forEach(v => [...v.q.lights.children].forEach((e, i) => { e.className = n === 6 ? 'green' : i < n ? 'red' : ''; }));
  }
  const jobName = j => [j.t ? (j.t === 'rain' ? 'Rain tyres' : G.T.def.snow ? 'Winter tyres' : 'Dry tyres') : '', j.f ? 'Fuel' : '', j.r ? 'Repair' : ''].filter(Boolean).join(' + ') || 'Drive on';
  const c0 = () => G.views[0].car;
  function setGhost(d) { if (G.ghost) G.w.scene.remove(G.ghost.mesh); G.ghost = { d, mesh: Models.car(carOf(d.car).shape, '#fff', 0, true) }; G.ghost.mesh.visible = false; G.w.scene.add(G.ghost.mesh); }
  function view(car, k, half) {
    const el = document.createElement('div'); el.className = 'hud' + (half ? ' half' : ''); el.style.cssText = half ? `top:${k * 50}%;height:50%` : 'top:0;height:100%';
    el.innerHTML = '<div class="pos"></div><div class="lap"></div><div class="times"></div><div class="map"><canvas width="340" height="300"></canvas></div><div class="msg" role="status"></div><div class="drift"></div><div class="stat"></div><div class="pit" hidden></div><div class="flag" role="status" hidden></div><div class="lights"><i></i><i></i><i></i><i></i><i></i></div><div class="spd"><span class="gear"></span><b></b><span>km/h</span><div class="rev"><i></i></div></div>';
    $('#huds').append(el); const q = s => el.querySelector(s);
    q('.pit').onclick = e => { const r = e.target.closest('[data-j]'); if (r && car.menu && !paused) { car.menu.i = +r.dataset.j; car.menu.go = true; } };
    return { car, el, map: half ? MAPS['p' + (k + 1)] : MAPS.solo, mode: half ? 0 : save.cam, cam: mkCam(), camH: car.h, q: { pos: q('.pos'), lap: q('.lap'), times: q('.times'), cv: q('canvas'), msg: q('.msg'), drift: q('.drift'), stat: q('.stat'), pit: q('.pit'), flag: q('.flag'), lights: q('.lights'), gear: q('.gear'), spd: q('.spd b'), rev: q('.rev i') }, msgT: 0 };
  }
  const say = (v, html, t = 2.5) => { v.camMsg = false; v.q.msg.innerHTML = html; v.msgT = t; };
  function cleanup() {
    $('#out')?.remove(); if (G.show) { G.show.clear(); G.show.el.remove(); } $('#huds').hidden = false;
    for (const c of G.cars) { if (c.crew) c.crew.clear(); if (c.rescue) c.rescue.clear(); G.w.scene.remove(c.mesh); Models.gone(c.mesh); } for (const b of G.bits) G.w.scene.remove(b.m); if (G.ghost) G.w.scene.remove(G.ghost.mesh); for (const v of G.views) if (v.head) G.w.scene.remove(v.head, v.head.target);
    if (G.drops) { G.w.scene.remove(G.drops); G.drops.geometry.dispose(); G.drops.material.dispose(); }
    G.fx.remove(); $('#huds').innerHTML = ''; $('#split').hidden = true; pads(false); G = null;
  }

  function lapDone(c, t) {
    if (G.drift || G.stunt) return;
    const v = G.views.find(v => v.car === c); if (!v) return;
    if (G.quali) { if (c.lap <= 2) { say(v, `${fmt(t)}<small>${c.best === t && c.lap > 1 ? 'Faster! ' : ''}${nth(qualiList().findIndex(q => q[0] === 'You') + 1)} at the moment${c.lap === 1 ? ', one more lap' : ''}</small>`, 3); beep(c.best === t ? 1050 : 700, .3); } if (c.lap === 2) { G.end = 3; P.makeAI(G.T, c, .7); } G.rec = []; return; }
    if (G.test) { G.rec = []; say(v, fmt(t) + `<small>${c.best === t && c.lap > 1 ? 'Your best lap in this test' : 'Test drive'}</small>`, 3); return beep(700, .3); } // a test drive wins nothing
    if (G.mode === 'trial') {
      const id = G.T.def.id, old = save.best[id]; let html = fmt(t), won = 0;
      const got = MEDALS.findIndex(m => t <= G.target * m[1]);
      if (got >= 0) { save.medals[id] = save.medals[id] || []; for (let k = got; k < 3; k++) if (!save.medals[id].includes(k)) { save.medals[id].push(k); won += MEDALS[k][2]; } }
      if (got >= 0) html += `<small>${MEDALS[got][0]} medal${won ? ', +' + cr(won) : ''}</small>`;
      save.cr += won;
      if (!old || t < old) { save.best[id] = t; html += '<small>New best lap! Your ghost drives with you now.</small>'; save.ghost[id] = { car: c.carId, d: G.rec }; setGhost(save.ghost[id]); }
      if (G.career && !G.end && t <= G.target * MEDALS[G.career.goal][1]) { G.won = t; G.end = 3; }
      G.rec = []; store(); say(v, html, 4); beep(got >= 0 ? 1050 : 700, .3);
    } else if (!c.done && c.lap < G.laps) { say(v, (c.lap === G.laps - 1 ? 'Last lap!' : '') + `<small>${fmt(t)}${c.best === t && c.lap > 1 ? ' best lap' : ''}</small>`); beep(880, .15); }
  }
  function finished(c) {
    const v = G.views.find(v => v.car === c), pos = P.order(G).indexOf(c) + 1; P.makeAI(G.T, c, .8); c.pos = pos;
    say(v, `${nth(pos)}<small>${pos === 1 ? 'You win!' : 'Finished'}</small>`, 99); roar = pos < 4 ? 1 : .5; beep(pos === 1 ? 1200 : 800, .5);
    if (G.mode === 'net') { v.msgT = 3; return; } if (G.views.every(v => v.car.done)) G.end = 3;
  }
  // ---------- the stunt park ----------
  function startStunts() {
    const K = G.T.park, n = x => x.toLocaleString('en'); K.reset(); G.go = true; G.views.forEach((v, i) => { K.spawn(v.car, i); v.camH = v.car.h; v.q.lights.hidden = true; v.car.score = v.car.combo = 0; });
    K.on = (c, what, a) => {
      const v = G && G.views.find(v => v.car === c); if (!v || G.over) return;
      if (what === 'trick') { v.trick = `<b>+${n(a.pts)}</b>${a.combo > 1 ? ' ×' + a.combo : ''}<br>${a.text}`; v.dT = 2.8; beep(560 + 110 * a.combo, .12, .16); if (a.pts > 900) roar = Math.min(1, .45 + a.pts / 6000); }
      if (what === 'move') { v.trick = a.name; v.dT = 1; beep(760, .08, .12); } if (what === 'ring') { beep(1180, .1, .2); setTimeout(() => beep(1570, .2, .2), 90); } if (what === 'box' && !(v.boxS > G.time)) { v.boxS = G.time + .1; thump(4); }
      if (what === 'flop') { thump(9); roar = .5; say(v, 'Ouch!<small>Land on your wheels to get the points</small>', 1.6); } if (what === 'boost') { whoosh(a.turbo ? 1 : .55); if (a.turbo) { v.trick = 'Turbo!'; v.dT = 1; } } if (what === 'fell') { thump(6); say(v, 'You fell off the roof!<small>Back to the last house</small>', 2); } if (what === 'up') { v.camH = c.h; v.near = 1; } if (what === 'slow') say(v, `Too slow!<small>This loop needs ${a.need} km/h</small>`, 2);
    };
    const keyNote = fingers ? '' : ', or press a letter for a special trick'; G.views.forEach(v => say(v, G.free ? 'Free driving<small>Hold ' + trickKey(v) + ' in the air for flips' + keyNote + '</small>' : `Go!<small>${Stunt.TIME / 60} minutes. Hold ${trickKey(v)} in the air for flips${keyNote}</small>`, 4));
  }
  const trickKey = v => fingers ? 'Trick' : two && v === G.views[1] ? 'Enter' : 'Space';
  const trickHelp = () => `<h3>Tricks in the air</h3><table>${[['Hold the trick key', 'Front flip'], ['Trick key and brake', 'Backflip'], ['Trick key and left or right', 'Barrel roll'], ['Only left or right', 'Spin']].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table><p>The trick key is Space (player 2: Enter), or the Trick button on an iPad. Let go before you land, then the car turns its wheels down by itself.</p><h3>Special tricks: press once in the air</h3><table><tr><th></th><th>1 player</th><th>2 players</th><th>Points</th></tr>${Stunt.MOVES.map((m, i) => `<tr><td>${m.name}</td><td>${MAPS.solo.trick[i]}</td><td>${MAPS.p1.trick[i]} or ${MAPS.p2.trick[i]}</td><td>${m.pts.toLocaleString('en')}</td></tr>`).join('')}</table><p>A special trick needs about one second. If you land before it is finished, you land on the roof. The same trick again in one jump counts only half.</p>`;
  const stuntSave = id => { const k = id === 'city' ? 'stuntCity' : 'stunt'; return save[k] = save[k] || { best: 0, medals: [] }; }; // every place has its own record and medals
  function stuntEnd() {
    G.over = G.T.park.closed = true; const n = x => x.toLocaleString('en'), btn = '<div class="row"><button class="go" data-a="again">Again</button><button data-a="home">Menu</button></div>'; for (const v of G.views) { const c = v.car; c.score = (c.score || 0) + Math.round(c.dp || 0); c.dp = 0; Object.assign(c.inp, { steer: 0, gas: 0, brake: 0, hand: 0 }); v.q.drift.innerHTML = ''; } roar = 1;
    if (two) { const [a, b] = [...G.views].map(v => v.car).sort((x, y) => y.score - x.score); return panel(`<h2>${a.score === b.score ? 'A draw!' : a.name + ' wins the stunt battle!'}</h2><table><tr><th></th><th>Car</th><th>Points</th></tr>${[a, b].map(c => `<tr><td>${c.name}</td><td>${carOf(c.carId).name}</td><td>${n(c.score)}</td></tr>`).join('')}</table>${btn}`); }
    const c = c0(), d = stuntSave(G.T.def.id), M = G.T.def.set.medals, got = M.findIndex(m => c.score >= m[1]); let won = Math.round(c.score / G.T.def.set.per); if (got >= 0) for (let k = got; k < 3; k++) if (!d.medals.includes(k)) { d.medals.push(k); won += M[k][2]; }
    const rec = c.score > d.best; d.best = Math.max(d.best, c.score); save.cr += won; store();
    panel(`<h2>${n(c.score)} points</h2><p>${got >= 0 ? M[got][0] + ' medal! ' : `Bronze needs ${n(M[2][1])} points. `}${rec ? 'That is your new record.' : 'Your record is ' + n(d.best) + '.'}</p><p class="money">+${cr(won)}, you now have ${cr(save.cr)}</p>${btn}`);
  }
  const placePick = () => `<div><h3>Place</h3>${choice('place', setup.place, [['city', 'City'], ['park', 'Desert']])}</div>`;
  function stuntMenu() {
    const d = stuntSave(setup.place), t = setup.time === 'fast' ? '' : setup.time, city = setup.place === 'city';
    page(`<h2>Stunt park</h2>${placePick()}<p>${city ? 'You drive only on the roofs. Every house has a ramp to the next one, over a street with cars, and something extra: loops, buses, boxes, rings of fire or a barrel roll. The glowing arrows on the ramps make you faster, and the red turbo ramps shoot you over a whole house. If you fall down, you start again on the last house.' : 'Jump over buses, drive through loops and fly through rings of fire.'} You have ${Stunt.TIME / 60} minutes to get as many points as you can. Tricks that come quickly one after the other count up to five times. If you land on the roof, you lose the points of that jump.</p>${trickHelp()}${myPick()}<div><h3>Time of day</h3>${choice('time', t || 'day', [['day', 'Day'], ['sunset', 'Sunset'], ['night', 'Night']])}</div><table><tr><th>Medal</th><th>Points</th><th>Prize</th></tr>${Stunt.PLACES[setup.place].medals.map((m, i) => `<tr class="${d.medals.includes(i) ? 'me' : ''}"><td>${m[0]}</td><td>${m[1].toLocaleString('en')}</td><td>${d.medals.includes(i) ? 'Won' : cr(m[2])}</td></tr>`).join('')}</table><p>Your record: ${d.best.toLocaleString('en')} points</p>${gfxPick()}<div class="row"><button class="go" data-a="go">Start</button><button data-a="free">Free driving, no clock</button>${back}</div>`,
      { ...pickers(stuntMenu), go: () => start({ mode: 'stunt', track: setup.place, time: t || 'day' }), free: () => start({ mode: 'stunt', track: setup.place, time: t || 'day', free: true }) });
  }
  function driftEnd() { // time is up: count the points
    G.over = true; for (const v of G.views) { const c = v.car; c.score = (c.score || 0) + Math.round(c.dp || 0); c.dp = 0; P.makeAI(G.T, c, .7); v.q.drift.innerHTML = ''; }
    const btn = '<div class="row"><button class="go" data-a="again">Again</button><button data-a="home">Menu</button></div>', n = x => x.toLocaleString('en');
    if (two) { const [a, b] = [...G.views].sort((x, y) => y.car.score - x.car.score).map(v => v.car); return panel(`<h2>${a.score === b.score ? 'A draw!' : a.name + ' wins the drift battle!'}</h2><table><tr><th></th><th>Car</th><th>Points</th></tr>${[a, b].map(c => `<tr><td>${c.name}</td><td>${carOf(c.carId).name}</td><td>${n(c.score)}</td></tr>`).join('')}</table>${btn}`); }
    const c = c0(), id = G.T.def.id, d = save.drift[id] = save.drift[id] || { best: 0, medals: [] }, got = DRIFT.findIndex(m => c.score >= m[1]); let won = Math.round(c.score / 10);
    if (got >= 0) for (let k = got; k < 3; k++) if (!d.medals.includes(k)) { d.medals.push(k); won += DRIFT[k][2]; }
    const rec = c.score > d.best; d.best = Math.max(d.best, c.score); save.cr += won; store();
    panel(`<h2>${n(c.score)} points</h2><p>${got >= 0 ? DRIFT[got][0] + ' medal! ' : `Bronze needs ${n(DRIFT[2][1])} points. `}${rec ? 'That is your new record.' : 'Your record is ' + n(d.best) + '.'}</p><p class="money">+${cr(won)}, you now have ${cr(save.cr)}</p>${G.career ? careerEnd(c.score >= G.career.goal) : btn}`);
  }
  function results() {
    if (G.quali) return qualiEnd();
    if (G.mode === 'trial') { G.over = true; P.makeAI(G.T, c0(), .8); return panel(`<h2>${fmt(G.won)}</h2><p>${MEDALS[G.career.goal][0]} needed ${fmt(G.target * MEDALS[G.career.goal][1])}.</p>${careerEnd(true)}`); }
    G.over = true; const ord = P.order(G), lead = ord[0];
    // cars that are still driving get an estimated time
    const outT = t => t > 9e4; $('#out')?.remove();
    const time = c => c.out ? 99999 - c.out : c.done || G.time + (G.laps * G.T.L - c.prog) / (G.T.L / (c.best || P.lapEstimate(G.T, c.spec)));
    const rows = G.res ? G.res.map(r => ({ c: G.cars.find(c => c.cid === r.slot), t: r.t, best: r.best })).filter(r => r.c) : ord.map((c, i) => ({ c, i, t: time(c), best: c.best })).sort((a, b) => a.t - b.t); let stage = null, extra = '', btn = '<button class="go" data-a="again">Race again</button><button data-a="home">Menu</button>';
    if (G.mode === 'net') btn = '<button class="go" data-a="lobby">Back to your friends</button><button data-a="home">Leave</button>';
    if (G.mode === 'gp') { const g = gpPoints(rows); extra = g.html; stage = g.stage; btn = '<button class="go" data-a="gp">Go on</button><button data-a="home">Menu</button>'; }
    if (G.mode === 'net' && G.cup && Net.cup) { const C = Net.cup; extra = `<h3>Cup points after race ${C.round} of ${CUPN}</h3>${cupTable(C)}`; if (C.round >= CUPN) { stage = C.pts.map(p => rows.find(r => r.c.name === p[0])).filter(Boolean).slice(0, 3).map(r => r.c); extra += `<h2>${C.pts[0][0]} ${C.pts[0][0] === myName() ? 'you won the cup!' : 'wins the cup!'}</h2>`; } }
    if (G.mode === 'race' || G.mode === 'cup') {
      const pos = rows.findIndex(r => r.c.me === 0), win = G.rival ? 0 : Math.round((G.mode === 'race' && !G.career ? prizeOf(G.track, G.league) : LEAGUES[G.league].prize) * SHARE[pos]); save.cr += win; extra = win ? `<p class="money">+${cr(win)}, you now have ${cr(save.cr)}</p>` : '';
      if (G.career) { extra += careerEnd(pos < G.career.goal && !rows[pos].c.out); btn = ''; }
      if (cup) {
        rows.forEach((r, i) => { cup.pts[r.c.name] = (cup.pts[r.c.name] || 0) + (r.c.out ? 0 : POINTS[i]); }); cup.round++;
        const tab = Object.entries(cup.pts).sort((a, b) => b[1] - a[1]);
        extra += `<h3>Cup points after race ${cup.round} of 4</h3><table>${tab.map(([n, p], i) => `<tr class="${n === 'You' ? 'me' : ''}"><td>${i + 1}</td><td>${n}</td><td>${p}</td></tr>`).join('')}</table>`;
        if (cup.round < 4) btn = '<button class="go" data-a="next">Next race</button><button data-a="home">Leave the cup</button>';
        else { stage = tab.slice(0, 3).map(([n]) => rows.find(r => r.c.name === n).c); const place = tab.findIndex(t => t[0] === 'You') + 1, b = place <= 3 ? Math.round(LEAGUES[cup.league].prize * [4, 2, 1][place - 1]) : 0; save.cr += b; if (place === 1) save.cups[cup.league] = (save.cups[cup.league] || 0) + 1; extra += `<h2>${place === 1 ? 'You won the cup!' : 'You finished the cup in ' + nth(place) + ' place'}</h2>${b ? `<p class="money">Cup prize: +${cr(b)}</p>` : ''}`; cup = null; btn = '<button class="go" data-a="home">Menu</button>'; }
      }
      store();
    }
    const me = rows.findIndex(r => r.c.me != null), title = !two && rows[me].c.out ? 'You are out of the race' : two ? `${rows[me].c.name} beats ${rows.filter(r => r.c.me != null)[1].c.name}!` : ['You win!', 'Second place', 'Third place'][me] || nth(me + 1) + ' place';
    const show = () => panel(`<h2>${title}</h2><table><tr><th></th><th>Driver</th><th>Car</th><th>Time</th><th>Best lap</th></tr>${rows.map((r, i) => `<tr class="${r.c.me != null ? 'me' : ''}"><td>${i + 1}</td><td>${r.c.name}</td><td>${carOf(r.c.carId).name}</td><td>${outT(r.t) ? 'Out' : i ? '+' + (r.t - rows[0].t).toFixed(1) + ' s' : fmt(r.t)}</td><td>${fmt(r.best)}</td></tr>`).join('')}</table>${extra}<div class="row">${btn}</div>`);
    const top = stage || rows.filter(r => !outT(r.t)).slice(0, 3).map(r => r.c); if (top.length > 1 && top.some(c => c.me != null || c.human)) ceremony(top, show, !stage ? '' : G.mode === 'gp' ? ' the season' : ' the cup'); else show();
  }
  // the ceremony: everything stops, the podium stands on the road in front of the fans
  function ceremony(top, show, what) {
    const T = G.T, W = G.w, v = G.views[0], [i0, s] = W.stands.slice().sort((a, b) => Math.abs(T.at(a[0]).slope) - Math.abs(T.at(b[0]).slope))[0] || [2, 1], p = T.at(i0), dx = -s * p.nx, dz = -s * p.nz, at = (f, r) => [p.x + dx * f - dz * r, p.z + dz * f + dx * r], a = Math.atan2(dz, dx);
    for (const c of G.cars) { if (c.crew) { c.crew.clear(); c.crew = null; } c.mesh.visible = false; if (c.beam) c.beam.visible = false; } if (G.ghost) G.ghost.mesh.visible = false; for (const b of G.bits) b.m.visible = false; for (const c of G.cars) if (c.rescue) { c.rescue.clear(); c.rescue = null; } top.forEach(c => { if (c.out) repair(c); });
    top.forEach((c, i) => { const [x, z] = at(i ? -.6 : -.2, [-5.6, 5.8, -9.4][i]), h = a + [.75, -.75, .75][i]; c.x = x; c.z = z; c.y = p.y; c.h = h; c.vx = c.vz = c.speed = 0; c.idx = (i0 + T.n) % T.n; c.mesh.position.set(x, p.y, z); c.mesh.rotation.set(0, -h, 0); c.mesh.visible = true; c.mesh.userData.body.rotation.set(0, 0, 0); });
    const eye = v.car; if (!top.includes(eye)) { const [x, z] = at(3, 0); Object.assign(eye, { x, z, y: p.y, h: a, vx: 0, vz: 0, speed: 0, idx: (i0 + T.n) % T.n }); }
    v.mode = 0; $('#huds').hidden = true; $('#split').hidden = true; pads(false); const el = document.createElement('div'); el.id = 'cer'; el.innerHTML = '<b role="status"></b><button>Skip</button>'; document.body.append(el);
    const end = () => { if (!G || !G.show || G.show.shown) return; G.show.shown = true; el.remove(); show(); }; el.querySelector('button').onclick = end; const [x, z] = at(-1.2, 0);
    G.show = Podium.make(W.scene, { x, y: p.y, z, a }, top.map(c => ({ d: c.dr, name: c.name, car: carOf(c.carId).name })), { what, text: h => { el.querySelector('b').innerHTML = h; }, medal: () => { tune([[660, 0], [880, .13], [1100, .26]], .5); }, cup: () => tune([[523, 0], [523, .18], [523, .3], [698, .42], [880, .78], [784, 1.14], [880, 1.32], [1047, 1.5]], .9) });
    G.show.el = el; G.show.finish = end; setTimeout(() => { const b = el.querySelector('button'); if (b) b.focus(); }, 1500); renderer.shadowMap.needsUpdate = true;
  }
  function playShow(dt) {
    const S = G.show, v = G.views[0]; S.update(dt); v.fix = [S.view[0].toArray(), S.view[1].toArray(), S.view[2]]; camera(v, dt); G.w.clock.value += dt; atmosphere(); G.fx.step(dt); if (G.drops) { G.drops.material.uniforms.uT.value += dt; }
    if (v.head) { v.head.position.copy(v.cam.position); v.head.position.y += 2; v.head.target.position.copy(S.view[1]); v.head.intensity = 1.4 * G.dark; } if (S.done) S.finish();
  }
  function tune(notes, last) { // a small fanfare
    if (!ac) return; notes.forEach(([f, at], i) => { const n = ac.currentTime + at, L = i === notes.length - 1 ? last : .16; for (const [k, vol] of [[1, .16], [1.5, .06], [2, .05]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f * k * .5; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(vol, n + .02); g.gain.exponentialRampToValueAtTime(.001, n + L + .12); o.connect(g); g.connect(master); o.start(n); o.stop(n + L + .15); } });
  }
  function panel(html) { box.innerHTML = html; over.hidden = false; const b = box.querySelector('.go'); if (b) b.focus(); }
  function pause() { if (!G || G.over) return; if (G.mode === 'net') { if (!over.hidden) return resume(); return panel(`<h2>Menu</h2><p>The race goes on! There is no pause when you race with friends.${Net.role === 'host' ? ' If you leave, the race ends for everybody.' : ''}</p><div class="row"><button class="go" data-a="resume">Keep racing</button>${fingers ? '<button data-a="steering">iPad steering</button>' : ''}<button data-a="home">Leave the race</button></div>`); } paused = true; panel(`<h2>Pause</h2>${G.stunt ? trickHelp() : ""}${keyHelp()}<div class="row"><button class="go" data-a="resume">Keep racing</button><button data-a="restart">Restart</button>${fingers ? '<button data-a="steering">iPad steering</button>' : ''}<button data-a="home">${G.mode === 'cup' ? 'Leave the cup' : 'Menu'}</button>${G.career ? '<button data-a="career">Career</button>' : ''}${G.test ? '<button data-a="garage">Back to the garage</button>' : ''}${G.gp ? '<button data-a="gp">Grand Prix</button>' : ''}</div>`); }
  function resume() { paused = false; over.hidden = true; steerPage = null; }
  // ---------- iPad steering: choose it in the menu or in the pause ----------
  const steerHtml = (fresh, row) => { // fresh: nothing chosen yet
    const w = save.steer || (fresh ? '' : 'buttons'), t = Steer.tilt.state;
    return `<h2>iPad steering</h2><p>How do you want to steer on the iPad?</p><div class="modes">${Steer.WAYS.map(([k, n, x]) => `<button class="${k === w ? 'on' : ''}" data-a="steer:${k}">${n}<small>${x}</small></button>`).join('')}</div>${row}
      ${!w || w === 'buttons' ? '' : `<div><h3>How strong it steers</h3>${choice('feel', steerFeel(), Steer.FEEL)}</div><div><h3>Try it here</h3><div class="try"></div></div>`}
      ${w !== 'tilt' ? '' : `<p>${t === 'ok' ? 'Turn the iPad to the left and to the right. The wheel in the picture must turn the same way.' : t === 'no' ? 'The iPad is not allowed to use its motion sensor. Close this page, open it again and tap Allow. Until then you steer with the wheel on the screen.' : t === 'none' ? (isSecureContext ? 'This device has no motion sensor. You steer with the wheel on the screen.' : 'Tilting only works in the online game, its address begins with https. Here you steer with the wheel on the screen.') : 'Tap Allow when the iPad asks you.'}</p>${t === 'ok' ? `<div class="row"><button class="${save.steerTurned ? 'on' : ''}" data-a="turned">${save.steerTurned ? 'Other way round: on' : 'It turns the wrong way'}</button></div><p>Tip: switch on the rotation lock of the iPad, so that the picture does not flip.</p>` : ''}<p>With two players on one iPad, both get a steering wheel on the screen.</p>`}`;
  };
  const steerActs = again => ({ steer: x => { save.steer = x; store(); if (x === 'tilt') Steer.ask(); again(); }, feel: x => { save.steerFeel = x; store(); again(); }, turned: () => { save.steerTurned = !save.steerTurned; store(); again(); } });
  function steerTry(root) { // the little wheel to try it out
    const t = root.querySelector('.try'); if (!t) return; const bar = document.createElement('i'), live = document.createElement('b'); bar.append(live); let v = 0; const w = Steer.wheel('width:170px;height:170px;position:relative', steerFeel, x => { v = x; }); t.append(w, bar);
    const tick = () => { if (!t.isConnected) return; if (save.steer === 'tilt' && Steer.tilt.state === 'ok') { v = Steer.lookTilt(steerFeel(), save.steerTurned); w.turn(v); } live.style.left = 50 + v * 46 + '%'; requestAnimationFrame(tick); }; tick();
  }
  function steerMenu(first) {
    const again = () => steerMenu(first); steerPage = () => { if (!menu.hidden && menu.querySelector('[data-a^="steer:"]')) again(); }; const fresh = first === true && !save.steer;
    page(steerHtml(fresh, fresh ? `<div class="row"><button data-a="device">Back</button></div>` : `<div class="row"><button class="go" data-a="play">${first === true ? 'Play' : 'Done'}</button><button data-a="device">Back</button></div>`), { play: () => { first === true ? enter() : home(); setTimeout(() => { menu.scrollTop = 0; }); }, device: () => deviceMenu(first), ...steerActs(again) }); steerTry(menu);
  }
  // the first page: iPad or laptop. first: the game has just been opened
  let enter = () => home();
  const PAD = '<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="8" y="6" width="104" height="68" rx="8" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="60" cy="40" r="19" fill="none" stroke="currentColor" stroke-width="5"/><path d="M42 40H78M60 40V58" stroke="currentColor" stroke-width="5"/></svg>', LAP = '<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="24" y="8" width="72" height="48" rx="4" fill="none" stroke="currentColor" stroke-width="5"/><path d="M6 68H114" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><path d="M40 24H80M40 36H68" stroke="currentColor" stroke-width="5"/></svg>';
  function deviceMenu(first) {
    steerPage = null; const b = (k, pic, n, x) => `<button class="${save.device === k ? 'on' : ''}" data-a="dev:${k}">${pic}${n}<small>${x}</small></button>`;
    page(`<h1>Corsa Octane</h1><p>What are you playing on?</p><div class="dev">${b('ipad', PAD, 'iPad', 'You drive with your fingers')}${b('laptop', LAP, 'Laptop', 'You drive with the keys')}</div>${first === true ? '' : `<div class="row">${back}</div>`}`, { home, dev: x => { device = save.device = x; fingers = x === 'ipad'; store(); if (x === 'ipad') { if (save.steer === 'tilt') Steer.ask(); steerMenu(first); } else first === true ? enter() : home(); } });
  }
  function steerPause() { steerPage = () => { if (!over.hidden && box.querySelector('[data-a^="steer:"]')) steerPause(); }; panel(steerHtml(false, '<div class="row"><button class="go" data-a="resume">Keep racing</button></div>')); steerTry(box); }
  const keyHelp = () => two ? '<table><tr><th></th><th>Player 1 (top)</th><th>Player 2 (bottom)</th></tr><tr><td>Drive</td><td>W A S D</td><td>Arrow keys</td></tr><tr><td>Handbrake</td><td>Space</td><td>Enter or right Shift</td></tr><tr><td>Camera</td><td>C</td><td>.</td></tr><tr><td>Back on the road</td><td>R</td><td>,</td></tr></table><p>Esc pauses, M turns the sound on or off. Two gamepads work too.</p>'
    + '<p>To drift: steer, hold the handbrake, and stay on the gas. Let go of it to stop.</p>'
    : device === 'ipad' ? '<p>Pedals: brake left, gas right. High on the pedal is full power, low is softer.</p><p>To drift: steer and slide your thumb from the gas up to Drift. Slide back down to stop drifting. Reset puts you back on the road, View changes the camera.</p>'
    : '<dl><dt>Arrows or W A S D</dt><dd>Steer, gas and brake</dd><dt>Space</dt><dd>Handbrake. To drift: steer, hold it down, and stay on the gas. Let go to stop drifting</dd><dt>C</dt><dd>Change the camera</dd><dt>R</dt><dd>Back on the road</dd><dt>Esc</dt><dd>Pause</dd><dt>M</dt><dd>Sound on or off</dd><dt>iPad</dt><dd>Buttons for everything show up when you touch the screen</dd></dl>';
  box.onclick = e => { const a = e.target.closest('button')?.dataset.a; if (!a) return; const [k, x] = a.split(':'), sa = steerActs(() => { pads(true); steerPause(); }); if (sa[k]) return sa[k](x); if (a === 'steering') steerPause(); else if (a === 'resume') resume(); else if (a === 'home') home(); else if (a === 'next') cupRace(); else if (a === 'lobby') { leave(); lobbyMenu(); } else if (a === 'career') careerMenu(); else if (a === 'gp') { leave(); gpMenu(); } else if (a === 'gprace') { leave(); gpRace(); } else if (a === 'garage') { const id = G.test; leave(); garage(id); } else start(G.again); };

  // ---------- smoke and tyre marks ----------
  const dirt = () => G.T.def.snow ? '#8fa3b8' : MUD[G.T.def.theme];
  const MUD = { alps: '#6b4524', coast: '#6f4d2a', desert: '#8a5630' }; // the city has no grass
  function effects(scene) {
    // mud tracks: a tread pattern with soft edges, colour and strength are kept in the corners
    const tc = document.createElement('canvas'); tc.width = 32; tc.height = 64; { const t = tc.getContext('2d'), e = t.createLinearGradient(0, 0, 32, 0); e.addColorStop(0, 'rgba(255,255,255,0)'); e.addColorStop(.18, 'rgba(255,255,255,.8)'); e.addColorStop(.82, 'rgba(255,255,255,.8)'); e.addColorStop(1, 'rgba(255,255,255,0)'); t.fillStyle = e; t.fillRect(0, 0, 32, 64); t.strokeStyle = '#fff'; t.lineWidth = 5; for (let y = -16; y < 80; y += 16) { t.beginPath(); t.moveTo(5, y + 9); t.lineTo(16, y); t.lineTo(27, y + 9); t.stroke(); } }
    const treadT = new THREE.CanvasTexture(tc); treadT.wrapT = THREE.RepeatWrapping; treadT.anisotropy = 4;
    const MN = 2400, mg = new THREE.BufferGeometry(), mp = new Float32Array(MN * 18), mu = new Float32Array(MN * 12), ma = new Float32Array(MN * 24), mn = new Float32Array(MN * 18); for (let i = 1; i < mn.length; i += 3) mn[i] = 1; let mk = 0;
    mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mg.setAttribute('uv', new THREE.BufferAttribute(mu, 2)); mg.setAttribute('color', new THREE.BufferAttribute(ma, 4)); mg.setAttribute('normal', new THREE.BufferAttribute(mn, 3));
    const mud = new THREE.Mesh(mg, new THREE.MeshLambertMaterial({ map: treadT, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); mud.frustumCulled = false; mud.receiveShadow = true; scene.add(mud); const tint = new THREE.Color();
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(cv), puffs = [...Array(90)].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return s; }); let pi = 0;
    const N = 900, geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 18); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); let mi = 0;
    const marks = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#0b0b0d', transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); marks.frustumCulled = false; scene.add(marks);
    return {
      puff(x, y, z, col) { const s = puffs[pi = (pi + 1) % 90]; s.position.set(x, y + .3, z); s.scale.setScalar(.8); s.material.color.set(col); s.life = 1; s.visible = true; },
      mud(c, T, dt) { // each back wheel on its own: deep tracks in the grass, and dirty tyres that get clean again on the road
        const col = dirt(); if (!col) return; if (c.air) { c.mt = [null, null]; return; } const cs = Math.cos(c.h), sn = Math.sin(c.h); c.dirt = c.dirt || [0, 0]; c.mt = c.mt || [null, null]; tint.set(col);
        for (const k of [0, 1]) {
          const s = k ? -.75 : .75, x = c.x - cs * 1.3 - sn * s, z = c.z - sn * 1.3 + cs * s, lat = c.lat + (x - c.x) * c.nx + (z - c.z) * c.nz, grass = (c.roam ? c.roam.off : Math.abs(lat) > c.hw + 1.1 && !(c.off === false && T.land)) && !T.S[c.idx].br && !T.S[c.idx].tn && !P.paved(T, { s: c.s, lat }), v = Math.abs(c.speed);
          c.dirt[k] = grass ? Math.min(1, c.dirt[k] + v * dt * .5) : Math.max(0, c.dirt[k] - v * dt / 28); const a = grass ? .55 + .4 * c.dirt[k] : c.dirt[k] * .6, y = c.y + .045, o = c.mt[k];
          if (a < .03) { c.mt[k] = null; continue; } if (!o) { c.mt[k] = { x, z, y, d: 0, a: 0 }; continue; }
          const dx = x - o.x, dz = z - o.z, l = Math.hypot(dx, dz); if (l < .45) continue; if (l > 5) { c.mt[k] = { x, z, y, d: 0, a: 0 }; continue; }
          const w = grass ? .2 : .13, nx = -dz / l * w, nz = dx / l * w, q = { x, z, y, d: o.d + l / .7, a, nx, nz }, px = o.nx === undefined ? nx : o.nx, pz = o.nz === undefined ? nz : o.nz;
          const A = [o.x + px, o.y, o.z + pz], B = [o.x - px, o.y, o.z - pz], C = [x + nx, y, z + nz], D = [x - nx, y, z - nz], c0 = [tint.r, tint.g, tint.b, o.a], c1 = [tint.r, tint.g, tint.b, a];
          mp.set([...A, ...B, ...C, ...B, ...D, ...C], mk * 18); mu.set([0, o.d, 1, o.d, 0, q.d, 1, o.d, 1, q.d, 0, q.d], mk * 12); ma.set([...c0, ...c0, ...c1, ...c0, ...c1, ...c1], mk * 24); mk = (mk + 1) % MN;
          mg.attributes.position.needsUpdate = mg.attributes.uv.needsUpdate = mg.attributes.color.needsUpdate = true; c.mt[k] = q;
        }
      },
      mark(c) {
        if (c.air) { c.trail = null; return; }
        const cs = Math.cos(c.h), sn = Math.sin(c.h), now = [1, -1].map(s => [c.x - cs * 1.3 - sn * .75 * s, c.z - sn * 1.3 + cs * .75 * s]);
        if (c.trail) now.forEach((p, k) => { const o = c.trail[k], dx = p[0] - o[0], dz = p[1] - o[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * .11, nz = dx / l * .11, y = c.y + .025, y0 = c.trail.y; if (l > 4) return; pos.set([o[0] + nx, y0, o[1] + nz, o[0] - nx, y0, o[1] - nz, p[0] + nx, y, p[1] + nz, o[0] - nx, y0, o[1] - nz, p[0] - nx, y, p[1] - nz, p[0] + nx, y, p[1] + nz], mi * 18); mi = (mi + 1) % N; });
        geo.attributes.position.needsUpdate = true; c.trail = now; c.trail.y = c.y + .025;
      },
      step(dt) { for (const s of puffs) if (s.visible) { s.life -= dt * 1.5; s.scale.addScalar(dt * 3.2); s.position.y += dt * .8; s.material.opacity = Math.max(0, s.life) * .4; if (s.life <= 0) s.visible = false; } },
      remove() { puffs.forEach(s => { scene.remove(s); s.material.dispose(); }); scene.remove(marks, mud); geo.dispose(); mg.dispose(); mud.material.dispose(); treadT.dispose(); }
    };
  }

  // ---------- every frame ----------
  // ---------- damage: dents, scratches and lost parts ----------
  function damage(c, h) {
    const u = c.mesh.userData, B = c.broken = c.broken || {}; Models.dent(u.skin, h); c.log = c.log || []; if (c.log.length < 40) c.log.push(h);
    for (const v of G.views) if (v.car === c && v.inside) Models.dent([v.inside.userData.hood], h);
    c.hurt = Math.min(5, (c.hurt || 0) + (h.v < 3 ? .03 : h.v * .06));
    if (h.v >= CRASH && G.laps && !c.net && !c.out && !c.done && !c.pitting && !(c.crashT > G.time)) { c.crashT = G.time + 1; c.crashes = (c.crashes || 0) + 1; const v = G.views.find(v => v.car === c), left = LIVES - c.crashes; if (left <= 0) return blowUp(c); if (v && left <= 5) say(v, `<small>Careful! ${left === 1 ? 'One more crash' : left + ' more crashes'} and your car explodes${G.pits ? '<br>A repair in the pit makes it new again' : ''}</small>`, 2.5); }
    if (h.v < 3) return; const wear = (k, by, max) => { if (!u.parts[k]) return; B[k] = (B[k] || 0) + by; if (B[k] > max) drop(c, k, h); };
    if (h.x > 1.1) wear('front', h.v, 15); if (h.x < -1.1) { wear('rear', h.v, 15); wear('wing', h.v, 21); }
    if (Math.abs(h.z) > .5) wear(h.z > 0 ? 'right' : 'left', h.v, 9); weaken(c);
  }
  function weaken(c) { // broken cars are slower, but only in races with a pit, where they can be repaired
    const L = c.lost || {}, on = G.pits; c.weakG = on ? 1 - (L.front ? .1 : 0) - (L.wing ? .09 : 0) - (L.rear ? .02 : 0) : 1; c.weakP = on ? 1 - Math.max(0, (c.hurt || 0) - .6) * .035 : 1;
  }
  // ---------- the car is broken for good: it burns, the fire fighters come, and the race goes on without it ----------
  const CRASH = 5, LIVES = 15; // how hard it has to be to count, and how many a car survives
  function blowUp(c) {
    if (c.out || !G.laps) return; const mine = G.views.find(v => v.car === c), near = Math.min(...G.views.map(v => Math.hypot(v.car.x - c.x, v.car.z - c.z))), vol = mine ? 1 : clamp(1 - near / 140, 0, 1);
    c.out = G.time; c.side = P.wreckSide(G.T, c); c.ai = null; c.pitting = false; c.menu = null; c.serv = 0; if (c.crew) { c.crew.clear(); c.crew = null; } if (c.beam) c.beam.visible = false;
    for (const k of Object.keys(c.mesh.userData.parts)) drop(c, k, { v: 20 }); const ash = new Set(c.mesh.userData.skin.map(m => m.material)); ash.forEach(m => { if (m.color && !m.transparent) m.color.multiplyScalar(.14); });
    for (let i = 0; i < 26; i++) G.fx.puff(c.x + (Math.random() - .5) * 4, c.y + Math.random() * 2, c.z + (Math.random() - .5) * 4, i % 3 ? '#ff9a2a' : '#26262a');
    if (vol > .02) { thump(10 * vol); burst(90, .5, .95 * vol, 1.7); burst(900, .4, .4 * vol, .5); }
    c.rescue = Rescue.make({ scene: G.w.scene, T: G.T, c, side: c.side, suit: c.dr.suit, fx: G.fx, ev: what => { const e = Math.min(...G.views.map(v => Math.hypot(v.cam.position.x - c.x, v.cam.position.z - c.z))), q = clamp(1 - e / 160, 0, 1); if (what === 'siren') siren(q); if (what === 'foam') burst(5200, .5, .07 * q, .25); if (what === 'safe') { const v = G.views.find(v => v.car === c); if (v) { say(v, 'You are safe!<small>The race goes on without you</small>', 3.5); beep(1050, .4); } } } });
    if (mine) { mine.mode = 0; say(mine, `Boom!<small>${LIVES} crashes, your car is broken. The fire fighters are coming!</small>`, 5); mine.q.pit.hidden = true; mine.q.drift.innerHTML = ''; } else G.views.forEach(v => { if (!(v.msgT > 0)) say(v, `<small>${c.name} is out of the race</small>`, 3); });
  }
  function siren(vol) { if (!ac || vol < .02) return; const t = ac.currentTime; [440, 585].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), a = t + i * .55; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(.035 * vol, a + .03); g.gain.setValueAtTime(.035 * vol, a + .5); g.gain.linearRampToValueAtTime(0, a + .55); o.connect(g); g.connect(master); o.start(a); o.stop(a + .6); }); }
  function rescues(dt) {
    for (const c of G.cars) if (c.rescue) {
      const on = c.rescue.update(dt), v = G.views.find(v => v.car === c), q = c.rescue.view;
      if (c.rescue.safe && !c.gone) { c.gone = true; c.mesh.visible = false; }
      if (v) { const s = -c.side, a = Math.min(1, q.t / 4), tx = c.nz, tz = -c.nx, f = 7 - a * 3, l = s * 8; v.fix = [[q.x + tx * f + c.nx * l, q.y + 3.3, q.z + tz * f + c.nz * l], [q.x - tx * 2.6 * a, q.y + .9, q.z - tz * 2.6 * a], 58]; if (c.gone && !(v.msgT > 0)) watch(v); }
      if (!on) { c.rescue.clear(); c.rescue = null; }
    }
    const us = G.cars.filter(c => c.me != null); for (const v of G.views) if (v.watching && (v.car.out || v.car.done) && !G.end) watch(v);
    if (G.mode !== 'net' && G.laps && !G.end && us.some(c => c.out) && us.every(c => c.out || c.done) && (us.some(c => c.done) ? us.every(c => c.done || c.gone) : G.cars.every(c => c.out || c.done))) G.end = 3;
  }
  function watch(v) { // you are out: look at the others
    const o = P.order(G).find(c => !c.out && !c.done) || P.order(G).find(c => !c.out); v.fix = null; v.watching = true; if (o && o !== v.car) { v.car = o; v.inside = null; v.camH = o.h; v.pm = ''; v.q.pit.hidden = true; }
    if (G.mode !== 'net' && !two && !$('#out')) { const el = document.createElement('div'); el.id = 'out'; el.innerHTML = '<span>You are out. The race goes on!</span><button class="go">See the results</button>'; el.querySelector('button').onclick = () => { el.remove(); if (G && !G.over) G.end = .01; }; document.body.append(el); }
  }
  function repair(c) { // the crew puts a whole car on the road again
    const old = c.mesh, m = Models.car(carOf(c.carId).shape, c.color, c.num, false, c.dr, c.tune); Models.simple(m); m.position.copy(old.position); m.rotation.copy(old.rotation); G.w.scene.add(m); G.w.scene.remove(old);
    if (c.beam) m.add(c.beam); old.userData.skin.forEach(Models.drop); Models.gone(old); c.mesh = m; c.log = []; c.broken = {}; c.lost = {}; c.hurt = 0; c.crashes = 0; weaken(c); if (c.imp) c.imp.length = 0; for (const v of G.views) if (v.car === c) v.inside = null;
  }
  function drop(c, k, h) { // the part leaves the car and flies onto the road
    const u = c.mesh.userData, m = u.parts[k], box = new THREE.Box3(); delete u.parts[k]; (c.lost = c.lost || {})[k] = 1; c.hurt = Math.min(5, c.hurt + .5); c.mesh.updateMatrixWorld(true);
    Models.loose(m); m.children.forEach(o => { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox); }); const mid = box.getCenter(new THREE.Vector3()); m.children.forEach(o => o.geometry.translate(-mid.x, -mid.y, -mid.z)); m.position.copy(mid);
    m.visible = true; G.w.scene.attach(m); for (const v of G.views) if (v.car === c && k === 'front' && v.inside && v.inside.userData.nose) v.inside.userData.nose.visible = false;
    const r = () => Math.random() - .5, p = { x: m.position.x, z: m.position.z, idx: c.idx, lap: 0 }; m.rotation.reorder('XYZ');
    G.bits.push({ m, p, vx: c.vx * .75 + r() * 3, vz: c.vz * .75 + r() * 3, vy: 2.5 + Math.random() * 2.5, s: [r() * 9, r() * 9, r() * 9], life: 45, low: Math.min(.25, (box.max.y - box.min.y) / 2) });
    if (G.bits.length > 16) G.w.scene.remove(G.bits.shift().m); thump(9); for (let i = 0; i < 5; i++) G.fx.puff(m.position.x + r(), m.position.y, m.position.z + r(), '#8a8d92');
    const v = G.views.find(v => v.car === c); if (v && !(v.msgT > 0)) say(v, `<small>${{ front: Models.SHAPES[carOf(c.carId).shape].mono ? 'You lost the front wing!' : 'You lost the front bumper!', rear: 'You lost the rear bumper!', wing: 'You lost the wing!', left: 'You lost a mirror!', right: 'You lost a mirror!' }[k]}${G.pits && (k === 'front' || k === 'wing') ? '<br>Less grip now. Repair it in the pit!' : ''}</small>`, G.pits ? 3 : 1.8);
  }
  function fly(dt) {
    for (const b of [...G.bits]) {
      b.life -= dt; if (b.life <= 0) { G.w.scene.remove(b.m); G.bits.splice(G.bits.indexOf(b), 1); continue; } if (b.still) continue;
      b.vy -= 9.8 * dt; b.p.x += b.vx * dt; b.p.z += b.vz * dt; P.locate(G.T, b.p); const y = b.m.position.y + b.vy * dt, g = b.p.y + b.low;
      if (b.p.lat > b.p.wr - .4 && b.vx * b.p.nx + b.vz * b.p.nz > 0 || b.p.lat < .4 - b.p.wl && b.vx * b.p.nx + b.vz * b.p.nz < 0) { b.vx *= -.3; b.vz *= -.3; }
      if (y < g) { b.vy = Math.abs(b.vy) > 1.2 ? Math.abs(b.vy) * .35 : 0; b.vx *= .72; b.vz *= .72; b.s = b.s.map(q => q * .6); b.m.rotation.x *= .7; b.m.rotation.z *= .7; if (!b.vy && Math.hypot(b.vx, b.vz) < .5) b.still = true; }
      b.m.position.set(b.p.x, Math.max(y, g), b.p.z); b.m.rotation.x += b.s[0] * dt; b.m.rotation.y += b.s[1] * dt; b.m.rotation.z += b.s[2] * dt;
    }
  }
  function flags() { // a yellow flag when a car stands on the track in front of you
    for (const v of G.views) { const c = v.car, F = v.q.flag; let t = ''; if (!c.done && G.laps) for (const o of G.cars) if (o !== c && o.still > .8) { let g = o.s - c.s; if (g < 0) g += G.T.L; if (g < 230) t = 'Yellow flag! A car stands on the track'; } if (F._t !== t) { F._t = t; F.hidden = !t; F.textContent = t; } }
  }
  function update(dt) {
    if (G.count > 0) { // five red lights, a surprise wait, then green
      G.count = G.goAt ? (G.goAt - performance.now()) / 1000 : G.count - dt; const lit = G.count <= 0 ? 6 : clamp(Math.floor((G.wait - G.count - .4) / .8), 0, 5);
      if (lit !== G.lit) { G.lit = lit; if (lit === 6) { G.go = true; beep(880, .5); roar = 1; G.views.forEach(v => say(v, 'Go!', 1.2)); } else if (lit) beep(440, .12); lights(lit); }
    } else if (G.lit === 6 && G.time > 2) { G.lit = 0; lights(0); G.views.forEach(v => { v.q.lights.hidden = true; }); }
    G.views.forEach((v, i) => { if (!v.car.ai && !v.car.out && !v.watching && !(G.stunt && G.over)) read(v, i); });
    if (G.go) {
      G.acc = G.goAt ? clamp((performance.now() - G.goAt) / 1000 - G.time, 0, 4) : G.acc + dt; const h = 1 / 120; // with friends the real clock counts, so slow computers get no extra time
      while (G.acc >= h) { G.acc -= h; const t0 = G.time; P.stepRace(G, h); if (G.mode === 'trial' && c0().top >= 0 && Math.floor(t0 * 10) !== Math.floor(G.time * 10)) { const c = c0(); G.rec.push([+c.x.toFixed(2), +c.y.toFixed(2), +c.z.toFixed(2), +c.h.toFixed(3)]); if (G.rec.length > 3000) G.rec.length = 0; } }
    }
    if (G.mode === 'net') share();
    fly(dt); flags(); rescues(dt);
    for (const c of G.cars) {
      if (c.gone) { c.mesh.visible = false; continue; }
      if (c.imp && c.imp.length) { let best = null; for (const h of c.imp) if (!best || h.v > best.v) best = h; c.imp.length = 0; if (best.v >= 3 || !(c.scrape > G.time)) { c.scrape = G.time + .12; damage(c, best); } }
      c.skid += (Math.min(1.5, c.slip * .35 + (c.braking && c.speed > 12 && c.inp.brake > .9 ? .25 : 0)) - c.skid) * Math.min(1, dt * 10);
      const skid = !c.off && G.go && Math.abs(c.speed) > 4 && c.skid > .22;
      if (skid) G.fx.mark(c); else c.trail = null; if (G.go && !G.stunt) G.fx.mud(c, G.T, dt);
      if ((skid && c.skid > .35 || c.off && Math.abs(c.speed) > 9) && Math.random() < dt * 30) G.fx.puff(c.x - Math.cos(c.h) * 1.6, c.y, c.z - Math.sin(c.h) * 1.6, G.T.def.snow ? '#eef4fa' : c.off ? dirt() || G.w.th.land : '#e6e6e6');
      if (G.wet > .25 && c.speed > 14 && Math.random() < dt * 14 * G.wet) G.fx.puff(c.x - Math.cos(c.h) * 2.2, c.y, c.z - Math.sin(c.h) * 2.2, '#b9c4cc');
      if (c.hit > 2.5 && !c.thumped && c.me != null) { thump(c.hit); c.thumped = 1; } else if (c.hit < .5) c.thumped = 0;
      pose(c, dt); crews(c, dt);
    }
    G.fx.step(dt);
    if (G.ghost) { const d = G.ghost.d.d, k = (G.time - c0().lapStart) * 10, i = Math.floor(k), a = d[i], b = d[i + 1], m = G.ghost.mesh; m.visible = c0().top >= 0 && !!b; if (b) { const f = k - i; m.position.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f); m.rotation.y = -(a[3] + (b[3] - a[3]) * f); } }
    for (const v of G.views) { const c = v.car; if (c.roam && c.roam.far > 12 && !(v.msgT > .25)) say(v, `Wrong way!<small>Turn round. Back on the track in ${Math.max(1, Math.ceil(P.FAR - c.roam.far))} m</small>`, .2); if (c.back) { say(v, c.back === 'cut' ? 'No short cuts!<small>Back on the track</small>' : 'Back on the track', 1.6); v.camH = c.h; c.back = ''; } camera(v, dt); hud(v, dt); }
    if (G.drift && !G.over && G.time >= DRIFT_TIME) driftEnd(); if (G.w.view) G.w.view.update(G.time, G.views.map(v => v.cam.position));
    if (G.stunt && !G.free && !G.over && G.time >= Stunt.TIME && (G.time > Stunt.TIME + 7 || !G.views.some(v => v.car.flight || v.car.ride))) stuntEnd(); // the last jump still counts
    G.w.clock.value += dt; atmosphere(); if (G.drops) { const a = G.T.def.snow ? 1 : G.rain; G.drops.visible = a > .01; G.drops.material.uniforms.uT.value += dt; G.drops.material.uniforms.uA.value = a; }
    if (G.weather && G.weather.to < 1e8) { const on = G.time > G.weather.from - 8, off = G.time > G.weather.to; if (on && !G.told) { G.told = 1; G.views.forEach(v => say(v, `Rain is coming!${G.pits ? '<small>Get rain tyres in the pit</small>' : '<small>Your car gets rain tyres by itself</small>'}`, 3.5)); } if (off && G.told === 1) { G.told = 2; G.views.forEach(v => say(v, `The rain stops${G.pits ? '<small>The road dries, dry tyres will soon be faster</small>' : ''}`, 3.5)); } }
    if (G.end > 0 && (G.end -= dt) <= 0) results();
  }
  // the pit crew comes when a car drives into the pit lane, but only if somebody can see it
  function crews(c, dt) {
    if (!G.pits || c.net || c.out) return; const me = G.views.some(v => v.car === c);
    if (!c.crew && c.slot !== undefined && !c.served && !c.done && (c.menu || c.serv > 0 || c.pitting && !c.free || c.ai && c.ai.pit && (c.s > G.T.L - 60 || c.s < P.boxAt(c))) && (me || G.views.some(v => Math.hypot(v.car.x - c.x, v.car.z - c.z) < 110))) {
      const p = G.T.at(Math.round(P.boxAt(c) / G.T.ds)), l = G.T.hw + P.PIT.box; c.crew = Crew.make(G.w.scene, c, { x: p.x + p.nx * l, y: p.y, z: p.z + p.nz * l, h: Math.atan2(p.tz, p.tx), slope: Math.atan(p.slope) }, p.wr + .9 - l);
    }
    if (!c.crew) return;
    const near = G.views.reduce((m, v) => Math.min(m, Math.hypot(v.car.x - c.x, v.car.z - c.z)), 1e9), vol = me ? 1 : Math.max(0, .6 - near / 60);
    const stay = c.crew.update(dt, (what, m) => { if (what === 'gun') wheelGun(vol); if (what === 'jack' && vol > .1) thump(4 * vol); if (what === 'spark') { const q = m.getWorldPosition(new THREE.Vector3()); G.fx.puff(c.x + (q.x - c.x) * .75, c.y + .3, c.z + (q.z - c.z) * .75, '#ffd27a'); } });
    if (!stay || !c.menu && !c.serv && !c.served && !c.pitting && !(c.ai && c.ai.pit)) { c.crew.clear(); c.crew = null; }
  }
  function pose(c, dt) {
    const m = c.mesh, u = m.userData, k = Math.min(1, dt * 7); m.position.set(c.x, c.y, c.z); m.rotation.order = 'YZX';
    const fwd = -c.nx * Math.sin(c.h) + c.nz * Math.cos(c.h) > 0 ? 1 : -1; m.rotation.y = -c.h; { const z = Math.atan(c.slope * fwd); m.rotation.z += (z - m.rotation.z) * (c.air || c.landed > 0 ? Math.min(1, dt * 9) : 1); }
    if (G.T.park) stuntPose(c, m, dt); Tune.burn(c, dt);
    if (c.thud) { c.sv = -c.thud * .3; if (c.thud > 2) { if (c.me != null) thump(c.thud * 1.3); for (let i = 0; i < 8; i++) G.fx.puff(c.x + (Math.random() - .5) * 3, c.y, c.z + (Math.random() - .5) * 3, '#b9b4a8'); } c.thud = 0; }
    if (c.sv || c.sq) { const h = Math.min(dt, .03); c.sv += (-190 * (c.sq || 0) - 15 * c.sv) * h; c.sq = clamp((c.sq || 0) + c.sv * h, -.13, .08); if (Math.abs(c.sq) + Math.abs(c.sv) < .004) c.sq = c.sv = 0; } // the springs
    c.roll += (clamp(c.yaw * c.speed * .0035, -.06, .06) - c.roll) * k; c.pitch += (clamp(c.acc * .0035, -.045, .03) - c.pitch) * k; if (!G.go) c.pitch = 0;
    u.body.rotation.x = -c.roll; u.body.rotation.z = c.pitch; u.body.position.y = (c.off && Math.abs(c.speed) > 3 ? Math.random() * .035 : 0) + (c.sq || 0);
    c.spin = (c.spin || 0) - c.speed * dt / u.r; for (const w of u.wheels) { w.spin.rotation.z = c.spin; if (w.front) w.turn.rotation.y = -c.steer * .42; } if (u.drive) u.drive(c.steer);
    u.tailM.emissiveIntensity = c.inp.brake ? 2.2 : .35;
  }
  // in the park a car can stand on its head: P is the angle nose up, Q is the roll. It turns around its middle, not around its wheels
  const up3 = new THREE.Vector3(), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const jetGeo = new THREE.ConeGeometry(.16, 1.5, 10, 1, true).rotateZ(Math.PI / 2).translate(-.75, 0, 0), jetMat = new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false });
  function jets(c, m) { // flames behind the car on the speed arrows
    const on = c.boostT > 0; if (!m.userData.jets) { if (!on) return; const g = m.userData.jets = new THREE.Group(); for (const z of [-.45, .45]) { const j = new THREE.Mesh(jetGeo, jetMat); j.position.set(-m.userData.len, .38, z); g.add(j); } m.add(g); }
    m.userData.jets.visible = on; if (on) m.userData.jets.scale.set(1, .7 + Math.random() * .6, 1); m.userData.jets.children.forEach(j => { j.scale.x = .6 + Math.random() * .7; });
  }
  function stuntPose(c, m, dt) {
    jets(c, m);
    if (c.flight || c.ride || c.flop) { m.rotation.z = c.P; m.rotation.x = c.Q; c.pz1 = wrap(c.P); c.px1 = wrap(c.Q); if (!c.ride) { m.rotation.y = -c.h; up3.set(0, .6, 0).applyEuler(m.rotation); m.position.set(c.x - up3.x, c.y + .6 - up3.y, c.z - up3.z); } return; }
    const k = c.landed > 0 ? Math.min(1, dt * 14) : Math.min(1, dt * 26); if (c.landed > 0) c.landed -= dt; c.pz1 = c.pz1 || 0; c.px1 = c.px1 || 0; c.pz1 += (Math.atan(c.slope) - c.pz1) * k; c.px1 += (-Math.atan(c.tilt || 0) - c.px1) * k; m.rotation.z = c.pz1; m.rotation.x = c.px1;
  }
  function stuntCam(v, dt) { // chase() was here before: keep the camera over the ground, turn with the car on the bumper, and look at loops from the side
    const c = v.car, cam = v.cam, m = c.mesh, q = c.ride; if (v.mode === 2 && (c.flight || q || c.flop)) { m.updateMatrixWorld(true); cam.position.set(m.userData.len + .05, .62, 0); m.localToWorld(cam.position); cam.up.set(0, 1, 0).transformDirection(m.matrixWorld); cam.lookAt(m.localToWorld(new THREE.Vector3(m.userData.len + 10, .62, 0))); }
    if (v.mode === 0) { // over the ground, and never inside of a house: then the camera comes closer to the car
      const H = G.T.park.height, x = cam.position.x - c.x, y = cam.position.y - c.y - 1.2, z = cam.position.z - c.z; let k = 1; for (let i = 1; i <= 12; i++) { const e = i / 12, h = H(c.x + x * e, c.z + z * e); if (h > c.y + 2 && h > c.y + 1.2 + y * e) { k = Math.max(.3, (i - 1.5) / 12); break; } }
      v.near = Math.min(k, (v.near === undefined ? 1 : v.near) + dt * 1.2); cam.position.set(c.x + x * v.near, c.y + 1.2 + y * v.near + (1 - v.near) * .8, c.z + z * v.near); const g = H(cam.position.x, cam.position.z); if (g < c.y + 2.4) cam.position.y = Math.max(cam.position.y, g + .8);
    }
    v.lc = clamp((v.lc || 0) + (q && v.mode === 0 ? dt * 2.6 : -dt * 2), 0, 1); if (q) v.loopAt = q; if (!v.lc || !v.loopAt || v.mode !== 0) return; const l = v.loopAt.l, e = v.lc * v.lc * (3 - 2 * v.lc), s = l.z > 0 ? -1 : 1, p = cam.position.clone(), r = cam.quaternion.clone(), f = cam.fov;
    cam.up.set(0, 1, 0); cam.position.set(l.x - Math.cos(c.h) * l.r * .9, l.b + l.r * .55 + 1, l.z + s * (l.r * 1.7 + 7)); cam.lookAt(l.x + (c.x - l.x) * .6, l.b + l.r * .9 + (c.y - l.b - l.r) * .5, l.z); cam.position.lerpVectors(p, cam.position.clone(), e); cam.quaternion.slerpQuaternions(r, cam.quaternion.clone(), e); cam.fov = f + ((two ? 50 : 58) - f) * e; cam.position.y = Math.max(cam.position.y, .8);
  }
  function camera(v, dt) { if (v.fix) { const f = v.fix; v.cam.up.set(0, 1, 0); v.cam.position.set(...f[0]); v.cam.lookAt(...f[1]); v.cam.fov = f[2]; v.car.mesh.visible = true; return; } // a camera that stands still, for pictures
   
    chase(v, dt); if (G.T.park) return stuntCam(v, dt); if (v.mode !== 1 && flying()) return jumpCam(v); const c = v.car, cam = v.cam; // the TV camera shows the pit stop, but in the cockpit you stay in your seat
    v.tv = clamp((v.tv || 0) + (v.mode !== 1 && (c.menu || c.serv > 0) ? dt * 1.8 : -dt * 2.2), 0, 1); if (!v.tv) { v.tvT = 0; return; }
    v.tvT = (v.tvT || 0) + dt; const e = v.tv * v.tv * (3 - 2 * v.tv), a = c.h - 1.2 + Math.sin(v.tvT * .35) * .12, far = (two ? 7.8 : 7.2), at = cam.position.clone(), q = cam.quaternion.clone(), f = cam.fov;
    cam.up.set(0, 1, 0); cam.position.set(c.x + Math.cos(a) * far, c.y + 3.1, c.z + Math.sin(a) * far); cam.lookAt(c.x, c.y + .45, c.z); cam.position.lerpVectors(at, cam.position.clone(), e); cam.quaternion.slerpQuaternions(q, cam.quaternion.clone(), e); cam.fov = f + ((two ? 46 : 50) - f) * e;
  }
  // a big jump in slow motion, seen from the side. Not with friends or two players: they all share the same clock
  const flying = () => { const c = G.views[0].car, j = G.T.def.jump; return j && c.air && G.mode !== 'net' && G.views.length === 1 && !c.ai && !c.out && (c.vy + Math.sqrt(Math.max(0, c.vy * c.vy + 19.6 * (c.y - G.T.S[j + 1].y)))) / 9.81 > .15; }; // back behind the car just before it lands
  function slowMo(dt) { const on = G.go && flying(), k = G.slow === undefined ? 1 : G.slow; return G.slow = on ? Math.max(.22, k - dt * 9) : Math.min(1, k + dt * 3.2); }
  function jumpCam(v) {
    const c = v.car, cam = v.cam, j = G.T.def.jump, d = Math.max(0, c.s - j * G.T.ds), f = Math.max(1, 9.5 - d * .55), l = Math.max(4.4, 7 - f * .3), i = (c.s + f) / G.T.ds, a = G.T.at(Math.floor(i)), b = G.T.at(Math.floor(i) + 1), u = i - Math.floor(i), m = k => a[k] + (b[k] - a[k]) * u;
    c.mesh.visible = true; cam.up.set(0, 1, 0); cam.position.set(m('x') - m('nx') * l, m('y') + 2.5, m('z') - m('nz') * l); cam.lookAt(c.x, c.y + .5, c.z); cam.fov = 56;
  }
  function chase(v, dt) {
    const c = v.car, cam = v.cam, sp = Math.abs(c.speed), cs = Math.cos(c.h), sn = Math.sin(c.h), u = c.mesh.userData;
    let slope = c.mesh.rotation.z; if (G.T.park) slope = v.sl = (v.sl || 0) + ((c.flight || c.ride || c.flop ? 0 : Math.atan(c.slope)) - (v.sl || 0)) * Math.min(1, dt * 7); const look = c.h + (c.drift ? c.beta * .55 : 0); let d = Math.atan2(Math.sin(look - v.camH), Math.cos(look - v.camH)); v.camH += d * Math.min(1, dt * 5.5);
    v.kick = (v.kick || 0) + ((c.boostT > 0 ? 9 : 0) - (v.kick || 0)) * Math.min(1, dt * 6); cam.fov = (two ? 52 : 62) + sp * .16 + v.kick; const sh = sp > 45 ? (sp - 45) * .0006 : 0, jx = (Math.random() - .5) * sh + (c.hit > 3 ? (Math.random() - .5) * .15 : 0);
    c.mesh.visible = true; cam.up.set(0, 1, 0);
    if (v.mode === 1) { // sit in the driver's seat
      if (!v.inside) { v.inside = Models.interior(carOf(c.carId).shape, c.color, c.dr); v.inside.visible = false; u.body.add(v.inside); (c.log || []).forEach(h => Models.dent([v.inside.userData.hood], h)); if (v.inside.userData.nose && !u.parts.front) v.inside.userData.nose.visible = false; }
      v.inside.userData.turn(c.steer); c.mesh.updateMatrixWorld(true); cam.fov = (two ? 50 : 60) + sp * .1;
      cam.position.set(...u.eye); u.body.localToWorld(cam.position); cam.up.set(0, 1, 0).transformDirection(u.body.matrixWorld);
      cam.lookAt(u.body.localToWorld(new THREE.Vector3(u.eye[0] + 10, u.eye[1] - 1.6, u.eye[2] + c.steer * .5)));
    } else if (v.mode === 0) { const cc = Math.cos(v.camH), ss = Math.sin(v.camH), back = 6.1 + sp * .012; cam.position.set(c.x - cc * back, c.y + 2.25 - Math.sin(slope) * back * .8 + jx, c.z - ss * back); cam.lookAt(c.x + cc * 5, c.y + 1.05 + Math.sin(slope) * 5, c.z + ss * 5); }
    else { const f = u.len + .05, y = .62; cam.position.set(c.x + cs * f, c.y + y + Math.sin(slope) * f + jx, c.z + sn * f); cam.lookAt(cam.position.x + cs * 10, cam.position.y + Math.sin(slope) * 10, cam.position.z + sn * 10); cam.rotateZ(c.roll * .5); }
    if (v.head) { v.head.position.set(c.x + cs * 1.5, c.y + 1.1, c.z + sn * 1.5); v.head.target.position.set(c.x + cs * 26, c.y, c.z + sn * 26); }
  }
  function hud(v, dt) {
    const c = v.car, q = v.q, trial = G.mode === 'trial', txt = (e, s) => { if (e._t !== s) { e._t = s; e.innerHTML = s; } };
    txt(q.pos, trial ? '' : G.drift || G.stunt ? `${(c.score || 0).toLocaleString('en')}<small> points</small>` : `${c.pos || P.order(G).indexOf(c) + 1}<small> of ${G.cars.length}</small>`);
    txt(q.lap, trial ? '' : G.stunt ? (G.free ? 'Free driving' : G.time > Stunt.TIME ? 'Last jump!' : `${Math.ceil(Stunt.TIME - G.time)} seconds left`) : G.drift ? `${Math.max(0, Math.ceil(DRIFT_TIME - G.time))} seconds left` : `Lap ${clamp(c.lap + 1, 1, G.laps)} of ${G.laps}`);
    const cur = trial && c.top === undefined ? 0 : (c.done || G.time) - (c.done ? 0 : c.lapStart);
    if (v.trick) { txt(q.drift, v.trick); v.trick = ''; } else if (G.stunt && v.dT > 0) { v.dT -= dt; c.dlost = c.banked = 0; } else if (c.dlost) { c.dlost = 0; v.dT = 1.2; txt(q.drift, 'Wall! Drift points lost'); } else if (c.dp > 15) { v.dT = 0; txt(q.drift, `Drift <b>${Math.round(c.dp)}</b> ×${c.mult}`); } else if (c.banked) { v.dT = 1.4; txt(q.drift, `+${c.banked} points`); c.banked = 0; } else if (!(v.dT > 0) || (v.dT -= dt) <= 0) txt(q.drift, '');
    let s = `<b>${fmt(cur)}</b>`; if (c.best) s += `Best ${fmt(c.best)}<br>`;
    if (G.quali) { const L = qualiList(); s = `<b>${fmt(cur)}</b>Qualifying, ${c.top === undefined ? 'the clock starts<br>at the line' : `lap ${clamp(c.lap + 1, 1, 2)} of 2`}<br>` + L.map((q, i) => `${q[0] === 'You' ? '<u>' : ''}${i + 1} ${q[0]} ${q[1] < 1e8 ? fmt(q[1]) : 'no time'}${q[0] === 'You' ? '</u>' : ''}`).join('<br>'); } else if (G.test) { s = `Test drive<br><b>${carOf(G.test).name}</b><br>` + (c.top === undefined ? 'The clock starts<br>at the line' : s); } else if (trial) { const have = save.medals[G.T.def.id] || []; s += MEDALS.map((m, i) => `${m[0]} ${fmt(G.target * m[1])}${have.includes(i) ? ' ✓' : ''}`).join('<br>'); if (c.top === undefined) s = 'The clock starts<br>at the line' + s.slice(s.indexOf('</b>') + 4).replace(/^/, '<br>'); } if (G.drift && !two) s = DRIFT.map(m => `${m[0]} ${m[1].toLocaleString('en')}`).join('<br>'); else if (G.drift) s = ''; if (G.stunt) s = two || G.free ? '' : G.T.def.set.medals.map(m => `${m[0]} ${m[1].toLocaleString('en')}`).join('<br>') + (c.combo > 1 && c.comboT > 0 ? `<br><b>×${c.combo}</b>` : ''); txt(q.times, s);
    txt(q.spd, String(Math.round(Math.abs(c.speed) * 3.6))); txt(q.gear, c.gear === 0 ? 'R' : c.spec.ev ? 'E' : String(c.gear)); q.rev.style.width = c.rpm * 100 + '%'; q.rev.className = c.rpm > .92 ? 'hot' : '';
    if (v.watching) txt(q.times, `<b>${fmt(G.time)}</b>You watch ${c.name}`);
    const p = G.T.S[c.idx], wrong = !c.out && !v.watching && (c.vx * p.tx + c.vz * p.tz) < -4 && !c.done && !G.drift && !G.stunt;
    if (wrong) say(v, 'Wrong way!', .3);
    q.msg.classList.toggle('up', c.serv > 0); const pm = c.menu ? c.menu.i + (c.menu.ready ? 'r' : '') : ''; if (pm !== v.pm) { v.pm = pm; q.pit.hidden = !c.menu; if (c.menu) { v.msgT = 0; q.msg.innerHTML = ''; q.pit.innerHTML = `<h3>What should the crew do?</h3>${c.menu.jobs.map((j, i) => `<div data-j="${i}" class="${i === c.menu.i ? 'on' : ''}"><span>${jobName(j)}${i === 0 ? ' (good now)' : ''}</span><span>${j.time ? j.time.toFixed(1) + ' s' : ''}</span></div>`).join('')}<p>${fingers ? 'Tap what you want' : two ? v === G.views[0] ? 'W and S to choose, Space to start' : 'Up and down to choose, Enter to start' : 'Up and down to choose, Space or Enter to start'}. Or click.</p>`; } }
    if (c.menu) { /* the menu is open */ }
    else if (c.serv > 0) say(v, `<b class="tick">${(c.work.time - c.serv).toFixed(1)}</b><small>${jobName(c.work)}</small>`, .2);
    else if (G.pits && !c.done && c.pitting && !c.served) say(v, c.free ? 'Stop here!<small>Brake until the car stands still</small>' : 'Pit lane, 60 km/h<small>The car drives to your crew by itself</small>', .2);
    else if (G.pits && !c.done && c.pitting && c.served && !c.free && !(v.msgT > .2)) say(v, '<small>Pit lane, 60 km/h</small>', .2);
    else if (G.wear && !c.done && Math.min(c.fuel > .101 ? c.fuel : 1, c.tyre) < .22 && G.laps - c.prog / G.T.L > Math.min(c.fuel > .101 ? c.fuel : 1, c.tyre) * G.range * c.hold && !(v.warn > G.time) && !(v.msgT > 0)) { v.warn = G.time + 14; say(v, `${c.fuel > .101 && c.fuel < c.tyre ? 'Little fuel left' : 'Your tyres are worn'}<small>Take the pit road: keep right at the start line</small>`, 3); beep(330, .25); }
    if (G.laps && !G.stunt && !G.wear && !G.pits) txt(q.stat, !v.watching && c.crashes ? `<em class="${LIVES - c.crashes < 4 ? 'bad' : ''}">Crashes ${c.crashes} of ${LIVES}</em>` : '');
    if (G.stunt) txt(q.stat, fingers || G.over ? '' : Stunt.MOVES.map((m, i) => `<em>${v.map.trick[i]} &nbsp;${m.name}</em>`).join('')); else if (v.watching) txt(q.stat, ''); else if (G.wear || G.pits) { const pc = x => Math.ceil(x * 100), row = (n, x) => `<span>${n}</span><i><b class="${x < .25 ? 'low' : ''}" style="width:${pc(x)}%"></b></i>`; txt(q.stat, (G.wear ? row('Tyres', c.tyre) + row('Fuel', c.fuel) : '') + (c.hurt > .3 ? row('Car', 1 - c.hurt / 5) : '') + `<em>${c.kind === 'rain' ? 'Rain tyres' : G.T.def.snow ? 'Winter tyres' : 'Dry tyres'}${G.wet > .4 ? ', wet road' : ''}</em>${!v.watching && c.crashes ? `<em class="${LIVES - c.crashes < 4 ? 'bad' : ''}">Crashes ${c.crashes} of ${LIVES}</em>` : ''}`); }
    if (v.msgT > 0 && (v.msgT -= dt) <= 0) q.msg.innerHTML = '';
    v.mt = (v.mt || 0) - dt; if (v.mt > 0) return; v.mt = .06; if (v.mode === 1 && v.inside) dials(v);
    const g = q.cv.getContext('2d'); g.clearRect(0, 0, 340, 300); const f = mapFit(G.T, 340, 300, 22); g.lineJoin = 'round'; if (G.T.def.place) g.drawImage(townMap(G.T, f), 0, 0); g.strokeStyle = '#000a'; g.lineWidth = 15; mapPath(g, G.T, f); g.strokeStyle = '#f4f1e8'; g.lineWidth = 7; mapPath(g, G.T, f); if (G.T.park) Park.map(g, f, G.T.def.set);
    if (G.pits) { g.beginPath(); for (let s = 44; s <= 256; s += 8) { const p = G.T.at(Math.round(s / G.T.ds)), o = (P.pitLane(s) + 2) * 3.4; g.lineTo(...f({ x: p.x + p.nx * o, z: p.z + p.nz * o })); } g.strokeStyle = '#ffc82e'; g.lineWidth = 4; g.stroke(); }
    if (G.pits) { const p = G.T.at(Math.round(146 / G.T.ds)), [x, y] = f({ x: p.x + p.nx * 62, z: p.z + p.nz * 62 }); g.fillStyle = '#ffc82e'; g.font = 'bold 30px Bahnschrift, Arial'; g.textAlign = 'center'; g.fillText('P', x, y + 14); }
    for (const o of G.cars.filter(c => !c.gone).sort((a, b) => (a.me != null) - (b.me != null))) { const [x, y] = f(o); g.beginPath(); g.arc(x, y, o === c ? 12 : 8, 0, 7); g.fillStyle = o.color; g.fill(); g.lineWidth = o === c ? 5 : 2; g.strokeStyle = o === c ? '#ffc82e' : '#14171c'; g.stroke(); }
  }
  const rear = [], rearCam = new THREE.PerspectiveCamera(19, 4, .3, 420); let rearN = 0;
  function mirror(v, i) { // what is behind the car, small and only every few pictures, so it costs little
    const m = v.inside.userData.mirror, r = rear[i] || (rear[i] = new THREE.WebGLRenderTarget(512, 128, { type: THREE.HalfFloatType })); if (m.map !== r.texture) { m.map = r.texture; m.color.set('#e8eef2'); m.needsUpdate = true; } else if (rearN++ % (res < 1 ? 7 : 3)) return;
    const c = v.car, cs = Math.cos(c.h), sn = Math.sin(c.h), auto = renderer.shadowMap.autoUpdate, dr = G.drops && G.drops.visible; rearCam.far = v.cam.far; rearCam.updateProjectionMatrix(); rearCam.position.set(c.x - cs * 1.2, c.y + 1.25, c.z - sn * 1.2); rearCam.lookAt(c.x - cs * 20, c.y + .9 - Math.sin(c.mesh.rotation.z) * 20, c.z - sn * 20);
    c.mesh.visible = false; if (G.drops) G.drops.visible = false; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(r); renderer.clear(); renderer.render(G.w.scene, rearCam); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = auto; c.mesh.visible = true; if (G.drops) G.drops.visible = dr;
  }
  function dials(v) { // the instruments in the cockpit
    const c = v.car; v.inside.userData.draw({ kmh: Math.round(Math.abs(c.speed) * 3.6), rpm: clamp(c.rpm || 0, 0, 1), gear: c.gear === 0 ? 'R' : c.spec.ev ? 'E' : String(c.gear), fuel: G.wear ? clamp(c.fuel, 0, 1) : 1 });
  }
  function mapFit(T, w, h, m) { if (!T.bb) { const X = T.S.map(p => p.x), Z = T.S.map(p => p.z); T.bb = [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)]; } const [a, b, c, d] = T.bb, k = Math.min((w - 2 * m) / (b - a), (h - 2 * m) / (d - c)); return p => [w / 2 + (p.x - (a + b) / 2) * k, h / 2 + (p.z - (c + d) / 2) * k]; }
  function townMap(T, f) { // all the other streets, drawn once
    if (T.town) return T.town; const c = T.town = document.createElement('canvas'); c.width = 340; c.height = 300; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; for (const [w, s] of [[5, '#0006'], [2.4, '#c9ced2']]) { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); for (const l of Place.streets(T)) for (let i = 0; i < l.length; i += 2) g[i ? 'lineTo' : 'moveTo'](...f({ x: l[i] / 10, z: l[i + 1] / 10 })); g.stroke(); } return c;
  }
  function mapPath(g, T, f) { g.beginPath(); for (let i = 0; i < T.n; i += 3) g.lineTo(...f(T.S[i])); g.closePath(); g.stroke(); }

  // lower the picture resolution when the computer is too slow, raise it again when there is room
  const maxRes = Math.min(devicePixelRatio, 1.75); let res = maxRes, slow = 0, fast = 0;
  let settle = 0, raised = 0, calm = 4000; // just after loading everything is slow for a moment, that does not count
  function adapt(ms) {
    if (!G || paused || G.steady || ms > 200) return; if (G.hold) { settle = 3500; return; } const top = G.w.real && G.w.gq.post ? Math.min(maxRes, 1.3) : maxRes; if (res > top) { res = top; renderer.setPixelRatio(res); } if (settle > 0) { settle -= ms; slow = fast = 0; return; } if (ms > 26) { slow += ms; fast = 0; } else { slow = Math.max(0, slow - ms); fast = ms > 19 ? Math.max(0, fast - ms) : fast + ms; }
    if (slow > 700 && res > .6) { res = Math.max(.6, res * .88); renderer.setPixelRatio(res); slow = 0; if (raised && performance.now() - raised < 8000) calm = Math.min(30000, calm * 2); raised = 0; } else if (fast > calm && res < top) { raised = performance.now(); res = Math.min(top, res * 1.12); renderer.setPixelRatio(res); fast = 0; }
  }
  let lastT = 0, spinA = 2.5;
  function size() { const w = innerWidth, h = innerHeight, c = renderer.domElement, r = renderer.getPixelRatio(); if (c.width !== Math.floor(w * r) || c.height !== Math.floor(h * r)) renderer.setSize(w, h, false); return [w, h]; }
  function frame(t) {
    requestAnimationFrame(frame); adapt(t - lastT); const dt = Math.min(.05, (t - lastT) / 1000 || 0); lastT = t; const [w, h] = size(); if (G && G.hold) return;
    if (G) {
      if (!paused) { if (G.show) playShow(dt); else update(dt * slowMo(dt)); } sound(); const views = G.show ? [G.views[0]] : G.views, n = views.length, sun = G.w.sun, d = G.w.th.dir, film = G.w.real && G.w.gq.post ? Real.target(renderer, G.w.gq.post) : null, photo = G.w.real ? G.w.group.userData.photo : 0;
      const away = (x, z) => Math.min(...G.views.map(v => Math.hypot(v.cam.position.x - x, v.cam.position.z - z)));
      for (const q of G.w.fans) { const e = away(q.x, q.z), near = G.w.gq.tufts > 0 && e < q.r * .6 + 9, mid = !near && e < q.r + 38; q.hi.visible = near; q.lo.visible = mid; q.far.visible = !near && !mid; }
      for (const c of G.cars) { const e = away(c.mesh.position.x, c.mesh.position.z); Models.detail(c.mesh, G.show || e < 18 ? 0 : e < 45 ? 1 : 2); }
      for (const t of G.w.towns) t.near(away, G.w.gq.tufts > 0 ? 75 : 35);
      if (G.w.near2.length) for (const q of G.w.near2) q.m.visible = G.w.gq.tufts > 0 && G.views.some(v => { const e = Math.abs(v.car.idx - q.i); return Math.min(e, G.T.n - e) * G.T.ds < 88; });
      views.forEach((v, i) => {
        const vh = h / n, y = h - (i + 1) * vh, c = v.car; v.cam.aspect = w / vh; v.cam.updateProjectionMatrix(); renderer.setViewport(0, y, w, vh); renderer.setScissor(0, y, w, vh);
        const fx = c.x + Math.cos(c.h) * 28, fz = c.z + Math.sin(c.h) * 28; sun.target.position.set(fx, c.y, fz); sun.position.set(fx + d[0] * 150, c.y + d[1] * 150, fz + d[2] * 150);
        const u = c.mesh.userData, sit = v.mode === 1 && v.inside; c.mesh.visible = v.mode < 2; if (sit) { u.body.children.forEach(o => { o.visible = o === v.inside; }); }
        if (G.drops) { const u = G.drops.material.uniforms; u.uCam.value.copy(v.cam.position); u.uV.value.set(c.vx, 0, c.vz); }
        const seg = G.T.S[c.idx]; v.dim = (v.dim || 0) + ((seg.tn ? 1 : 0) - (v.dim || 0)) * Math.min(1, dt * 3); renderer.toneMappingExposure = 1.45 * (1 - .3 * v.dim); if (G.drops) G.drops.visible = (G.T.def.snow || G.rain > .01) && !seg.tn; // it is darker in a tunnel, and dry
        if (sit) mirror(v, i);
        if (G.w.far && G.w.group.userData.moved) { G.w.far.at = null; G.w.group.userData.moved = false; } if (G.w.far && !i) Real.followSun(G.w.far, c.x + Math.cos(c.h) * 60, c.y, c.z + Math.sin(c.h) * 60); if (photo) renderer.toneMappingExposure *= 1 - .45 * photo;
        if (G.T.def.strip) { Strip.reflect(renderer, G, v.cam, w, vh, G.w.gq); renderer.setViewport(0, y, w, vh); renderer.setScissor(0, y, w, vh); }
        if (film) { const p = renderer.getPixelRatio(); film.viewport.set(0, y * p, w * p, vh * p); film.scissor.copy(film.viewport); film.scissorTest = true; renderer.setRenderTarget(film); }
        renderer.render(G.w.scene, v.cam); if (film) { renderer.setRenderTarget(null); if (i === n - 1) Real.finish(renderer, (1.3 + .08 * photo) * (1 - .3 * v.dim), n > 1 || !G.w.gq.blur || v.fix ? 0 : clamp((Math.abs(c.speed) - 18) / 45, 0, 1) * (v.mode === 1 ? .35 : 1)); }
        renderer.toneMappingExposure = 1.45; c.mesh.visible = true; if (sit) u.body.children.forEach(o => { o.visible = o !== v.inside; });
      });
    } else {
      sound(); spinA += dt * .35; table.rotation.y = spinA; const wide = w > 760, mw = wide ? menu.offsetWidth : 0;
      roomCam.fov = 36; roomCam.aspect = w / h; roomCam.position.set(0, 2.5, wide ? 11 : 13); roomCam.lookAt(0, .75, 0); roomCam.updateProjectionMatrix();
      if (wide) roomCam.setViewOffset(w, h, -mw / 2, 0, w, h); else roomCam.setViewOffset(w, h, 0, h * .3, w, h);
      renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.render(room, roomCam);
    }
  }

  // ---------- menus ----------
  let act = {};
  function page(html, acts, full) { act = acts; menu.innerHTML = html; menu.hidden = false; menu.className = full ? 'full' : ''; menu.scrollTop = 0; menu.querySelectorAll('canvas[data-t]').forEach(c => { const T = P.buildTrack(TRACKS[c.dataset.t]), g = c.getContext('2d'); g.strokeStyle = c.closest('.on') ? '#14171c' : '#f4f1e8'; g.lineWidth = 5; g.lineJoin = 'round'; mapPath(g, T, mapFit(T, c.width, c.height, 8)); }); }
  menu.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const y = menu.scrollTop, [a, x] = b.dataset.a.split(':'); act[a](x); menu.scrollTop = y; };
  const back = '<button data-a="home">Back</button>', trackPick = (sel, only = () => true, pay) => `<div><h3>Track</h3><div class="pick">${TRACKS.map((t, i) => !only(t) ? '' : `<button class="${i === sel ? 'on' : ''}" data-a="track:${i}"><canvas data-t="${i}" width="260" height="156"></canvas>${t.name}<small>${t.text}</small>${pay && t.prize ? `<small class="money">Win up to ${cr(t.prize[2])}</small>` : ''}${!t.price ? '' : `<small class="money">${hasTrack(i) ? 'Yours' : cr(t.price)}</small>`}</button>`).join('')}</div></div>`;
  const barRow = (n, v, u) => `<span>${n}</span><i><b style="width:${clamp(v, .03, 1) * 100}%"></b></i><span>${u}</span>`;
  function bars(s) { const f = P.figures(s); return `<div class="bars">${barRow('Top speed', s.top * 3.6 / 400, Math.round(s.top * 3.6) + ' km/h')}${barRow('0 to 100 km/h', 2.2 / f.sprint, f.sprint.toFixed(1) + ' s')}${barRow('Corner grip', (s.grip - .6) / 1.5, s.grip.toFixed(2) + ' g')}${barRow('Stops from 100 in', 13 / f.stop, Math.round(f.stop) + ' m')}${barRow('Power', s.hp / 1200, Math.round(s.hp) + ' hp')}${barRow('Weight', s.mass / 2000, Math.round(s.mass) + ' kg')}${barRow('Tyres and fuel', s.hold / 2.3, s.hold > 1.01 ? 'last ' + Math.round(s.hold * 100 - 100) + '% longer' : 'normal')}${barRow('On grass', (s.off - .3) / .65, s.off > .8 ? 'very good' : s.off > .6 ? 'good' : 'slow')}</div>`; }
  const carCards = (list, sel, a, note) => `<div class="pick">${list.map(c => { const o = save.owned[c.id], s = P.spec(c, !two && o ? o.up : {}); return `<button class="${c.id === sel ? 'on' : ''}" data-a="${a}:${c.id}"><img src="${pic('car', c.id)}" alt="">${c.name}<small>${Math.round(s.top * 3.6)} km/h, 0 to 100 in ${P.figures(s).sprint.toFixed(1)} s</small>${note ? `<small>${note(c)}</small>` : ''}</button>`; }).join('')}</div>`;
  const driverCards = (sel, a) => `<div class="pick">${DRIVERS.map(d => `<button class="${d.id === sel ? 'on' : ''}" data-a="${a}:${d.id}"><img src="${pic('driver', d.id)}" alt="">${d.name}<small>${d.perk}</small></button>`).join('')}</div>`;
  const mySpec = () => P.spec(carOf(save.cur), mine().up, driverOf(save.driver));
  const myPick = () => `<div><h3>Your car</h3>${carCards(LIST.filter(c => save.owned[c.id]), save.cur, 'mycar')}</div>${bars(mySpec())}<div><h3>Your driver</h3>${driverCards(save.driver, 'mydriver')}</div>`;
  const lapPick = () => `<div><h3>Laps</h3><div class="row">${[1, 2, 3, 5, 8].map(n => `<button class="${n === setup.laps ? 'on' : ''}" data-a="laps:${n}">${n}</button>`).join('')}</div></div>`;
  const choice = (a, sel, list) => `<div class="row">${list.map(([k, n]) => `<button class="${k === sel ? 'on' : ''}" data-a="${a}:${k}">${n}</button>`).join('')}</div>`;
  const skyPick = () => `<div><h3>Weather</h3>${choice('weather', setup.weather, [['sun', 'Dry'], ['rain', 'Rain'], ['change', 'Changing']])}</div><div><h3>Time of day</h3>${choice('time', setup.time || usual(setup.track), [['day', 'Day'], ['sunset', 'Sunset'], ['night', 'Night'], ['fast', 'Day turns into night']])}</div>`;
  const gfxPick = () => `<div><h3>Graphics</h3>${choice('gfx', save.gfx || 'high', Object.entries(Real.Q).map(([k, q]) => [k, q.name]))}</div>`;
  const wearPick = () => `<div><h3>Tyre wear and fuel</h3>${choice('wear', setup.wear ? '1' : '', [['', 'Off, no pit stops'], ['1', 'On, with pit stops']])}${setup.wear ? '<p style="margin-top:8px">Your fuel never drops below 10%, so you can always finish. But worn tyres slide, so a stop can still be worth it. In better cars, tyres and fuel last longer, so you need fewer stops. The pit road leaves the track on the right, just after the start line, and runs behind a wall. Keep right and touch the white line, and the car goes to your crew by itself. Then choose new tyres, fuel or a repair with up and down, and press Space. Tyres with a blue ring are for rain, yellow is for a dry road. To stay out, steer left right after the entry. A crash makes your car slower until you repair it.</p>' : ''}</div>`;
  const leaguePick = tr => `<div><h3>Opponents</h3><div class="pick">${LEAGUES.map((l, i) => `<button class="${i === setup.league ? 'on' : ''}" data-a="league:${i}">${l.name}<small>${l.text}. 1st place: ${cr(prizeOf(tr, i))}</small></button>`).join('')}</div></div>`;
  const pickers = again => ({ home, mycar: x => { save.cur = x; store(); show(x, mine().color); again(); }, mydriver: x => { save.driver = x; store(); show(save.cur, mine().color); again(); }, track: x => { if (!hasTrack(+x)) return trackShop(+x, again); setup.track = +x; again(); }, gfx: x => { save.gfx = x; store(); again(); }, laps: x => { setup.laps = +x; again(); }, weather: x => { setup.weather = x; again(); }, time: x => { setup.time = x; again(); }, place: x => { setup.place = x; again(); }, wear: x => { setup.wear = save.wear = !!x; store(); again(); }, league: x => { setup.league = +x; again(); } });

  // ---------- career ----------
  const rivalOf = r => r.dr === save.driver ? DRIVERS.find(d => d.id === 'mira') : driverOf(r.dr); // you cannot race against yourself
  const isDone = (c, e) => !!save.career[c + '.' + e], doneIn = c => CAREER[c].events.filter((e, i) => isDone(c, i)).length, open = c => !c || doneIn(c - 1) === CAREER[c - 1].events.length;
  const chapter = () => { const i = CAREER.findIndex((c, k) => doneIn(k) < c.events.length); return i < 0 ? CAREER.length : i; }, canRace = (c, e) => open(c) && (!CAREER[c].events[e].rival || CAREER[c].events.every((x, i) => x.rival || isDone(c, i)));
  const title = e => e.rival ? 'Duel with ' + rivalOf(e.rival).name : e.name;
  const goalText = e => e.mode === 'drift' ? `Get ${e.goal.toLocaleString('en')} drift points` : e.mode === 'trial' ? `Win the ${MEDALS[e.goal][0].toLowerCase()} medal in a time trial` : e.rival ? `Beat ${rivalOf(e.rival).name} in the ${carOf(e.rival.car).name}` : e.goal === 1 ? 'Win the race' : `Finish in the first ${e.goal}`;
  const SKY = { rain: 'in the rain', change: 'with changing weather' }, TOD = { sunset: 'at sunset', fast: 'day turns into night', night: 'at night' };
  const where = e => [TRACKS[e.track].name, e.laps ? e.laps + ' laps' : '', SKY[e.weather], TOD[e.time], e.wear ? 'with tyre wear and fuel' : '', e.lend ? 'you drive the ' + carOf(e.lend).name : ''].filter(Boolean).join(', ');
  // called on the result screen: pays the prize once and says what comes next
  function careerEnd(ok) {
    const { c, e } = G.career, ch = CAREER[c], ev = ch.events[e], first = ok && !isDone(c, e); let html = '';
    if (first) {
      save.career[c + '.' + e] = 1; save.cr += ev.pay; html = `<h3>Career</h3><p>Goal reached: ${goalText(ev)}.</p><p class="money">Career prize: +${cr(ev.pay)}, you now have ${cr(save.cr)}</p>`;
      if (doneIn(c) === ch.events.length) {
        const car = carOf(ch.prize);
        if (save.owned[car.id]) { const m = Math.round(car.price / 2); save.cr += m; html += `<h2>Chapter "${ch.name}" finished!</h2><p class="money">You already have the ${car.name}, so you get ${cr(m)}.</p>`; }
        else { save.owned[car.id] = { up: {}, color: car.color }; html += `<h2>You won a new car!</h2><div class="pick"><div><img src="${pic('car', car.id)}" alt="">${car.name}</div></div><p>It is in your garage now. ${car.text}</p>`; }
        html += c + 1 < CAREER.length ? `<p>The next chapter is open: ${CAREER[c + 1].name}.</p>` : '<h2>You are the legend of Corsa Octane!</h2>';
      }
      store();
    } else html = `<h3>Career</h3><p>${ok ? 'You did it again! The career prize is only paid once.' : 'Not yet. Your goal: ' + goalText(ev) + '.'}</p>`;
    return `${html}<div class="row"><button class="go" data-a="${ok ? 'career' : 'again'}">${ok ? 'Go on' : 'Try again'}</button>${ok ? '<button data-a="again">Drive it again</button>' : '<button data-a="career">Career</button>'}<button data-a="home">Menu</button></div>`;
  }
  function leave() { if (G) cleanup(); cup = null; paused = false; over.hidden = true; two = false; show(save.cur, mine().color); }
  function careerMenu() {
    leave(); const now = chapter(), all = CAREER.reduce((n, c) => n + c.events.length, 0), won = CAREER.reduce((n, c, i) => n + doneIn(i), 0);
    const part = i => { const ch = CAREER[i], car = carOf(ch.prize), is = open(i); return `<div><h2>${i + 1}. ${ch.name}</h2><p>${!is ? 'Finish the chapter before this one first.' : i < now ? 'Finished!' : ch.tip}</p></div>
      ${is ? `<div class="modes">${ch.events.map((e, k) => { const can = canRace(i, k); return `<button data-a="ev:${i}.${k}" ${can ? '' : 'disabled'}>${isDone(i, k) ? '✓ ' : ''}${title(e)}<small>${can ? goalText(e) + '. ' + where(e) : 'Do the other three events first'}</small></button>`; }).join('')}</div>` : ''}
      <div class="row"><img src="${pic('car', car.id)}" alt="" style="width:120px;border-radius:2px"><p>${i < now ? 'You won this car: ' : 'Win this car: '}${car.name}</p></div>`; };
    const order = now < CAREER.length ? [now, ...CAREER.keys()].filter((x, k, l) => l.indexOf(x) === k) : [...CAREER.keys()];
    page(`<div class="top"><h2>Career</h2><span class="money">${cr(save.cr)}</span></div><p>${now === CAREER.length ? 'You are the legend of Corsa Octane! You can still drive every event again.' : `${won} of ${all} events done. Win all four events of a chapter to get a new car.`}</p>${order.map(part).join('')}<div class="row">${back}</div>`, { home, ev: x => careerEvent(...x.split('.').map(Number)) });
  }
  function careerEvent(c, e) {
    const ev = CAREER[c].events[e], again = () => careerEvent(c, e), r = ev.rival && rivalOf(ev.rival);
    page(`<h2>${title(ev)}</h2>${r ? `<div class="row"><img src="${pic('driver', r.id)}" alt="" style="width:130px;border-radius:2px"><p style="flex:1">${r.name}: “${ev.say}”</p></div>` : ''}<p>Goal: ${goalText(ev)}.</p><p>${where(ev)}.</p><p class="money">${isDone(c, e) ? 'Done! The prize is already yours.' : 'Prize: ' + cr(ev.pay)}</p>${ev.mode === 'trial' ? `<p>Lap time you need with this car: ${fmt(P.lapEstimate(P.buildTrack(TRACKS[ev.track]), mySpec()) * MEDALS[ev.goal][1])}</p>` : ''}<div class="row"><button class="go" data-a="go">Start</button><button data-a="career">Back</button></div>${ev.lend ? `<div class="row"><img src="${pic('car', ev.lend)}" alt="" style="width:200px;border-radius:2px"><p>You get this car for the event: ${carOf(ev.lend).name}. ${carOf(ev.lend).text}</p></div>` : myPick()}`,
      { ...pickers(again), career: careerMenu, go: () => start({ mode: ev.mode, track: ev.track, laps: ev.laps, league: ev.league, skill: ev.skill, weather: ev.weather || 'sun', time: ev.time || '', wear: !!ev.wear, rival: ev.rival, cars: ev.cars, lend: ev.lend, career: { c, e, goal: ev.goal } }) });
  }

  // ---------- Grand Prix season: five weekends, each with qualifying and a race. save.gp keeps it when you close the game ----------
  const GP = [{ track: 2 }, { track: 3 }, { track: 1, time: 'sunset' }, { track: 0, weather: 'change' }, { track: 10 }], GPOINTS = [25, 18, 15, 12, 10, 8], GPPAY = [6000, 4000, 3000, 2000, 1400, 800];
  const GPLEVEL = [{ name: 'Easy', text: 'Friendly drivers', skill: [.74, .84], pay: .6 }, { name: 'Medium', text: 'You need clean laps', skill: [.82, .92], pay: 1 }, { name: 'Hard', text: 'They make no mistakes', skill: [.9, .98], pay: 1.6 }];
  let gpNew = { level: 0, laps: 3 }; const TEAMS = CARS.filter(c => c.gp).map(c => c.id), ONE = () => [...['amy', 'nicolai'].filter(k => save.owned[k]), ...TEAMS], gpId = () => { const k = (save.gp || gpNew).car; return ONE().includes(k) ? k : ONE().includes(save.cur) ? save.cur : 'pfeil'; }, gpCar = () => gpId() === save.cur ? null : gpId(), gpOthers = () => { const k = gpId(), L = TEAMS.filter(t => t !== k); return L.slice(0, 5); }, gpSkill = i => { const s = GPLEVEL[save.gp.level].skill; return s[1] - (s[1] - s[0]) * i / 4; };
  const gpTable = g => `<table><tr><th></th><th>Driver</th><th>Points</th></tr>${Object.entries(g.pts).sort((a, b) => b[1] - a[1]).map(([n, p], i) => `<tr class="${n === 'You' ? 'me' : ''}"><td>${i + 1}</td><td>${n}</td><td>${p}</td></tr>`).join('')}</table>`;
  const gpWhere = r => [TRACKS[r.track].name, SKY[r.weather], TOD[r.time || (usual(r.track) === 'night' ? 'night' : '')]].filter(Boolean).join(', ');
  function gpMenu() {
    const g = save.gp; show(gpId(), gpCar() ? carOf(gpId()).color : mine().color); if (!g) return page(`<h2>Grand Prix</h2><p>A whole season with five weekends. First the qualifying: you are alone on the track for two laps, and your best lap decides where you start. Then comes the race.</p><div><h3>Choose your team</h3>${carCards(ONE().map(carOf), gpId(), 'team')}<p style="margin-top:8px">You get the car for free for the whole season. The other teams drive against you.</p></div>
      <div><h3>How good are the others?</h3><div class="pick">${GPLEVEL.map((l, i) => `<button class="${i === gpNew.level ? 'on' : ''}" data-a="level:${i}">${l.name}<small>${l.text}. Winning a race: ${cr(GPPAY[0] * l.pay)}</small></button>`).join('')}</div></div>
      <div><h3>Laps in each race</h3>${choice('laps', String(gpNew.laps), [['3', '3'], ['5', '5, with pit stops'], ['8', '8, with pit stops']])}</div>
      <div><h3>The season</h3><table>${GP.map((r, i) => `<tr><td>${i + 1}</td><td>${gpWhere(r)}</td></tr>`).join('')}</table></div><p>Points: 25 for the winner, then 18, 15, 12, 10 and 8. The fastest lap gives one more.</p><p>Seasons won: ${GPLEVEL.map((l, i) => `${l.name} ${(save.gpWon || {})[i] || 0}`).join(', ')}</p><div class="row"><button class="go" data-a="go">Start the season</button>${back}</div>`,
      { home, team: x => { gpNew.car = x; gpMenu(); }, level: x => { gpNew.level = +x; gpMenu(); }, laps: x => { gpNew.laps = +x; gpMenu(); }, go: () => { const r = SKILLS.filter(d => d.id !== save.driver).slice(0, 5); save.gp = { round: 0, car: gpId(), level: gpNew.level, laps: gpNew.laps, rivals: r.map(d => d.id), pts: Object.fromEntries([['You', 0], ...r.map(d => [d.name, 0])]) }; store(); gpMenu(); } });
    const r = GP[g.round];
    page(`<div class="top"><h2>Grand Prix</h2><span class="money">${cr(save.cr)}</span></div><p>Weekend ${g.round + 1} of ${GP.length}, ${GPLEVEL[g.level].name.toLowerCase()}, ${g.laps} laps.</p><h2>${TRACKS[r.track].name}</h2><canvas data-t="${r.track}" width="520" height="260" style="width:100%;max-width:420px"></canvas><p>${gpWhere(r).includes(',') ? `The race is ${gpWhere(r).split(', ').slice(1).join(', ')}. ` : ''}You drive the ${carOf(gpId()).name}.</p>
      ${g.grid ? `<div><h3>Starting grid</h3>${gridTable(g.grid)}</div><div class="row"><button class="go" data-a="race">Start the race</button>${back}</div>` : `<div class="row"><button class="go" data-a="quali">Start the qualifying</button>${back}</div>`}
      <div><h3>Points</h3>${gpTable(g)}</div><div class="row"><button data-a="stop">${gpNew.sure ? 'Really end the season?' : 'End this season'}</button></div>`,
      { home: () => { gpNew.sure = false; home(); }, quali: gpQuali, race: gpRace, stop: () => { if (!gpNew.sure) { gpNew.sure = true; return gpMenu(); } gpNew.sure = false; delete save.gp; store(); gpMenu(); } });
  }
  const gridTable = grid => `<table>${grid.map(([n, t], i) => `<tr class="${n === 'You' ? 'me' : ''}"><td>${i + 1}</td><td>${n}</td><td>${t < 1e8 ? fmt(t) : 'no time'}</td></tr>`).join('')}</table>`;
  function gpQuali() { // the times of the others are worked out from how good they are, with a little luck
    const g = save.gp, r = GP[g.round], T = P.buildTrack(TRACKS[r.track], false), est = P.lapEstimate(T, P.spec(carOf('pfeil'))) * .965; // all teams are almost equally fast
    start({ mode: 'trial', quali: g.rivals.map((id, i) => [driverOf(id).name, est / gpSkill(i) ** .67 * (1 + Math.random() * .014)]), gp: true, track: r.track, time: r.time || '', weather: 'sun', lend: gpCar() });
  }
  const qualiList = () => [...G.quali, ['You', c0().best || 1e9]].sort((a, b) => a[1] - b[1]);
  function qualiEnd() {
    G.over = true; const L = qualiList(), n = L.findIndex(q => q[0] === 'You') + 1; save.gp.grid = L; store();
    panel(`<h2>${n === 1 ? 'Pole position!' : `You start from ${nth(n)} place`}</h2>${gridTable(L)}<div class="row"><button class="go" data-a="gprace">Start the race</button><button data-a="gp">Later</button></div>`);
  }
  function gpRace() { const g = save.gp, r = GP[g.round]; if (!g.grid) return gpMenu(); start({ mode: 'gp', gp: true, track: r.track, laps: g.laps, league: 2, cars: gpOthers(), skill: [gpSkill(4), gpSkill(0)], rivals: g.rivals, order: g.grid.map(q => q[0]), weather: r.weather || 'sun', time: r.time || '', wear: g.laps > 3, lend: gpCar() }); }
  function gpPoints(rows) { // after the race
    const g = save.gp, L = GPLEVEL[g.level], pos = rows.findIndex(r => r.c.me === 0), quick = rows.reduce((a, b) => (b.best || 1e9) < (a.best || 1e9) ? b : a), win = GPPAY[pos] * L.pay; let stage = null;
    rows.forEach((r, i) => { g.pts[r.c.name] = (g.pts[r.c.name] || 0) + (r.c.out ? 0 : GPOINTS[i]) + (r === quick ? 1 : 0); }); g.round++; delete g.grid; save.cr += win;
    let html = `<p>Fastest lap: ${quick.c.name}, ${fmt(quick.best)}, one extra point.</p><p class="money">+${cr(win)}, you now have ${cr(save.cr)}</p><h3>Points after weekend ${g.round} of ${GP.length}</h3>${gpTable(g)}`;
    if (g.round >= GP.length) { const tab = Object.entries(g.pts).sort((a, b) => b[1] - a[1]), n = tab.findIndex(t => t[0] === 'You') + 1, b = n < 4 ? [40000, 20000, 10000][n - 1] * L.pay : 0; stage = tab.slice(0, 3).map(([k]) => rows.find(r => r.c.name === k).c); save.cr += b; if (n === 1) { save.gpWon = save.gpWon || {}; save.gpWon[g.level] = (save.gpWon[g.level] || 0) + 1; } html += `<h2>${n === 1 ? 'You are the champion!' : `You finished the season in ${nth(n)} place`}</h2>${b ? `<p class="money">Season prize: +${cr(b)}</p>` : ''}`; delete save.gp; }
    store(); return { html, stage };
  }

  function home() {
    if (Net.role) Net.quit(); leave();
    page(`<h1>Corsa Octane</h1><div class="top"><p>${driverOf(save.driver).name} drives the ${carOf(save.cur).name}</p><span class="money">${cr(save.cr)}</span></div>
      <div class="modes"><button class="go" data-a="career">Career<small>${chapter() < CAREER.length ? `Chapter ${chapter() + 1} of ${CAREER.length}: ${CAREER[chapter()].name}` : "You are a legend!"}</small></button>
      <button data-a="gp">Grand Prix<small>${save.gp ? `Weekend ${save.gp.round + 1} of ${GP.length}: ${TRACKS[GP[save.gp.round].track].name}` : 'A whole season with qualifying, like in Formula racing'}</small></button>
      <button data-a="race">Race<small>One race against five drivers</small></button>
      <button data-a="friends">Race with friends<small>Online, everybody on their own computer, up to 6 players</small></button>
      <button data-a="duo">2 players<small>Split screen on one keyboard, all cars free</small></button>
      <button data-a="cup">Cup<small>Four races, points and a big prize</small></button>
      <button data-a="trial">Time trial<small>Beat the clock and your own ghost, win medals</small></button>
      <button data-a="drift">Drift<small>Slide for points, 90 seconds</small></button>
      <button data-a="stunt">Stunt park<small>Jump from roof to roof in the city, or drive through loops in the desert</small></button>
      <button data-a="garage">Garage<small>Buy new cars and paint them</small></button>
      <button data-a="tuning">Tuning garage<small>Turbo, wings, coloured wheels, lights and flames for your car</small></button>
      <button data-a="tracks">Tracks<small>Buy new tracks with the money you win</small></button>
      <button data-a="ipad">iPad or laptop<small>${fingers ? 'Now: iPad, ' + Steer.WAYS.find(w => w[0] === (save.steer || 'buttons'))[1].toLowerCase().replace('ipad', 'iPad') : 'Now: laptop'}</small></button>
      <button data-a="secret">Secret code<small>Type in a code and get a present</small></button>
      <button data-a="drivers">Driver<small>Choose one, or make your own</small></button></div>${keyHelp()}`, { career: careerMenu, gp: () => gpMenu(), race: raceMenu, friends: () => friendsMenu(), duo: duoMenu, cup: cupMenu, trial: trialMenu, drift: driftMenu, stunt: stuntMenu, tuning: () => tuning(save.cur), ipad: () => deviceMenu(), garage: () => garage(save.cur), tracks: tracksMenu, secret: () => codeMenu(), drivers: driverMenu });
  }
  function driverMenu() { page(`<h2>Driver</h2><p>Every driver is a little better at one thing.</p>${driverCards(save.driver, 'mydriver')}<div class="row"><button class="go" data-a="make" ${save.custom.length > 5 ? 'disabled' : ''}>Make your own driver</button>${save.custom.some(d => d.id === save.driver) ? `<button data-a="edit">Change ${driverOf(save.driver).name}</button>` : ''}${back}</div>`,
    { ...pickers(driverMenu), edit: () => editDriver(driverOf(save.driver)), make: () => { const d = useSkill({ id: 'my' + Date.now(), name: 'New driver', skin: '#e3ae86', hair: '#4a3020', suit: '#2d6fa8', trim: '#ffc82e', long: 0 }, 'mira'); save.custom.push(d); DRIVERS.push(d); save.driver = d.id; store(); editDriver(d); } }); }
  const SKINS = ['#f3cdb0', '#e3ae86', '#c98d62', '#a86f48', '#7a4c30', '#5e3a25'], HAIRS = ['#17110e', '#4a3020', '#a8431f', '#c9883a', '#e8d28a', '#8d9096', '#3a62b5', '#e07ba0'];
  function editDriver(d) {
    const fresh = () => { delete pics[d.id]; shown = ''; show(save.cur, mine().color, d.id); store(); }, set = k => x => { d[k] = x; editDriver(d); };
    const sw = (k, list, label) => `<div><h3>${label}</h3><div class="row">${list.map(c => `<button class="sw ${d[k] === c ? 'on' : ''}" style="--c:${c}" data-a="${k}:${c}" aria-label="${label} ${c}"></button>`).join('')}</div></div>`;
    fresh();
    page(`<h2>Your driver</h2><div><h3><label for="dname">Name</label></h3><input id="dname" maxlength="14" autocomplete="off" value="${d.name}"></div>${sw('suit', COLORS, 'Suit and helmet')}${sw('trim', COLORS, 'Stripes and gloves')}${sw('skin', SKINS, 'Skin')}${sw('hair', HAIRS, 'Hair colour')}<div><h3>Hair</h3><div class="row"><button class="${d.long ? '' : 'on'}" data-a="long:">Short</button><button class="${d.long ? 'on' : ''}" data-a="long:1">Long</button></div></div><div><h3>Special skill</h3><div class="pick">${SKILLS.map(s => `<button class="${d.skill === s.id ? 'on' : ''}" data-a="skill:${s.id}">${s.perk}</button>`).join('')}</div></div><div class="row"><button class="go" data-a="done">Done</button><button data-a="del">Delete driver</button></div>`,
      { suit: set('suit'), trim: set('trim'), skin: set('skin'), hair: set('hair'), long: x => { d.long = x ? 1 : 0; editDriver(d); }, skill: x => { useSkill(d, x); editDriver(d); }, done: driverMenu,
        del: () => { save.custom = save.custom.filter(o => o !== d); DRIVERS.splice(DRIVERS.indexOf(d), 1); save.driver = 'mira'; duo.drivers = duo.drivers.map((id, i) => id === d.id ? ['mira', 'otto'][i] : id); store(); show(save.cur, mine().color); driverMenu(); } });
    const i = $('#dname'); i.oninput = () => { d.name = i.value.replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/'/g, '’').trim() || 'New driver'; store(); }; i.onkeydown = e => { if (e.key === 'Enter') i.blur(); };
  }
  function raceMenu() { page(`<h2>Race</h2>${trackPick(setup.track, () => true, true)}${myPick()}${leaguePick(setup.track)}${lapPick()}${skyPick()}${wearPick()}${gfxPick()}<div class="row"><button class="go" data-a="go">Start race</button>${back}</div>`, { ...pickers(raceMenu), go: () => start({ mode: 'race', ...setup }) }); }
  function cupMenu() { page(`<h2>Cup</h2><p>Four races on four tracks. The winner of each race gets 10 points, then 7, 5, 3, 2 and 1. The first three in the cup win extra money.</p>${leaguePick()}${myPick()}<p>The weather changes from race to race: a dry day, an evening that turns into night, a rainy race, and a night with surprises.</p>${wearPick()}<p>Cups won: ${LEAGUES.map((l, i) => `${l.name} ${save.cups[i] || 0}`).join(', ')}</p><div class="row"><button class="go" data-a="go">Start cup</button>${back}</div>`, { ...pickers(cupMenu), go: () => { cup = { round: 0, pts: {}, league: setup.league }; cupRace(); } }); }
  function cupRace() { start({ mode: 'cup', track: cup.round, laps: 3, league: cup.league, wear: setup.wear, ...[{ weather: 'sun', time: 'day' }, { weather: 'sun', time: 'fast' }, { weather: 'rain', time: 'day' }, { weather: 'change', time: 'night' }][cup.round] }); }
  function trialMenu() {
    const T = P.buildTrack(TRACKS[setup.track]), est = P.lapEstimate(T, mySpec()), have = save.medals[T.def.id] || [];
    page(`<h2>Time trial</h2><p>You are alone on the track. The medal times fit the car you drive, so every car can win gold.</p>${trackPick(setup.track)}${myPick()}<table><tr><th>Medal</th><th>Lap time</th><th>Prize</th></tr>${MEDALS.map((m, i) => `<tr class="${have.includes(i) ? 'me' : ''}"><td>${m[0]}</td><td>${fmt(est * m[1])}</td><td>${have.includes(i) ? 'Won' : cr(m[2])}</td></tr>`).join('')}</table><p>Your best lap here: ${fmt(save.best[T.def.id])}</p><div class="row"><button class="go" data-a="go">Start</button>${back}</div>`, { ...pickers(trialMenu), go: () => start({ mode: 'trial', track: setup.track }) });
  }
  function driftMenu() {
    const d = save.drift[TRACKS[setup.track].id] || { best: 0, medals: [] };
    page(`<h2>Drift</h2><p>Steer into a corner, hold the handbrake (Space, or the Drift button on an iPad, which also gives gas) and stay on the gas. Steer more for a wider slide, let go of the handbrake to stop. Long drifts count up to five times. If you hit a wall, you lose the points of that drift.</p>${trackPick(setup.track)}${skyPick()}${myPick()}<table><tr><th>Medal</th><th>Points</th><th>Prize</th></tr>${DRIFT.map((m, i) => `<tr class="${d.medals.includes(i) ? 'me' : ''}"><td>${m[0]}</td><td>${m[1].toLocaleString('en')}</td><td>${d.medals.includes(i) ? 'Won' : cr(m[2])}</td></tr>`).join('')}</table><p>Your record here: ${d.best.toLocaleString('en')} points</p><div class="row"><button class="go" data-a="go">Start</button>${back}</div>`, { ...pickers(driftMenu), go: () => start({ mode: 'drift', track: setup.track, weather: setup.weather, time: setup.time }) });
  }
  function duoMenu() {
    two = true; const cars = k => `<div><h3>Player ${k + 1} (${k ? 'bottom, arrow keys' : 'top, W A S D'})</h3>${carCards(seen(), duo.cars[k], 'car' + k)}</div>${bars(P.spec(carOf(duo.cars[k]), {}, driverOf(duo.drivers[k])))}<div><h3>Driver for player ${k + 1}</h3>${driverCards(duo.drivers[k], 'dr' + k)}</div>`, see = k => show(duo.cars[k], duoColor(duo.cars[k], k), duo.drivers[k]);
    page(`<h2>2 players</h2><div class="row"><button class="${duo.drift || duo.stunt ? '' : 'on'}" data-a="game:">Race</button><button class="${duo.drift ? 'on' : ''}" data-a="game:1">Drift battle, 90 seconds</button><button class="${duo.stunt ? 'on' : ''}" data-a="game:2">Stunt battle, ${Stunt.TIME / 60} minutes</button></div>${cars(0)}${cars(1)}${duo.stunt ? placePick() + trickHelp() : trackPick(setup.track)}${skyPick()}${duo.drift || duo.stunt ? '' : `${lapPick()}${wearPick()}<div><h3>Computer drivers</h3><div class="row"><button class="${duo.ai ? 'on' : ''}" data-a="ai:1">4 drivers</button><button class="${duo.ai ? '' : 'on'}" data-a="ai:">Only us</button></div></div>`}${keyHelp()}<div class="row"><button class="go" data-a="go">Start race</button>${back}</div>`,
      { ...pickers(duoMenu), car0: x => { duo.cars[0] = x; see(0); duoMenu(); }, car1: x => { duo.cars[1] = x; see(1); duoMenu(); }, dr0: x => { duo.drivers[0] = x; see(0); duoMenu(); }, dr1: x => { duo.drivers[1] = x; see(1); duoMenu(); }, ai: x => { duo.ai = !!x; duoMenu(); }, game: x => { duo.drift = x === '1'; duo.stunt = x === '2'; duoMenu(); }, go: () => start({ mode: 'duo', track: duo.stunt ? setup.place : setup.track, laps: setup.laps, cars: [...duo.cars], drivers: [...duo.drivers], ai: duo.ai, drift: duo.drift, weather: duo.stunt ? 'sun' : setup.weather, time: duo.stunt && setup.time === 'fast' ? 'day' : setup.time, wear: setup.wear }) });
  }
  function tracksMenu() { page(`<div class="top"><h2>Tracks</h2><span class="money">${cr(save.cr)}</span></div><p>Buy a track once and you can always race on it, also with friends. Choose one to see more.</p>${trackPick(-1, t => t.price)}<div class="row">${back}</div>`, { home, track: x => trackShop(+x, tracksMenu) }); }
  function trackShop(i, again) {
    fr.lobby = false; const t = TRACKS[i], T = P.buildTrack(t), has = hasTrack(i), poor = t.price > save.cr;
    page(`<div class="top"><h2>${t.name}</h2><span class="money">${cr(save.cr)}</span></div><canvas data-t="${i}" width="520" height="312" style="width:100%;max-width:520px"></canvas><p>${t.text}. One lap is ${(T.L / 1000).toFixed(1)} km.</p>${has ? '<p class="money">This track is yours.</p>' : `<button class="go" data-a="buy" ${poor ? 'disabled' : ''}>Buy for ${cr(t.price)}</button>${poor ? `<p>You need ${cr(t.price - save.cr)} more. Win races and medals to earn it.</p>` : ''}`}<div class="row"><button data-a="back">Back</button></div>`,
      { back: again, buy: () => { if (hasTrack(i) || save.cr < t.price) return; save.cr -= t.price; save.tracks[t.id] = 1; setup.track = i; store(); again === tracksMenu ? trackShop(i, again) : again(); } });
  }
  // secret codes. Only the scrambled form is in the game, so nobody can read the real code here
  const scramble = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (const ch of s) { const c = ch.charCodeAt(0); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
  function codeMenu(say = '', got) {
    page(`<h2>Secret code</h2>${got ? `<h2>You got the ${got.name}!</h2><p>${got.text} It is in your garage now, for free.</p><div class="row"><button class="go" data-a="use">Drive this car</button><button data-a="garage">Garage</button></div>` : `<p>Did somebody give you a code? Type it in and get your present.</p>`}${say ? `<p class="money" role="alert">${say}</p>` : ''}<div><h3><label for="secret">Code</label></h3><input id="secret" maxlength="30" autocomplete="off" autocapitalize="characters" spellcheck="false" style="text-transform:uppercase"></div><div class="row"><button class="${got ? '' : 'go'}" data-a="redeem">Redeem</button>${back}</div>`,
      { home, garage: () => garage(got.id), use: () => { save.cur = got.id; store(); home(); }, redeem });
    const box = $('#secret'); box.onkeydown = e => { if (e.key === 'Enter') redeem(); };
    function redeem() {
      const key = scramble(box.value.toUpperCase().replace(/[^A-Z0-9]/g, '')), c = CARS.find(c => c.own === key); if (!c) return codeMenu(box.value.trim() ? 'This code does not work. Check every letter and number.' : 'Type in your code first.');
      const old = save.owned[c.id]; if (!old) { save.owned[c.id] = { up: {}, color: c.color }; store(); } show(c.id, save.owned[c.id].color); codeMenu(old ? 'You have used this code before, the car is still yours.' : '', c);
    }
  }
  function testMenu(id) { // drive a car before you buy it
    show(id, carOf(id).color); page(`<h2>Test drive: ${carOf(id).name}</h2><p>Try this car for free, as long as you want. You are alone on the track, and you can not win money or medals. Press Esc or Pause to go back to the garage.</p><div class="row"><button class="go" data-a="go">Start the test drive</button><button data-a="shop">Back to the garage</button></div>${trackPick(setup.track)}${skyPick()}`,
      { ...pickers(() => testMenu(id)), shop: () => garage(id), go: () => start({ mode: 'trial', test: id, track: setup.track, weather: setup.weather, time: setup.time }) });
  }
  function garage(id) {
    const c = carOf(id), own = save.owned[id], s = P.spec(c, own ? own.up : {}); show(id, own ? own.color : c.color);
    page(`<div class="top"><h2>Garage</h2><span class="money">${cr(save.cr)}</span></div><div><h2>${c.name}</h2><p>${c.text}</p></div>${bars(s)}
      ${own ? `${save.cur === id ? '<p>You drive this car.</p>' : '<button class="go" data-a="use">Drive this car</button>'}<button data-a="tune">Tuning<small>Make it faster and give it your own look</small></button><div><h3>Paint</h3><div class="row">${c.shape === 'hatch' ? `<button class="sw ${own.color === Models.CUP ? 'on' : ''}" style="--c:${Models.CUP};background:linear-gradient(110deg,#121316 38%,${Models.CUP} 38% 52%,#121316 52% 64%,${Models.CUP} 64%)" data-a="paint:${Models.CUP}" aria-label="Race paint"></button>` : ''}${[...(c.own ? [c.color] : []), ...COLORS].map(k => `<button class="sw ${own.color === k ? 'on' : ''}" style="--c:${k}" data-a="paint:${k}" aria-label="Paint ${k}"></button>`).join('')}</div></div>`
        : `<button class="go" data-a="buy" ${c.price > save.cr ? 'disabled' : ''}>Buy for ${cr(c.price)}</button>${c.price > save.cr ? `<p>You need ${cr(c.price - save.cr)} more. Win races and medals to earn it.</p>` : ''}<button data-a="test">Test drive for free</button>`}<div><h3>All cars</h3>${carCards(seen(), id, 'see', k => save.owned[k.id] ? 'Yours' : cr(k.price))}</div><div class="row">${back}</div>`,
      { home, test: () => testMenu(id), see: x => { garage(x); setTimeout(() => { menu.scrollTop = 0; }); }, use: () => { save.cur = id; store(); garage(id); }, buy: () => { if (save.cr < c.price) return; save.cr -= c.price; save.owned[id] = { up: {}, color: c.color }; save.cur = id; store(); garage(id); }, paint: x => { own.color = x; delete pics[id]; store(); garage(id); }, tune: () => tuning(id) });
  }
  // the tuning garage: parts that make the car faster, and parts that only look good
  function tuning(id) {
    two = false; const c = carOf(id), own = save.owned[id], look = own.look = own.look || {}, has = own.has = own.has || {}, dr = driverOf(save.driver), now = P.spec(c, own.up, dr), nf = P.figures(now), mono = c.shape === 'formula' || !!c.gp || !!c.own; show(id, own.color); delete pics[id];
    const gain = (k, l) => { const s = P.spec(c, { ...own.up, [k]: l + 1 }, dr), f = P.figures(s), out = [], n = (d, u, x = 0) => { if (Math.abs(d) >= (x ? .05 : 1)) out.push((d > 0 ? '+' : '−') + Math.abs(d).toFixed(x) + ' ' + u); }; n(s.hp - now.hp, 'hp'); n((s.top - now.top) * 3.6, 'km/h'); if (k === 'tyres' || k === 'wing') out.push('+' + Math.round((s.grip / now.grip - 1) * 100) + '% grip'); if (k === 'brakes' || k === 'weight') n(f.stop - nf.stop, 'm to stop', 1); if (k === 'weight') n(s.mass - now.mass, 'kg'); return out.join(', '); };
    const part = ([k, u]) => { const l = own.up[k] || 0, p = P.upgradePrice(c, l, k); return `<button data-a="up:${k}" ${l > 2 || p > save.cr ? 'disabled' : ''}>${u.name} ${u.looks ? '(' + u.looks[l] + ')' : l + '/3'}<small>${l > 2 ? 'Finished' : gain(k, l)}</small>${l > 2 ? '' : `<small class="money">${cr(p)}</small>`}</button>`; };
    const sw = k => { const L = Tune.LOOKS[k]; return `<div><h3>${L.name}${has[k] ? '' : ', ' + cr(L.cost) + ' once, then every colour is free'}</h3><div class="row">${has[k] ? `<button class="${look[k] ? '' : 'on'}" data-a="look:${k}">Off</button>${L.cols ? L.cols.map(x => `<button class="sw ${look[k] === x ? 'on' : ''}" style="--c:${x}" data-a="look:${k}=${x}" aria-label="${L.name} ${x}"></button>`).join('') : `<button class="${look[k] ? 'on' : ''}" data-a="look:${k}=1">On</button>`}` : `<button data-a="get:${k}" ${L.cost > save.cr ? 'disabled' : ''}>Buy</button>`}</div></div>`; };
    page(`<div class="top"><h2>Tuning garage</h2><span class="money">${cr(save.cr)}</span></div><h2>${c.name}</h2>${bars(now)}<div><h3>Make it faster</h3><div class="pick">${Object.entries(P.UPGRADES).map(part).join('')}</div>${mono ? '<p style="margin-top:8px">This car already has a race wing. A better one looks the same, but it works.</p>' : ''}</div>
      <div><h3>Gears, free to change</h3><div class="pick">${Object.entries(P.GEARS).map(([k, g]) => `<button class="${(own.up.gears || '') === k ? 'on' : ''}" data-a="gears:${k}">${g.name}<small>${g.text}</small></button>`).join('')}</div></div>
      ${Object.keys(Tune.LOOKS).filter(k => !(k === 'stripe' && (mono || c.shape === 'hatch')) && !(k === 'fire' && c.ev)).map(sw).join('')}
      <div class="row"><button class="go" data-a="try">Try it in the stunt park</button><button data-a="garage">Garage</button>${back}</div><div><h3>Your cars</h3>${carCards(LIST.filter(k => save.owned[k.id]), id, 'see')}</div>`,
      { home, garage: () => garage(id), see: x => { tuning(x); setTimeout(() => { menu.scrollTop = 0; }); }, try: () => { save.cur = id; store(); start({ mode: 'stunt', track: setup.place, time: 'day', free: true }); }, gears: k => { own.up.gears = k; store(); tuning(id); },
        up: k => { const l = own.up[k] || 0, p = P.upgradePrice(c, l, k); if (l > 2 || p > save.cr) return; save.cr -= p; own.up[k] = l + 1; store(); tuning(id); },
        get: k => { const L = Tune.LOOKS[k]; if (has[k] || L.cost > save.cr) return; save.cr -= L.cost; has[k] = 1; look[k] = L.cols ? L.cols[0] : 1; store(); tuning(id); },
        look: x => { const [k, v] = x.split('='); if (!has[k]) return; if (v) look[k] = v; else delete look[k]; store(); tuning(id); } });
  }
  // ---------- racing with friends ----------
  // everything that comes from another computer is checked here first
  const hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c) ? c : d, one = (list, x, d) => list.includes(x) ? x : d, tidy = s => String(s || '').replace(/[^\p{L}\p{N} .-]/gu, '').trim().slice(0, 14);
  Net.clean = p => { p = p && typeof p === 'object' ? p : {}; const d = p.dr && typeof p.dr === 'object' ? p.dr : {}, C = carOf(p.car) || CARS[0], k = SKILLS.find(s => s.id === d.skill) || SKILLS[0];
    return { name: tidy(p.name) || 'Player', car: C.id, color: hex(p.color, C.color), dr: { id: 'net', name: tidy(p.name) || 'Player', skin: hex(d.skin, k.skin), hair: hex(d.hair, k.hair), suit: hex(d.suit, k.suit), trim: hex(d.trim, k.trim), long: d.long ? 1 : 0, skill: k.id, perk: k.perk, b: k.b } }; };
  Net.cleanOpt = o => { o = o && typeof o === 'object' ? o : {}; return { track: TRACKS[o.track] ? +o.track : 0, laps: one([1, 2, 3, 5, 8], o.laps, 3), weather: one(['sun', 'rain', 'change'], o.weather, 'sun'), time: one(['day', 'sunset', 'night', 'fast'], o.time, ''), wear: !!o.wear, bots: !!o.bots, cup: !!o.cup }; };
  Net.cleanCup = c => c && typeof c === 'object' && Array.isArray(c.pts) ? { round: Math.max(0, Math.min(CUPN, Math.round(+c.round) || 0)), pts: c.pts.slice(0, 16).filter(Array.isArray).map(p => [tidy(p[0]) || 'Player', Math.max(0, Math.min(999, Math.round(+p[1]) || 0))]) } : null;
  const cleanRace = r => { r = r && typeof r === 'object' ? r : {}; const n = (x, a, b) => typeof x === 'number' && x >= a && x <= b ? x : a; return { ...Net.cleanOpt(r), mode: 'net', span: n(r.span, 20, 5000), rainAt: Array.isArray(r.rainAt) ? [n(r.rainAt[0], -99, 1e9), n(r.rainAt[1], -99, 1e9)] : null, grid: (Array.isArray(r.grid) ? r.grid : []).slice(0, 6).map(p => ({ ...Net.clean(p), id: Math.round(n(p && p.id, 0, 19)), skill: n(p && p.skill, .5, 1) })) }; };
  const CUPN = 4, cupTable = C => `<table>${C.pts.map(([n, p], i) => `<tr class="${n === myName() ? 'me' : ''}"><td>${i + 1}</td><td>${n}</td><td>${p}</td></tr>`).join('')}</table>`, myName = () => (Net.players.find(p => p.id === Net.me) || {}).name;
  let fr = { ai: true, busy: '', say: '', code: '' };
  const lookOf = d => ({ skin: d.skin, hair: d.hair, suit: d.suit, trim: d.trim, long: d.long, skill: d.skill || d.id }), myCard = () => ({ name: save.nick || 'Player', car: save.netCar || save.cur, color: (save.owned[save.netCar || save.cur] || carOf(save.netCar || save.cur)).color, dr: lookOf(driverOf(save.driver)) });
  const netOpt = () => Net.cleanOpt({ track: setup.track, laps: setup.laps, weather: setup.weather, time: setup.time, wear: setup.wear, bots: fr.ai, cup: !!fr.cup });
  function friendsMenu() {
    page(`<h2>Race with friends</h2><p>Everybody plays on their own computer or iPad. One of you makes the race and gets a code. The others type in the code.</p>
      <div><h3><label for="nick">Your nickname</label></h3><input id="nick" maxlength="14" autocomplete="off" placeholder="Player" value="${save.nick || ''}"><p style="margin-top:8px">Your friends see this name. Do not use your full real name.</p></div>
      ${fr.say ? `<p class="money" role="alert">${fr.say}</p>` : ''}
      <div><h3>Start something new</h3><div class="row"><button class="go" data-a="create" ${fr.busy ? 'disabled' : ''}>${fr.busy === 'create' ? 'One moment…' : 'Make a race'}</button></div></div>
      <div><h3><label for="code">Or join a friend</label></h3><div class="row"><input id="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Code" value="${fr.code}" style="width:150px;text-transform:uppercase;letter-spacing:4px"><button class="go" data-a="join" ${fr.busy ? 'disabled' : ''}>${fr.busy === 'join' ? 'Connecting…' : 'Join'}</button></div></div>
      <p>Only give the code to people you know. The computers connect directly to each other. There is no chat.</p><div class="row">${back}</div>`,
      { home: () => { fr.busy = fr.say = ''; Net.quit(); home(); }, create: () => link('create'), join: () => link('join') });
    const a = $('#nick'), b = $('#code'); a.oninput = () => { save.nick = tidy(a.value); store(); }; b.oninput = () => { fr.code = b.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); }; b.onkeydown = e => { if (e.key === 'Enter') link('join'); }; a.onkeydown = e => { if (e.key === 'Enter') a.blur(); };
  }
  async function link(how) {
    if (fr.busy) return; if (how === 'join' && fr.code.length !== 5) { fr.say = 'The code has 5 letters or numbers.'; return friendsMenu(); }
    fr.busy = how; fr.say = ''; friendsMenu(); let ok = false;
    try { if (how === 'create') { await Net.create(myCard(), netOpt()); ok = Net.role === 'host'; } else ok = await Net.join(fr.code, myCard()); } catch (e) { fr.say = e; if (fr.busy) { fr.busy = ''; friendsMenu(); } return; }
    fr.busy = ''; if (ok) lobbyMenu();
  }
  function lobbyMenu() {
    if (!Net.role) return friendsMenu(); const boss = Net.role === 'host', o = Net.opt || netOpt(), me = Net.players.find(p => p.id === Net.me) || myCard(), again = () => { if (boss) Net.setOpt(netOpt()); lobbyMenu(); }; fr.lobby = true; show(me.car, me.color, save.driver);
    page(`<div class="top"><h2>Your race</h2><span class="money" style="font-size:34px;letter-spacing:4px">${Net.code}</span></div><p>${boss ? 'Give this code to your friends. They open the game, press “Race with friends” and type it in.' : `You are in! ${Net.racing ? 'A race is still running, you can drive in the next one.' : 'Your friend starts the race.'}`}</p>
      ${boss ? '<div class="row"><button data-a="copy">Copy an invite link</button></div>' : ''}
      ${o.cup && Net.cup ? `<div><h3>${cupOn() ? `Cup points after race ${Net.cup.round} of ${CUPN}` : 'The cup is over'}</h3>${cupTable(Net.cup)}</div>` : ''}
      <div><h3>Players, ${Net.players.length} of ${Net.MAX}</h3><table>${Net.players.map(p => `<tr class="${p.id === Net.me ? 'me' : ''}"><td>${p.name}${p.id === 0 ? ' (made the race)' : ''}</td><td>${carOf(p.car).name}</td></tr>`).join('')}</table></div>
      ${boss ? `<div class="row"><button class="go" data-a="go" ${Net.racing || Net.players.length < 2 && !o.bots ? 'disabled' : ''}>${Net.racing ? 'A race is still running' : o.cup ? `Start race ${cupOn() ? Net.cup.round + 1 : 1} of ${CUPN}` : 'Start the race'}</button><button data-a="home">Close the race</button></div><div><h3>How many races?</h3>${choice('cup', fr.cup ? '1' : '', [['', 'One race'], ['1', `Cup, ${CUPN} races with points`]])}${fr.cup ? '<p style="margin-top:8px">Choose a new track before each race. First place gets 10 points, then 7, 5, 3, 2 and 1.</p>' : ''}</div>${trackPick(setup.track)}${lapPick()}${skyPick()}${wearPick()}<div><h3>Computer drivers</h3>${choice('bots', fr.ai ? '1' : '', [['1', 'Fill the empty places'], ['', 'Only us']])}</div>` : `<p>${TRACKS[o.track].name}, ${o.laps} ${o.laps === 1 ? 'lap' : 'laps'}${SKY[o.weather] ? ', ' + SKY[o.weather] : ''}${TOD[o.time] ? ', ' + TOD[o.time] : ''}${o.wear ? ', with tyre wear and fuel' : ''}${o.bots ? ', with computer drivers' : ''}</p>${o.cup ? `<p>This is race ${cupOn() ? Net.cup.round + 1 : 1} of ${CUPN} in the cup.</p>` : ''}<div class="row"><button data-a="home">Leave</button></div>`}
      <div><h3>Your car, all cars are free here</h3>${carCards(seen(), me.car, 'netcar')}</div><div><h3>Your driver</h3>${driverCards(save.driver, 'mydriver')}</div>${gfxPick()}`,
      { ...pickers(again), home, netcar: x => { save.netCar = x; store(); Net.setMe(myCard()); lobbyMenu(); }, mydriver: x => { save.driver = x; store(); Net.setMe(myCard()); lobbyMenu(); }, bots: x => { fr.ai = !!x; again(); }, cup: x => { fr.cup = !!x; Net.cup = null; again(); }, go: launch,
        copy: async () => { const url = location.origin + location.pathname + '#' + Net.code, b = menu.querySelector('[data-a=copy]'); try { await navigator.clipboard.writeText(url); b.textContent = 'Copied! Send it to your friends'; } catch { b.textContent = url; } } });
  }
  const cupOn = () => Net.cup && Net.cup.round < CUPN;
  function addCup(rows) { // the host counts the points
    if (!G.cup) { Net.cup = null; return; } const C = cupOn() ? Net.cup : { round: 0, pts: [] }; C.round++;
    rows.forEach((r, i) => { const c = G.cars.find(c => c.cid === r[0]); if (!c) return; let e = C.pts.find(p => p[0] === c.name); if (!e) C.pts.push(e = [c.name, 0]); e[1] += c.out ? 0 : POINTS[i]; }); C.pts.sort((a, b) => b[1] - a[1]); Net.cup = C;
  }
  function launch() { // the host decides everything that has to be the same for all
    if (Net.role !== 'host' || Net.racing) return; const o = Net.opt, T = P.buildTrack(TRACKS[o.track], o.wear), grid = Net.players.map(p => ({ id: p.id, name: p.name, car: p.car, color: p.color, dr: lookOf(p.dr) })), avg = Math.max(...grid.map(p => level(p.car))), names = SKILLS.filter(d => !grid.some(p => p.name === d.name));
    const span = o.laps * P.lapEstimate(T, P.spec(BOTS[avg])), from = span * (.12 + Math.random() * .25), bots = []; if (o.bots) for (let i = 0; grid.length + bots.length < 6; i++) { const C = BOTS[Math.max(0, avg - i % 3)], d = names[i]; bots.push({ id: 10 + i, name: d.name, car: C.id, color: C.gp ? C.color : COLORS[(i * 3 + 1 + o.track) % COLORS.length], dr: lookOf(d), skill: .94 - i * .025 }); }
    Net.launch({ ...o, span, rainAt: o.weather === 'change' ? [from, from + span * .42] : null, grid: [...bots, ...grid.sort(() => Math.random() - .5)] });
  }
  const inNet = () => G && G.mode === 'net';
  Object.assign(Net.on, {
    change: () => { if (!G && fr.lobby && Net.role && !menu.hidden) { const y = menu.scrollTop; lobbyMenu(); menu.scrollTop = y; } },
    start: r => { const o = cleanRace(r); if (!o.grid.some(p => p.id === Net.me)) return; fr.lobby = true; fr.goAt = 0; start(o); },
    go: at => { if (!inNet()) { fr.goAt = at; return; } G.goAt = at; G.count = G.wait = Math.max(.01, (at - performance.now()) / 1000); G.views[0].msgT = 0; G.views[0].q.msg.innerHTML = ''; },
    snap: (t, list, from) => { if (inNet()) for (const s of list) {
      const c = G.cars.find(c => c.cid === s.slot); if (c && c.net && !(c.got && c.got.t >= t)) c.got = { ...s, t }; } },
    left: p => { if (!inNet()) return; const c = G.cars.find(c => c.cid === p.id); say(G.views[0], `<small>${p.name} left the race</small>`, 3); if (c && c.net && !G.over) { c.net = false; c.human = false; if (c.tag) c.tag.visible = false; if (!c.out) { P.makeAI(G.T, c, .85); c.ai.slot = c.slot; } } }, // the computer drives on
    results: rows => { if (inNet() && !G.over) { G.res = rows; G.end = 2; } },
    end: why => { fr.say = why; fr.busy = ''; if (inNet()) leave(); if (fr.lobby) { fr.lobby = false; friendsMenu(); } }
  });
  // a friend's car: between two messages it drives on the way it was going, and small mistakes are corrected softly
  function follow(c, dt) {
    const s = c.got; if (!s) { P.locate(G.T, c); return; } const age = clamp(G.time - s.t, 0, .5), a = s.yaw * age / 2, cs = Math.cos(a), sn = Math.sin(a), vx = s.vx * cs - s.vz * sn, vz = s.vx * sn + s.vz * cs, x = s.x + vx * age, z = s.z + vz * age, h = s.h + s.yaw * age;
    const far = Math.hypot(x - c.x, z - c.z), k = far > 15 ? 1 : 1 - Math.exp(-dt * 9), turn = Math.atan2(Math.sin(h - c.h), Math.cos(h - c.h)), go = far > 15 || age >= .5 ? 0 : dt;
    c.x += s.vx * go; c.z += s.vz * go; c.x += (x - c.x) * k; c.z += (z - c.z) * k; c.h += far > 15 ? turn : s.yaw * go + turn * k; c.vx = s.vx; c.vz = s.vz; c.yaw = s.yaw; c.steer = clamp(s.steer, -1, 1);
    c.speed = s.vx * Math.cos(c.h) + s.vz * Math.sin(c.h); c.acc = 0; c.slip = s.slip; c.hit *= .9; const b = s.bits | 0; c.inp.brake = c.braking = b & 1; c.inp.gas = b & 2 ? 1 : 0; c.drift = b & 4 ? 1 : 0; c.pitting = !!(b & 8); c.serv = b & 16 ? 1 : 0; if (b & 64 && !c.out) blowUp(c);
    P.locate(G.T, c); P.fly(G.T, c, dt); if (G.T.land && Math.abs(c.lat) > (c.lat > 0 ? c.wr : c.wl) + .3) c.y = G.T.land.height(c.x, c.z); c.off = Math.abs(c.lat) > c.hw + 1.2 && !P.paved(G.T, c); c.lap = s.lap; c.prog = s.prog + c.speed * age; c.done = s.done || 0; c.best = s.best || undefined; c.gear = 3; c.rpm = clamp((Math.abs(c.speed) / c.spec.top * 6.2 % 1 + 2) / 3.2, .18, 1);
  }
  function share() { // tell the others where my cars are, and as the host: when is the race over?
    const t = performance.now(); if (!Net.role || G.over) return;
    if (G.go && t - (G.sent || 0) > 45) { G.sent = t; const host = Net.role === 'host'; Net.push(G.time, G.cars.filter(c => host || c.me === 0).map(c => ({ slot: c.cid, x: c.x, z: c.z, h: c.h, vx: c.vx, vz: c.vz, yaw: c.menu || c.serv ? 0 : c.yaw, steer: c.steer, bits: (c.inp.brake ? 1 : 0) + (c.inp.gas ? 2 : 0) + (c.drift ? 4 : 0) + (c.pitting ? 8 : 0) + (c.serv > 0 || c.menu ? 16 : 0) + (c.out ? 64 : 0), lap: c.lap, prog: c.prog, done: c.done, best: c.best, slip: c.slip }))); }
    if (Net.role === 'host' && G.go && !G.res) { const us = G.cars.filter(c => c.human), first = us.filter(c => c.done).map(c => c.done).sort((a, b) => a - b)[0];
      if (us.every(c => c.done || c.out && c.gone) || first && G.time > first + 60) { const rows = G.cars.map(c => [c.cid, c.out ? 99999 - c.out : c.done || Math.max(G.time, G.time + (G.laps * G.T.L - c.prog) / (G.T.L / (c.best || P.lapEstimate(G.T, c.spec)))), c.best || 0]).sort((a, b) => a[1] - b[1]); G.res = rows.map(r => ({ slot: r[0], t: r[1], best: r[2] || undefined })); G.end = 3; addCup(rows); Net.result(rows); } }
    const me = c0(), v = G.views[0]; if (me.done && !G.res && !(v.msgT > 0)) say(v, `${nth(me.pos)}<small>Waiting for the others to finish</small>`, 1);
  }
  function nameTag(c) { // the name floats over a friend's car
    const k = document.createElement('canvas'); k.width = 256; k.height = 64; const q = k.getContext('2d'); q.font = 'bold 34px Bahnschrift, Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; const w = Math.min(250, q.measureText(c.name).width + 28); q.fillStyle = '#14171ccc'; q.fillRect(128 - w / 2, 8, w, 48); q.fillStyle = '#ffc82e'; q.fillText(c.name, 128, 34, 236);
    const t = new THREE.CanvasTexture(k); t.encoding = THREE.sRGBEncoding; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false })); s.scale.set(2.6, .65, 1); s.position.y = 2.35; c.mesh.add(s); c.tag = s;
  }
  setInterval(() => { if (document.hidden && inNet() && !G.hold && !G.show) update(.05); }, 250); // the race goes on when you look at another window

  window.KK = { get G() { return G; }, save, start, results, tuning };
  home(); deviceMenu(true); requestAnimationFrame(frame);
  { const m = /^#([A-Z0-9]{5})$/i.exec(location.hash); if (m) { fr.code = m[1].toUpperCase(); history.replaceState(null, '', location.pathname + location.search); enter = () => { enter = () => home(); friendsMenu(); }; } } // an invite link: first the device, then the race with friends
})();
