// Ablauf, Eingabe und Darstellung
import { T, makeKit, BALL } from './scene.js';
import { DS, at, make, copy, tap, canTap, step, settled, won, lost, full, top } from './core.js';
import { LEVELS } from './levels.js';
import * as snd from './sound.js';

const $ = i => document.getElementById(i);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPEED = 8.5;          // Bahn: Einheiten je Sekunde
const HOP = .3;             // Sekunden für einen Sprung zwischen Bahn und Röhre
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

let g = null, board = null, balls = new Map(), trophies = [], hist = [], over = false, sel = -1, dirty = 3, time = 0, turned = false;

/* ---------- Kamera: so nah wie möglich, Brett ganz im Bild ---------- */
function camera() {
  const W = innerWidth, H = innerHeight; if (!W || !H || !board) return;
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(W, H, false);
  turned = H > W * 1.05; board.rotation.y = turned ? -Math.PI / 2 : 0;
  const { hu, hv } = board.userData, x = turned ? hv : hu, z = turned ? hu : hv, small = H < 520, T0 = small ? 60 : 72, B0 = small ? 62 : 88;
  cam.aspect = W / H; cam.setViewOffset(W, H, 0, (B0 - T0) / 2, W, H);
  const el = turned ? 1.22 : 1.1, fy = (H - T0 - B0) / H, dir = new T.Vector3(0, Math.sin(el), Math.cos(el)), v = new T.Vector3();
  const place = (d, c) => { cam.position.copy(dir).multiplyScalar(d); cam.position.z += c; cam.lookAt(0, 0, c); cam.updateMatrixWorld(); };
  const box = () => { let mx = 0, lo = 9, hi = -9; const t = Math.tan(cam.fov * Math.PI / 360); for (const a of [-1, 1]) for (const b of [-1, 1]) for (const y of [-.7, 1]) { v.set(a * x, y, b * z).applyMatrix4(cam.matrixWorldInverse); mx = Math.max(mx, Math.abs(v.x / -v.z) / t / cam.aspect); const q = v.y / -v.z / t; lo = Math.min(lo, q); hi = Math.max(hi, q); } return [mx, lo, hi]; };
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
function move(o, where) { if (o.where === where) return; o.where = where; o.from.copy(o.m.position); o.k = 0; }
function target(o) {
  const w = o.where;
  if (w[0] === 'c') { const [x, z] = at(g.tr, g.ph + w.slice(1) * g.tr.len / g.cups.length); return goal.set(x, kit.TY, z); }
  const [t, j] = w.slice(1).split(',').map(Number); return goal.set(g.tr.u[t], kit.TY, g.tr.side[t] * kit.slotV(j));
}
function locate() {
  g.tubes.forEach((a, t) => { const p = g.pend[t]; a.forEach((m, j) => { const b = balls.get(m); if (b) move(b, 't' + t + ',' + (j >= a.length - p ? 4 - (a.length - j) : j)); }); });
  g.cups.forEach((m, i) => { const b = m && balls.get(m); if (b) move(b, 'c' + i); });
}
function pose(dt) {
  locate();
  const s = g.tr.len / g.cups.length; board.userData.rings.forEach((r, i) => { const [x, z] = at(g.tr, g.ph + i * s); r.position.x = x; r.position.z = z; });
  for (const o of balls.values()) {
    const q = target(o);
    if (o.k < 1) { o.k = Math.min(1, o.k + dt / HOP); const e = 1 - (1 - o.k) ** 2; place(o.m, o.from.x + (q.x - o.from.x) * e, q.y, o.from.z + (q.z - o.from.z) * e); }
    else place(o.m, q.x, q.y, q.z);
    o.m.userData.s.position.copy(upL);
  }
}
function fly(dt) {
  for (const f of trophies) {
    if (f.k >= 1) continue; f.wait -= dt; if (f.wait > 0) continue;
    f.k = Math.min(1, f.k + dt / (calm ? .15 : .55)); const k = f.k, e = k * k * (3 - 2 * k);
    place(f.m, f.a.x + (f.b.x - f.a.x) * e, f.a.y + (f.b.y - f.a.y) * e + Math.sin(k * Math.PI) * 2.4, f.a.z + (f.b.z - f.a.z) * e);
    if (k === 1) { if (f.keep) { f.m.scale.setScalar(.84); snd.pop(f.n); } else board.remove(f.m); }
  }
}

/* ---------- Ereignisse aus dem Spielkern ---------- */
function event(e, t, m) {
  if (e === 'out') snd.tick();
  if (e === 'in') snd.clack();
  if (e === 'lock') {
    const n = g.done - 1, all = board.userData.colors, [x, y] = board.userData.bowl(n, all);
    m.forEach((id, j) => {
      const o = balls.get(id); balls.delete(id);
      trophies.push({ m: o.m, a: new T.Vector3(g.tr.u[t], kit.TY, g.tr.side[t] * kit.slotV(j)), b: new T.Vector3(x, y, 0), k: 0, wait: HOP + (3 - j) * .07, keep: j === 0, n });
    });
  }
}

/* ---------- Ablauf ---------- */
function build(state) {
  if (board) { scene.remove(board); board.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
  const lv = LEVELS[save.lvl - 1]; g = state; board = kit.table(lv.t.length, lv.c); scene.add(board); balls = new Map(); trophies = []; over = false;
  const colors = lv.t.flat().length / 4; board.userData.colors = colors; for (let k = 0; k < colors; k++) board.userData.dim(board.userData.bowl(k, colors)[0]);
  const add = m => { const b = kit.marble(m & 15, save.sym); board.add(b); const o = { m: b, where: '', from: new T.Vector3(), k: 1 }; balls.set(m, o); return o; };
  g.tubes.forEach(a => a.forEach(add)); g.cups.forEach(m => m && add(m)); locate();
  for (const o of balls.values()) { o.k = 1; o.m.position.copy(target(o)); }
  g.won?.forEach((c, k) => { const b = kit.marble(c, save.sym), [x, y] = board.userData.bowl(k, colors); b.position.set(x, y, 0); b.scale.setScalar(.84); board.add(b); });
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
  board.userData.tubes.forEach((q, t) => q.userData.ck.visible = g.lock[t]);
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
  time += dt; const before = g.done;
  if (!over && (g.cups.some(Boolean) || g.pend.some(Boolean))) {
    let ds = SPEED * dt, ch = false; const ev = (e, t, m) => { ch = true; if (e === 'lock') g.won = [...g.won, m[0] & 15]; event(e, t, m); };
    while (ds > 1e-6) { const d = Math.min(DS, ds); step(g, d, ev); ds -= d; } if (ch) hud();
    if (before !== g.done || ch) endT = 0;
  }
  pose(dt); fly(dt);
  for (let i = glows.length - 1; i >= 0; i--) { const w = glows[i]; w.userData.k -= dt * 2.5; w.material.opacity = Math.max(0, w.userData.k) * .6; if (w.userData.k <= 0) glows.splice(i, 1); }
  if (sel >= 0 && !glows.length) { const w = board.userData.tubes[sel].userData.glow; w.material.color.set('#12cfff'); w.material.opacity = .4; }
  if (!over && (won(g) || lost(g))) { endT += dt; if (endT > 1.1) { endT = 0; finish(); } } else endT = 0;
}
const active = () => !over && (g.cups.some(Boolean) || g.pend.some(Boolean) || won(g)) || trophies.some(f => f.k < 1) || glows.length || [...balls.values()].some(o => o.k < 1);
let prev = 0; const manual = !!window.handbetrieb;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - prev) / 1000); prev = t; if (manual) return;
  if (active()) dirty = 3; if (dirty > 0) { dirty--; advance(dt); gl.render(scene, cam); }
}

/* ---------- Eingabe ---------- */
const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), -.45), hit = new T.Vector3();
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
if (manual) window.spiel = { get g() { return g; }, get over() { return over; }, press, start, advance, undo, card: () => !$('veil').hidden && $('card').textContent, settled: () => settled(g), draw: () => gl.render(scene, cam), xy: t => { const v = new T.Vector3(g.tr.u[t], .45, g.tr.side[t] * kit.slotV(1)); board.localToWorld(v).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, LEVELS };
