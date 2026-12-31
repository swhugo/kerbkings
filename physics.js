// Corsa Octane: cars, tracks, driving physics and computer drivers. No graphics in here, so it can be tested with node.
(function (root) {
  const G = 9.81, DS = 4, ND = typeof require !== 'undefined', ROADS = ND ? require('./steinhausen.js') : root.STEINHAUSEN, CENTRE = ND ? require('./zentrum.js') : root.ZENTRUM, STUNT = ND ? require('./stunt.js') : root.Stunt;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  const stopping = sp => Math.min(1.75, 1.25 * sp.brake); // how hard the brakes bite, for you and the computer drivers
  const CARS = [
    { id: 'pico', name: 'Pico 90', shape: 'hatch', color: '#cf1f27', hp: 120, mass: 960, grip: 1.02, brake: .95, top: 190, price: 0, text: 'Small, light and easy to drive. Everybody starts here.' },
    { id: 'lumen', name: 'Lumen Breeze', shape: 'roadster', color: '#2f8f83', hp: 185, mass: 1020, grip: 1.10, brake: 1, top: 215, price: 6000, text: 'Open roof and happy in tight corners.' },
    { id: 'brask', name: 'Brask Hammer', shape: 'muscle', color: '#c8451f', hp: 430, mass: 1680, grip: 1.08, brake: .92, top: 262, price: 13000, text: 'Huge engine, heavy body. Brake early!' },
    { id: 'tarn', name: 'Tarn Coupé', shape: 'coupe', color: '#3a62b5', hp: 380, mass: 1390, grip: 1.20, brake: 1.02, top: 270, price: 22000, text: 'Good at everything.' },
    { id: 'zirr', name: 'Zirr Volt', shape: 'wedge', color: '#d9dde0', hp: 560, mass: 1700, grip: 1.25, brake: 1.02, top: 268, price: 36000, text: 'Electric. No gears, just push.', ev: true },
    { id: 'orkan', name: 'Orkan GT', shape: 'gt', color: '#b3203a', hp: 590, mass: 1320, grip: 1.36, brake: 1.1, top: 298, price: 58000, text: 'A real race car with a big wing.' },
    { id: 'nimbus', name: 'Nimbus Proto', shape: 'proto', color: '#f0ece2', hp: 700, mass: 1000, grip: 1.62, brake: 1.2, top: 325, price: 110000, text: 'Glued to the road, even in fast corners.' },
    { id: 'semmel', name: 'Semmel Van', shape: 'van', color: '#f0ece2', hp: 175, mass: 1420, grip: 1.04, brake: .95, top: 192, price: 4500, text: 'It used to deliver bread. Now it delivers surprises.' },
    { id: 'rosa', name: 'Rosa 57', shape: 'classic', color: '#b3203a', hp: 240, mass: 940, grip: 1.05, brake: .85, top: 236, price: 9000, text: 'An old racer. Quick, but the brakes are old too.' },
    { id: 'moss', name: 'Moss Ranger', shape: 'suv', color: '#4d6b3c', hp: 390, mass: 1900, grip: 1.12, brake: .95, top: 225, off: .85, price: 16000, text: 'Big wheels. Drives over grass and sand like it is road.' },
    { id: 'skarn', name: 'Skarn Rally', shape: 'rally', color: '#3a62b5', hp: 400, mass: 1260, grip: 1.24, brake: 1.05, top: 248, off: .75, price: 28000, text: 'Shoots out of corners and is good on grass.' },
    { id: 'quarz', name: 'Quarz Zero', shape: 'hyper', color: '#e8742a', hp: 960, mass: 1380, grip: 1.42, brake: 1.12, top: 372, price: 85000, text: 'Extremely fast on long straights. Hold on tight.' },
    { id: 'pfeil', name: 'Pfeil Mono', shape: 'formula', color: '#2f8f83', hp: 780, mass: 730, grip: 1.8, brake: 1.25, top: 335, price: 160000, gp: 1, text: 'One seat, open wheels, crazy grip. The best lap times.' },
    { id: 'rosso', name: 'Rosso 40', shape: 'poster', color: '#d3161c', hp: 485, mass: 1100, grip: 1.3, brake: 1.06, top: 324, price: 46000, text: 'A legend from the eighties. Very light, with a huge square wing.' },
    { id: 'toro', name: 'Toro V12', shape: 'bull', color: '#f08a12', hp: 770, mass: 1575, grip: 1.4, brake: 1.12, top: 350, price: 72000, text: 'Flat, sharp and loud. It looks fast when it is parked.' },
    { id: 'kiwi', name: 'Kiwi One', shape: 'drop', color: '#e9c412', hp: 905, mass: 1400, grip: 1.47, brake: 1.18, top: 350, price: 98000, text: 'Shaped by the wind like a drop of water. Loves corners.' },
    { id: 'baron', name: 'Baron 16', shape: 'royal', color: '#1f6fd0', hp: 1480, mass: 1950, grip: 1.42, brake: 1.16, top: 420, price: 140000, text: 'Sixteen cylinders and the highest top speed of all.' },
    // made for friends. Nobody sees these cars until the code is typed in, "own" is the scrambled code. They drive exactly like the Pfeil Mono
    { id: 'amy', name: 'Amy GP', shape: 'amy', color: '#6d2fd4', hp: 780, mass: 730, grip: 1.8, brake: 1.25, top: 335, price: 160000, own: '104lo30t68i', text: 'Made for Amy. There is no other car like this one.' },
    { id: 'nicolai', name: 'Nicolai GP', shape: 'nicolai', color: '#ff6a13', hp: 780, mass: 730, grip: 1.8, brake: 1.25, top: 335, price: 160000, own: '10oimfw5xu5', text: 'Made for Nicolai. There is no other car like this one.' },
    // the other Grand Prix teams, all invented. gp: one of the six cars of the season
    { id: 'falke', name: 'Falke GP', shape: 'falke', color: '#c4151c', hp: 795, mass: 735, grip: 1.79, brake: 1.24, top: 340, price: 165000, gp: 1, text: 'Red and very fast on the straights.' },
    { id: 'nova', name: 'Nova GP', shape: 'nova', color: '#14204e', hp: 785, mass: 730, grip: 1.81, brake: 1.25, top: 337, price: 170000, gp: 1, text: 'Good at everything. Many drivers want this one.' },
    { id: 'mango', name: 'Mango GP', shape: 'mango', color: '#ff7a0a', hp: 775, mass: 728, grip: 1.83, brake: 1.25, top: 332, price: 165000, gp: 1, text: 'Loves corners. You can brake late.' },
    { id: 'sterling', name: 'Sterling GP', shape: 'sterling', color: '#c3c9cf', hp: 790, mass: 738, grip: 1.8, brake: 1.27, top: 336, price: 168000, gp: 1, text: 'Silver, with the best brakes.' },
    { id: 'verde', name: 'Verde GP', shape: 'verde', color: '#0d4d3a', hp: 780, mass: 726, grip: 1.81, brake: 1.24, top: 334, price: 162000, gp: 1, text: 'Light and calm to drive.' }
  ];
  // every driver is a little better at one thing
  const DRIVERS = [
    { id: 'mira', name: 'Mira', skin: '#c98d62', hair: '#2a1b14', suit: '#d8322a', trim: '#f4f1e8', long: 1, perk: 'Corners: 2% more grip', b: { grip: 1.02 } },
    { id: 'otto', name: 'Otto', skin: '#f0c4a0', hair: '#c9883a', suit: '#2d6fa8', trim: '#ffc82e', perk: 'Engine: 3% more power', b: { hp: 1.03 } },
    { id: 'juno', name: 'Juno', skin: '#7a4c30', hair: '#17110e', suit: '#ffc82e', trim: '#14171c', long: 1, perk: 'Brakes: stops 6% harder', b: { brake: 1.06 } },
    { id: 'sven', name: 'Sven', skin: '#f3cdb0', hair: '#e8d28a', suit: '#3c8a4a', trim: '#f4f1e8', perk: 'Grass: much less slowing down', b: { off: 1.3 } },
    { id: 'lotta', name: 'Lotta', skin: '#f1c6a6', hair: '#a8431f', suit: '#6b3fa0', trim: '#e07ba0', long: 1, perk: 'Light: the car weighs 3% less', b: { mass: .97 } },
    { id: 'nils', name: 'Nils', skin: '#e3ae86', hair: '#4a3020', suit: '#e8742a', trim: '#23262b', perk: 'Slipstream: faster behind others', b: { draft: .55 } },
    { id: 'kaya', name: 'Kaya', skin: '#a86f48', hair: '#1c1512', suit: '#f0ece2', trim: '#d8322a', long: 1, perk: 'Straights: 3% more top speed', b: { top: 1.03 } },
    { id: 'bruno', name: 'Bruno', skin: '#5e3a25', hair: '#0f0c0a', suit: '#23262b', trim: '#38b6c9', perk: 'All-round: 1% better at everything', b: { grip: 1.01, hp: 1.01, brake: 1.01, mass: .99, top: 1.01 } }
  ];
  const UPGRADES = {
    engine: { name: 'Engine', text: 'more power' }, tyres: { name: 'Tyres', text: 'more grip' },
    brakes: { name: 'Brakes', text: 'stop later' }, weight: { name: 'Light parts', text: 'less weight' },
    turbo: { name: 'Turbo', text: 'much more power', cost: 1.8 }, wing: { name: 'Wing', text: 'more grip, a little less top speed', cost: 1.3, looks: ['none', 'small', 'big', 'giant'] }
  };
  // the career: chapters with three events in any order, then a duel against the rival for a new car.
  // goal: place in a race, points in a drift, or the medal in a time trial (2 bronze, 1 silver, 0 gold). skill: easier opponents than the league has. cars: who is on the grid. lend: everybody drives this event in a borrowed car
  const CAREER = [
    { name: 'Beginner', prize: 'lumen', tip: 'Your first car is fine for this.', events: [
      { name: 'First race', mode: 'race', track: 0, laps: 2, league: 0, goal: 4, pay: 1500 },
      { name: 'Desert clock', mode: 'trial', track: 1, goal: 2, pay: 1200 },
      { name: 'Sunset by the sea', mode: 'race', track: 2, laps: 2, league: 0, goal: 3, time: 'sunset', pay: 2000 },
      { name: 'Duel with Nils', mode: 'race', track: 0, laps: 2, league: 0, goal: 1, pay: 3000, rival: { dr: 'nils', car: 'pico', skill: .8 }, say: 'You are new here? I will wait for you at the finish line!' }] },
    { name: 'Street racer', prize: 'brask', tip: 'Use the car you won, or make your car faster in the garage.', events: [
      { name: 'City lights', mode: 'race', track: 3, laps: 3, league: 0, goal: 2, pay: 3000 },
      { name: 'Learn to slide', mode: 'drift', track: 2, goal: 500, pay: 2500 },
      { name: 'Rainy mountains', mode: 'race', track: 0, laps: 3, league: 0, goal: 2, weather: 'rain', pay: 3500 },
      { name: 'Duel with Juno', mode: 'race', track: 2, laps: 3, league: 0, goal: 1, pay: 5000, rival: { dr: 'juno', car: 'lumen', skill: .84 }, say: 'Corners are my thing. Good luck keeping up!' }] },
    { name: 'Pro', prize: 'skarn', tip: 'You need a stronger car now, like the Brask Hammer or the Tarn Coupé.', events: [
      { name: 'Welcome to the pros', mode: 'race', track: 1, laps: 3, league: 1, goal: 3, pay: 6000 },
      { name: 'Silver lap', mode: 'trial', track: 3, goal: 1, pay: 4000 },
      { name: 'The long one', mode: 'race', track: 2, laps: 5, league: 1, goal: 3, wear: true, time: 'fast', pay: 9000 },
      { name: 'Duel with Sven', mode: 'race', track: 1, laps: 3, league: 1, goal: 1, pay: 9000, rival: { dr: 'sven', car: 'brask', skill: .88 }, say: 'Big engine, big win. That is how I do it.' }] },
    { name: 'Elite', prize: 'orkan', tip: 'Very fast opponents! Buy upgrades for your best car.', events: [
      { name: 'Smoke show', mode: 'drift', track: 0, goal: 1500, pay: 8000 },
      { name: 'Storm in the city', mode: 'race', track: 3, laps: 3, league: 1, goal: 1, weather: 'change', pay: 12000 },
      { name: 'First Elite race', mode: 'race', track: 2, laps: 3, league: 2, skill: [.72, .86], goal: 4, pay: 15000 },
      { name: 'Duel with Lotta', mode: 'race', track: 3, laps: 3, league: 2, goal: 1, pay: 15000, rival: { dr: 'lotta', car: 'skarn', skill: .9 }, say: 'Nobody has beaten me this year. Nobody.' }] },
    { name: 'Champion', prize: 'pfeil', tip: 'Only the best cars can win here. Think of the Orkan GT with upgrades.', events: [
      { name: 'Golden lap', mode: 'trial', track: 2, goal: 0, pay: 12000 },
      { name: 'Master of drift', mode: 'drift', track: 3, goal: 3000, pay: 15000 },
      { name: 'Grand Prix', mode: 'race', track: 0, laps: 8, league: 2, goal: 2, wear: true, weather: 'change', time: 'fast', pay: 30000 },
      { name: 'The final with Kaya', mode: 'race', track: 1, laps: 5, league: 2, goal: 1, time: 'sunset', pay: 40000, rival: { dr: 'kaya', car: 'orkan', skill: .95 }, say: 'So you made it to the final. Only one of us will be champion.' }] },
    { name: 'World tour', prize: 'rosso', tip: 'New tracks with bridges and tunnels. In some events you get a car to drive.', events: [
      { name: 'The high bridge', mode: 'race', track: 4, laps: 3, league: 2, goal: 2, cars: ['nimbus', 'quarz', 'orkan', 'zirr', 'orkan'], pay: 20000 },
      { name: 'Bread delivery', mode: 'race', track: 5, laps: 2, league: 0, goal: 1, lend: 'semmel', cars: ['semmel', 'pico', 'semmel', 'pico', 'semmel'], skill: [.7, .82], pay: 15000 },
      { name: 'Canyon clock', mode: 'trial', track: 6, goal: 1, pay: 15000 },
      { name: 'Duel with Otto', mode: 'race', track: 5, laps: 3, league: 2, goal: 1, pay: 25000, rival: { dr: 'otto', car: 'nimbus', skill: .92 }, say: 'Champion? Not on my bridge!' }] },
    { name: 'Supercar club', prize: 'toro', tip: 'The fastest road cars in the world. Watch out on the long straights!', events: [
      { name: 'Legends of the eighties', mode: 'race', track: 2, laps: 3, league: 2, goal: 2, lend: 'rosso', cars: ['rosso', 'rosso', 'rosso', 'rosso', 'rosso'], skill: [.78, .9], time: 'sunset', pay: 22000 },
      { name: 'Smoke in the canyon', mode: 'drift', track: 6, goal: 3200, pay: 20000 },
      { name: 'Tunnel of noise', mode: 'race', track: 6, laps: 3, league: 2, goal: 1, cars: ['kiwi', 'baron', 'quarz', 'toro', 'toro'], skill: [.86, .95], time: 'night', pay: 28000 },
      { name: 'Duel with Bruno', mode: 'race', track: 6, laps: 3, league: 2, goal: 1, lend: 'toro', pay: 30000, rival: { dr: 'bruno', car: 'toro', skill: .88 }, say: 'Same car, same road. Now we see who can really drive.' }] },
    { name: 'Storm season', prize: 'quarz', tip: 'Rain, sand and long races. Brake earlier when the road is wet.', events: [
      { name: 'Sandstorm rally', mode: 'race', track: 1, laps: 3, league: 1, goal: 1, lend: 'skarn', cars: ['skarn', 'moss', 'skarn', 'moss', 'skarn'], skill: [.78, .9], time: 'sunset', pay: 25000 },
      { name: 'Thunder on the pass', mode: 'race', track: 4, laps: 3, league: 2, goal: 2, cars: ['nimbus', 'kiwi', 'nimbus', 'quarz', 'orkan'], weather: 'rain', pay: 30000 },
      { name: 'Six laps by the sea', mode: 'race', track: 5, laps: 6, league: 2, goal: 2, cars: ['nimbus', 'kiwi', 'nimbus', 'toro', 'orkan'], wear: true, weather: 'change', pay: 45000 },
      { name: 'Duel with Nils', mode: 'race', track: 2, laps: 3, league: 2, goal: 1, weather: 'rain', pay: 35000, rival: { dr: 'nils', car: 'nimbus', skill: .94 }, say: 'Remember me? I am not waiting at the finish line this time.' }] },
    { name: 'All-stars', prize: 'kiwi', tip: 'Everybody here is a winner. You need clean laps without mistakes.', events: [
      { name: 'Grandpa Grand Prix', mode: 'race', track: 0, laps: 3, league: 1, goal: 1, lend: 'rosa', cars: ['rosa', 'rosa', 'rosa', 'rosa', 'rosa'], skill: [.8, .91], pay: 30000 },
      { name: 'Golden bridge', mode: 'trial', track: 5, goal: 0, pay: 30000 },
      { name: 'All-star night', mode: 'race', track: 3, laps: 4, league: 2, goal: 2, cars: ['pfeil', 'nimbus', 'pfeil', 'nimbus', 'kiwi'], skill: [.84, .94], pay: 45000 },
      { name: 'Duel with Juno', mode: 'race', track: 4, laps: 3, league: 2, goal: 1, lend: 'kiwi', pay: 45000, rival: { dr: 'juno', car: 'kiwi', skill: .9 }, say: 'You were lucky last time. Let us try it in a real car!' }] },
    { name: 'Legend', prize: 'baron', tip: 'The last chapter. Win here and nobody will ever forget your name.', events: [
      { name: 'King of drift', mode: 'drift', track: 5, goal: 3700, pay: 40000 },
      { name: 'Sixteen cylinders', mode: 'race', track: 1, laps: 4, league: 2, goal: 1, lend: 'baron', cars: ['baron', 'quarz', 'baron', 'quarz', 'toro'], skill: [.82, .92], pay: 50000 },
      { name: 'The longest race', mode: 'race', track: 4, laps: 10, league: 2, goal: 2, cars: ['pfeil', 'nimbus', 'pfeil', 'kiwi', 'nimbus'], skill: [.84, .94], wear: true, weather: 'change', time: 'fast', pay: 80000 },
      { name: 'The last duel with Kaya', mode: 'race', track: 6, laps: 5, league: 2, goal: 1, lend: 'pfeil', time: 'sunset', pay: 100000, rival: { dr: 'kaya', car: 'pfeil', skill: .92 }, say: 'I trained the whole year for this. Show me what a legend can do.' }] }
  ];
  const upgradePrice = (car, level, k) => Math.round((900 + car.price * .09) * (level + 1) * (UPGRADES[k] && UPGRADES[k].cost || 1) / 100) * 100;
  // gears: free to change. Short ones shoot off, long ones are for long straights
  const GEARS = { short: { name: 'Short', text: 'quick start, less top speed', hp: 1.08, top: .9 }, '': { name: 'Normal', text: 'good for everything', hp: 1, top: 1 }, long: { name: 'Long', text: 'slow start, more top speed', hp: .95, top: 1.07 } };

  function spec(car, up = {}, driver) {
    const d = driver ? driver.b : {}, x = k => d[k] || 1;
    const e = up.engine || 0, t = up.tyres || 0, b = up.brakes || 0, w = up.weight || 0, u = up.turbo || 0, f = up.wing || 0, g = GEARS[up.gears] || GEARS[''];
    const more = 1 + .08 * e + .07 * u, hp = car.hp * more * g.hp * x('hp');
    return { hp, mass: car.mass * (1 - .04 * w) * x('mass'), grip: car.grip * (1 + .035 * t + .022 * f) * x('grip'), brake: car.brake * (1 + .06 * b) * x('brake'), top: car.top * Math.cbrt(more) * g.top * (1 - .008 * f) / 3.6 * x('top'), off: Math.min(.95, (car.off || .55) * x('off')), draft: d.draft || .75, ev: !!car.ev, hold: 1 + 1.3 * (car.price / 160000) ** .6 }; // hold: how much longer tyres and fuel hold out in a better car
  }
  // numbers for the menus: seconds from 0 to 100 km/h, metres to stop from 100 km/h
  function figures(sp) {
    const mu = sp.grip * G, pm = sp.hp * 640 / sp.mass; let v = 0, t = 0;
    while (v < 100 / 3.6 && t < 60) { v += (Math.min(mu * .7, pm / Math.max(v, 6)) - pm / sp.top ** 3 * v * v - .25) * .01; t += .01; }
    return { sprint: t, stop: (100 / 3.6) ** 2 / (2 * mu * stopping(sp)) };
  }

  const TRACKS = [
    { id: 'enzian', name: 'Enzian Ring', theme: 'alps', hw: 6.5, hill: 13, text: 'Up and down through the mountains',
      pts: [[0,0],[200,0],[330,-30],[400,-130],[360,-240],[250,-260],[180,-190],[90,-170],[30,-250],[50,-370],[-40,-440],[-170,-400],[-185,-290],[-280,-230],[-390,-260],[-460,-160],[-390,-40],[-200,0]] },
    { id: 'mesa', name: 'Red Mesa', theme: 'desert', hw: 8, hill: 7, text: 'Wide and very fast desert roads',
      pts: [[0,0],[250,0],[450,30],[560,140],[530,290],[400,350],[250,310],[120,330],[20,430],[-140,450],[-250,360],[-270,240],[-370,190],[-480,150],[-510,50],[-400,-10],[-200,0]] },
    { id: 'palma', name: 'Coral Bay', theme: 'coast', hw: 6.5, hill: 8, text: 'Hairpins by the sea',
      pts: [[0,0],[180,5],[320,-20],[380,-100],[310,-170],[200,-155],[100,-130],[30,-185],[70,-260],[180,-275],[310,-300],[350,-390],[260,-460],[100,-440],[-60,-410],[-150,-320],[-140,-210],[-210,-140],[-310,-100],[-320,-20],[-190,0]] },
    { id: 'harbour', name: 'Midnight Harbour', theme: 'city', hw: 6.5, hill: 0, text: 'Night race between the towers',
      pts: [[0,0],[160,0],[290,5],[340,55],[340,160],[290,210],[195,220],[150,265],[145,350],[90,400],[-60,400],[-115,350],[-125,270],[-175,225],[-280,215],[-330,160],[-330,55],[-280,5],[-140,0]] },
    // bridge and tunnel: from the point of the road nearest to the first place to the one nearest to the second
    { id: 'falcon', name: 'Falcon Pass', theme: 'alps', hw: 6.5, hill: 12, text: 'High bridge over the lake, then through the mountain', bridge: [[420,-150],[420,-335]], tunnel: [[235,-508],[30,-500]],
      pts: [[0,0],[200,0],[340,-15],[415,-80],[420,-170],[420,-260],[420,-350],[385,-450],[280,-505],[180,-510],[80,-505],[-30,-495],[-150,-455],[-205,-365],[-150,-280],[-30,-255],[60,-215],[60,-140],[-20,-105],[-130,-125],[-240,-165],[-345,-130],[-355,-45],[-270,-5],[-150,0]] },
    { id: 'pearl', name: 'Pearl Bridge', theme: 'coast', hw: 7.5, hill: 9, rise: 10, text: 'Fly over the sea on a very long bridge', bridge: [[260,300],[-210,300]], tunnel: [[-500,50],[-500,-95]],
      pts: [[0,0],[200,0],[330,15],[415,75],[435,170],[385,260],[270,300],[130,300],[0,300],[-130,300],[-250,300],[-370,290],[-465,230],[-498,140],[-500,60],[-500,-20],[-500,-110],[-455,-205],[-355,-225],[-285,-160],[-240,-65],[-165,-10],[-70,0]] },
    { id: 'canyon', name: 'Canyon Run', theme: 'desert', hw: 7.5, hill: 8, text: 'Over the deep canyon and into the rock', bridge: [[480,145],[480,325]], tunnel: [[-480,345],[-480,150]],
      pts: [[0,0],[250,0],[390,15],[470,80],[480,170],[480,250],[480,340],[435,440],[330,485],[225,440],[185,340],[105,265],[5,290],[-35,390],[-120,470],[-250,490],[-380,485],[-465,425],[-480,330],[-480,240],[-480,140],[-440,45],[-330,5],[-180,0]] },
    // tracks with a price have to be bought first. The career only uses the free ones above, so new tracks go to the end
    { id: 'oval', name: 'Thunder Oval', theme: 'desert', hw: 9, hill: 2, price: 5000, text: 'Very wide, flat out all the way round',
      pts: [[0,0],[200,0],[380,0],[510,45],[570,150],[510,260],[380,300],[190,280],[0,260],[-190,240],[-380,215],[-485,180],[-525,108],[-485,35],[-380,0],[-200,0]] },
    { id: 'crown', name: 'Crown City', theme: 'city', hw: 7, hill: 0, price: 12000, text: 'A Grand Prix through the streets, with tight corners',
      pts: [[0,0],[180,0],[330,0],[420,30],[430,110],[350,140],[250,130],[200,185],[260,245],[370,260],[420,330],[370,410],[250,420],[170,360],[90,330],[10,380],[-70,440],[-180,420],[-220,330],[-160,250],[-60,220],[-40,150],[-110,110],[-230,130],[-330,180],[-430,150],[-450,60],[-380,10],[-200,0]] },
    { id: 'cliffs', name: 'Sunset Cliffs', theme: 'coast', hw: 7, hill: 13, price: 18000, text: 'Long and hilly, with a tunnel through the rock', tunnel: [[110,-570],[-150,-560]],
      pts: [[0,0],[200,0],[350,-10],[470,-60],[520,-160],[470,-260],[360,-280],[270,-220],[180,-170],[100,-230],[120,-330],[220,-390],[300,-470],[240,-560],[110,-570],[-20,-560],[-150,-560],[-270,-530],[-330,-440],[-270,-350],[-170,-300],[-150,-210],[-240,-150],[-360,-170],[-460,-110],[-440,-20],[-330,0],[-160,0]] },
    { id: 'grandprix', name: 'Royal Grand Prix', theme: 'alps', hw: 8, hill: 7, price: 30000, text: 'The longest track, made for racing cars',
      pts: [[0,0],[250,0],[400,-20],[440,-100],[370,-160],[330,-230],[400,-300],[510,-350],[540,-460],[450,-540],[320,-520],[230,-440],[140,-400],[50,-450],[-50,-520],[-170,-530],[-230,-450],[-170,-370],[-60,-320],[-50,-230],[-140,-180],[-250,-220],[-350,-300],[-460,-280],[-500,-170],[-450,-50],[-330,-5],[-160,0]] },
    // snow: white landscape and falling snow. grip: the whole road is slippery. ice: parts of the lap (0 to 1) that are even worse
    { id: 'frost', name: 'Frost Valley', theme: 'alps', hw: 7.5, hill: 9, price: 22000, snow: true, grip: .74, ice: [[.29, .32], [.545, .575], [.8, .825]], text: 'Snow and blue ice, very slippery',
      pts: [[0,0],[200,0],[360,-5],[460,-60],[470,-160],[390,-230],[280,-210],[190,-150],[100,-190],[90,-290],[170,-360],[160,-450],[50,-490],[-70,-450],[-110,-350],[-60,-250],[-120,-160],[-230,-190],[-290,-290],[-400,-310],[-470,-220],[-450,-90],[-350,-10],[-170,0]] },
    // a real place in Switzerland, see steinhausen.js and place.js. way: the middle of the real streets, side: how much room there is beside them
    { id: 'steinhausen', name: 'Steinhausen Loop', theme: 'alps', hw: 4.2, hill: 0, price: 0, place: 'steinhausen', ...ROADS, text: 'Real roads, forest, houses and mountains in Zug. Source: swisstopo', pts: [] },
    { id: 'zentrum', name: 'Steinhausen Village', theme: 'alps', hw: 4.2, hill: 0, price: 0, place: 'zentrum', ...CENTRE, text: 'One long lap through the village, past the shops, and home through the forest. Source: swisstopo', pts: [] },
    // sunset, neon and a wet road, see strip.js
    { id: 'neon', name: 'Neon Boulevard', theme: 'city', strip: true, hw: 8.5, hill: 0, price: 0, text: 'Sunset by the sea, neon hotels, palms and a shiny wet road',
      pts: [[0,0],[180,0],[340,0],[470,-5],[570,-50],[610,-140],[560,-225],[450,-250],[340,-215],[240,-185],[140,-215],[50,-270],[-60,-285],[-170,-250],[-260,-200],[-360,-200],[-460,-240],[-560,-215],[-610,-125],[-565,-40],[-460,-5],[-330,0],[-160,0]] }
  ];

  // hard tracks pay more: first prize for Rookie, Pro and Elite. The others pay what the league pays
  const PRIZE = { crown: [2400, 5800, 12500], cliffs: [2600, 6200, 13000], grandprix: [2800, 6500, 13500], frost: [3000, 7000, 14000], steinhausen: [3000, 7000, 14000], zentrum: [5000, 10000, 15000] };
  for (const t of TRACKS) if (PRIZE[t.id]) t.prize = PRIZE[t.id];

  const cache = {};
  // the pit road, on the right after the start line. It leaves the track at e, runs behind a wall from a to b, and joins the track again at x
  // sideways, in metres from the edge of the track: the wall, the boxes, and pitLane(s), the middle of the road
  const PIT = { c: -70, e: 42, a: 92, b: 200, x: 258, first: 112, wall: 3.2, box: 11, v: 16.7 }, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const pitLane = s => -2 + 8.6 * smooth((s - PIT.e) / 58) * (1 - smooth((s - 208) / 50));
  function buildTrack(def, pit = true) { // without pit stops there is no pit road at all
    if (def.place || def.strip) pit = false; const key = def.id + (pit ? '' : '-nopit'); if (cache[key]) return cache[key];
    const P = def.pts, m = P.length, fine = [];
    for (let i = 0; i < m; i++) {
      const a = P[(i + m - 1) % m], b = P[i], c = P[(i + 1) % m], d = P[(i + 2) % m];
      for (let k = 0; k < 60; k++) {
        const t = k / 60, t2 = t * t, t3 = t2 * t;
        fine.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
      }
    }
    const resample = (pts, step) => {
      const cum = [0];
      for (let i = 0; i < pts.length; i++) { const q = pts[(i + 1) % pts.length]; cum.push(cum[i] + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])); }
      const L = cum[pts.length], n = Math.round(L / step), out = [];
      for (let i = 0, j = 0; i < n; i++) {
        const s = i * L / n; while (cum[j + 1] < s) j++;
        const f = (s - cum[j]) / (cum[j + 1] - cum[j]), p = pts[j], q = pts[(j + 1) % pts.length];
        out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]);
      }
      return { out, L };
    };
    if (def.way) for (const p of def.way) fine.push(p);
    let pts = resample(fine, DS).out;
    for (let k = 0; k < (def.smooth || 14); k++) pts = pts.map((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length]; return [(a[0] + b[0] + 2 * p[0]) / 4, (a[1] + b[1] + 2 * p[1]) / 4]; });
    const r = resample(pts, DS), n = r.out.length, L = r.L, ds = L / n, S = [];
    for (let i = 0; i < n; i++) S.push({ x: r.out[i][0], z: r.out[i][1] });
    const at = i => S[((i % n) + n) % n];
    S.forEach((p, i) => {
      const a = at(i - 1), b = at(i + 1), d = Math.hypot(b.x - a.x, b.z - a.z), u = i / n * Math.PI * 2;
      p.tx = (b.x - a.x) / d; p.tz = (b.z - a.z) / d; p.nx = -p.tz; p.nz = p.tx; // n points to the right
      p.y = def.hill * (.6 * (1 - Math.cos(u * 2)) + .35 * Math.sin(u * 3) * (1 - Math.cos(u)) * .5);
      if (def.h) p.y = def.h[i] || 0;
      p.hw = def.hws ? def.hws[i] || def.hw : def.hw; // half of the road here: one lane is narrower than the rest
    });
    const nearest = ([x, z]) => { let b = 0, d = 1e9; S.forEach((p, i) => { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; b = i; } }); return b; };
    for (const [k, r] of [['br', def.bridge], ['tn', def.tunnel]]) if (r) { const a = nearest(r[0]), b = nearest(r[1]); for (let i = a; i <= b; i++) S[i][k] = true; def[k] = [a, b]; }
    if (def.rise) for (let [a, b] = def.br, i = a; i <= b; i++) S[i].y += def.rise * Math.sin((i - a) / (b - a) * Math.PI) ** 2; // the bridge goes up in the middle
    S.forEach((p, i) => { const a = at(i - 2), b = at(i + 2); p.k = Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz) / (4 * ds); p.slope = (at(i + 1).y - at(i - 1).y) / (2 * ds); });
    if (def.jump) { const j = def.jump; S[j].slope = (S[j].y - S[j - 1].y) / ds; S[j + 1].slope = (S[j + 2].y - S[j + 1].y) / ds; } // the stairs go down between these two
    // distance from the middle of the road to the barrier, on each side
    const wall = side => {
      let w = S.map((p, i) => {
        let v = def.hw + (def.theme === 'city' ? 4 : 10);
        if (p.br || p.tn) v = def.hw + 1.7; if (def.side) v = Math.min(v, def.side[side > 0 ? 1 : 0][i] || 9);
        const inner = p.k * side; if (inner > 0) v = Math.min(v, Math.max(def.hw + 2, .75 / inner));
        for (let j = 0; j < n; j += 2) { let g = Math.abs(i - j); g = Math.min(g, n - g); if (g * ds < 90) continue; const q = S[j], d = Math.hypot(q.x - p.x, q.z - p.z); if (d / 2 - 1 < v) v = d / 2 - 1; }
        return v;
      });
      w = w.map((_, i) => { let v = 99; for (let j = -4; j <= 4; j++) v = Math.min(v, w[(i + j + n) % n]); return v; });
      return w.map((_, i) => { let v = 0; for (let j = -4; j <= 4; j++) v += w[(i + j + n) % n] / 9; return Math.max(v, S[i].hw + .25); });
    };
    const wr = wall(1), wl = wall(-1);
    S.forEach((p, i) => { const s = p.s = i * ds, r = !pit ? 0 : smooth((s - 40) / 45) * (1 - smooth((s - 205) / 45)); p.wr = wr[i] + (def.hw + 16.5 - wr[i]) * r; p.wl = wl[i]; if (def.edge) { p.er = def.edge[1][i]; p.el = def.edge[0][i]; } p.kb = Math.min(p.hw + 1.2, p.wr - .05, p.wl - .05); }); // room for the pit road
    // racing line: pull a rubber band tight inside the road
    const lim = S.map(p => Math.max(.1, p.hw - 1.7)), o = new Float64Array(n);
    for (let k = 0; k < 6000; k++) for (let i = 0; i < n; i++) {
      const a = (i + n - 1) % n, b = (i + 1) % n, p = S[i];
      const mx = (S[a].x + S[a].nx * o[a] + S[b].x + S[b].nx * o[b]) / 2 - p.x, mz = (S[a].z + S[a].nz * o[a] + S[b].z + S[b].nz * o[b]) / 2 - p.z;
      o[i] = clamp(mx * p.nx + mz * p.nz, -lim[i], lim[i]);
    }
    S.forEach((p, i) => { p.line = o[i]; p.lx = p.x + p.nx * o[i]; p.lz = p.z + p.nz * o[i]; });
    S.forEach((p, i) => {
      const a = at(i - 3), b = at(i + 3), x1 = p.lx - a.lx, z1 = p.lz - a.lz, x2 = b.lx - p.lx, z2 = b.lz - p.lz;
      p.lk = Math.abs(Math.atan2(x1 * z2 - z1 * x2, x1 * x2 + z1 * z2)) / ((Math.hypot(x1, z1) + Math.hypot(x2, z2)) / 2);
    });
    for (const [a, b] of def.ice || []) for (let i = Math.round(a * n); i <= Math.round(b * n); i++) S[i % n].ice = .7;
    const T = cache[key] = { def, key, pit, br: def.br, tn: def.tn, S, n, L, ds, hw: def.hw, at };
    if (def.park) { S.forEach(p => { p.wl = def.hw + 2; }); T.park = STUNT.make(T, api); } return T; // the stunt park has its own rules, see stunt.js
  }

  // how fast a car can be at every point of the line, and the lap time that gives
  function speedPlan(T, sp, skill = 1) {
    const n = T.n, v = new Float64Array(n), mu = sp.grip * G;
    for (let i = 0; i < n; i++) v[i] = Math.min(sp.top, Math.sqrt(mu * (T.S[i].ice || 1) * .86 / Math.max(T.S[i].lk, 1e-4)) * skill);
    if (T.def.jump) for (let i = 0; i < 5; i++) v[T.def.jump + i] = Math.min(v[T.def.jump + i], 15); // over the stairs, but not into the wall behind them
    const br = mu * stopping(sp) * .72 * skill;
    for (let k = 2 * n - 1; k >= 0; k--) { const i = k % n, j = (i + 1) % n; v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * br * (T.S[i].ice || 1) * T.ds)); }
    return v;
  }
  function lapEstimate(T, sp) {
    if (T.def.grip) sp = { ...sp, grip: sp.grip * T.def.grip };
    const v = speedPlan(T, sp), pm = sp.hp * 640 / sp.mass; let u = 20, t = 0;
    for (let k = 0; k < 2 * T.n; k++) {
      const a = Math.min(sp.grip * G * .7, pm / Math.max(u, 6)) - pm / sp.top ** 3 * u * u;
      u = Math.min(v[k % T.n], Math.sqrt(Math.max(1, u * u + 2 * a * T.ds)));
      if (k >= T.n) t += T.ds / u;
    }
    return t;
  }

  function newCar(T, sp, s, lat) {
    const c = { spec: sp, x: 0, z: 0, y: 0, h: 0, vx: 0, vz: 0, steer: 0, idx: 0, lat: 0, s: 0, lap: 0, slip: 0, speed: 0, gear: 1, rpm: .2, hit: 0, acc: 0, yaw: 0, tyre: 1, fuel: 1, kind: 'dry', tg: 1, serv: 0, inp: { steer: 0, gas: 0, brake: 0, hand: 0 } };
    place(T, c, s, lat); return c;
  }
  function place(T, c, s, lat) {
    if (s < 0) { s += T.L; c.lap = -1; }
    const p = T.at(Math.floor(s / T.ds));
    c.air = 0; c.jd = undefined; c.roam = null; c.idx = Math.floor(s / T.ds) % T.n; c.x = p.x + p.nx * lat; c.z = p.z + p.nz * lat; c.h = Math.atan2(p.tz, p.tx); c.vx = c.vz = c.steer = 0;
    locate(T, c);
  }
  function locate(T, c) {
    const n = T.n; let best = c.idx, bd = 1e9;
    for (let k = -4; k <= 4; k++) { const i = (c.idx + k + n) % n, p = T.S[i], d = (p.x - c.x) ** 2 + (p.z - c.z) ** 2; if (d < bd) { bd = d; best = i; } }
    if (c.idx - best > n / 2) c.lap++; else if (best - c.idx > n / 2) c.lap--;
    c.idx = best;
    const p = T.S[best], f = (c.x - p.x) * p.tx + (c.z - p.z) * p.tz, q = T.at(best + (f > 0 ? 1 : -1)), u = Math.min(1, Math.abs(f) / T.ds);
    const nx = p.nx + (q.nx - p.nx) * u, nz = p.nz + (q.nz - p.nz) * u, bx = p.x + (q.x - p.x) * u, bz = p.z + (q.z - p.z) * u, nl = Math.hypot(nx, nz);
    c.lat = ((c.x - bx) * nx + (c.z - bz) * nz) / nl; c.nx = nx / nl; c.nz = nz / nl;
    c.y = p.y + (q.y - p.y) * u; c.slope = p.slope + (q.slope - p.slope) * u;
    c.wr = p.wr + (q.wr - p.wr) * u; c.wl = p.wl + (q.wl - p.wl) * u; c.hw = p.hw + (q.hw - p.hw) * u;
    if (T.def.edge) { const s = c.lat > 0, e = s ? p.er + (q.er - p.er) * u : p.el + (q.el - p.el) * u; c.y += e * clamp((Math.abs(c.lat) - c.hw - 1.2) / Math.max(.05, (s ? c.wr : c.wl) - c.hw - 1.2), 0, 1); } // the ground beside the road goes up or down
    c.s = best * T.ds + f; c.prog = c.lap * T.L + c.s;
  }

  const paved = (T, c) => { const s = c.s, l = c.lat - T.hw; return T.pit && l > 0 && s > PIT.e && s < PIT.x && l > pitLane(s) - 3.4 && (l < pitLane(s) + 3.6 || s > 100 && s < 205); };
  const maxYaw = (sp, v, mu) => Math.min(Math.abs(v) * .235, mu / Math.max(Math.abs(v), 4));

  // over the top of the stairs a fast car flies, a slow one rolls down the steps
  function fly(T, c, dt) {
    const j = T.def.jump; if (!j) return; const d = c.s - j * T.ds, was = c.jd; c.jd = d; if (c.landed > 0) c.landed -= dt;
    if (c.air && (d < -1 || d > 90)) c.air = 0;
    if (!c.air && was < 0 && was > -6 && d >= 0 && d < 6 && Math.abs(c.speed) > 6) { c.air = 1; c.fy = T.S[j].y; c.vy = .9; }
    if (!c.air) { if (d >= 0 && d < T.ds) c.slope = (T.S[j + 1].y - T.S[j].y) / T.ds; return; }
    c.vy -= G * dt; c.fy += c.vy * dt;
    if (c.fy <= c.y) { c.air = 0; c.landed = .5; c.thud = -c.vy; } else { c.y = c.fy; c.slope = clamp(c.vy * .03, -.2, .1); }
  }

  // ---- the other streets: at a side street there is no barrier, and a player can leave the track ----
  // T.land comes from place.js: height(x, z), near(x, z), solid(x, z) = house or tree, street(x, z)
  const FAR = 100, opening = (T, i, side) => { const o = T.def.open && T.def.open[side > 0 ? 1 : 0][((i % T.n) + T.n) % T.n]; return o === '1' || o === '3'; };
  const atGap = (T, c) => !!T.land && !c.ai && opening(T, Math.floor(c.s / T.ds), c.lat);
  function sendBack(T, c, i, why) { const lap = c.lap; place(T, c, i * T.ds, 0); c.lap = lap; locate(T, c); c.vx = Math.cos(c.h) * 5; c.vz = Math.sin(c.h) * 5; c.drift = 0; c.back = why; }
  function roam(T, c, dt) {
    const L = T.land, r = c.roam, n = T.n, cs = Math.cos(c.h), sn = Math.sin(c.h); r.way += Math.hypot(c.vx, c.vz) * dt; c.hit *= .9;
    const push = (nx, nz, m) => { c.x += nx * m; c.z += nz * m; const v = -(c.vx * nx + c.vz * nz); if (v > 0) { bump(c, -nx, -nz, v); c.vx += nx * v * 1.3; c.vz += nz * v * 1.3; c.hit = Math.max(c.hit, v); } };
    for (const f of [1.5, 0, -1.5]) { let nx = 0, nz = 0; const x = c.x + cs * f, z = c.z + sn * f; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, u = Math.cos(a), w = Math.sin(a); if (L.solid(x + u * .95, z + w * .95)) { nx -= u; nz -= w; } } const l = Math.hypot(nx, nz); if (l > .1) push(nx / l, nz / l, .12); }
    const q = L.near(c.x, c.z);
    if (q.i >= 0 && q.d < 22) { // close to the track: back in through a side street, or against the hedge
      const p = T.S[q.i], dx = c.x - p.x, dz = c.z - p.z, l = dx * p.nx + dz * p.nz, s = l > 0 ? 1 : -1, w = s > 0 ? p.wr : p.wl, al = dx * p.tx + dz * p.tz, gap = opening(T, q.i - (al < 0 ? 1 : 0), s);
      if (Math.abs(al) < T.ds) {
        if (Math.abs(l) < w + .2 && (gap || Math.abs(l) < w - .5)) {
          let d = q.i - r.i; if (d > n / 2) d -= n; if (d < -n / 2) d += n; if (d > 60) return sendBack(T, c, r.i, 'cut'); // no short cuts
          if (q.i - r.i < -n / 2) c.lap++; else if (q.i - r.i > n / 2) c.lap--; c.idx = q.i; c.roam = null; locate(T, c); c.jd = undefined; return;
        }
        if (!gap && Math.abs(l) < w + 1.5) push(p.nx * s, p.nz * s, Math.min(.4, w + 1.5 - Math.abs(l)));
      }
    }
    r.far = Math.hypot(c.x - r.x, c.z - r.z); if (r.far > FAR || r.way > 260) return sendBack(T, c, r.i, 'far');
    const y = L.height(c.x, c.z), g = (L.height(c.x + cs * 2, c.z + sn * 2) - L.height(c.x - cs * 2, c.z - sn * 2)) / 4, fwd = c.nz * cs - c.nx * sn > 0 ? 1 : -1, k = Math.min(1, dt * 14);
    c.y += (y - c.y) * k; c.slope += (clamp(g, -.35, .35) * fwd - c.slope) * k; r.off = !L.street(c.x, c.z);
  }
  // 100 m backwards on the track itself: turn the car round
  function backwards(T, c, dt) { if (!T.land || c.ai || c.lap < 0) return; const v = c.vx * c.nz - c.vz * c.nx; c.rev = v < -2 ? (c.rev || 0) - v * dt : v > 1 ? 0 : c.rev || 0; if (c.rev > FAR) { c.rev = 0; sendBack(T, c, c.idx, 'turn'); } }

  function stepCar(T, c, dt) {
    if (T.park && T.park.move(c, dt)) return;
    const I = c.inp, sp = c.spec, off = T.park ? false : c.roam ? c.roam.off : Math.abs(c.lat) > c.hw + 1.2 && !paved(T, c) && !atGap(T, c), mu = sp.grip * G * c.tg * (off ? sp.off : 1) * (c.air ? .1 : 1); // in the air there is nothing to hold on to
    let cs = Math.cos(c.h), sn = Math.sin(c.h), vf = c.vx * cs + c.vz * sn, vl = -c.vx * sn + c.vz * cs;
    const rate = (Math.abs(I.steer) < Math.abs(c.steer) || I.steer * c.steer < 0 ? 7 : 3.6) * dt;
    c.steer += clamp(I.steer - c.steer, -rate, rate);
    // drifting: only while the handbrake is held. Let go and the car grips again; steer the other way to change sides
    const hand = I.hand; c.calm = hand ? 0 : Math.max(0, (c.calm || 0) - dt); if (!hand && c.drift) { c.drift = 0; c.calm = .8; }
    const beta = Math.atan2(vl, Math.abs(vf) + .01), sp0 = Math.hypot(c.vx, c.vz);
    if (!c.drift && hand && Math.abs(c.steer) > .35 && vf > 11 && !c.ai) { c.drift = Math.sign(c.steer); }
    if (c.drift) {
      const back = c.steer * c.drift < -.3;
      if (c.ai || vf < 7 || c.hit > 2.5 || back && Math.abs(beta) < .12) c.drift = 0;
    }
    const D = c.drift, push = D * c.steer, grab = D ? .84 + .14 * push : 1;
    // turning
    const slide = Math.atan2(vl, Math.abs(vf) + 1);
    let r = c.steer * maxYaw(sp, vf, mu * .97) * (vf < 0 ? -1 : 1) * (hand ? 1.75 : 1);
    if (Math.abs(vf) > 3) r += slide * (c.calm ? 4.5 : 2.2);
    if (D) { const goal = push < -.3 ? 0 : -D * (.42 + .3 * push); r = clamp(D * mu * grab * .92 / Math.max(vf, 8) + (beta - goal) * 3.4, -2.6, 2.6); }
    c.yaw = r; c.h += r * dt;
    // engine, brakes, air
    const pm = sp.hp * 640 / sp.mass * (c.fuel > 0 ? 1 : .15) * (c.weakP || 1); let a = 0, braking = false;
    if (I.gas) a += Math.min(mu * .7, pm / Math.max(Math.abs(vf), 6)) * I.gas;
    if (I.brake) { if (vf > .6) { a -= mu * stopping(sp) * I.brake; braking = true; } else if (vf > -9) a -= 4 * I.brake; }
    if (hand && Math.abs(vf) > .5) a -= Math.sign(vf) * mu * (D ? 0 : .35);
    a -= sp.hp * 640 / sp.mass / sp.top ** 3 * vf * Math.abs(vf) * (c.draft ? sp.draft : 1) + Math.sign(vf) * Math.min(.25, Math.abs(vf));
    if (!I.gas && !I.brake) a -= vf * .05;
    if (off) a -= vf * .11 * (.55 / sp.off) ** 2 + Math.sign(vf) * Math.min(1, Math.abs(vf));
    if (!c.air) a -= G * c.slope * ((c.nz) * cs - c.nx * sn > 0 ? 1 : -1);
    cs = Math.cos(c.h); sn = Math.sin(c.h);
    vf = c.vx * cs + c.vz * sn; vl = -c.vx * sn + c.vz * cs;
    const was = vf; vf += a * dt; if (braking && was > 0 && vf < 0) vf = 0;
    const cap = mu * (D ? grab : c.calm ? 1.5 : hand ? .5 : braking ? 1 - .22 * I.brake : 1) * dt;
    vl -= clamp(vl, -cap, cap); c.slip = Math.abs(vl);
    c.vx = vf * cs - vl * sn; c.vz = vf * sn + vl * cs;
    if (D && I.gas) { // the spinning wheels keep most of the speed that sliding would cost
      const now = Math.hypot(c.vx, c.vz), lost = sp0 - now; if (lost > 0 && now > 1) { const k = (now + lost * .75) / now; c.vx *= k; c.vz *= k; }
    }
    c.x += c.vx * dt; c.z += c.vz * dt; c.acc = a; c.beta = beta; scoreDrift(c, dt); c.speed = vf; c.off = off; c.braking = braking;
    if (T.park) T.park.ground(c, dt);
    else if (c.roam) roam(T, c, dt);
    else {
      locate(T, c); const w = c.lat > 0 ? c.wr : c.wl;
      if (Math.abs(c.lat) > w - 1 && !c.air && atGap(T, c)) { c.hit *= .9; if (Math.abs(c.lat) > w + .3) c.roam = { i: c.idx, x: c.x, z: c.z, way: 0, far: 0, off: false }; } else walls(c, T);
      fly(T, c, dt); backwards(T, c, dt);
    }
    const g = Math.abs(vf) / sp.top * 6.2;
    if (sp.ev) { c.gear = vf < -.5 ? 0 : 1; c.rpm = clamp(g / 6.2, .05, 1); }
    else { if (vf < -.5) c.gear = 0; else { if (c.gear < 1) c.gear = 1; if (g > c.gear + .02 && c.gear < 6) c.gear++; else if (g < c.gear - 1.25 && c.gear > 1) c.gear--; }
      const G0 = Math.max(1, c.gear); c.rpm = clamp((g + .6) / (G0 + .6), .18, 1); }
  }
  // points for sliding: faster, wider and longer is better, touching a wall loses the points
  function scoreDrift(c, dt) {
    if (c.hit > 2.5 && c.dp) { c.dp = c.dt = 0; c.dlost = 1; return; }
    if (c.drift && Math.abs(c.beta) > .18 && !c.off) { c.dt = (c.dt || 0) + dt; c.mult = Math.min(5, 1 + Math.floor(c.dt / 1.5)); c.dp = (c.dp || 0) + c.speed * Math.min(.8, Math.abs(c.beta)) * 6 * c.mult * dt; c.pauseD = 0; }
    else if (c.dp) { c.pauseD += dt; if (c.pauseD > .9) { c.score = (c.score || 0) + Math.round(c.dp); c.banked = Math.round(c.dp); c.dp = c.dt = 0; } }
  }
  // remember where a car was hit, so the damage can be drawn. nx, nz: direction from the car to the thing it hit
  function bump(c, nx, nz, v) {
    if (v < 1.2) return; c.imp = c.imp || []; if (c.imp.length > 5) return; const cs = Math.cos(c.h), sn = Math.sin(c.h), x = nx * cs + nz * sn, z = -nx * sn + nz * cs;
    c.imp.push({ dx: x, dz: z, x: 2.1 * clamp(x * 2.2, -1, 1), z: .92 * clamp(z * 2.2, -1, 1), v });
  }
  function walls(c, T) {
    c.hit *= .9;
    let over = c.lat > c.wr - 1 ? c.lat - c.wr + 1 : c.lat < -c.wl + 1 ? c.lat + c.wl - 1 : 0;
    if (T.pit && c.s > PIT.a && c.s < PIT.b) { const d = c.lat - T.hw - PIT.wall; if (Math.abs(d) < 1.2) over = d - (d > 0 ? 1.2 : -1.2); } // the wall between the track and the pit road
    if (!over) return;
    c.x -= c.nx * over; c.z -= c.nz * over; c.lat -= over;
    const vn = c.vx * c.nx + c.vz * c.nz;
    if (vn * over > 0) {
      bump(c, c.nx * Math.sign(over), c.nz * Math.sign(over), Math.max(Math.abs(vn), Math.hypot(c.vx, c.vz) > 8 ? 1.3 : 0)); // rubbing along the wall scratches too
      const k = Math.abs(vn), rub = 1 - Math.min(.35, k * .02);
      c.vx = (c.vx - c.nx * vn * 1.3) * rub; c.vz = (c.vz - c.nz * vn * 1.3) * rub; c.hit = Math.max(c.hit, k);
      // turn the nose a little back along the wall
      const along = Math.atan2(c.vz, c.vx); if (Math.hypot(c.vx, c.vz) > 4 && c.speed > 0) c.h += Math.atan2(Math.sin(along - c.h), Math.cos(along - c.h)) * .3;
    }
  }
  function collide(a, b) {
    if (Math.abs(a.x - b.x) + Math.abs(a.z - b.z) > 9 || a.flight || b.flight || a.ride || b.ride || Math.abs(a.y - b.y) > 1.5) return;
    for (const i of [1.15, -1.15]) for (const j of [1.15, -1.15]) {
      const dx = b.x + Math.cos(b.h) * j - a.x - Math.cos(a.h) * i, dz = b.z + Math.sin(b.h) * j - a.z - Math.sin(a.h) * i, d = Math.hypot(dx, dz);
      if (d > 2 || d < 1e-4) continue;
      const nx = dx / d, nz = dz / d, p = (2 - d) / 2, m = a.spec.mass / (a.spec.mass + b.spec.mass);
      a.x -= nx * p; a.z -= nz * p; b.x += nx * p; b.z += nz * p;
      const v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      if (v > 0) { bump(a, nx, nz, v); bump(b, -nx, -nz, v); a.vx -= nx * v * 1.15 * (1 - m); a.vz -= nz * v * 1.15 * (1 - m); b.vx += nx * v * 1.15 * m; b.vz += nz * v * 1.15 * m; a.hit = Math.max(a.hit, v); b.hit = Math.max(b.hit, v); }
    }
  }

  // ---------- rain, tyres, fuel and pit stops ----------
  const tyreGrip = (c, wet) => (c.kind === 'rain' ? .9 - .06 * wet : 1 - .3 * wet) * (1 - .22 * (1 - c.tyre) ** 1.5);
  const pitS = (T, c) => c.s > T.L / 2 ? c.s - T.L : c.s, inPit = (R, T, c) => { // players only have to touch the white line on the right to get in
    const l = c.lat - T.hw, s = pitS(T, c); if (s < PIT.c || s > PIT.x || s < 0 && (c.ai || c.lap < 0 || R.laps && c.lap >= R.laps - 1)) return false;
    return s < PIT.a ? !c.free && !c.done && l > (c.ai ? 2 : c.pitting ? -2.2 : -.5) : l > (s < PIT.b ? PIT.wall : 1.4);
  };
  const bestTyre = R => R.rain > .4 || R.wet > .5 ? 'rain' : 'dry';
  function weather(R, dt) {
    const w = R.weather; if (!w) return;
    R.rain = clamp(Math.min((R.time - w.from) / 6, (w.to - R.time) / 6), 0, 1);
    R.wet = clamp((R.wet || 0) + (R.rain - (R.wet || 0)) * dt / (R.rain > R.wet ? 9 : 16), 0, 1);
  }
  // what the crew can do: t = new tyres of that kind, f = fill up the fuel
  function pitJobs(R, c) {
    const a = bestTyre(R), b = a === 'dry' ? 'rain' : 'dry', j = R.wear ? [{ t: a, f: true }, { t: b, f: true }, { t: a }, { t: b }, { f: true }, {}].filter(o => !R.T.def.snow || o.t !== b) : [{ t: a }, { t: b }, {}];
    if (c.hurt > 0) { j.splice(c.hurt > 1.5 ? 0 : 1, 0, { ...j[0], r: true }); j.splice(j.length - 1, 0, { r: true }); } // r = repair
    j.forEach(o => { o.time = (o.r ? 1 + Math.min(4, c.hurt) : 0) + (o.t ? 2.5 : 0) + (o.f ? .8 + 3 * (1 - c.fuel) : 0); }); return j;
  }
  function startJob(R, c, job) {
    c.menu = null; c.work = job; c.serv = job.time; if (job.time && R.onPit) R.onPit(c, 'start');
    if (!job.time) { c.serv = 0; c.served = true; if (R.onPit) R.onPit(c, 'done'); }
  }
  // in the pit lane the car drives itself: to its own box, and after the stop back to the track. Steer left for a moment to stay out
  const boxAt = c => PIT.first + (c.slot || 0) * 13;
  function pitDrive(R, c, dt) {
    const T = R.T, I = c.inp, v = Math.max(c.speed, 0), box = boxAt(c), s = pitS(T, c); if (c.slot === undefined || c.free) return;
    c.away = !c.served && I.steer < -.6 && s < PIT.a ? (c.away || 0) + dt : 0; if (c.away > .7) { c.free = true; return; }
    const look = 5 + v * .35, p = T.at(Math.round((c.s + look) / T.ds)), at = s + look, lat = T.hw + (!c.served && at > box - 11 ? PIT.box : c.served ? pitLane(at) : Math.max(-.8, pitLane(at + 8))), dx = p.x + p.nx * lat - c.x, dz = p.z + p.nz * lat - c.z;
    const al = Math.atan2(dz, dx) - c.h, ang = Math.atan2(Math.sin(al), Math.cos(al)); I.steer = v < 2 ? clamp(ang * 2, -1, 1) : clamp(v * 2 * Math.sin(ang) / Math.hypot(dx, dz) / maxYaw(c.spec, v, c.spec.grip * c.tg * G * .97), -1, 1);
    const goal = c.served ? PIT.v : Math.min(Math.sqrt(PIT.v ** 2 + 16 * Math.max(0, PIT.e - s)), Math.max(s > box ? 0 : 1.2, Math.sqrt(8 * Math.max(0, box - s)) - .5));
    if (!c.served && s > 55 && s < PIT.a) { const q = T.hw + PIT.wall + 1.6 - c.lat; if (q > 0) { const m = Math.min(q, 5 * dt); c.x += c.nx * m; c.z += c.nz * m; } } // helps a late car past the end of the wall
    I.gas = v < goal - .3 ? 1 : v < goal + .4 ? .35 : 0; I.brake = v > goal + 1 ? clamp((v - goal) / 3, .2, 1) : 0; I.hand = 0; if (goal === 0) I.gas = 0;
  }
  function upkeep(R, c, dt) { // true while the car stands in the pit
    const T = R.T; c.tg = tyreGrip(c, R.wet || 0) * (T.def.grip || 1) * (T.S[c.idx].ice || 1) * (c.weakG || 1);
    if (R.wear && !c.done) {
      const d = Math.abs(c.speed) * dt / (R.range * T.L * (c.hold || 1)); // c.hold is only set for players
      c.fuel = Math.max(Math.min(c.fuel, .1), c.fuel - d * (.62 + .5 * c.inp.gas));
      c.tyre = Math.max(0, c.tyre - d * (.85 + Math.min(1, c.slip * .2) + (c.kind === 'rain' ? .8 * (1 - (R.wet || 0)) : 0)));
    }
    if (!R.pits && R.weather) c.kind = bestTyre(R); // no pit: everybody gets the right tyres by itself
    if (!R.pits || c.done) return false;
    if (c.menu) { // the player chooses: nav moves in the list, ok starts. Keys still held from braking do not count
      const m = c.menu, I = c.inp, d = I.nav || 0; if (m.held === null && I.nav !== undefined) m.held = d; c.vx = c.vz = c.speed = c.slip = c.acc = c.yaw = 0; c.rpm = .18;
      if (I.nav === undefined) return true; // the keys have not been read yet
      if (d && d !== m.held) m.i = (m.i + d + m.jobs.length) % m.jobs.length; m.held = d;
      if (m.go) startJob(R, c, m.jobs[m.i]); else if (I.ok === 0) m.ready = true; else if (I.ok && m.ready) startJob(R, c, m.jobs[m.i]);
      return true;
    }
    if (c.serv > 0) {
      c.serv -= dt; c.vx = c.vz = c.speed = c.slip = c.acc = c.yaw = 0; c.rpm = .18;
      if (c.serv <= 0) { c.serv = 0; if (c.work.t) { c.tyre = 1; c.kind = c.work.t; } if (c.work.f) c.fuel = 1; if (c.work.r) c.hurt = 0; c.served = true; c.stops = (c.stops || 0) + 1; if (c.ai) c.ai.pit = false; if (R.onPit) R.onPit(c, 'done'); return false; }
      return true;
    }
    c.pitting = inPit(R, T, c); const ps = pitS(T, c);
    if (!c.pitting) { if (ps > PIT.x || ps < PIT.c) { c.served = c.free = false; c.away = 0; } return false; }
    if (!c.ai) pitDrive(R, c, dt);
    const v = Math.hypot(c.vx, c.vz); let k = 1;
    const cap = Math.sqrt(PIT.v ** 2 + 22 * Math.max(0, PIT.e - ps)); if (v > cap) k = Math.max(cap, v - 26 * dt) / v; else if (!c.inp.gas && !c.served && v > .1) k = Math.max(0, v - 5 * dt) / v;
    c.vx *= k; c.vz *= k;
    const want = bestTyre(R);
    if (!c.served && v < 1.5 && (!c.ai || c.hurt > .8 || c.tyre < .97 || c.fuel < .97 || want !== c.kind)) {
      c.drift = 0; c.vx = c.vz = 0; const jobs = pitJobs(R, c);
      if (!c.ai) { c.menu = { jobs, i: 0, held: null, ready: false }; c.inp.nav = c.inp.ok = undefined; return true; }
      const left = R.laps - c.prog / T.L, t = want !== c.kind || c.tyre < .6, f = R.wear && c.fuel * R.range < left + .2; // computer drivers only take what they need
      if (c.hurt > .8) { startJob(R, c, jobs.find(j => j.r && !!j.t === (t || f))); return true; }
      startJob(R, c, jobs.find(j => (j.t || '') === (t || !f ? want : '') && !!j.f === f && !j.r)); return true;
    }
    return false;
  }
  function planPit(R, c) { // should this computer driver stop?
    const a = c.ai, T = R.T; if (!R.pits || c.done || !R.laps) return;
    if (c.s > T.L - 160 && c.lap >= 0 && !a.thought) {
      a.thought = true; const left = R.laps - c.lap - 1; // whole laps still to drive after this one
      a.pit = left > 0 && (c.hurt > 1.5 || R.wear && (c.fuel * R.range < Math.min(left, 1.25) || c.tyre < .2 && left > 0 || c.tyre * R.range < .5) || bestTyre(R) !== c.kind && left > (R.wet > .7 || R.rain < .1 ? 0 : 1));
    } else if (c.s < T.L - 200) a.thought = false;
  }

  function drive(T, c, cars, dt) { // computer driver
    const ai = c.ai, v = Math.max(c.speed, 0), I = c.inp;
    let want = 0, slow = 1e9, calm = 1;
    for (const o of cars) {
      if (o === c || o.ghost || o.serv || o.pitting !== c.pitting || o.out && o.hw < 3) continue;
      let gap = o.s - c.s; if (gap > T.L / 2) gap -= T.L; if (gap < -T.L / 2) gap += T.L;
      if (gap > 0 && gap < 110 && o.still > .8) calm = .8; // yellow flag: slower
      const dv = v - o.speed;
      if (T.def.hws && gap > 0 && gap < 7 + Math.max(0, dv) * 1.3 && T.at(c.idx + Math.round((6 + v) / T.ds)).hw < 3) { slow = Math.min(slow, Math.max(o.speed - (gap < 6 ? 1.5 : 0), 3)); if (c.hw < 3) continue; } // one behind the other in the narrow lane
      if (gap > 0 && gap < 9 + Math.max(0, dv) * 1.6 && Math.abs(o.lat - c.lat) < 2.6) {
        if (!ai.side) ai.side = o.lat > 0 ? -1 : 1;
        want = o.lat + ai.side * 3 - T.S[c.idx].line;
        if (gap < 6 && Math.abs(o.lat - c.lat) < 1.8) slow = Math.max(o.speed - 1, 3);
      } else if (Math.abs(gap) < 5 && Math.abs(o.lat - c.lat) < 3) want += (c.lat > o.lat ? 1 : -1) * 1.4;
    }
    if (!want) ai.side = 0;
    ai.shift += clamp(want - ai.shift, -3 * dt, 3 * dt);
    const look = c.hw < 3 ? Math.min(9, 5 + v * .25) : 7 + v * .38, p = T.at(Math.round((c.s + look) / T.ds)), lim = Math.max(.1, p.hw - 1.2), at = (c.s + look) % T.L;
    const box = PIT.first + (ai.slot || 0) * 13, lane = ai.pit && at > 5 && at < PIT.b || c.pitting && c.served;
    if (ai.pit && c.s > PIT.x && c.s < T.L / 2) ai.pit = false;
    const lat = lane ? T.hw + (at > box - 11 && !c.served ? PIT.box : pitLane(at)) : clamp(p.line + ai.shift + ai.wob, -lim, lim), dx = p.x + p.nx * lat - c.x, dz = p.z + p.nz * lat - c.z;
    const al = Math.atan2(dz, dx) - c.h, ang = Math.atan2(Math.sin(al), Math.cos(al)), yaw = v * 2 * Math.sin(ang) / Math.hypot(dx, dz);
    I.steer = v < 2 ? clamp(ang * 2, -1, 1) : clamp(yaw / maxYaw(c.spec, v, c.spec.grip * c.tg * G * .97), -1, 1);
    let goal = Math.min(slow, ai.plan[(c.idx + Math.round(v * .06 / T.ds) + 1) % T.n] * (ai.pace || 1) * calm * Math.sqrt(c.tg / (T.S[c.idx].ice || 1)));
    if (ai.pit) { // slow down for the pit and stop at the own box
      const far = c.s > T.L / 2 ? T.L - c.s : -c.s, br = 5.5 * c.tg; goal = Math.min(goal, Math.sqrt(PIT.v ** 2 + 2 * br * Math.max(0, far + 42)));
      if (c.s < T.L / 2 && !c.served) goal = Math.min(goal, Math.max(c.s > box ? 0 : 1.2, Math.sqrt(2 * 4 * Math.max(0, box - c.s)) - .5));
    } else if (c.pitting) goal = Math.min(goal, PIT.v);
    I.gas = v < goal - .3 ? 1 : v < goal + .4 ? .35 : 0; I.brake = v > goal + 1 ? clamp((v - goal) / 3, .2, 1) : 0; I.hand = 0;
    ai.stuck = v < 2 && !c.serv ? ai.stuck + dt : 0;
    if (ai.stuck > 3) { ai.stuck = 0; rescue(T, c); }
  }
  function rescue(T, c) { if (T.park) return T.park.rescue(c); const lap = c.lap; place(T, c, c.idx * T.ds, 0); c.lap = lap; locate(T, c); c.vx = Math.cos(c.h) * 5; c.vz = Math.sin(c.h) * 5; }
  const makeAI = (T, c, skill) => { c.ai = { plan: speedPlan(T, c.spec, skill), shift: 0, wob: (Math.random() - .5) * 1.2, stuck: 0, side: 0, pace: 1 }; };

  // a car that stands on the track: the others see a yellow flag
  function flags(R, dt) { for (const c of R.cars) c.still = !c.gone && Math.abs(c.speed) < 5 && !c.pitting && !c.serv && !c.done && R.time > 5 ? (c.still || 0) + dt : 0; }
  // a broken car rolls to the side of the road and stays there
  const wreckSide = (T, c) => T.pit && (c.s > T.L + PIT.c - 30 || c.s < PIT.x + 30) ? -1 : c.lat < 0 ? -1 : 1;
  function wreck(T, c, dt) {
    if (c.roam) sendBack(T, c, c.roam.i, '');
    c.inp.gas = c.inp.brake = 0; c.braking = c.off = false; c.steer *= .98; c.yaw = c.acc = c.slip = 0; c.drift = 0; c.rpm = 0; const v = Math.hypot(c.vx, c.vz), k = v > .3 ? Math.max(0, v - 11 * dt) / v : 0; c.vx *= k; c.vz *= k;
    const to = c.side * (Math.min(c.hw + 2.6, c.side > 0 ? c.wr - 1.3 : c.wl - 1.3)), d = clamp(to - c.lat, -3.2 * dt, 3.2 * dt); c.x += c.vx * dt + c.nx * d; c.z += c.vz * dt + c.nz * d; c.speed = Math.abs(to - c.lat) > .3 ? Math.max(1, v * k) : v * k; locate(T, c); walls(c, T);
  }
  function stepRace(R, dt) {
    const cars = R.cars.some(c => c.gone) ? R.cars.filter(c => !c.gone) : R.cars;
    R.time += dt; weather(R, dt); flags(R, dt); if (R.T.park) R.T.park.tick(R, dt);
    for (const c of R.cars) {
      if (c.ai) { planPit(R, c); drive(R.T, c, cars, dt); }
      c.draft = false;
      for (const o of cars) if (o !== c) { const g = o.prog - c.prog; if (g > 4 && g < 28 && Math.abs(o.lat - c.lat) < 1.8 && c.speed > 25) c.draft = true; }
    }
    for (const c of R.cars) {
      if (c.net) { R.follow(c, dt); continue; } // a friend drives this car on another computer
      if (c.gone) continue; if (c.out) { wreck(R.T, c, dt); continue; }
      const lap = c.lap; if (upkeep(R, c, dt)) continue; stepCar(R.T, c, dt);
      if (c.lap > lap && c.lap > (c.top || 0)) { // crossed the line for a new lap
        c.top = c.lap; const t = R.time - c.lapStart; c.lapStart = R.time;
        c.last = t; if (!c.best || t < c.best) c.best = t;
        if (R.onLap) R.onLap(c, t);
        if (R.laps && c.lap >= R.laps && !c.done) { c.done = R.time; if (R.onFinish) R.onFinish(c); }
      } else if (c.lap > lap && c.top === undefined) { c.top = 0; if (R.flying) c.lapStart = R.time; }
    }
    for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) if (!cars[i].serv && !cars[j].serv && !cars[i].pitting && !cars[j].pitting && !((cars[i].out || cars[j].out) && cars[i].hw < 3)) collide(cars[i], cars[j]);
  }
  const order = R => [...R.cars].sort((a, b) => a.out || b.out ? (a.out && b.out ? b.out - a.out : a.out ? 1 : -1) : a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : b.prog - a.prog);

  const api = { PIT, pitLane, paved, boxAt, bestTyre, CARS, DRIVERS, figures, TRACKS, CAREER, UPGRADES, GEARS, upgradePrice, spec, buildTrack, lapEstimate, speedPlan, newCar, place, locate, fly, FAR, stepCar, stepRace, makeAI, rescue, order, wreckSide, bump, clamp };
  if (typeof module !== 'undefined') module.exports = api; else root.P = api;
})(this);
