// Ablauf, Eingabe und Darstellung
import { T, makeKit, BALL } from './scene.js';
import { DS, at, make, copy, tap, canTap, step, settled, won, lost, full, top } from './core.js';
import { LEVELS } from './levels.js';
import * as snd from './sound.js';

const $ = i => document.getElementById(i);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPEED = 8.5;          // Bahn: Einheiten je Sekunde
const HOP = .24;            // Sekunden für einen Sprung zwischen Bahn und Röhre
const WORLD = ['#8ec7d2', '#f0a98c', '#b9cf7a', '#f4c75b', '#8a5a86'];
const HELP = [
  'Tippe eine Röhre an: Die obersten gleichen Murmeln rollen auf die Bahn.',
  'Murmeln fallen in die erste passende Röhre. Achte auf die Rollrichtung!',
  'Nur 4 Schalen: Ist die Bahn voll und nichts passt, ist Schluss.',
  'Eine leere Röhre nimmt jede Farbe. Heb sie dir gut auf.', ''
];

/* ---------- Spielstand ---------- */
const KEY = 'murmelkreisel-1', save = { lvl: 1, best: {}, snd: true, sym: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { }
if (!LEVELS[save.lvl - 1]) save.lvl = 1;
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
snd.sound.on = save.snd;

/* ---------- Bühne ---------- */
let gl;
try { gl = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('load').textContent = 'Dieses Gerät zeigt hier kein 3D an. Bitte einen anderen Browser versuchen.'; throw e; }
gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.toneMapping = T.NeutralToneMapping; gl.toneMappingExposure = 1.05;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .5, 200), kit = makeKit(gl);
scene.environment = kit.env; scene.environmentIntensity = .75;
const sun = new T.DirectionalLight('#fff1d8', 2.5); sun.castShadow = true; sun.position.set(-7, 16, 6);
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 });
scene.add(sun, new T.HemisphereLight('#ffffff', '#c98d62', .7));
const floor = new T.Mesh(new T.PlaneGeometry(90, 90), new T.ShadowMaterial({ opacity: .28 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.8; floor.receiveShadow = true; scene.add(floor);

let fine = 2, g = null, board = null, balls = new Map(), trophies = [], inTube = [], hist = [], over = false, sel = -1, dirty = 3, time = 0, turned = false;

/* ---------- Kamera: so nah wie möglich, Brett ganz im Bild ---------- */
function camera() {
  const W = innerWidth, H = innerHeight; if (!W || !H || !board) return;
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, fine)); gl.setSize(W, H, false);
  turned = H > W * 1.05; board.rotation.y = turned ? -Math.PI / 2 : 0;
  const { hu, hv } = board.userData, x = turned ? hv : hu, z = turned ? hu : hv, small = H < 520, T0 = small ? 60 : 72, B0 = small ? 62 : 88;
  cam.aspect = W / H; cam.setViewOffset(W, H, 0, (B0 - T0) / 2, W, H);
  const el = turned ? 1.22 : 1.1, fy = (H - T0 - B0) / H, dir = new T.Vector3(0, Math.sin(el), Math.cos(el)), v = new T.Vector3();
  const place = (d, c) => { cam.position.copy(dir).multiplyScalar(d); cam.position.z += c; cam.lookAt(0, 0, c); cam.updateMatrixWorld(); };
  const box = () => { let mx = 0, lo = 9, hi = -9; const t = Math.tan(cam.fov * Math.PI / 360); for (const a of [-1, 1]) for (const b of [-1, 1]) for (const y of [-.7, 1.4]) { v.set(a * x, y, b * z).applyMatrix4(cam.matrixWorldInverse); mx = Math.max(mx, Math.abs(v.x / -v.z) / t / cam.aspect); const q = v.y / -v.z / t; lo = Math.min(lo, q); hi = Math.max(hi, q); } return [mx, lo, hi]; };
  let a = 5, b = 120, c = 0;
  for (let i = 0; i < 30; i++) { const d = (a + b) / 2; for (let k = 0; k < 3; k++) { place(d, c); const [, lo, hi] = box(); c -= (lo + hi) / 2 * d * Math.tan(cam.fov * Math.PI / 360) / Math.sin(el); } place(d, c); const [mx, lo, hi] = box(); if (mx < .985 && (hi - lo) / 2 < fy) b = d; else a = d; }
  cam.updateProjectionMatrix(); dirty = 3;
}
addEventListener('resize', camera);

/* ---------- Murmeln ---------- */
const goal = new T.Vector3(), axis = new T.Vector3(), spin = new T.Quaternion(), upW = new T.Vector3(0, .9, .5).normalize().multiplyScalar(BALL * 1.06), upL = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
function place(m, x, y, z) { // Ziel setzen und Kugel passend zur Strecke abrollen
  const p = m.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
  if (d > 1e-4) { axis.set(dz / d, 0, -dx / d); spin.setFromAxisAngle(axis, d / BALL); m.userData.m.quaternion.premultiply(spin); }
  p.set(x, y, z);
}
const IDLE = -.105, UP = .33, ROLL = 160; // Neigung in Ruhe und gekippt (Bogenmaß), Rollbeschleunigung
// Wechsel zwischen Bahn und Röhre: Der Abstand zum neuen Ort (off) wird in HOP Sekunden abgebaut
function shift(o) { o.off.copy(o.m.position).sub(target(o)); o.k = 0; }
function target(o) {
  if (o.cup >= 0) { const [x, z] = at(g.tr, g.ph + o.cup * g.tr.len / g.cups.length); return goal.set(x, kit.CY, z); }
  const a = board.userData.tubes[o.t].userData.ang; return goal.set(g.tr.u[o.t], kit.MY + Math.sin(a) * o.d, g.tr.side[o.t] * (kit.mouthV + Math.cos(a) * o.d));
}
// Röhren neigen und Murmeln darin rollen lassen; sie stoßen an Ende, Nachbarn, Riegel und Mündung an
function roll(dt) {
  board.userData.tubes.forEach((p, t) => {
    const u = p.userData, list = inTube[t], pend = g.pend[t]; u.ang += ((pend ? UP : IDLE) - u.ang) * (1 - Math.exp(-dt * 12)); u.q.rotation.x = -u.ang;
    const held = pend ? list.length - pend : 0; u.gate.visible = held > 0; if (held) u.gate.position.z = kit.slot(held - 1) - .45;
    const hit = o => { if (Math.abs(o.v) > 5) snd.knock(); o.v *= -.18; };
    for (const o of list) { o.v += ROLL * -Math.sin(u.ang) * dt; o.d += o.v * dt; }
    list.forEach((o, j) => { const max = Math.min(kit.slot(0), j ? list[j - 1].d - .9 : 99); if (o.d > max && o.v > 0) { o.d = max; hit(o); } });
    for (let j = list.length - 1; j >= 0; j--) { const o = list[j], min = j < held ? kit.slot(j) : j === list.length - 1 ? kit.slot(3) : list[j + 1].d + .9; if (o.d < min && o.v < 0) { o.d = min; hit(o); } }
    if (u.seal > 0 && (u.seal -= dt) <= 0) { u.ck.visible = true; snd.pop(u.n); }
  });
}
function pose(dt) {
  const s = g.tr.len / g.cups.length; board.userData.rings.forEach((r, i) => { const [x, z] = at(g.tr, g.ph + i * s); r.position.x = x; r.position.z = z; });
  for (let r = dt; r > 1e-6; r -= 1 / 120) roll(Math.min(r, 1 / 120));
  for (const o of balls.values()) { o.k = Math.min(1, o.k + dt / HOP); const q = target(o), e = (1 - o.k) ** 2; place(o.m, q.x + o.off.x * e, q.y + o.off.y * (1 - o.k * o.k), q.z + o.off.z * e); }
}
function grow(dt) { for (const f of trophies) if (f.k < 1) { f.wait -= dt; if (f.wait > 0) continue; f.k = Math.min(1, f.k + dt / .35); f.m.scale.setScalar(Math.max(.01, .84 * (1 + 2.2 * (f.k - 1) ** 3 + 1.2 * (f.k - 1) ** 2))); } }
function trophy(c, k, wait) { const b = kit.marble(c, save.sym), [x, y] = board.userData.bowl(k, board.userData.colors); b.position.set(x, y, 0); b.scale.setScalar(wait ? .01 : .84); b.children.forEach(s => { if (s.isSprite) s.position.copy(upL); }); board.add(b); if (wait) trophies.push({ m: b, k: 0, wait }); }

/* ---------- Ereignisse aus dem Spielkern ---------- */
function event(e, t, m) {
  if (e === 'out') { const o = inTube[t].pop(); o.cup = g.cups.indexOf(m); shift(o); snd.tick(); }
  if (e === 'in') { const o = balls.get(m); o.cup = -1; o.t = t; o.d = 0; o.v = 4; inTube[t].push(o); shift(o); snd.clack(); }
  if (e === 'lock') { const u = board.userData.tubes[t].userData; u.seal = .75; u.n = g.done; g.won = [...g.won, { c: m[0] & 15, t }]; trophy(m[0] & 15, g.done - 1, .75); }
}

/* ---------- Ablauf ---------- */
function build(state) {
  if (board) { scene.remove(board); board.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
  const lv = LEVELS[save.lvl - 1]; g = state; board = kit.table(lv.t.length, lv.c); scene.add(board); balls = new Map(); trophies = []; over = false;
  const colors = lv.t.flat().length / 4; board.userData.colors = colors; for (let k = 0; k < colors; k++) board.userData.dim(board.userData.bowl(k, colors)[0]);
  inTube = g.tubes.map(() => []); board.userData.tubes.forEach(p => p.userData.ang = IDLE);
  const add = m => { const b = kit.marble(m & 15, save.sym); board.add(b); const o = { m: b, cup: -1, t: 0, d: 0, v: 0, k: 1, off: new T.Vector3() }; balls.set(m, o); return o; };
  const lay = (m, t, j) => { const o = add(m); o.t = t; o.d = kit.slot(j); inTube[t].push(o); };
  g.tubes.forEach((a, t) => a.forEach((m, j) => lay(m, t, j))); g.cups.forEach((m, i) => { if (m) add(m).cup = i; });
  g.won.forEach(({ c, t }, k) => { for (let j = 0; j < 4; j++) lay(c + 16 * (1000 + k * 4 + j), t, j); board.userData.tubes[t].userData.ck.visible = true; trophy(c, k, 0); });
  for (const o of balls.values()) o.m.position.copy(target(o));
  camera(); orient(); pose(0); hud();
}
function orient() { upL.copy(upW).applyAxisAngle(Y, -board.rotation.y); board.traverse(o => { if (o.isSprite) o.position.copy(upL); }); }
addEventListener('resize', () => { if (board) { orient(); dirty = 3; } });
function start(n) {
  save.lvl = n; keep(); hist = []; sel = -1; const s = make(LEVELS[n - 1]); s.won = []; build(s);
  const c = WORLD[(n - 1) % WORLD.length]; scene.background = new T.Color(c); document.documentElement.style.setProperty('--bg', c);
  $('veil').hidden = true; toast(HELP[n - 1], 6500);
}
function press(t) {
  if (over || t < 0) return; snd.wake();
  if (g.pend[t] || g.lock[t]) return;
  if (!canTap(g, t)) { snd.nope(); flash(t, '#ff3b2f'); if (g.tubes[t].length) toast('Die Bahn ist voll.', 1500); return; }
  const c = copy(g); c.won = g.won.slice(); c.pend.fill(0); hist.push(c); if (hist.length > 200) hist.shift();
  tap(g, t); flash(t, '#12cfff'); if (navigator.vibrate) try { navigator.vibrate(8); } catch { } hud();
}
function undo() { if (!hist.length) return; $('veil').hidden = true; const m = g.moves; build(hist.pop()); g.moves = m; hud(); snd.tick(); }
const glows = [];
function flash(t, color) { const w = board.userData.tubes[t].userData.glow; w.material.color.set(color); w.userData.k = 1; glows.push(w); dirty = 3; }

function hud() {
  $('lvl').textContent = 'Level ' + save.lvl; const n = g.cups.filter(Boolean).length, C = g.cups.length;
  $('pips').innerHTML = g.cups.map((_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join(''); $('track').classList.toggle('warn', n >= C - 1);
  $('track').setAttribute('aria-label', `${n} von ${C} Schalen auf der Bahn belegt`); $('bUndo').disabled = !hist.length;
}
let tt; function toast(s, ms = 2500) { clearTimeout(tt); const e = $('toast'); if (!s) return e.classList.remove('show'); e.textContent = s; e.classList.add('show'); tt = setTimeout(() => e.classList.remove('show'), ms); }
function card(html, on) { $('card').innerHTML = html; $('veil').hidden = false; toast(''); $('card').onclick = e => { const b = e.target.closest('[data-a]'); if (b) on(b.dataset.a); }; $('card').focus(); }
const close = () => { $('veil').hidden = true; };

let endT = 0;
function finish() {
  if (won(g)) {
    over = true; const n = save.lvl, b = save.best[n], rec = !b || g.moves < b; if (rec) save.best[n] = g.moves; keep(); snd.fanfare(); const last = n === LEVELS.length;
    card(`<h2>${last ? 'Alle Testlevel geschafft!' : 'Geschafft!'}</h2><p>${g.moves} Züge${rec ? (b ? ', neuer Bestwert!' : '') : `, dein Bestwert ist ${b}`}.</p><div class="row"><button class="alt" data-a="again">Nochmal</button><button class="go" data-a="next">${last ? 'Von vorn' : 'Weiter'}</button></div>`, a => start(a === 'again' ? n : last ? 1 : n + 1));
  } else {
    over = true; snd.nope();
    card(`<h2>Die Bahn ist voll</h2><p>Keine Murmel passt mehr in eine Röhre. Nimm ein paar Züge zurück oder fang neu an.</p><div class="row"><button class="alt" data-a="new">Neu</button><button class="go" data-a="undo">Zug zurück</button></div>`, a => a === 'new' ? start(save.lvl) : undo());
  }
}
function advance(dt) {
  time += dt;
  if (!over) { // die Bahn dreht immer
    let ds = SPEED * dt, ch = false; const ev = (e, t, m) => { ch = true; event(e, t, m); };
    while (ds > 1e-6) { const d = Math.min(DS, ds); step(g, d, ev); ds -= d; } if (ch) hud();
    if (ch) endT = 0;
  }
  pose(dt); grow(dt);
  for (let i = glows.length - 1; i >= 0; i--) { const w = glows[i]; w.userData.k -= dt * 2.5; w.material.opacity = Math.max(0, w.userData.k) * .6; if (w.userData.k <= 0) glows.splice(i, 1); }
  if (sel >= 0 && !glows.length) { const w = board.userData.tubes[sel].userData.glow; w.material.color.set('#12cfff'); w.material.opacity = .4; }
  if (!over && (won(g) || lost(g))) { endT += dt; if (endT > 1.6) { endT = 0; finish(); } } else endT = 0;
}
const active = () => $('veil').hidden;
let prev = 0, slow = 0, cnt = 0; const manual = !!window.handbetrieb;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - prev) / 1000); if (manual) return;
  // Zu langsam (unter ca. 35 Bildern je Sekunde)? Dann Auflösung stufenweise senken, weil die Bahn dauernd läuft
  if (t - prev < 250) { slow += t - prev; if (++cnt === 90) { if (slow / cnt > 28 && fine > .8) { fine = Math.min(fine, devicePixelRatio || 1) * .75; camera(); } slow = cnt = 0; } } prev = t;
  if (active()) dirty = 3; if (dirty > 0) { dirty--; advance(dt); gl.render(scene, cam); }
}

/* ---------- Eingabe ---------- */
const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), -.8), hit = new T.Vector3();
function pick(e) {
  ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); if (!ray.ray.intersectPlane(plane, hit)) return -1;
  board.worldToLocal(hit); const { tr } = g, v = hit.z;
  if (Math.abs(v) < kit.mouthV - .45 || Math.abs(v) > kit.endV + 1.2) return -1;
  let b = -1, d = tr.pitch / 2; tr.u.forEach((u, i) => { if (tr.side[i] === Math.sign(v) && Math.abs(u - hit.x) < d) { d = Math.abs(u - hit.x); b = i; } }); return b;
}
function unsel() { if (sel >= 0) board.userData.tubes[sel].userData.glow.material.opacity = 0; sel = -1; dirty = 3; }
$('view').addEventListener('pointerdown', e => { unsel(); press(pick(e)); });
addEventListener('keydown', e => {
  if (!$('veil').hidden) { if (e.key === 'Escape' && !over) close(); return; }
  const n = g.tr.n, d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (d) { const s = sel; unsel(); sel = s < 0 ? 0 : (s + d + n) % n; e.preventDefault(); }
  else if ((e.key === ' ' || e.key === 'Enter') && sel >= 0 && e.target.tagName !== 'BUTTON') { press(sel); e.preventDefault(); }
  else if (e.key === 'z' || e.key === 'Backspace') undo();
});
$('bUndo').onclick = undo; $('bNew').onclick = () => start(save.lvl);
$('bMenu').onclick = () => { if (over) return; card(`<h2>Testlevel</h2><div id="grid">${LEVELS.map((_, i) => `<button data-a="${i + 1}" class="${i + 1 === save.lvl ? 'cur' : ''}" aria-label="Level ${i + 1}">${i + 1}<small>${save.best[i + 1] ? save.best[i + 1] + ' Züge' : ''}</small></button>`).join('')}</div><div class="row"><button class="alt" data-a="x">Schließen</button></div>`, a => a === 'x' ? close() : start(+a)); };
function settings() {
  const o = (k, s) => `<button class="opt" data-a="${k}" aria-pressed="${save[k]}"><span>${s}</span><span>${save[k] ? 'An' : 'Aus'}</span></button>`;
  card(`<h2>Einstellungen</h2>${o('snd', 'Klänge')}${o('sym', 'Symbole auf den Murmeln')}<div class="row"><button class="go" data-a="x">Fertig</button></div>`, a => {
    if (a === 'x') return close(); save[a] = !save[a]; keep(); snd.sound.on = save.snd; if (a === 'snd') snd.wake();
    board.traverse(m => { if (m.userData.f) kit.look(m, save.sym); }); dirty = 3; settings();
  });
}
$('bSet').onclick = () => { if (!over) settings(); };

start(save.lvl); $('load').classList.add('off'); requestAnimationFrame(frame);
if (manual) window.spiel = { get g() { return g; }, get over() { return over; }, press, start, advance, undo, card: () => !$('veil').hidden && $('card').textContent, settled: () => settled(g), draw: () => gl.render(scene, cam), xy: t => { const v = new T.Vector3(g.tr.u[t], .8, g.tr.side[t] * (kit.mouthV + kit.slot(1))); board.localToWorld(v).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, LEVELS };
