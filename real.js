// Corsa Octane: the realistic look. Every landscape has its own sky, sun and ground. Photos of sky, road, grass, rock and trees, long shadows and a camera with bloom
const Real = (() => {
  const tex = {}, SUN = new THREE.Vector3(.62, .3, .5).normalize();
  // u: where the sun is in the sky photo, sun: where it stands in the game (same height as in the photo), dust: at the edges of the road
  const sunAt = (h, x, z) => { const l = Math.hypot(x, z), a = h * Math.PI / 180; return [x / l * Math.cos(a), Math.sin(a), z / l * Math.cos(a)]; };
  const LOOKS = {
    alps: { sky: 'sky', u: .6372, sun: SUN.toArray(), land: '#4c5a36', dust: [.13, .115, .085], need: ['grass', 'grass_n', 'rock', 'fir', 'fir_a', 'tuft', 'tuft_a'], tint: [2.1, 2.05, 1.95], light: ['#ffd2a0', 2.7], haze: '#93a7bd' },
    desert: { sky: 'sky_dry', u: .5997, sun: sunAt(18.5, -.75, .62), land: '#8a5a3c', dust: [.30, .145, .08], need: ['red', 'red_n', 'stony', 'sandrock', 'concrete', 'dry', 'dry_a', 'tuft', 'tuft_a'], gain: .8, tint: [1.75, 1.6, 1.45], light: ['#ffc896', 2.9], haze: '#a3948c' },
    coast: { sky: 'sky_sea', u: .595, sun: sunAt(47.9, .45, .8), land: '#5f7480', dust: [.24, .19, .125], need: ['grass', 'grass_n', 'sand', 'sandrock', 'concrete', 'med', 'med_a', 'tuft', 'tuft_a'], gain: .5, tint: [.72, .7, .66], light: ['#ffe6c6', 2.35], haze: '#7f9ab4' },
    city: { sky: 'sky_sea', u: .595, sun: sunAt(47.9, -.5, .7), land: '#4a4f55', dust: [.12, .115, .11], need: ['concrete', 'concrete_n', 'sand', 'sandrock', 'med', 'med_a'], gain: .5, tint: [.72, .7, .66], light: ['#ffe6c6', 2.2], haze: '#8394a4' }
  };
  let now = 'alps'; const snow = { value: 0 }, lamps = { on: { value: 0 }, set: { value: new THREE.Vector4(56, 100, 100, 6.5) } };
  function use(theme) { now = theme; SUN.fromArray(LOOKS[theme].sun); }
  const Q = { high: { name: 'High', post: 4, far: 2048, near: 2048, tufts: 1, blur: 1 }, medium: { name: 'Medium', post: 2, far: 1024, near: 1024, tufts: .5, blur: 0 }, low: { name: 'Low', post: 0, far: 0, near: 1024, tufts: 0, blur: 0 } };
  const got = {}, L = new THREE.TextureLoader(), get = (n, srgb, rep = 1) => got[n] = got[n] || L.loadAsync('assets/' + n + '.jpg').then(t => { if (srgb) t.encoding = THREE.sRGBEncoding; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; tex[n] = t; });
  const PLANT = /^(fir|tuft|dry|med|leaf)/, has = {};
  function need(theme) { const k = LOOKS[theme]; return Promise.all([get(k.sky, 0).then(() => { const t = tex[k.sky]; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.wrapT = THREE.ClampToEdgeWrapping; }), ...['road', 'road_n', 'road_r', ...k.need].map(n => get(n, !/_[nra]$/.test(n), !PLANT.test(n)))]).then(() => { has[theme] = true; }, () => { has[theme] = false; }); }

  const leaf = () => Promise.all([get('leaf', true, false), get('leaf_a', false, false), get('concrete', true)]);

  // ---- sky photo. The picture keeps bright values as v / (1 + v), square root ----
  function sky(theme = now) {
    const K = LOOKS[theme];
    const m = new THREE.Mesh(new THREE.SphereGeometry(2500, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, uniforms: { map: { value: tex[K.sky] }, uA: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1).multiplyScalar(K.gain || 1) }, uOff: { value: K.u - Math.atan2(K.sun[2], K.sun[0]) / 6.28318 }, uLand: { value: new THREE.Color(K.land) } },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D map; uniform float uA, uOff; uniform vec3 uTint, uLand; varying vec3 vD; void main(){ vec3 d = normalize(vD); float el = asin(clamp(d.y, -1., 1.)) / 3.14159265;
        vec2 u = vec2(atan(d.z, d.x) / 6.2831853 + uOff, 1. - (.5 - max(el, .002)) * 2048. / 1152.); vec3 s = texture2D(map, u).rgb; s *= s; vec3 c = s / max(vec3(.045), 1. - s) * uTint * 2.5; c = mix(c, vec3(dot(c, vec3(.3, .55, .15))), .12);
        gl_FragColor = vec4(mix(c, uLand * .22, smoothstep(0., -.02, d.y)), uA);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` })); m.renderOrder = -1.5; m.frustumCulled = false; return m;
  }

  // ---- ground: photos laid over the world twice in different sizes, so you never see the same tile again ----
  const HEAD = `varying vec3 vWp; uniform sampler2D tD, tN, tR, tE, tC; uniform vec3 uDust; uniform float uLamp, uSnow; uniform vec4 uSet; \n` + Models.NOISE + `
    vec3 two(sampler2D t, vec2 p, float a, float b, float k){ return mix(texture2D(t, p * a).rgb, texture2D(t, mat2(.8, .6, -.6, .8) * p * b + .37).rgb, k); }
    vec3 gBump = vec3(0., 0., 1.); float gRough = 1., gHt = 0.; vec2 gGlow = vec2(0.);
    // street lamps: how much of their light falls here. uSet: gap, last lamp, length of the track, half width
    float lampAt(float m, float lat){ float k = floor(m / uSet.x), s = 0.; for (int i = 0; i < 2; i++) { float q = k + float(i), p = q * uSet.x; if (p > uSet.y + .5) { p = uSet.z; q = 0.; } float sd = mod(q, 2.) < .5 ? -1. : 1., d = m - p, l = lat - sd * (uSet.w - .5); s += pow(1. / (1. + (d * d + l * l) / 60.), 1.6); } return s; }
    vec3 strata(vec3 w, float rl){ float y = w.y + (gF(w.xz * .012) - .5) * 12., a = gN(vec2(y * .16, 1.5)), b = gN(vec2(y * .62, 7.)); vec3 c = mix(vec3(.30, .105, .05), vec3(.42, .205, .105), a); c = mix(c, vec3(.52, .35, .22), smoothstep(.7, .86, b) * .55); c *= mix(.7, 1.1, b) * (.78 + .4 * gN(vec2((w.x + w.z) * .21, w.y * .025))); return c * (.4 + .62 * rl); }
    vec3 tri(sampler2D t, vec3 w, vec3 k, float s){ return texture2D(t, w.zy * s).rgb * k.x + texture2D(t, w.xz * s).rgb * k.y + texture2D(t, w.xy * s).rgb * k.z; }\n`;
  const ROAD = `
    vec2 kP = vWp.xz; float gD = length(vViewPosition), gK = exp(-gD * .035), gM = smoothstep(.3, .7, gN(kP * .21)), gA = gF(kP * .05);
    vec3 kT = two(tD, kP, .43, .17, gM) / vec3(.0160, .0130, .0116); kT = mix(vec3(1.), pow(kT, vec3(.75)), .35 + .65 * gK);
    vec3 kN = two(tN, kP, .43, .17, gM) * 2. - 1.; gBump = normalize(vec3(kN.xy * 1.15 * exp(-gD * .05), 1.));
    float kX = vUv.x, kV = vUv.y * 14.;
    vec3 kC = mix(vec3(.078, .078, .080), vec3(.115, .110, .103), gA) * kT; gRough = .93 - .1 * gA;
    float cell = floor(kV / 23.), h1 = gH(vec2(cell, 3.)), h2 = gH(vec2(cell, 9.)); // new asphalt in some places
    if (h1 < .3) { float a = .06 + h2 * .5, b = a + .16 + h1 * .9, y = fract(kV / 23.), e = min(min(kX - a, b - kX) * 13., min(y - .12, .5 + h2 * .4 - y) * 23.); float in1 = smoothstep(0., .04, e); kC = mix(kC, kC * .66, in1); gRough = mix(gRough, .8, in1); kC *= 1. - .6 * (1. - smoothstep(.02, .07, abs(e))) * gK; }
    vec2 cP = kP * .3 + 20.; float crack = abs(gNx(cP) * .5 + gNx(cP * 2.1 + 7.) * .27 + gNx(cP * 4.3 + 3.) * .15 + gNx(cP * 8.7) * .08 - .5), far = exp(-gD * .02); kC *= 1. - .4 * (1. - smoothstep(.0004, .0022, crack)) * smoothstep(.62, .7, gN(kP * .045 + 4.)) * far; // cracks filled with tar
    float line = .5 + .16 * sin(kV * .013), rub = exp(-pow((kX - line + .075) * 15., 2.)) + exp(-pow((kX - line - .075) * 15., 2.)), str = gN(vec2(kX * 70., kV * .035)) * .6 + gN(vec2(kX * 170., kV * .09)) * .4; // rubber on the racing line
    rub = clamp(rub * (.55 + .7 * gN(vec2(kV * .02, 2.))) + .25 * exp(-pow((kX - .5) * 3.2, 2.)), 0., 1.) * (.45 + .75 * str); kC *= 1. - .55 * rub; gRough -= .2 * rub;
    kC = mix(kC, uDust, smoothstep(DUST, .0, min(kX, 1. - kX)) * .5 * gN(kP * 1.3)); // dust at the edges
    #ifdef DESERT
    kC = mix(kC, uDust * .8, .34 * smoothstep(.4, .75, gF(kP * .09 + 2.))); // sand blown over the road
    #endif
    #ifndef BARE
    float ln = min(kX, 1. - kX), paint = smoothstep(.009, .012, ln) * (1. - smoothstep(.031, .034, ln)) * smoothstep(.16, .34, gF(kP * 2.2) + .12 * kT.r - .04); kC = mix(kC, vec3(.62, .6, .55) * (.75 + .3 * gA), paint * .92); gRough = mix(gRough, .62, paint);
    #endif
    if (uSnow > .5) { float p = smoothstep(.12, .62, gF(kP * .16 + 5.) + .28 * gN(vec2(kX * 34., kV * .05)) - .45 * rub - .12); kC = mix(kC * .8, vec3(.56, .61, .69) * (.86 + .22 * gA), p * .85); gRough = mix(gRough, .8, p); }
    gGlow.x = lampAt(kV, (kX - .5) * 2. * uSet.w); diffuseColor.rgb = kC * diffuse;\n`;
  const GRASS = `
    vec2 kP = vWp.xz; float gD = length(vViewPosition), gK = exp(-gD * .02), gM = smoothstep(.3, .7, gN(kP * .17)), gA = gF(kP * .045);
    vec3 kT = two(tD, kP, .37, .11, gM); float kL = dot(kT, vec3(.3, .55, .15)) / .24; vec3 kN = two(tN, kP, .37, .11, gM) * 2. - 1.; float kerb = 0.;
    #ifdef KERB
    kerb = step(.34, max(vColor.r, vColor.b));
    #endif
    vec3 kC = vColor * mix(1., pow(kL, 1.15), .4 + .6 * gK) * (.72 + .56 * gA); kC = mix(kC, kT * vec3(.42, .62, .3), .3 * gK); kC = mix(kC, kC * vec3(1.3, 1.08, .72), smoothstep(.45, .8, gN(kP * .028 + 9.)) * .55); gBump = normalize(vec3(kN.xy * 1.5 * exp(-gD * .03), 1.));
    if (kerb > .5) { float st = step(.5, fract(vUv.y * 14. / 2.4)), w = gF(kP * 1.4); kC = mix(vec3(.42, .045, .03), vec3(.6, .57, .52), st) * (.5 + .7 * w); kC = mix(kC, vec3(.03), smoothstep(.5, .78, gN(vec2(vUv.x * 9., vUv.y * 3.)) * .7 + w * .45) * .75); gBump = normalize(vec3(0., sin(vUv.y * 14. * 6.2832 / .6) * .16 * exp(-gD * .05), 1.)); gRough = .75; }
    if (uSnow > .5) { vec3 sn = vec3(.66, .71, .79) * (.86 + .2 * gA + .1 * (gN(kP * .6) - .5)); kC = mix(kC, sn, kerb > .5 ? .55 * smoothstep(.35, .7, gF(kP * .5)) : .95); gBump = normalize(gBump + vec3(0., 0., 1.6)); }
    #ifdef HILLS
    float kH = vWp.y, up = normalize(cross(dFdy(vWp), dFdx(vWp))).y; up = abs(up); vec3 kW = pow(abs(normalize(cross(dFdy(vWp), dFdx(vWp)))), vec3(3.)); kW /= kW.x + kW.y + kW.z;
    vec3 rk = texture2D(tR, vWp.zy * .021).rgb * kW.x + texture2D(tR, vWp.xz * .021).rgb * kW.y + texture2D(tR, vWp.xy * .021).rgb * kW.z; float rl = dot(rk, vec3(.3, .5, .2)) / .12; vec3 rk2 = texture2D(tR, vWp.xy * vec2(.0052, .0031) + vWp.z * .0021).rgb; rl *= .45 + .55 * dot(rk2, vec3(.3, .5, .2)) / .12;
    float n1 = gF(kP * .012), n2 = gF(kP * .05 + 3.); kC = mix(kC, vec3(.030, .046, .022) * (.6 + .9 * n2) * (.7 + .5 * gN(kP * .3)), smoothstep(.42, .58, n1 + .1 * n2) * smoothstep(14., 30., kH) * (1. - smoothstep(75., 110., kH + n2 * 30.)) * .92); // forest far away
    float rocky = smoothstep(52., 96., kH + (n2 - .5) * 70. + (.8 - up) * 90.); kC = mix(kC, vec3(.2, .185, .17) * mix(.55, 1.25, clamp(rl * .6, 0., 1.4)), rocky);
    float snow = smoothstep(105., 150., kH + (n1 - .5) * 90. + (n2 - .5) * 50.) * smoothstep(.42, .7, up + (rl - 1.) * .12); kC = mix(kC, vec3(.8, .84, .9), snow); gBump = mix(gBump, vec3(0., 0., 1.), max(rocky, snow));
    #else
    gGlow.x = lampAt(vUv.y * 14., 0.) * .8;
    #endif
    diffuseColor.rgb = kC * diffuse;\n`;
  // desert, coast and city: the photo gives the colour. Grey vertex colours are concrete
  const LAND = `
    vec2 kP = vWp.xz; float gD = length(vViewPosition), gK = exp(-gD * .02), gM = smoothstep(.3, .7, gN(kP * .17)), gA = gF(kP * .045), kerb = 0.;
    float kMx = max(vColor.r, max(vColor.g, vColor.b)), grey = 1. - smoothstep(.012, .04, kMx - min(vColor.r, min(vColor.g, vColor.b)));
    #ifdef KERB
    kerb = step(.34, kMx);
    #endif
    vec3 kN = two(tN, kP, .37, .11, gM) * 2. - 1.; gBump = normalize(vec3(kN.xy * 1.5 * exp(-gD * .03), 1.)); vec3 kC;
    #ifdef DESERT
    { float p = smoothstep(.4, .62, gF(kP * .055 + 3.)), q = smoothstep(.52, .8, gN(kP * .021 + 5.)); kC = two(tD, kP, .33, .09, gM) * vec3(1.62, 1.55, 1.5); vec3 e = two(tE, kP, .27, .08, gM) * vec3(2.35, 2.6, 2.9); kC = mix(kC, e, p * .85); kC = mix(kC, kC * vec3(1.15, 1.32, 1.5), q * .6) * (.74 + .5 * gA); }
    #endif
    #ifdef COAST
    { vec3 t = two(tD, kP, .37, .11, gM); float l = dot(t, vec3(.3, .55, .15)) / .24; vec3 e = two(tE, kP, .23, .07, gM) * 1.55; kC = vColor * mix(1., pow(l, 1.15), .4 + .6 * gK) * (.72 + .56 * gA); kC = mix(kC, t * vec3(.5, .62, .3), .3 * gK); kC = mix(kC, kC * vec3(1.55, 1.18, .8), smoothstep(.4, .8, gN(kP * .028 + 9.)) * .7);
      kC = mix(kC, e, smoothstep(.6, .74, gF(kP * .13 + 4.)) * .75);
    #ifdef HILLS
      float y = vWp.y + (gN(kP * .06) - .5) * 1.8, wet = smoothstep(-3.6, -4.5, vWp.y + gN(kP * .1) * .5); kC = mix(kC, e * mix(1.15, .5, wet), smoothstep(-.4, -1.6, y)); gRough = 1. - .5 * wet;
      float n1 = gF(kP * .02), n2 = gN(kP * .11); kC = mix(kC, vec3(.040, .055, .024) * (.6 + .9 * n2), smoothstep(.40, .52, n1 * .7 + n2 * .3) * smoothstep(3., 16., vWp.y) * .92); // bushes on the hills
    #endif
    }
    #endif
    #ifdef CITY
    grey = 1.;
    #endif
    if (grey > .0) { vec3 c = two(tC, kP, .29, .09, gM) * 1.5 * (.65 + .7 * gA); vec2 j = abs(fract(kP / 4.) - .5), w = fwidth(kP / 4.) + .004; c *= 1. - .45 * gK * max(smoothstep(.5 - w.x, .5, j.x), smoothstep(.5 - w.y, .5, j.y)); c *= 1. - .22 * smoothstep(.5, .8, gF(kP * .2 + 8.)); kC = mix(kC, c, grey); gBump = mix(gBump, vec3(0., 0., 1.), grey * .7); }
    if (kerb > .5) { float st = step(.5, fract(vUv.y * 14. / 2.4)), w = gF(kP * 1.4); kC = mix(vec3(.42, .045, .03), vec3(.6, .57, .52), st) * (.5 + .7 * w); kC = mix(kC, vec3(.03), smoothstep(.5, .78, gN(vec2(vUv.x * 9., vUv.y * 3.)) * .7 + w * .45) * .75); gBump = normalize(vec3(0., sin(vUv.y * 14. * 6.2832 / .6) * .16 * exp(-gD * .05), 1.)); gRough = .75; }
    #if defined(HILLS) || defined(ROCKY)
    { vec3 fn = normalize(cross(dFdy(vWp), dFdx(vWp))); float up = abs(fn.y); vec3 k = pow(abs(fn), vec3(3.)); k /= k.x + k.y + k.z; float r = dot(tri(tR, vWp, k, .045), vec3(.3, .5, .2)) / .16, r2 = dot(tri(tR, vWp, k, .0091), vec3(.3, .5, .2)) / .16; r = mix(r, 1., .5 * smoothstep(150., 500., gD)) * (.4 + .6 * r2);
      #ifdef ROCKY
      float a = 1.;
      #else
      #ifdef COAST
      float a = smoothstep(.84, .66, up + (r - 1.) * .2) * .8;
      #else
      float a = smoothstep(.93, .78, up + (r - 1.) * .06);
      #endif
      #endif
      #ifdef DESERT
      vec3 c = strata(vWp, r); c = mix(c, vec3(.36, .165, .085) * (.5 + .5 * r), smoothstep(.72, .9, up) * .75);
      #else
      vec3 c = mix(vec3(.185, .155, .115), vec3(.25, .215, .17), gF(vWp.xz * .03 + vWp.y * .04)) * (.35 + .7 * r);
      #endif
      kC = mix(kC, c, a); gBump = mix(gBump, vec3(0., 0., 1.), a); 
      #ifdef COAST
      gHt = r * a * .2 * exp(-gD * .02);
      #else
      gHt = r * a * .2 * exp(-gD * .004);
      #endif
      }
    #endif
    #ifndef HILLS
    #ifndef ROCKY
    gGlow.x = lampAt(vUv.y * 14., 0.) * .8;
    #endif
    #endif
    diffuseColor.rgb = kC * diffuse;\n`;
  function ground(m, kind, opt = {}) { // kind: road, grass, kerb, hills
    const id = now, K = LOOKS[id], T = { alps: ['grass', 'grass_n', 'rock', 'rock', 'rock'], desert: ['red', 'red_n', 'sandrock', 'stony', 'concrete'], coast: ['grass', 'grass_n', 'sandrock', 'sand', 'concrete'], city: ['concrete', 'concrete_n', 'sandrock', 'sand', 'concrete'] }[id];
    m.userData.real = true; m.vertexColors = kind !== 'road' && kind !== 'rock' && kind !== 'photo'; if (opt.bare) (m.defines = m.defines || {}).BARE = ''; if (opt.key === 'l') (m.defines = m.defines || {}).EDGE = ''; m.defines = { ...(m.defines || {}), USE_UV: '' }; if (kind === 'kerb') m.defines.KERB = ''; if (kind === 'hills') m.defines.HILLS = ''; if (kind === 'rock') m.defines.ROCKY = ''; m.defines[id.toUpperCase()] = ''; m.defines.DUST = id === 'desert' ? '.16' : '.06';
    m.onBeforeCompile = s => {
      const r = kind === 'road'; const u = s.uniforms; u.tNoise = Models.noise; u.tD = { value: r ? tex.road : tex[T[0]] }; u.tN = { value: r ? tex.road_n : tex[T[1]] }; u.tR = { value: r ? tex.road_r : tex[T[2]] }; u.tE = { value: tex[T[3]] }; u.tC = { value: tex[T[4]] }; u.uDust = { value: new THREE.Color(...K.dust) }; u.uLamp = lamps.on; u.uSnow = snow; u.uSet = lamps.set; if (opt.set) opt.set(u);
      s.vertexShader = 'varying vec3 vWp;\n#ifdef EDGE\nattribute float edge; varying float vEdge;\n#endif\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef EDGE\n vEdge = edge;\n#endif\n { vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n q = instanceMatrix * q;\n#endif\n vWp = (modelMatrix * q).xyz; }');
      s.fragmentShader = '#ifdef EDGE\nvarying float vEdge;\n#endif\n' + (opt.head || '') + HEAD + s.fragmentShader.replace('#include <color_fragment>', (opt.code ? opt.code : r ? ROAD : id === 'alps' && kind !== 'rock' ? GRASS : kind === 'rock' ? LAND.replace(/vColor/g, 'vec3(.3, .15, .08)') : LAND)).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .86, .68) * gGlow.x * uLamp;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * gRough;').replace('#include <normal_fragment_maps>', `
        { vec3 wn = normalize((vec4(normal, 0.) * viewMatrix).xyz), t = normalize(cross(vec3(0., 0., 1.), wn)), b = cross(wn, t); normal = normalize((viewMatrix * vec4(t * gBump.x + b * gBump.y + wn * gBump.z, 0.)).xyz); }
        #if ( defined(HILLS) || defined(ROCKY) ) && !defined(ALPS)
        { vec3 sx = dFdx(vWp), sy = dFdy(vWp), wn = normalize((vec4(normal, 0.) * viewMatrix).xyz), a = cross(sy, wn), b = cross(wn, sx); float dt = dot(sx, a); vec3 g = sign(dt) * (dFdx(gHt) * a + dFdy(gHt) * b); normal = normalize((viewMatrix * vec4(normalize(abs(dt) * wn - g), 0.)).xyz); }
        #endif`);
    }; m.customProgramCacheKey = () => 'real' + id + kind + (opt.key || '') + (opt.bare ? 'bare' : ''); return m;
  }

  // ---- plants: one flat picture each that always turns to the camera (and to the sun for its shadow) ----
  function plants(kind, list, casts) { // list: {p, s, cell, c, flip}
    const fir = kind !== 'tuft', cols = fir ? 6 : 2, rows = fir ? 1 : 2, W = fir ? 5.28 : .84, H = fir ? 8.8 : .34, g = new THREE.PlaneGeometry(W, H); g.translate(0, H / 2 - (fir ? .05 : .02), 0);
    const cell = new Float32Array(list.length * 3); list.forEach((e, i) => { cell[i * 3] = e.cell % cols; cell[i * 3 + 1] = rows - 1 - (e.cell / cols | 0); cell[i * 3 + 2] = e.flip ? -1 : 1; }); g.setAttribute('cell', new THREE.InstancedBufferAttribute(cell, 3));
    const patch = s => { s.vertexShader = 'attribute vec3 cell; varying vec2 vPu;\n' + s.vertexShader
        .replace('#include <uv_vertex>', `#include <uv_vertex>\n vPu = (vec2(cell.z > 0. ? uv.x : 1. - uv.x, uv.y) * vec2(.985, .99) + .006 + cell.xy) / vec2(${cols}., ${rows}.);\n#ifdef USE_UV\n vUv = vPu;\n#endif\n`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 pO = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz, pR = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); float pS = length(instanceMatrix[1].xyz); ${fir ? '' : 'pS *= 1. - smoothstep(38., 62., distance(pO.xz, cameraPosition.xz));'}
          vec3 pP = pO + pR * position.x * pS * length(instanceMatrix[0].xyz) / length(instanceMatrix[1].xyz) + vec3(0., position.y * pS, 0.);`)
        .replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix * vec4(pP, 1.); gl_Position = projectionMatrix * mvPosition;')
        .replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4(pP, 1.);')
        .replace('#include <defaultnormal_vertex>', `vec3 nR = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])), nF = normalize(vec3(viewMatrix[0][2], 0., viewMatrix[2][2])); vec3 transformedNormal = normalize((viewMatrix * vec4(nR * position.x / ${(W / 2).toFixed(2)} * ${kind === 'leaf' ? '.5' : fir ? '1.' : '.2'} + nF * ${fir ? '.55' : '.2'} + vec3(0., ${kind === 'leaf' ? '.35 + .06 * position.y' : fir ? '.35' : '1.'}, 0.), 0.)).xyz);`);
      s.uniforms.uSnow = snow; s.fragmentShader = 'uniform float uSnow; varying vec2 vPu;\n' + s.fragmentShader.replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
        if (uSnow > .5) { float l = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .68, .77), smoothstep(.035, .13, l) * .85); }
        { vec2 q = fwidth(vPu) * ${fir ? 'vec2(2560., 682.)' : 'vec2(1024., 416.)'}; diffuseColor.a *= 1. + .32 * max(0., log2(max(q.x, q.y))); diffuseColor.a = clamp((diffuseColor.a - .42) / max(fwidth(diffuseColor.a), .0001) + .5, 0., 1.); }`); };
    const map = tex[kind], al = tex[kind + '_a'], mat = new THREE.MeshStandardMaterial({ map, alphaMap: al, roughness: 1, alphaTest: .3, alphaToCoverage: true, side: THREE.DoubleSide }); mat.userData.real = true; mat.onBeforeCompile = patch; mat.customProgramCacheKey = () => 'plant' + kind;
    const m = new THREE.InstancedMesh(g, mat, Math.max(1, list.length)), o = new THREE.Object3D(), c = new THREE.Color(); m.count = list.length;
    list.forEach((e, i) => { o.position.set(...e.p); o.scale.set(e.s * (e.w || 1), e.s, e.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(e.c)); });
    if (casts) { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaMap: al, alphaTest: .4, side: THREE.DoubleSide }); d.onBeforeCompile = patch; d.customProgramCacheKey = () => 'plantdepth' + kind; m.customDepthMaterial = d; m.castShadow = true; }
    m.frustumCulled = false; return m;
  }

  // ---- shadows in two sizes: sharp around the car, wide for trees and hills far away ----
  { const k = 'lights_fragment_begin', s = THREE.ShaderChunk[k], a = /(vDirectionalShadowCoord\[ i \] \) : 1\.0;\s*#endif)(\s*RE_Direct\( directLight, geometry, material, reflectedLight \);)/;
    if (a.test(s)) THREE.ShaderChunk[k] = s.replace(a, (m, x, y) => x + `
		#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1 && UNROLLED_LOOP_INDEX == 0
		if ( receiveShadow ) { vec3 nc = vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w; vec2 ne = abs( nc.xy - .5 ); float nk = nc.z > 1. ? 0. : 1. - smoothstep( .42, .49, max( ne.x, ne.y ) );
		if ( nk < 1. ) directLight.color *= mix( getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ), 1., nk ); }
		#endif
		#if !( defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1 && UNROLLED_LOOP_INDEX == 1 )` + y + '\n\t\t#endif');
    else console.warn('far shadows are off'); }
  function farSun(size) { const l = new THREE.DirectionalLight('#000', 1); l.castShadow = true; l.shadow.mapSize.set(size, size); Object.assign(l.shadow.camera, { left: -210, right: 210, top: 150, bottom: -150, near: 1, far: 900 }); l.shadow.bias = -.0012; l.shadow.normalBias = .4; l.shadow.autoUpdate = false; l.at = null; return l; }
  function followSun(l, x, y, z) { if (l.at && Math.hypot(l.at[0] - x, l.at[1] - z) < 45) return; l.at = [x, z]; l.target.position.set(x, y, z); l.position.set(x + SUN.x * 420, y + SUN.y * 420, z + SUN.z * 420); l.target.updateMatrixWorld(); l.shadow.needsUpdate = true; }

  // ---- the camera: light glows a little, the edges blur when you are fast, AgX colours like film ----
  let rt = null, chain = [], quad = null, qs = null, qc = null, mats = null;
  const AGX = `const mat3 A1 = mat3(vec3(.6274, .0691, .0164), vec3(.3293, .9195, .0880), vec3(.0433, .0113, .8956)), A2 = mat3(vec3(1.6605, -.1246, -.0182), vec3(-.5876, 1.1329, -.1006), vec3(-.0728, -.0083, 1.1187));
    const mat3 I1 = mat3(vec3(.856627153315983, .137318972929847, .11189821299995), vec3(.0951212405381588, .761241990602591, .0767994186031903), vec3(.0482516061458583, .101439036467562, .811302368396859)), O1 = mat3(vec3(1.1271005818144368, -.1413297634984383, -.14132976349843826), vec3(-.11060664309660323, 1.157823702216272, -.11060664309660294), vec3(-.016493938717834573, -.016493938717834257, 1.2519364065950405));
    vec3 agx(vec3 c){ c = I1 * (A1 * c); c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0., 1.); vec3 a = c * c, b = a * a; c = 15.5 * b * a - 40.14 * b * c + 31.96 * b - 6.868 * a * c + .4298 * a + .1191 * c - .00232;
      c = pow(max(c, 0.), vec3(1.18)); float l = dot(c, vec3(.2126, .7152, .0722)); c = l + 1.28 * (c - l); c = O1 * c; return clamp(A2 * pow(max(c, 0.), vec3(2.2)), 0., 1.); }`;
  const VS = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', shader = (fragmentShader, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
  function setup() {
    quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs = new THREE.Scene(); qs.add(quad); qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const u = () => ({ t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    mats = { down: shader('uniform sampler2D t; uniform vec2 px; uniform float first; varying vec2 vU; vec3 s(vec2 o){ vec3 c = min(texture2D(t, vU + o * px).rgb, vec3(12.)); if (first > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.9, 3., l); } return c; } void main(){ gl_FragColor = vec4(s(vec2(0.)) * .5 + (s(vec2(1., 1.)) + s(vec2(-1., 1.)) + s(vec2(1., -1.)) + s(vec2(-1., -1.))) * .125, 1.); }', u()),
      up: shader('uniform sampler2D t; uniform vec2 px; varying vec2 vU; vec3 s(float x, float y){ return texture2D(t, vU + vec2(x, y) * px).rgb; } void main(){ gl_FragColor = vec4((s(-1., 0.) + s(1., 0.) + s(0., -1.) + s(0., 1.)) / 6. + (s(-1., -1.) + s(1., -1.) + s(-1., 1.) + s(1., 1.)) / 12., 1.); }', u(), { blending: THREE.AdditiveBlending, transparent: true }),
      end: shader(AGX + `uniform sampler2D t, b; uniform float ex, sp, tt; varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + tt) * 43758.5453); }
        void main(){ vec2 d = vU - vec2(.5, .56); float r = length(d * vec2(1.25, 1.)); vec3 c = texture2D(t, vU).rgb; float k = sp * smoothstep(.3, .8, r) * .05; if (k > .0008) { float j = h(vU); for (int i = 1; i < 7; i++) c += texture2D(t, vU - d * k * (float(i) - j)).rgb; c /= 7.; }
          c += texture2D(b, vU).rgb * .05; c *= ex * (1. - .32 * smoothstep(.45, .95, r)); { vec3 w = c; c = agx(c); const vec3 Y = vec3(.2126, .7152, .0722); float l = dot(c, Y); c = mix(c, min(w * l / max(dot(w, Y), 1e-4), vec3(1.)), .42 * (1. - smoothstep(.45, .95, l))); } c = mix(12.92 * c, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); gl_FragColor = vec4(c + (h(vU * 1.7) - .5) / 160., 1.); }`, { t: { value: null }, b: { value: null }, ex: { value: 1 }, sp: { value: 0 }, tt: { value: 0 } }) };
  }
  function target(renderer, samples) { // the picture is drawn here first
    if (!quad) setup(); const c = renderer.domElement, w = c.width, h = c.height; if (rt && rt.width === w && rt.height === h && rt.samples === samples) return rt; if (rt) { rt.dispose(); chain.forEach(r => r.dispose()); }
    rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples }); chain = []; for (let i = 0, a = w, b = h; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); chain.push(new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false })); } return rt;
  }
  function finish(renderer, exposure, speed) {
    const go = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(qs, qc); }, auto = renderer.autoClear, sh = renderer.shadowMap.autoUpdate; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; let from = rt;
    chain.forEach((r, i) => { const u = mats.down.uniforms; u.t.value = from.texture; u.px.value.set(1 / from.width, 1 / from.height); u.first.value = i ? 0 : 1; go(mats.down, r); from = r; });
    for (let i = chain.length - 1; i > 0; i--) { const u = mats.up.uniforms; u.t.value = chain[i].texture; u.px.value.set(1 / chain[i].width, 1 / chain[i].height); go(mats.up, chain[i - 1]); }
    const u = mats.end.uniforms, c = renderer.domElement, p = renderer.getPixelRatio(); u.t.value = rt.texture; u.b.value = chain[0].texture; u.ex.value = exposure; u.sp.value = speed; u.tt.value = performance.now() % 1000 / 1000; renderer.setRenderTarget(null); renderer.setViewport(0, 0, c.width / p, c.height / p); renderer.setScissor(0, 0, c.width / p, c.height / p); go(mats.end, null); renderer.autoClear = auto; renderer.shadowMap.autoUpdate = sh;
  }
  return { need, leaf, has, use, LOOKS, lamps, snow, get now() { return now; }, Q, SUN, sky, ground, plants, farSun, followSun, target, finish, tex };
})();
