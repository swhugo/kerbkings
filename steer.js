// Corsa Octane: steering on the iPad. Three ways: buttons, a steering wheel under the thumb, or tilting the iPad
const Steer = (() => {
  const WAYS = [['tilt', 'Tilt the iPad', 'Hold the iPad like a steering wheel and turn it'], ['wheel', 'Steering wheel', 'Turn a wheel on the screen with your thumb'], ['buttons', 'Buttons', 'Left and Right on the screen']];
  const FEEL = [['soft', 'Soft'], ['normal', 'Normal'], ['strong', 'Strong']], TURN = { soft: 150, normal: 110, strong: 75 }, LEAN = { soft: 45, normal: 32, strong: 21 }; // degrees until the wheels are turned all the way
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), D = Math.PI / 180;
  const tilt = { on: false, deg: 0, state: '' }; // state: '' not asked yet, wait, ok, no (not allowed), none (no sensor or no https)
  let listen = false, changed = () => { };

  // how far the iPad is turned like a wheel, in degrees, right is plus. Works flat on the knees and upright, and for every way round of the screen
  function lean(beta, gamma, angle) {
    const b = beta * D, g = gamma * D, a = angle * D, x = -Math.cos(b) * Math.sin(g), y = Math.sin(b); // where up is, seen from the iPad
    return Math.asin(clamp(-(x * Math.cos(a) - y * Math.sin(a)), -1, 1)) / D;
  }
  const angle = () => typeof window.orientation === 'number' ? window.orientation : screen.orientation ? screen.orientation.angle : 0;
  function moved(e) {
    if (e.beta === null || e.gamma === null || e.beta === undefined) return; tilt.deg += (lean(e.beta, e.gamma, angle()) - tilt.deg) * .5;
    if (tilt.state !== 'ok') { tilt.state = 'ok'; tilt.on = true; changed(); }
  }
  // an iPad only gives the sensor after a tap and a question, and only on a safe page (https)
  function ask() {
    if (tilt.state === 'ok' || tilt.state === 'wait') return; const O = window.DeviceOrientationEvent, set = s => { if (tilt.state !== 'ok') { tilt.state = s; changed(); } };
    const go = () => { if (!listen) { listen = true; addEventListener('deviceorientation', moved); } setTimeout(() => { if (tilt.state === 'wait') set('none'); }, 1500); };
    if (!O || !isSecureContext) return set('none'); tilt.state = 'wait';
    if (O.requestPermission) O.requestPermission().then(r => { if (r === 'granted') go(); else set('no'); }).catch(() => { tilt.state = ''; }); else go();
  }
  const value = (deg, full, dead) => { const v = clamp((Math.abs(deg) - dead) / (full - dead), 0, 1); return Math.sign(deg) * v ** 1.25; }; // soft around the middle
  const lookTilt = (feel, turned) => value(turned ? -tilt.deg : tilt.deg, LEAN[feel], 1.5);

  // a wheel you turn with one finger. set(v) gets -1 (left) to 1 (right). Let go and it turns back
  const PIC = '<svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="82" fill="#0c0e1290" stroke="#17191d" stroke-width="26"/><circle r="94" fill="none" stroke="#ffffff60" stroke-width="2"/><circle r="70" fill="none" stroke="#ffffff40" stroke-width="2"/><path d="M-72 -4H72V14H28L12 74H-12L-28 14H-72Z" fill="#23262c" stroke="#ffffff40" stroke-width="2"/><circle r="22" fill="#d8322a"/><text y="7" text-anchor="middle" font-size="19" font-weight="700" fill="#f4f1e8">CO</text><rect x="-7" y="-96" width="14" height="28" fill="#ffc82e"/></svg>';
  function wheel(css, feel, set) {
    const el = document.createElement('div'); el.className = 'wheel'; el.style.cssText = css; el.innerHTML = PIC; const svg = el.firstChild; let id = null, last = 0, deg = 0, back = 0;
    const show = () => { svg.style.transform = `rotate(${deg}deg)`; el.v = value(deg, TURN[feel()], 3); set(el.v); };
    const at = e => { const r = el.getBoundingClientRect(), x = e.clientX - r.x - r.width / 2, y = e.clientY - r.y - r.height / 2; return Math.hypot(x, y) < r.width * .09 ? null : Math.atan2(y, x) / D; };
    el.onpointerdown = e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; try { el.setPointerCapture(id); } catch { } cancelAnimationFrame(back); last = at(e); };
    el.onpointermove = e => { if (e.pointerId !== id) return; const a = at(e); if (a !== null && last !== null) deg = clamp(deg + ((a - last + 540) % 360 - 180), -TURN[feel()] - 12, TURN[feel()] + 12); last = a; show(); };
    el.onpointerup = el.onpointercancel = e => { if (e.pointerId !== id) return; id = null; const spin = () => { deg *= .72; if (Math.abs(deg) < 1) deg = 0; show(); if (deg) back = requestAnimationFrame(spin); }; spin(); };
    el.turn = v => { if (id === null) { deg = v * TURN[feel()]; svg.style.transform = `rotate(${deg}deg)`; } };
    return el;
  }

  // a pedal like in a real car. A thumb on the upper half is full power, lower down is softer. With o.up there is a second plate above it (Drift):
  // slide up from the pedal to it and back without lifting the thumb. set(power 0 to 1, upper plate true or false)
  const HOLES = [[.25, .13], [.75, .13], [.5, .25], [.25, .38], [.75, .38], [.5, .51], [.25, .63], [.75, .63]], GAP = 12;
  function pedal(o, set) {
    const { w, h } = o, up = o.up ? o.uh + GAP : 0, el = document.createElement('div'), on = new Map(), r = Math.min(w, h) * .085, c = w * .15, cut = w * .42; el.className = 'ped'; el.style.cssText = `${o.css};width:${w}px;height:${h + up}px`;
    const path = `M${c} 2H${w - c}Q${w - 2} 2 ${w - 2} ${c}V${h - c}Q${w - 2} ${h - 2} ${w - c} ${h - 2}H${cut}Q2 ${h - 2} 2 ${h - cut}V${c}Q2 2 ${c} 2Z`;
    el.innerHTML = `${o.up ? `<b style="height:${o.uh}px">${o.up}</b>` : ''}<svg viewBox="0 0 ${w} ${h}" style="top:${up}px;height:${h}px" aria-hidden="true"><clipPath id="${o.id}"><path d="${path}"/></clipPath><path d="${path}" fill="#16181ccc"/><rect clip-path="url(#${o.id})" width="${w}" height="${h}" y="${h}" fill="${o.color}"/><path d="${path}" fill="none" stroke="#ffffffa0" stroke-width="3"/>${HOLES.map(([x, y]) => `<circle cx="${x * w}" cy="${y * h}" r="${r}" fill="#f4f1e8"/>`).join('')}<text x="${w * .56}" y="${h * .9}" text-anchor="middle" font-size="17" font-weight="700" fill="#f4f1e8">${o.name}</text></svg>`;
    const bar = el.querySelector('rect'), plate = el.querySelector('b'), svg = el.querySelector('svg');
    const show = () => { let v = 0, top = false; for (const p of on.values()) if (p.top) top = true; else v = Math.max(v, p.v); bar.setAttribute('y', h * (1 - v)); svg.classList.toggle('down', v > 0); if (plate) plate.classList.toggle('down', top); set(v, top); };
    const at = (e, p) => { const y = e.clientY - el.getBoundingClientRect().y - up; if (up) p.top = p.top === undefined ? y < -GAP / 2 : p.top ? y < -2 : y < -GAP - 8; p.v = clamp(.3 + 1.4 * (1 - y / h), .3, 1); on.set(e.pointerId, p); show(); };
    el.onpointerdown = e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { } at(e, {}); };
    el.onpointermove = e => { const p = on.get(e.pointerId); if (p) at(e, p); };
    el.onpointerup = el.onpointercancel = el.onlostpointercapture = e => { if (on.delete(e.pointerId)) show(); };
    return el;
  }
  return { WAYS, FEEL, tilt, ask, lean, lookTilt, wheel, pedal, onchange: f => { changed = f; } };
})();
if (typeof module !== 'undefined') module.exports = Steer;
