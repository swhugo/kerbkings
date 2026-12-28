// Corsa Octane: racing with friends over the internet. One player makes the race (the host), up to five friends join with a code.
// PeerJS helps the computers to find each other, after that they talk directly. No accounts, no chat.
// Everybody drives their own car on their own computer. The host also drives the computer cars and passes everything on.
const Net = (() => {
  const V = 2, ROOM = 'kerbkings-race-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', MAX = 6, now = () => performance.now();
  const N = { role: '', code: '', me: 0, players: [], opt: null, racing: false, cup: null, clean: p => p, cleanOpt: o => o, cleanCup: c => c, on: {} };
  let peer = null, links = [], host = null, seq = 0, seen = 0, mine = null, beat = 0, round = 0, waiting = null, turn = 0;
  const call = (k, ...a) => { if (N.on[k]) N.on[k](...a); };
  const num = (x, m = 1e6) => typeof x === 'number' && isFinite(x) ? Math.max(-m, Math.min(m, x)) : 0;
  const send = (c, m) => { try { if (c && c.open) c.send(m); } catch (e) { } }, all = m => links.forEach(l => l.id && send(l.c, m));
  const lib = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'peerjs.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  const WORDS = { 'peer-unavailable': 'There is no race with this code. Check the code, and ask your friend if the race is still open.', 'browser-incompatible': 'This browser can not do races with friends. Try Chrome, Edge or Safari.', network: 'No connection to the internet service. Check your internet and try again.' };
  const said = e => WORDS[e && e.type] || 'The connection did not work. Some networks, for example at school, block it. Try again.';
  const newCode = () => [...crypto.getRandomValues(new Uint8Array(5))].map(b => ABC[b % ABC.length]).join('');

  function quit() {
    turn++; if (N.role === 'host') all({ k: 'bye' }); else send(host, { k: 'bye' }); clearInterval(beat); clearTimeout(waiting); const p = peer; peer = null; links = []; host = null; N.role = N.code = ''; N.players = []; N.cup = null; N.racing = false; seen = 0;
    if (p) setTimeout(() => p.destroy(), 150); // the goodbye goes out first
  }
  function end(why) { const was = N.role; quit(); if (was) call('end', why); }

  // ---------- the host ----------
  function lobby() { // tell everybody who is here
    N.players.forEach((p, i) => { let n = p.want, k = 2; while (N.players.some((q, j) => j < i && q.name === n)) n = p.want.slice(0, 12) + ' ' + k++; p.name = n; });
    links.forEach(l => l.id && send(l.c, { k: 'lobby', n: ++seq, you: l.id, players: N.players, opt: N.opt, cup: N.cup, racing: N.racing })); call('change');
  }
  function gone(l) { if (!links.includes(l)) return; links = links.filter(x => x !== l); const p = N.players.find(p => p.id === l.id); N.players = N.players.filter(q => q !== p); setTimeout(() => l.c.close(), 200); if (p) { call('left', p); lobby(); check(); } }
  function heard(l, m) {
    if (!m || typeof m !== 'object') return; l.at = now();
    if (!l.id) {
      if (m.k !== 'hello') return; if (m.v !== V) { send(l.c, { k: 'no', why: 'version' }); return gone(l); }
      if (N.players.length >= MAX) { send(l.c, { k: 'no', why: 'full' }); return gone(l); }
      let id = 1; while (N.players.some(p => p.id === id)) id++; l.id = id; const p = N.clean(m.p); N.players.push({ ...p, want: p.name, id }); return lobby();
    }
    const p = N.players.find(p => p.id === l.id);
    if (m.k === 'me' && !N.racing) { const q = N.clean(m.p); Object.assign(p, q, { want: q.name }); lobby(); }
    else if (m.k === 'ping') send(l.c, { k: 'pong', t: num(m.t, 1e12), h: now() });
    else if (m.k === 'ready' && m.r === round) { l.ready = true; check(); } else if (m.k === 's' && m.r === round && Array.isArray(m.c)) call('snap', num(m.t), [state(m.c, l.id)], l.id);
    else if (m.k === 'bye') gone(l);
  }
  function listen(c) {
    if (links.length >= MAX + 2) return c.close(); const l = { c, id: 0, at: now(), ready: false }; links.push(l);
    c.on('data', m => heard(l, m)); c.on('close', () => gone(l)); c.on('error', () => gone(l));
  }
  const beating = () => { beat = setInterval(() => { if (N.role === 'host') { for (const l of [...links]) if (now() - l.at > (l.id ? 40000 : 15000)) gone(l); if (peer && peer.disconnected && !peer.destroyed) try { peer.reconnect(); } catch (e) { } } else { ping(); if (now() - N.heard > 40000) end('The connection to your friend is gone.'); } }, 2000); };
  async function create(profile, opt) {
    quit(); const t = turn; try { await lib(); } catch (e) { throw said({ type: 'network' }); }
    for (let k = 0; k < 4; k++) {
      const code = newCode(), p = new Peer(ROOM + code); const err = await new Promise(r => { p.on('open', () => r(null)); p.on('error', r); setTimeout(() => r({ type: 'network' }), 15000); });
      if (t !== turn) { p.destroy(); return; } if (err) { p.destroy(); if (err.type === 'unavailable-id') continue; throw said(err); }
      peer = p; N.role = 'host'; N.code = code; N.me = 0; N.opt = opt; const q = N.clean(profile); N.players = [{ ...q, want: q.name, id: 0 }]; p.on('connection', listen); beating(); return;
    }
    throw said();
  }
  // everybody has loaded the track: the lights can go on, for each player at the same moment
  function check() { if (!N.racing || !waiting || !N.selfReady || links.some(l => l.inRace && !l.ready)) return; go(); }
  function go() { clearTimeout(waiting); waiting = null; const at = now() + 5500 + Math.random() * 2000; links.forEach(l => { if (l.inRace) send(l.c, { k: 'go', r: round, at }); }); call('go', at); }
  function launch(race) { round++; N.racing = true; N.selfReady = false; links.forEach(l => { l.ready = false; l.inRace = !!l.id; }); all({ k: 'load', r: round, race }); waiting = setTimeout(go, 75000); lobby(); call('start', race); }
  function ready() { if (N.role === 'host') { N.selfReady = true; check(); } else send(host, { k: 'ready', r: round }); }
  function result(rows) { N.racing = false; all({ k: 'res', r: round, rows, cup: N.cup }); lobby(); }

  // ---------- a guest ----------
  // the clocks of two computers are different. The quickest answer of all shows best how much
  let best = []; const shift = () => best.length ? best.reduce((a, b) => b[0] < a[0] ? b : a)[1] : 0, ping = () => send(host, { k: 'ping', t: now() });
  function told(m) {
    if (!m || typeof m !== 'object') return; N.heard = now();
    if (m.k === 'lobby') { if (!(m.n > seen) || !Array.isArray(m.players)) return; seen = m.n; N.me = num(m.you, 9); N.players = m.players.slice(0, MAX).map(p => ({ ...N.clean(p), id: num(p && p.id, 9) })); N.opt = N.cleanOpt(m.opt); N.cup = N.cleanCup(m.cup); N.racing = !!m.racing; if (waiting) { clearTimeout(waiting); waiting = null; call('in'); } call('change'); }
    else if (m.k === 'pong') { const r = now() - m.t; if (r >= 0 && r < 5000) { N.rtt = r; best.push([r, num(m.h, 1e12) - (m.t + r / 2)]); if (best.length > 60) best.splice(0, 20); } }
    else if (m.k === 'load') { round = num(m.r); call('start', m.race); } else if (m.k === 'go' && m.r === round) call('go', Math.max(now() - 4000, Math.min(now() + 9000, num(m.at, 1e12) - shift())));
    else if (m.k === 's' && m.r === round && Array.isArray(m.c)) call('snap', num(m.t), m.c.slice(0, MAX).filter(Array.isArray).map(a => state(a, num(a[0], 20))), 0);
    else if (m.k === 'res' && m.r === round && Array.isArray(m.rows)) { N.cup = N.cleanCup(m.cup); call('results', m.rows.slice(0, MAX).filter(Array.isArray).map(r => ({ slot: num(r[0], 20), t: num(r[1]), best: num(r[2]) || undefined }))); }
    else if (m.k === 'no') end(m.why === 'full' ? 'This race is full. Six players is the most.' : 'Your friend has another version of the game. Both of you: press Ctrl+F5 and try again.'); else if (m.k === 'bye') end('Your friend closed the race.');
  }
  async function join(code, profile) {
    quit(); const t = turn; try { await lib(); } catch (e) { throw said({ type: 'network' }); }
    const p = new Peer(); peer = p; const err = await new Promise((r, no) => {
      const fail = e => r(e || {}); p.on('error', fail); p.on('open', () => { const c = p.connect(ROOM + code, { reliable: false, serialization: 'json' }); host = c; c.on('data', told); c.on('open', () => { N.role = 'guest'; N.code = code; N.heard = now(); send(c, { k: 'hello', v: V, p: N.clean(profile) }); }); c.on('close', () => { fail(); if (host === c) end('The connection to your friend is gone.'); }); c.on('error', fail); });
      N.on.in = () => r(null); waiting = setTimeout(() => { waiting = null; fail(); }, 20000);
    });
    if (t !== turn) { p.destroy(); return false; } if (err) { N.role = ''; quit(); throw said(err); } beating(); best = []; for (let i = 0; i < 8; i++) setTimeout(ping, i * 220); return true;
  }

  // ---------- in the race ----------
  // slot: the number of the player, computer cars have 10 and more
  const FIELDS = ['slot', 'x', 'z', 'h', 'vx', 'vz', 'yaw', 'steer', 'bits', 'lap', 'prog', 'done', 'best', 'slip'];
  const state = (a, id) => { const o = {}; FIELDS.forEach((f, i) => { o[f] = num(a[i]); }); o.slot = id; return o; };
  const pack = o => FIELDS.map(f => Math.round((o[f] || 0) * 1000) / 1000);
  function push(t, list) { t = Math.round(t * 1000) / 1000; if (N.role === 'guest') return send(host, { k: 's', r: round, t, c: pack(list[0]) }); for (const l of links) if (l.inRace) send(l.c, { k: 's', r: round, t, c: list.filter(o => o.slot !== l.id).map(pack) }); }
  addEventListener('pagehide', () => { if (N.role) quit(); });
  return Object.assign(N, { MAX, create, join, quit, launch, ready, result, push, setMe: p => { if (N.role === 'host') { const q = N.clean(p); Object.assign(N.players[0], q, { want: q.name }); lobby(); } else send(host, { k: 'me', p: N.clean(p) }); }, setOpt: o => { N.opt = o; lobby(); } });
})();
