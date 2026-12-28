// node test.js: checks the tracks and lets the computer drivers race
const P = require('./physics.js'); let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL', m); } };
// node test.js 0 checks only the first track
for (const def of process.argv[2] ? [P.TRACKS[process.argv[2]]] : P.TRACKS) {
  const T = P.buildTrack(def), lim = Math.max(600, T.L * .16); let tight = 0, rmin = 1e9, wmin = 1e9;
  for (const p of T.S) { rmin = Math.min(rmin, 1 / Math.abs(p.k || 1e-9)); const w = Math.min(p.wl, p.wr); wmin = Math.min(wmin, w); if (w < (def.hws && T.S.slice(Math.max(0, T.S.indexOf(p) - 6), T.S.indexOf(p) + 7).some(q => q.hw < T.hw) ? p.hw + .2 : T.hw + 1.2)) tight++; }
  console.log(def.name, Math.round(T.L) + ' m, tightest corner', rmin.toFixed(0) + ' m, narrowest wall', wmin.toFixed(1), 'max slope', Math.max(...T.S.map(p => Math.abs(p.slope))).toFixed(3));
  ok(rmin > (def.place ? 8 : 14), 'corner too tight'); ok(!tight, 'barrier on the road');
  for (const car of P.CARS) {
    const sp = P.spec(car), c = P.newCar(T, sp, -20, 0); P.makeAI(T, c, 1); c.lapStart = 0; let off = 0, hits = 0, vm = 0;
    const R = { T, cars: [c], time: 0, laps: 3 };
    while (!c.done && R.time < lim) { P.stepRace(R, 1 / 120); if (c.off) off++; if (c.hit > 1) hits++; vm = Math.max(vm, c.speed); }
    console.log('  ' + car.name.padEnd(14), 'best', c.best?.toFixed(1), 'plan', P.lapEstimate(T, sp).toFixed(1), 'top', (vm * 3.6).toFixed(0), 'offroad s', (off / 120).toFixed(1), 'hits', hits);
    ok(c.done, car.name + ' did not finish'); ok(hits < 20, car.name + ' hits walls');
  }
  const R = { T, cars: [], time: 0, laps: 3 };
  for (let i = 0; i < 6; i++) { const c = P.newCar(T, P.spec(P.CARS[2 + i % 3]), -8 - i * 8, i % 2 ? 2.6 : -2.6); P.makeAI(T, c, .9 + i * .02); c.lapStart = 0; R.cars.push(c); }
  while (R.cars.some(c => !c.done) && R.time < lim) P.stepRace(R, 1 / 120);
  if (T.pit) { // changing weather, tyres, fuel and pit stops
    const Q = { T, cars: [], time: 0, laps: 5, wear: true, pits: true, range: 3, weather: { from: 90, to: 200 }, rain: 0, wet: 0 }; let hits = 0;
    for (let i = 0; i < 6; i++) { const c = P.newCar(T, P.spec(P.CARS[[2, 3, 5, 10, 11, 12][i]]), -8 - i * 8, i % 2 ? 2.6 : -2.6); P.makeAI(T, c, .8 + i * .03); c.ai.slot = i; c.lapStart = 0; Q.cars.push(c); }
    while (Q.cars.some(c => !c.done) && Q.time < 900) { P.stepRace(Q, 1 / 120); for (const c of Q.cars) if (c.hit > 4) hits++; }
    console.log('  pit race:', Q.cars.map(c => (c.done ? c.done.toFixed(0) : 'NOT DONE') + 's/' + (c.stops || 0) + ' stops/' + c.kind).join('  '), 'hard hits', hits);
    ok(Q.cars.every(c => c.done), 'pit race did not finish'); ok(Q.cars.every(c => c.stops >= 1 && c.stops < 5), 'strange number of pit stops');
  }
  console.log('  6-car race:', R.cars.map(c => c.done?.toFixed(1)).join(' ')); ok(R.cars.every(c => c.done), 'race did not finish');
}
console.log(bad ? bad + ' problems' : 'All good'); process.exit(bad ? 1 : 0);
