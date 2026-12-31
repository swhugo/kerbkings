// Corsa Octane: steering on the iPad. Three ways: buttons, a steering wheel under the thumb, or tilting the iPad
const Steer = (() => {
  const WAYS = [['buttons', 'Buttons', 'Left and Right, easy to start with'], ['wheel', 'Steering wheel', 'Turn a wheel on the screen with your thumb'], ['tilt', 'Tilt the iPad', 'Hold the iPad like a steering wheel and turn it']];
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
  return { WAYS, FEEL, tilt, ask, lean, lookTilt, wheel, onchange: f => { changed = f; } };
})();
if (typeof module !== 'undefined') module.exports = Steer;
