// Corsa Octane: how every car looks. Extra details, race paint and wheels. The names on the stickers are made up.
const Looks = (() => {
  const INK = '#121316', WHITE = '#f5f2ea', GREY = '#30343a';
  // lamps and tails: [height, distance from the middle, width, height, round?]; pipes: [height, sides]
  const EXTRA = {
    hatch: { rim: 'five', yTop: 1.1 },
    roadster: { rim: 'seven', bump: 'art', lamps: [[.575, .52, .25, .13, 0, .15]], tails: [[.66, .54, .26, .1, 0]], air: [[.40, 0, .7, .1]], pipes: [.27, [.42]], door: [.5, -.42] },
    muscle: { rim: 'five', rimCol: 'chrome', bump: 'chrome', lamps: [[.68, .7, .17, .17, 1], [.68, .51, .17, .17, 1]], lampKind: 'bowl', tails: [[.76, .5, .62, .12]], air: [[.68, 0, .74, .19]], pipes: [.3, [.5, -.5]], door: [.6, -.5], scoop: false, stripes: false,
      b: [[-2.36,.8,.42,.8],[-2.26,.92,.28,1],[-1.3,.97,.22,1.05],[0,.94,.2,.98],[1.2,.95,.22,.98],[2.15,.92,.26,.92],[2.32,.86,.34,.86],[2.36,.82,.38,.82]], c: [[-1.75,.62,1],[-1.15,.7,1.3],[-.6,.73,1.4],[-.02,.72,1.37],[.62,.68,.98]], roof: [-1.2, .04] },
    coupe: { rim: 'mesh', bump: 'art', lamps: [[.555, .58, .32, .1, 0, .22]], tails: [[.78, .6, .36, .12]], air: [[.36, 0, .8, .12]], pipes: [.27, [.52]], door: [.62, -.42] },
    wedge: { rim: 'turbine', bump: 'art', door: [.65, -.45], bar: true, air: [[.27, 0, 1.3, .08]] },
    gt: { rim: 'race', rimCol: 'dark', caliper: '#e8c21c', bump: 'art', lamps: [[.50, .69, .3, .15, 0, .3]], tails: [[.76, .66, .4, .075]], air: [[.235, 0, 1.15, .15]], pipes: [.3, [.12, -.12]], door: [.5, -.5], stripes: false },
    proto: { rim: 'race', rimCol: 'dark', bump: 'art', lamps: [[.40, .72, .3, .11, 0, .35]], tails: [[.6, .82, .09, .24]] },
    van: { rim: 'steel', bump: 'black', cladding: true, lamps: [[.86, .58, .27, .2]], lampKind: 'bowl', tails: [[.86, .77, .1, .38]], air: [[.7, 0, .7, .2]], door: [1.12, .1],
      b: [[-2.2,.84,.34,1.04],[-2.12,.9,.24,1.12],[0,.92,.22,1.12],[1.3,.91,.22,1.1],[1.9,.87,.26,1],[2.12,.76,.32,.86],[2.17,.7,.36,.8]], c: [[-2.17,.83,1.1],[-2.12,.85,1.6],[-2.04,.86,2.02],[-1.7,.87,2.14],[-.8,.87,2.18],[.35,.85,2.12],[.85,.8,1.86],[1.72,.74,1.06]], roof: [-1.75, .5], panel: [-2.17, .0], eye: [.35, 1.66, -.4] },
    classic: { rim: 'wire', rimCol: 'chrome', bump: 'none', lamps: [], tails: [[.6, .12, .08, .08, 1]], side: true },
    suv: { rim: 'steel', bump: 'black', cladding: true, lamps: [[.82, .62, .2, .2, 1]], lampKind: 'bowl', tails: [[.92, .77, .11, .26]], air: [[.82, 0, .86, .18]], door: [.62, -.35], spare: true, bar4: true },
    rally: { rim: 'race', rimCol: 'gold', bump: 'art', lamps: [[.63, .6, .32, .15, 0, .12]], tails: [[.8, .62, .3, .14]], air: [[.62, 0, .52, .1], [.38, 0, 1.1, .13]], pipes: [.3, [.55]], door: [.6, -.42], stripes: false, scoop2: true, pod: true, flaps: true },
    hyper: { rim: 'race', rimCol: 'dark', caliper: '#ff6a1c', bump: 'art', lamps: [[.465, .62, .36, .07, 0, .25]], tails: [[.7, .6, .44, .045]], air: [[.262, .5, .52, .11, .12]], pipes: [.5, [.0]], roofCol: 'black', bar: false, wing2: true },
    formula: { rim: 'race', rimCol: 'dark', ring: '#e33527', bump: 'none', pods: 'slide', fan: { name: 'PFEIL', main: '#ffd21c', second: '#101317', plain: '#ffffff' } },
    falke: { rim: 'race', rimCol: 'dark', ring: '#ffd21c', bump: 'none', pods: 'high', fin: true, fan: { name: 'FALKE', main: '#f4f1e8', second: '#101317', plain: '#ffffff' } },
    nova: { rim: 'race', rimCol: 'dark', ring: '#ffffff', bump: 'none', pods: 'slide', fin: true, fan: { name: 'NOVA', main: '#ffc414', second: '#d8232a', plain: '#ffc414' } },
    mango: { rim: 'race', rimCol: 'dark', ring: '#e33527', bump: 'none', pods: 'slide', halo: true, cam: '#101317', fan: { name: 'MANGO', main: '#1a1d22', second: '#2fa8e0', plain: '#1a1d22' } },
    sterling: { rim: 'race', rimCol: 'dark', ring: '#ffd21c', bump: 'none', pods: 'slim', fan: { name: 'STERLING', main: '#00b3a4', second: '#101317', plain: '#101317' } },
    verde: { rim: 'race', rimCol: 'dark', ring: '#ffffff', bump: 'none', pods: 'high', cam: '#d9f23a', fan: { name: 'VERDE', main: '#c6e01f', second: '#f4f1e8', plain: '#c6e01f' } },
    amy: { rim: 'race', rimCol: 'dark', ring: '#19e0d0', bump: 'none', pods: 'slide', fan: { name: 'AMY', main: '#19e0d0', second: '#ffffff' } },
    nicolai: { rim: 'race', rimCol: 'dark', ring: '#ffffff', bump: 'none', pods: 'high', fin: true, fan: { name: 'NICOLAI', main: '#14224f', second: '#ffffff' } },
    poster: { rim: 'five', bump: 'art', lamps: [], tails: [[.7, .78, .155, .155, 1], [.7, .59, .155, .155, 1]], air: [[.3, 0, .86, .085], [.3, .68, .2, .08]], door: [.52, -.5], aero: true },
    bull: { rim: 'race', rimCol: 'dark', caliper: '#d8201c', bump: 'art', lamps: [], tails: [], air: [[.285, .5, .58, .12, .08]], door: [.62, -.5], aero: true, roofCol: 'paint' },
    drop: { rim: 'race', rimCol: 'dark', caliper: '#e9c412', bump: 'art', lamps: [[.605, .66, .34, .085, 0, .3]], tails: [], air: [[.25, .4, .58, .1, .05]], pipes: [.62, [0]], roofCol: 'black', wing2: true, door: [.5, -.45] },
    royal: { rim: 'mesh', rimCol: 'dark', caliper: '#1f6fd0', bump: 'art', lamps: [], tails: [], air: [[.3, .6, .5, .13]], roofCol: 'black', door: [.62, -.42], aero: true }
  };
  const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();

  // one metric painter for each part of the picture: X and Y turn metres on the car into pixels
  function painter(g, X, Y, k) {
    const p = { X, Y, k,
      poly(col, pts) { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); g.fill(); },
      rect(col, x, y, w, h) { g.fillStyle = col; g.fillRect(X(x) - w * k / 2, Y(y) - h * k / 2, w * k, h * k); },
      disc(col, x, y, r) { g.fillStyle = col; g.beginPath(); g.arc(X(x), Y(y), r * k, 0, 7); g.fill(); },
      seam(pts, w = .009, col = 'rgba(0,0,0,.55)') { g.strokeStyle = col; g.lineWidth = Math.max(1.4, w * k); g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); g.stroke(); },
      text(t, x, y, h, col, max = 1.4, style = 'italic') { g.font = `${style} 900 ${h * k}px "Arial Black", Bahnschrift, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, X(x), Y(y), max * k); },
      tag(t, x, y, w, h, bg, col) { p.rect(bg, x, y, w, h); p.text(t, x, y - .004, h * .68, col, w * .92, ''); },
      number(n, x, y, r, square) { if (square) { p.rect(WHITE, x, y, r * 2, r * 2); } else { p.disc(INK, x, y, r * 1.07); p.disc(WHITE, x, y, r); } p.text(n, x, y - r * .05, r * 1.25, INK, r * 1.6, ''); },
      grille(x, y, w, h, bars = 5) { p.rect('#0b0c0e', x, y, w, h); for (let i = 1; i < bars; i++) p.rect('#3c4147', x, y - h / 2 + h * i / bars, w * .97, .006); }
    }; return p;
  }
  const SPONSORS = ['ZOOM OIL', 'NITRO+', 'BANANA', 'MOONBOLT', 'V-MAX', 'TURBO TEA'];
  const plate = (p, y) => { p.rect('#e9e7df', 0, y, .4, .095); p.text('KK 2026', 0, y - .004, .066, INK, .36, ''); };
  // c: the paint the player chose, n: number. s, t, f, r: side, top, front and rear
  const PAINT = {
    hatch(c, n) { return { s(p) { p.number(n, .1, .62, .17); }, f(p) { p.grille(0, .56, .5, .08, 3); p.rect('#0b0c0e', 0, .36, .8, .1); }, r(p) { plate(p, .56); } }; },
    roadster(c, n) { return { s(p) { p.number(n, .04, .52, .17); p.rect('#e8912a', 1.55, .58, .1, .035); }, f(p) { p.poly('#0b0c0e', [[-.36, .36], [.36, .36], [.3, .47], [-.3, .47]]); }, r(p) { plate(p, .5); p.text('BREEZE', 0, .68, .05, WHITE, .4); } }; },
    muscle(c, n) { return {
      s(p) { p.poly(INK, [[2.3, .84], [.2, .86], [-.9, .93], [-2.3, .92], [-2.3, .85], [-.9, .86], [.2, .81], [2.3, .8]]); p.text('HAMMER', 1.0, .7, .07, INK, .5); p.number(n, .05, .56, .18); p.rect('#e8912a', 2.05, .62, .1, .05); },
      t(p) { for (const z of [.36, -.36]) p.rect(INK, 1.5, z, 1.9, .28); for (const z of [.36, -.36]) p.rect('#3a3e44', 1.35, z, .34, .12); p.rect(INK, -2, 0, .6, 1); }, f(p) { p.rect('#0b0c0e', 0, .68, 1.62, .24); p.grille(0, .68, .74, .2, 7); p.text('HAMMER', .16, .68, .05, '#d8322a', .3); }, r(p) { p.rect('#0b0c0e', 0, .76, 1.66, .17); plate(p, .5); } }; },
    coupe(c, n) { return { s(p) { p.number(n, .08, .53, .17); p.disc('rgba(0,0,0,.18)', -1.35, .74, .07); p.rect('#e8912a', .98, .62, .07, .04); p.text('TARN', -.95, .4, .07, shade(c, .45), .4); }, f(p) { p.poly('#0b0c0e', [[-.42, .3], [.42, .3], [.36, .43], [-.36, .43]]); for (const z of [.62, -.62]) { p.disc('#0b0c0e', z, .38, .075); p.disc('#e9f2f5', z, .38, .045); } }, r(p) { plate(p, .6); p.rect(INK, 0, .3, 1, .1); p.text('TARN', 0, .75, .055, WHITE, .4); } }; },
    wedge(c, n) { return {
      s(p) { p.poly(INK, [[2.2, .1], [-2.2, .1], [-2.2, .36], [-1.3, .3], [1.3, .28], [2.2, .32]]); p.number(n, .1, .58, .16); p.text('100% ELECTRIC', -.98, .72, .06, '#2ea7c9', .7); p.poly('#2ea7c9', [[1.05, .315], [-1.05, .335], [-1.05, .355], [1.05, .335]]); },
      f(p) { p.rect(INK, 0, .3, 1.5, .12); }, r(p) { p.rect(INK, 0, .4, 1.6, .2); plate(p, .62); p.text('ZIRR', 0, .78, .07, INK, .5); } }; },
    gt(c, n) { return {
      s(p) { p.poly(WHITE, [[1.9, .1], [.7, .1], [-.2, 1.1], [.35, 1.1]]); p.poly(INK, [[.7, .1], [.45, .1], [-.42, 1.1], [-.2, 1.1]]); p.poly(INK, [[-1.2, .1], [-2.3, .1], [-2.3, .5]]); p.number(n, .24, .5, .19, true); p.text('ORKAN', -.95, .66, .19, WHITE, .95); p.tag('NITRO+', 1.42, .34, .34, .08, INK, WHITE); SPONSORS.slice(2, 5).forEach((t, i) => p.text(t, -.5 - i * .34, .24, .055, WHITE, .3)); },
      t(p) { p.poly(WHITE, [[2.3, .16], [2.3, -.16], [-2.3, -.3], [-2.3, .3]]); for (const z of [.45, -.45]) for (let i = 0; i < 4; i++) p.rect('#0b0c0e', 1.45 - i * .1, z, .05, .34); p.number(n, 1.75, 0, .15); }, f(p) { p.poly('#0b0c0e', [[-.62, .16], [.62, .16], [.5, .33], [-.5, .33]]); }, r(p) { p.rect('#0b0c0e', 0, .36, 1.7, .3); p.text('ORKAN GT', 0, .62, .1, WHITE, .8); } }; },
    proto(c, n) { return {
      s(p) { p.poly('#c4202c', [[2.5, .3], [.9, .62], [-2.4, .95], [-2.4, .55], [.6, .3], [2.5, .12]]); p.poly(INK, [[2.5, .0], [2.5, .12], [.6, .3], [-2.4, .55], [-2.4, 0]]); p.number(n, -1.0, .6, .17, true); p.text('NIMBUS', .25, .4, .13, WHITE, .9); p.tag('MOONBOLT', -1.75, .32, .5, .09, WHITE, '#2b4fa3'); },
      t(p) { p.poly('#c4202c', [[2.5, .2], [2.5, -.2], [-2.4, -.45], [-2.4, .45]]); p.number(n, 1.7, 0, .16); }, f(p) { p.rect('#0b0c0e', 0, .12, 1.7, .08); }, r(p) { p.rect('#0b0c0e', 0, .3, 1.8, .34); } }; },
    van(c, n) { return { s(p) { p.rect(GREY, 0, .36, 4.5, .24); p.rect('#4b5057', 0, .47, 4.5, .02); p.seam([[-.1, 1.1], [-.1, .5], [-1.2, .5], [-1.2, 1.1]]); p.rect('#e8912a', 1.62, .8, .07, .05); p.number(n, .62, .74, .15); p.text('FRESH BREAD', -1.1, .78, .14, '#8a4b20', 1.3); },
      f(p) { p.grille(0, .72, .72, .26, 5); p.text('S', 0, .72, .12, '#d9dde0', .3); p.rect('#0b0c0e', 0, .38, 1, .1); plate(p, .5); }, r(p) { p.seam([[0, 1.2], [0, .3]]); plate(p, .62); p.rect(GREY, 0, .36, 1.8, .16); } }; },
    classic(c, n) { return { s(p) { p.number(n, -.3, .54, .2); for (let i = 0; i < 9; i++) p.seam([[1.05 - i * .07, .7], [1.02 - i * .07, .54]], .016, 'rgba(0,0,0,.6)'); }, t(p) { p.rect(WHITE, 1.2, 0, 1.7, .16); p.number(n, 1.1, 0, .17); p.seam([[.45, .3], [1.75, .22]]); p.seam([[.45, -.3], [1.75, -.22]]); }, f(p) { p.disc('#0b0c0e', 0, .46, .17); for (let i = -3; i < 4; i++) p.rect('#8d949a', i * .045, .46, .008, .26); }, r(p) { p.disc(shade(c, .7), 0, .5, .08); } }; },
    suv(c, n) { return {
      s(p) { p.poly(WHITE, [[2.1, .4], [2.1, .95], [.9, 1.16], [.25, 1.16], [-.35, .4]]); p.poly('#c4202c', [[.25, 1.16], [.05, 1.16], [-.55, .4], [-.35, .4]]); p.poly(INK, [[.05, 1.16], [-.1, 1.16], [-.7, .4], [-.55, .4]]); p.number(n, .32, .84, .17, true); p.text('MOSS', -1.4, .9, .17, WHITE, .7); p.text('DESERT RALLY', -1.35, .7, .06, WHITE, .6); p.tag('BANANA', 1.6, .84, .34, .08, '#ffd23c', INK); p.rect(GREY, 0, .45, 4.3, .1); },
      t(p) { p.rect(WHITE, 1.4, 0, 1.5, 1.9); p.text('MOSS', 1.4, 0, .16, '#c4202c', .6); }, f(p) { p.rect('#0b0c0e', 0, .82, 1.6, .24); p.grille(0, .82, .86, .2, 6); }, r(p) { plate(p, .68); } }; },
    rally(c, n) { const Y = '#ffd21c'; return {
      s(p) { p.poly(Y, [[2, .28], [1.1, .34], [-.4, .62], [-2.05, .98], [-2.05, .74], [-.4, .42], [1.1, .22], [2, .2]]); p.poly(Y, [[-.9, .2], [-2.05, .55], [-2.05, .35], [-1.2, .2]]); p.number(n, .14, .64, .18, true); p.text('SKARN', 1.02, .68, .13, WHITE, .55); p.tag('ZOOM OIL', -1.0, .32, .44, .09, WHITE, '#c4202c'); p.text('V-MAX', -.42, .28, .07, WHITE, .3); },
      t(p) { p.poly(Y, [[2, .7], [2, .4], [.8, .12], [.8, .4]]); p.poly(Y, [[2, -.7], [2, -.4], [.8, -.12], [.8, -.4]]); p.number(n, 1.65, 0, .14); }, f(p) { p.grille(0, .64, .56, .11, 4); p.poly('#0b0c0e', [[-.6, .32], [.6, .32], [.5, .46], [-.5, .46]]); }, r(p) { p.text('SKARN', 0, .8, .1, Y, .6); plate(p, .6); p.rect('#0b0c0e', 0, .34, 1.4, .12); } }; },
    hyper(c, n) { return {
      s(p) { p.poly(INK, [[1.05, .1], [.75, .34], [-.35, .5], [-1.15, .82], [-.62, .82], [.1, .66], [.86, .5], [1.05, .3]]); p.poly('#050506', [[-.45, .46], [-.95, .74], [-.7, .74], [-.32, .56]]); p.rect(INK, 0, .19, 4.6, .13); p.number(n, .42, .62, .12); p.text('QUARZ', -1.42, .42, .09, INK, .5); p.poly(INK, [[-1.75, .92], [-2.3, .92], [-2.3, .62], [-2, .7]]); },
      t(p) { p.poly(INK, [[1.35, .5], [1.9, .62], [1.8, .3], [1.3, .24]]); p.poly(INK, [[1.35, -.5], [1.9, -.62], [1.8, -.3], [1.3, -.24]]); p.rect(INK, -1.6, 0, 1.3, .9); for (let i = 0; i < 5; i++) p.rect('#3c4147', -1.2 - i * .16, 0, .04, .7); }, f(p) { p.poly('#0b0c0e', [[-.85, .14], [.85, .14], [.6, .33], [.2, .24], [-.2, .24], [-.6, .33]]); }, r(p) { p.rect('#0b0c0e', 0, .4, 1.8, .36); p.text('QUARZ', 0, .78, .07, INK, .5); } }; },
    poster(c, n) { return {
      s(p) { p.rect(INK, 0, .43, 4.4, .022); p.poly('#0b0c0e', [[-.66, .7], [-.98, .74], [-.95, .56], [-.8, .52]]); p.poly('#0b0c0e', [[-.62, .4], [-.98, .4], [-.92, .24], [-.7, .24]]); p.number(n, .1, .6, .13); p.text('ROSSO 40', -1.62, .8, .06, WHITE, .42); p.rect('#e8912a', 1.72, .42, .09, .04); },
      t(p) { for (const z of [.33, -.33]) p.poly('#0b0c0e', [[1.45, z - .08], [1.45, z + .08], [1.28, z]]); for (let i = 0; i < 6; i++) p.rect('#0b0c0e', -1.35 - i * .09, 0, .035, .8); },
      f(p) { p.rect('#0b0c0e', 0, .3, .9, .1); for (const z of [.68, -.68]) p.rect('#0b0c0e', z, .3, .2, .09); }, r(p) { p.rect('#0b0c0e', 0, .44, 1.7, .16); p.rect(INK, 0, .7, .8, .16); plate(p, .7); } }; },
    bull(c, n) { return {
      s(p) { p.poly('#0b0c0e', [[-.42, .74], [-1.02, .8], [-1.0, .5], [-.86, .4]]); p.poly(shade(c, .55), [[.95, .3], [-.8, .42], [-.95, .34], [.95, .24]]); p.rect(INK, 0, .19, 4.8, .07); p.number(n, .14, .58, .12); p.text('TORO', -2.04, .7, .08, INK, .4); },
      t(p) { p.seam([[2.2, .12], [1.2, .36]], .016); p.seam([[2.2, -.12], [1.2, -.36]], .016); p.poly('#0b0c0e', [[-1.0, .42], [-1.0, -.42], [-2.0, -.3], [-2.0, .3]]); },
      f(p) { for (const s of [1, -1]) p.poly('#0b0c0e', [[s * .2, .2], [s * .85, .17], [s * .8, .33], [s * .5, .3]]); }, r(p) { p.poly('#0b0c0e', [[-.88, .8], [.88, .8], [.7, .3], [-.7, .3]]); plate(p, .52); p.text('TORO V12', 0, .86, .05, INK, .5); } }; },
    drop(c, n) { return {
      s(p) { p.poly('#0b0c0e', [[.55, .56], [-.35, .72], [-1.02, .78], [-.95, .5], [-.4, .34], [.45, .4]]); p.poly(c, [[.4, .5], [-.4, .6], [-.7, .62], [-.4, .52], [.3, .45]]); p.rect(INK, 0, .17, 4.6, .11); p.number(n, .62, .66, .1); p.text('KIWI', -1.66, .5, .1, INK, .4); },
      t(p) { p.poly(INK, [[1.75, .5], [1.2, .62], [1.2, .34]]); p.poly(INK, [[1.75, -.5], [1.2, -.62], [1.2, -.34]]); p.rect('#0b0c0e', -1.55, 0, 1.1, .5); },
      f(p) { p.poly('#0b0c0e', [[-.75, .16], [.75, .16], [.5, .3], [0, .24], [-.5, .3]]); }, r(p) { p.poly('#0b0c0e', [[-.86, .82], [.86, .82], [.74, .24], [-.74, .24]]); plate(p, .42); } }; },
    royal(c, n) { const D = '#15181d'; return { // two colours: the back half is dark, behind the curved line
      s(p) { p.poly(D, [[-.62, 1.1], [-.98, .92], [-1.06, .72], [-.98, .5], [-.7, .32], [-.2, .24], [.95, .2], [.95, .08], [-2.4, .08], [-2.4, 1.1]]); p.poly('#050506', [[-.92, .84], [-1.16, .8], [-1.14, .52], [-.9, .42], [-1.0, .62]]); p.number(n, .2, .6, .13); p.text('16', 1.02 - .3, .34, .08, D, .2); },
      t(p) { p.rect(D, -1.75, 0, 2.1, 2.2); p.seam([[2.2, 0], [1, 0]], .02, shade(c, .5)); for (let i = 0; i < 5; i++) p.rect('#050506', -1.3 - i * .12, 0, .05, .5); },
      f(p) { for (const z of [.6, -.6]) p.grille(z, .3, .5, .13, 4); p.rect(D, 0, .15, 1.9, .06); }, r(p) { p.rect(D, 0, .6, 2.1, 1.1); p.rect('#050506', 0, .52, 1.5, .22); plate(p, .52); p.text('BARON', 0, .645, .06, '#d9dde0', .5); } }; },
    formula(c, n) { return {
      s(p) { p.poly(INK, [[.62, .02], [.2, .3], [-.5, .36], [-1.3, .62], [-2.4, .78], [-2.4, .02]]); p.poly('#ffd21c', [[.66, .02], [.22, .33], [-.5, .39], [-1.3, .65], [-1.3, .62], [-.5, .36], [.2, .3], [.6, .02]]); p.poly('#ffd21c', [[2.5, .05], [2.5, .3], [1.95, .45], [1.75, .05]]); p.text('NITRO+', 1.0, .4, .1, WHITE, .5); p.number(n, -1.12, .8, .085); },
      t(p) { p.poly('#ffd21c', [[2.5, .3], [2.5, -.3], [1.85, 0]]); p.number(n, 1.5, 0, .1); p.rect(INK, -1.75, 0, 1.0, 1.4); p.rect('#ffd21c', .8, 0, .7, .035); }, f(p) { p.rect('#ffd21c', 0, .2, .5, .24); } }; },
    falke(c, n) { return {
      s(p) { p.poly(INK, [[.7, .02], [.5, .17], [-1.2, .2], [-2.4, .42], [-2.4, .02]]); p.poly(WHITE, [[-.72, 1.1], [-.95, 1.1], [-1.95, .5], [-1.7, .5]]); p.poly(WHITE, [[2.5, .02], [2.5, .3], [2.2, .36], [2.08, .02]]); p.text('V-MAX', 1.0, .42, .1, WHITE, .5); p.text(n, -1.0, .8, .17, '#ffd21c', .3); },
      t(p) { p.rect(WHITE, 2.35, 0, .4, .6); p.text(n, 1.5, 0, .16, '#ffd21c', .3); p.poly(INK, [[1.1, .035], [.35, .09], [.35, -.09], [1.1, -.035]]); }, f(p) { p.rect(WHITE, 0, .2, .5, .24); } }; },
    nova(c, n) { return {
      s(p) { p.poly('#d8232a', [[2.5, .02], [2.5, .28], [1.4, .56], [.9, .6], [1.6, .3], [1.75, .02]]); p.poly('#ffc414', [[-.66, 1.1], [-.8, 1.1], [-2.4, .56], [-2.4, .46]]); p.poly('#d8232a', [[-.8, 1.1], [-1.05, 1.1], [-2.4, .68], [-2.4, .56]]); p.text('MOONBOLT', .78, .36, .075, WHITE, .5); p.disc('#ffc414', -1.02, .74, .1); p.text(n, -1.02, .735, .12, '#14204e', .18, ''); },
      t(p) { p.poly('#ffc414', [[2.5, .4], [2.5, -.4], [2.05, 0]]); p.poly('#d8232a', [[2.0, .3], [2.0, -.3], [1.75, 0]]); p.disc('#ffc414', 1.45, 0, .1); p.text(n, 1.45, 0, .12, '#14204e', .18, ''); }, f(p) { p.rect('#ffc414', 0, .2, .5, .24); } }; },
    mango(c, n) { const B = '#1a1d22', A = '#2fa8e0'; return {
      s(p) { p.poly(B, [[.9, .02], [.55, .2], [-.8, .22], [-1.7, .5], [-2.4, .6], [-2.4, .02]]); p.poly(A, [[.95, .02], [.56, .23], [-.8, .25], [-1.7, .53], [-1.7, .5], [-.8, .22], [.55, .2], [.88, .02]]); p.poly(B, [[1.5, .7], [1.1, .7], [1.6, .02], [2.0, .02]]); p.poly(A, [[1.55, .7], [1.5, .7], [2.0, .02], [2.05, .02]]); p.text(n, -1.0, .8, .18, B, .3); },
      t(p) { p.rect(B, 1.65, 0, .4, .6); p.rect(A, 1.88, 0, .05, .6); p.text(n, 1.65, 0, .15, c, .3); p.poly(B, [[-.9, .1], [-.9, -.1], [-2.4, -.3], [-2.4, .3]]); }, f(p) { p.rect(c, 0, .2, .5, .24); } }; },
    sterling(c, n) { const A = '#00b3a4'; return {
      s(p) { p.poly(INK, [[2.5, .02], [2.5, .16], [1.0, .3], [.4, .22], [-1.0, .26], [-2.4, .5], [-2.4, .02]]); p.poly(A, [[2.5, .16], [1.0, .3], [.4, .22], [.4, .25], [1.0, .335], [2.5, .19]]); p.poly(INK, [[-.62, 1.1], [-1.2, 1.1], [-2.4, .72], [-2.4, .5], [-1.6, .56]]); p.poly(A, [[-.62, 1.1], [-.66, 1.1], [-1.66, .56], [-1.6, .56]]); p.text(n, -.98, .7, .16, A, .3); p.text('LAPTIME', .85, .46, .08, INK, .5); },
      t(p) { for (const z of [.055, -.055]) p.rect(A, 1.6, z, 1.7, .016); p.text(n, 1.5, 0, .1, INK, .2); p.rect(INK, -1.8, 0, 1.1, 1.4); }, f(p) { p.rect(INK, 0, .2, .5, .24); } }; },
    verde(c, n) { const L = '#c6e01f'; return {
      s(p) { p.poly(L, [[.7, .02], [.45, .17], [-1.1, .18], [-2.4, .34], [-2.4, .3], [-1.1, .145], [.4, .135], [.6, .02]]); p.poly(L, [[-.7, 1.1], [-.8, 1.1], [-1.55, .55], [-1.45, .55]]); p.poly(L, [[2.5, .05], [2.5, .28], [2.3, .33], [2.2, .05]]); p.text('BANANA', 1.0, .42, .09, WHITE, .5); p.text(n, -.98, .76, .16, WHITE, .3); },
      t(p) { p.rect(L, 2.38, 0, .28, .6); p.text(n, 1.5, 0, .15, WHITE, .3); for (const z of [.1, -.1]) p.rect(L, .85, z, .8, .02); }, f(p) { p.rect(L, 0, .2, .5, .24); } }; },
    amy(c, n) { const T = EXTRA.amy.fan.main; return {
      s(p) { p.poly(T, [[2.4, .05], [2.4, .34], [1.75, .5], [1.35, .05]]); p.poly(WHITE, [[1.75, .5], [1.35, .05], [1.25, .05], [1.65, .52]]); p.poly(T, [[-1.0, .9], [-1.5, .9], [-2.4, .3], [-2.4, .05], [-1.9, .05]]); p.poly(WHITE, [[-.9, .9], [-1.0, .9], [-1.9, .05], [-1.8, .05]]); p.text('MOONBOLT', .78, .3, .09, WHITE, .5); },
      t(p) { p.poly(T, [[2.4, .5], [2.4, -.5], [1.75, 0]]); p.number(n, 1.4, 0, .13); p.rect(WHITE, .8, 0, .7, .05); p.poly(T, [[-.9, .3], [-.9, -.3], [-2.4, -.5], [-2.4, .5]]); }, f(p) { p.rect(T, 0, .3, .6, .6); } }; },
    nicolai(c, n) { const D = EXTRA.nicolai.fan.main; return {
      s(p) { p.poly(D, [[2.4, .05], [2.4, .22], [.6, .34], [-.4, .7], [-2.4, .9], [-2.4, .05]]); p.poly(WHITE, [[2.4, .22], [.6, .34], [-.4, .7], [-.4, .75], [.6, .39], [2.4, .27]]); p.text('V-MAX', .85, .2, .09, WHITE, .4); },
      t(p) { for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) p.rect((i + j) % 2 ? D : WHITE, 2.3 - i * .1, (j - 3.5) * .1, .1, .1); p.number(n, 1.55, 0, .13); p.rect(D, .9, 0, .8, .14); p.rect(D, -1.5, 0, 1.7, 1.2); }, f(p) { p.rect(D, 0, .3, .6, .6); } }; }
  };
  // stickers with the name of the friend. side: next to the driver, end: side of the rear wing, back: rear of the wing
  const signs = {};
  function sign(shape, kind) {
    const key = shape + kind; if (signs[key]) return signs[key]; const F = EXTRA[shape].fan, [W, H] = { side: [1024, 256], end: [336, 208], back: [1024, 128] }[kind], c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const word = (t, x, y, h, max, line) => { g.font = `italic 900 ${h}px "Arial Black", Bahnschrift, Arial`; if (line) { g.strokeStyle = INK; g.lineWidth = h * .14; g.strokeText(t, x, y, max); } g.fillStyle = WHITE; g.fillText(t, x, y, max); };
    if (F.plain) { if (kind === 'end') { g.fillStyle = F.second; g.fillRect(0, 0, W, H); } g.font = `italic 900 ${kind === 'side' ? 190 : kind === 'end' ? 84 : 112}px "Arial Black", Bahnschrift, Arial`; g.fillStyle = kind === 'side' ? F.plain : shape === 'sterling' ? (kind === 'end' ? '#ffffff' : '#101317') : F.plain === F.second ? '#ffffff' : F.plain; g.fillText(F.name, W / 2, H / 2 + 6, W - 50); }
    else if (kind === 'side') { if (shape === 'amy') { g.fillStyle = F.main; for (const [a, b] of [[70, 130], [760, 50], [840, 24]]) { g.beginPath(); g.moveTo(a + 60, 20); g.lineTo(a + 60 + b, 20); g.lineTo(a + b, 236); g.lineTo(a, 236); g.fill(); } } else for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) { g.fillStyle = F.main; g.globalAlpha = 1 - i * .16; g.fillRect(30 + i * 36, 20 + j * 36, 36, 36); g.fillRect(958 - i * 36, 20 + j * 36, 36, 36); g.globalAlpha = 1; } word(F.name, 512, 134, shape === 'amy' ? 220 : 170, 860, true); }
    else if (kind === 'end') { g.fillStyle = F.main; g.fillRect(0, 0, W, H); word(F.name, W / 2, H / 2, 96, W - 40, true); }
    else word(F.name, W / 2, H / 2 + 4, 116, W - 120, true);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return signs[key] = t;
  }
  const store = new Map();
  function art(shape, S, color, n) {
    const key = shape + color + n; if (store.has(key)) { const a = store.get(key); store.delete(key); store.set(key, a); return a; }
    const T = matchMedia('(pointer: coarse)').matches ? 1024 : 2048, x0 = S.b[0][0], x1 = S.b[S.b.length - 1][0], L = Math.max(-x0, x1) + .05, PX = T / 2 / L, top = S.hi || Math.max(...S.b.map(q => q[3])) + .06, Q = T / 4, c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d'), D = PAINT[shape](color, n), Y = y => (top - y) * PX;
    g.fillStyle = color; g.fillRect(0, 0, T, T);
    const part = (x, y, w, h, X, Yy, k, draw) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(painter(g, X, Yy, k)); g.restore(); };
    for (const s of [0, 1]) part(0, s * Q, T, Q, s ? x => (x + L) * PX : x => (L - x) * PX, Y, PX, p => {
      if (S.door) { const [a, b] = S.door, y = lerp(S.b, (a + b) / 2); p.lines = () => { p.seam([[a, y - .02], [a - .02, .32], [b + .06, .3], [b - .04, .55], [b - .06, y - .02]]); p.rect('rgba(0,0,0,.35)', b + .13, y - .115, .15, .032); p.rect('#cfd3d6', b + .13, y - .11, .13, .018); }; }
      D.s(p); if (p.lines) p.lines(); if (S.lampLine !== false && !S.mono) p.seam([[x1 - .42, .9], [x1 - .36, .3]]);
    });
    part(0, 2 * Q, T / 2, Q, z => (z + L / 2) * PX, Y, PX, p => { if (!S.mono && !S.open) p.seam([[-.6, .95], [-.56, .5], [.56, .5], [.6, .95]]); D.r && D.r(p); });
    part(T / 2, 2 * Q, T / 2, Q, z => (L / 2 - z) * PX, Y, PX, p => D.f && D.f(p));
    part(0, 3 * Q, T, Q, x => (L - x) * PX / 2, z => (L / 2 - z) * PX / 2, PX / 2, p => { D.t && D.t(p); if (!S.mono) p.seam([[(S.c ? S.c[S.c.length - 1][0] : .5) + .02, S.w * .74], [x1 - .3, S.w * .68], [x1 - .22, 0], [x1 - .3, -S.w * .68], [(S.c ? S.c[S.c.length - 1][0] : .5) + .02, -S.w * .74]], .014); });
    const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; const a = { tex, L, top }; store.set(key, a);
    if (store.size > 10) { const [k, old] = store.entries().next().value; store.delete(k); old.tex.dispose(); } return a;
  }
  const lerp = (st, x) => { let i = 0; while (i < st.length - 2 && st[i + 1][0] < x) i++; const a = st[i], b = st[i + 1]; return a[3] + (b[3] - a[3]) * (x - a[0]) / (b[0] - a[0]); };
  return { EXTRA, art, sign };
})();
