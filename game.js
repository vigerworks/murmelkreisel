// Ablauf, Eingabe und Darstellung
import { T, makeKit, BALL, WORLDS, NAMES, COLORS, PLAIN } from './scene.js';
import { DS, neigung, gesperrt, ruht, alle, umfaerben, at, make, copy, cup, atHome, tap, canTap, canJar, canRail, BEREICH, WEG, canDisc, JAR, step, settled, won, lost, sackgasse, full, blocked, room, id, slot, tubeLen, waits, wendet, barred, STONE, ICE, schwer, frei, gewicht, kette } from './core.js';
import { tipp } from './hilfe.js';
import { LEVELS } from './levels.js';
import { PROBE } from './probe.js';
import { karte, bild, ANDENKEN } from './karte.js';
import * as snd from './sound.js';
import * as app from './app.js';

const ALL = [...LEVELS, ...PROBE]; // Probelevel hängen hinten an und zählen nicht zum Fortschritt
const $ = i => document.getElementById(i);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TEMPO = [['Ruhig', 8.5], ['Normal', 12.7], ['Schnell', 17]]; // Bahn: Einheiten je Sekunde
const speed = () => TEMPO[save.tempo][1], PACE = 8.5; // Kippen und Rollen laufen im selben Verhältnis schneller
const HOP = .24;            // Sekunden für einen Sprung zwischen Bahn und Röhre

/* ---------- Spielstand ---------- */
const KEY = 'murmelkreisel-4', save = { lvl: 1, open: 1, best: {}, snd: true, sym: false, tempo: 1, all: false };
try { // Einstellungen und freigeschaltete Level aus der vorigen Levelfassung übernehmen, Bestwerte nicht
  const { snd, sym, tempo, all, lvl, best } = JSON.parse(localStorage.getItem('murmelkreisel-3')) || {};
  if (best) Object.assign(save, { snd, sym, tempo, all, lvl, open: Math.min(LEVELS.length, Math.max(1, ...Object.keys(best).map(n => +n + 1))) });
} catch { }
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { }
if (!ALL[save.lvl - 1]) save.lvl = 1;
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
const hemi = new T.HemisphereLight('#ffffff', '#c98d62', .7); scene.add(sun, hemi);
const floor = new T.Mesh(new T.PlaneGeometry(90, 90), new T.ShadowMaterial({ opacity: .28 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.8; floor.receiveShadow = true; scene.add(floor);

let fine = 2, g = null, board = null, balls = new Map(), trophies = [], flying = [], ghosts = [], inTube = [], melting = new Set(), hist = [], over = false, sel = -1, dirty = 3, time = 0, turned = false;

/* ---------- Welt: Farben, Licht und schwebende Flocken ---------- */
let bits = null;
function world(w) {
  scene.background = new T.Color(w.bg); document.documentElement.style.setProperty('--bg', w.bg);
  scene.environmentIntensity = w.env; sun.color.set(w.sun); sun.intensity = w.power; hemi.color.set(w.sky);
  if (bits) { scene.remove(bits); bits.geometry.dispose(); bits.material.dispose(); bits = null; }
  if (!w.bits || calm) return; const [c, size, fall] = w.bits, p = []; for (let i = 0; i < 70; i++) p.push((Math.random() - .5) * 30, Math.random() * 8, (Math.random() - .5) * 34);
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); bits = new T.Points(geo, new T.PointsMaterial({ color: c, size, transparent: true, opacity: .8, depthWrite: false, map: dot })); bits.userData.fall = fall; scene.add(bits);
}
const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.arc(16, 16, 14, 0, 7); x.fill(); return new T.CanvasTexture(c); })();
function drift(dt) { if (!bits) return; const a = bits.geometry.attributes.position, f = bits.userData.fall; for (let i = 0; i < a.count; i++) { let y = a.getY(i) + f * dt; if (y < -.5) y += 8.5; if (y > 8) y -= 8.5; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(time * .8 + i) * dt * .25); } a.needsUpdate = true; }

/* ---------- Kamera: so nah wie möglich, Brett ganz im Bild ---------- */
function camera() {
  const W = innerWidth, H = innerHeight; if (!W || !H || !board) return;
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, fine)); gl.setSize(W, H, false);
  turned = H > W * 1.05; board.rotation.y = turned ? -Math.PI / 2 : 0; board.position.set(board.userData.mitte, 0, 0).applyAxisAngle(new T.Vector3(0, 1, 0), board.rotation.y);
  const { hu, hv } = board.userData, x = turned ? hv : hu, z = turned ? hu : hv, small = H < 520, T0 = small ? 60 : 72, B0 = small ? 62 : 88;
  cam.aspect = W / H; cam.setViewOffset(W, H, 0, (B0 - T0) / 2, W, H);
  const el = turned ? 1.22 : 1.1, fy = (H - T0 - B0) / H, dir = new T.Vector3(0, Math.sin(el), Math.cos(el)), v = new T.Vector3();
  const place = (d, c) => { cam.position.copy(dir).multiplyScalar(d); cam.position.z += c; cam.lookAt(0, 0, c); cam.updateMatrixWorld(); };
  const box = () => { let mx = 0, lo = 9, hi = -9; const t = Math.tan(cam.fov * Math.PI / 360); for (const a of [-1, 1]) for (const b of [-1, 1]) for (const y of [-.6, 1.1]) { v.set(a * x, y, b * z).applyMatrix4(cam.matrixWorldInverse); mx = Math.max(mx, Math.abs(v.x / -v.z) / t / cam.aspect); const q = v.y / -v.z / t; lo = Math.min(lo, q); hi = Math.max(hi, q); } return [mx, lo, hi]; };
  let a = 5, b = 120, c = 0;
  for (let i = 0; i < 30; i++) { const d = (a + b) / 2; for (let k = 0; k < 3; k++) { place(d, c); const [, lo, hi] = box(); c -= (lo + hi) / 2 * d * Math.tan(cam.fov * Math.PI / 360) / Math.sin(el); } place(d, c); const [mx, lo, hi] = box(); if (mx < .99 && (hi - lo) / 2 < fy) b = d; else a = d; }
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
const DEEP = 1.9, UP = .33, ROLL = 160; // Neigung gekippt (Bogenmaß), Rollbeschleunigung
// Wechsel zwischen Bahn und Röhre: Der Abstand zum neuen Ort (off) wird in HOP Sekunden abgebaut
function shift(o) { o.off.copy(o.m.position).sub(target(o)); o.k = 0; }
// Platz einer Röhre auf dem Brett. Auf dem Drehteller wandert er beim Drehen im Halbkreis und hebt dabei ab, damit nichts anstößt (h)
const halb = { x: 0, z: 0, dx: 0, dz: 0, h: 0 };
function stelle(t) {
  const m = board.userData.ort[t], q = board.userData.teller.find(q => q.k > 0 && (q.t === t || q.u === t)); if (!q) return m;
  const e = q.k * q.k * (3 - 2 * q.k), c = Math.cos(e * Math.PI), s = Math.sin(e * Math.PI), x = m.x - q.x, z = m.z - q.z; halb.x = q.x + x * c + z * s; halb.z = q.z - x * s + z * c; halb.dx = m.dx * c + m.dz * s; halb.dz = m.dz * c - m.dx * s; halb.h = Math.sin(e * Math.PI) * 1.25; halb.a = e * Math.PI; return halb;
}
function target(o) {
  if (o.cup >= 0) { const [s, ring] = cup(g, o.cup), [x, z, y] = at(g.tr, s, 0, ring); return goal.set(x, kit.CY + y, z); }
  if (o.jar) { // im Sammelglas; beim Kippen neigt es sich zur Bahn
    const J = g.tr.jar, q = board.userData.jar, [x, z] = q.userData.at[o.jar - 1], w = q.rotation.y, c = Math.cos(w), s = Math.sin(w); return goal.set(J.x + x * c + z * s, .78 + z * q.userData.tip * .5, J.z - x * s + z * c);
  }
  if (o.park) { const J = g.tr.jar, q = board.userData.rail, [x, z] = q.userData.at[o.park - 1], c = Math.cos(q.rotation.y), s = Math.sin(q.rotation.y); return goal.set(J.x + x * c + z * s, .9, J.z - x * s + z * c); }
  if (o.path > 0) { // über die Schienen nach hinten zur Durchlaufröhre
    const m = stelle(o.t), u = board.userData.tubes[o.t].userData, k = 1 - o.path, r = .1 + k * (u.len + .1), a = u.ang; return goal.set(m.x + m.dx * (Math.cos(a) * r - Math.sin(a) * 1.02), kit.MY + Math.sin(a) * r + Math.cos(a) * 1.02, m.z + m.dz * (Math.cos(a) * r - Math.sin(a) * 1.02));
  }
  const a = board.userData.tubes[o.t].userData.ang, m = stelle(o.t), u = board.userData.tubes[o.t].userData; let d = o.d, h = 0;
  if (u.spin > 0) { const f = u.spin * Math.PI, e = o.d - u.mid; d = u.mid + e * Math.cos(f); h = e * Math.sin(f) + lift(u); } // Röhre überschlägt sich gerade
  const r = Math.cos(a) * d - Math.sin(a) * h; return goal.set(m.x + m.dx * r, kit.MY + Math.sin(a) * d + Math.cos(a) * h - DEEP * (1 - u.rise) + (u.hoch || 0) + (m.h || 0), m.z + m.dz * r);
}
const lift = u => Math.sin(u.spin * Math.PI) * (u.mid + .1); // so hoch muss die Drehröhre, damit sie nicht ans Brett stößt
// Röhren neigen und Murmeln darin rollen lassen; sie stoßen an Ende, Nachbarn, Riegel und Mündung an
const sacht = (a, b, d) => a + Math.max(-d, Math.min(d, b - a));
function roll(dt) {
  board.userData.tubes.forEach(({ userData: { schloss: S, verbot: V } }, t) => { // Schilder: Wechselschloss und Sperrfarbe
    if (S.length) { for (const q of S) { q.k = sacht(q.k, Math.max(0, q.ziel), dt * 2.4); q.s = sacht(q.s ?? 1, q.da, dt * 3); q.b.position.x = q.li * (.25 - .65 * q.k); q.b.scale.setScalar(Math.max(.01, (.8 - .3 * q.k) * q.s)); } const s = S.schild.scale.x; S.schild.scale.setScalar(Math.max(.01, sacht(s, S.some(q => q.da) ? 1 : .01, dt * 2))); }
    if (V && !g.nie[t]) V.scale.setScalar(Math.max(.01, V.scale.x - dt * 3));
  });
  for (const q of board.userData.teller) if (q.k > 0) { q.k = Math.max(0, q.k - dt / .55); for (const t of [q.t, q.u]) { const m = stelle(t), p = board.userData.tubes[t], a = board.userData.ort[t]; p.position.set(m.x, 0, m.z); p.rotation.y = Math.atan2(a.dx, a.dz) + (m.a && q.k > 0 ? m.a : 0); } if (q.k <= 0 && q.ende) q.o.visible = false; }
  board.userData.tubes.forEach((p, t) => {
    const u = p.userData, list = inTube[t], pend = g.pend[t], cap = g.cap[t]; u.ang += ((pend ? UP : u.idle) - u.ang) * (1 - Math.exp(-dt * 12)); u.q.rotation.x = -u.ang;
    if (u.delay > 0) { if ((u.delay -= dt) <= 0 && u.sofort) { u.rise = 1; u.sofort = false; } } else if (u.rise < 1 && !g.veil[t]) u.rise = Math.min(1, u.rise + dt / .55); // Klappe auf, Röhre fährt hoch
    p.visible = u.rise > 0 && !u.weg; p.position.y = -DEEP * (1 - u.rise) + (u.hoch || 0) + (stelle(t).h || 0); if (u.hatch?.userData.schild) u.hatch.userData.schild.rotation.y = -board.rotation.y - p.rotation.y; if (u.hatch) { u.hatch.visible = u.rise < .4; u.hatch.scale.x = Math.max(.01, 1 - u.rise * 2.5); } u.bars.visible = !pend;
    if (u.bulb) { const on = g.flap[t] === 1; u.door += ((on ? 1 : 0) - u.door) * (1 - Math.exp(-dt * 11)); u.slats.forEach(o => o.position.z = o.userData.z[0] + (o.userData.z[1] - o.userData.z[0]) * u.door); u.bulb.material.color.set(on ? '#2ee06a' : '#ff2a2a'); u.bulb.material.emissive.set(on ? '#0f9a3c' : '#b00000'); }
    if (u.spin > 0) { u.spin = Math.max(0, u.spin - dt / .55); u.hub.rotation.x = -u.spin * Math.PI; u.hub.position.y = lift(u); if (u.spin > 0) return; }
    if (u.deckG) u.deckG.visible = !!g.deck[t];
    const held = pend && !u.flow ? list.length - pend : 0; u.gate.visible = held > 0; if (held) u.gate.position.z = slot(held - 1, cap) - .45;
    if (u.flow) { u.gate.visible = !pend; u.gate.position.z = .04; } // Durchlaufröhre: Riegel an der Mündung, alles rückt nach vorn
    const hit = o => { if (Math.abs(o.v) > 5) snd.knock(); o.v *= -.18; };
    for (const o of list) if (o.path > 0) { o.path -= dt / .3; o.v = 0; if (o.path <= 0) { o.path = .001; const from = target(o).clone(); o.path = 0; o.d = Math.max(u.len - .5, list.length > 1 ? list[1].d + .9 : 0); o.off.copy(from).sub(target(o)); o.k = 0; } }
    for (const o of list) { if (o.path > 0) continue; o.v += ROLL * -Math.sin(u.ang) * dt; o.d += o.v * dt; }
    list.forEach((o, j) => { const max = Math.min(slot(0, cap), j && !(list[j - 1].path > 0) ? list[j - 1].d - .9 : 99); if (o.path > 0) return; if (o.d > max && o.v > 0) { o.d = max; hit(o); } });
    for (let j = list.length - 1; j >= 0; j--) { const o = list[j]; if (o.path > 0) continue; const min = j < held ? slot(j, cap) : j === list.length - 1 ? .52 : list[j + 1].d + .9; if (o.d < min && o.v < 0) { o.d = min; hit(o); } }
    if (u.seal > 0 && (u.seal -= dt) <= 0) { u.ck.visible = true; snd.pop(u.n); }
  });
}
function pose(dt) {
  dt *= speed() / PACE;
  const sw = board.userData.sw; if (sw) { sw.k += ((g.cross ? 1 : 0) - sw.k) * (1 - Math.exp(-dt * 12)); sw.arrows.forEach(a => a.rotation.z = Math.PI * (1 - sw.k)); sw.halo.position.x = sw.cx * (1 - 2 * sw.k); }
  board.userData.rings.forEach((r, i) => { const [s, ring] = cup(g, i), [x, z, y] = at(g.tr, s, 0, ring); r.position.set(x, .65 + y, z); const q = board.userData.stones[i]; if (q) q.position.set(x, kit.CY + y, z); const l = board.userData.lids[i]; if (l) { l.position.set(x, kit.CY - .12 + y, z); l.userData.lock.rotation.y = -board.rotation.y; } });
  board.userData.gewichte.forEach((q, k) => { if (!q) return; const i = g.cups.indexOf(-2 - k); q.userData.k = Math.max(0, Math.min(1, (q.userData.k || 0) + (i < 0 ? -9 : 7) * dt)); q.visible = q.userData.k > 0; if (i >= 0) { const [s] = cup(g, i), [x, z, y] = at(g.tr, s); q.position.set(x, kit.CY - .12 + y, z); } q.scale.setScalar(Math.max(.01, q.userData.k)); });
  const ra = board.userData.rail; if (ra) { const u = ra.userData, on = !!g.sig; u.k = Math.max(0, u.k - dt * 2.5); u.lamp.material.color.set(on ? '#ffd000' : g.park.length ? '#2ee06a' : '#5a5f66'); u.lamp.material.emissive.set(on ? '#c89600' : g.park.length ? '#0f9a3c' : '#000000'); u.glow.material.opacity = Math.max(u.k * .6, on ? (calm ? .5 : .42 + .18 * Math.sin(time * 6)) : 0); if (u.k <= 0) u.glow.material.color.set('#ffd000'); }
  const jr = board.userData.jar; if (jr) { jr.userData.tip += ((g.jout ? .35 : 0) - jr.userData.tip) * (1 - Math.exp(-dt * 12)); jr.rotation.x = 0; jr.children.forEach(c => { if (c !== jr.userData.glow) { c.userData.y0 ??= c.position.y; c.position.y = c.userData.y0 + c.position.z * jr.userData.tip * .5; } }); if (jr.userData.k > 0) { jr.userData.k = Math.max(0, jr.userData.k - dt * 2.5); jr.userData.glow.material.opacity = jr.userData.k * .6; } }
  for (let r = dt; r > 1e-6; r -= 1 / 120) roll(Math.min(r, 1 / 120));
  const nx = board.userData.next; nx.visible = g.done < g.order.length; if (nx.visible) { const [x, , z] = board.userData.bowl(place0(g.order[g.done], g.done), board.userData.colors); nx.position.x = x; nx.position.z = z; nx.scale.setScalar(board.userData.mass * (calm ? 1 : 1 + .09 * Math.sin(time * 5))); }
  if (g.key) for (const o of balls.values()) if (o.m.userData.key) { const k = o.m.userData.key; k.rotation.y = .6 - board.rotation.y; k.scale.setScalar(calm ? 1.3 : 1.3 + .1 * Math.sin(time * 3)); }
  const mg = board.userData.magnet; if (mg) { // geladen pulsiert er, scharf leuchtet er kräftig, leer wird er grau
    const u = mg.userData, on = g.mag > 0 || flying.length, puls = calm ? .5 : .5 + .5 * Math.sin(time * (g.arm ? 9 : 4)); u.hot += ((on ? 1 : 0) - u.hot) * (1 - Math.exp(-dt * 6)); u.k = Math.max(0, u.k - dt * 2.5);
    const rest = g.load.some(c => c && !g.won.some(w => w.c === c)); u.red.color.set(on || rest ? '#e0182c' : '#7c7f86'); u.red.emissive.set('#ff2a10'); u.red.emissiveIntensity = u.hot * (g.arm ? .55 + .35 * puls : .18 + .22 * puls);
    if (u.k <= 0) u.glow.material.color.set('#39e0ff'); u.glow.material.opacity = Math.max(u.k * .6, u.hot * (g.arm ? .45 + .35 * puls : .12 + .2 * puls)); const nx = g.load.findIndex(c => c && !g.won.some(w => w.c === c)); u.cores.forEach((c, i) => c.visible = !on && i === nx);
  }
  for (let i = flying.length - 1; i >= 0; i--) { // Murmeln im Flug: im Bogen zum Magneten oder mit der oberen Röhre davon
    const f = flying[i]; f.k += dt / f.s; if (f.k < 0) continue; const k = Math.min(1, f.k), e = k * k * (3 - 2 * k), m = f.m; (m.userData.m ? place : (o, X, Y, Z) => { o.position.set(X, Y, Z); o.rotation.y = f.k * 7; })(m, f.a.x + (f.b.x - f.a.x) * e, f.a.y + (f.b.y - f.a.y) * e + Math.sin(k * Math.PI) * f.h, f.a.z + (f.b.z - f.a.z) * e); m.scale.setScalar(k > .8 ? Math.max(.01, (1 - k) * 5) : 1 + (f.gross || .25) * Math.sin(k * Math.PI));
    if (k >= 1) { m.parent?.remove(m); flying.splice(i, 1); snd.tick(); }
  }
  for (let i = wagen.length - 1; i >= 0; i--) { // Röhren im Glastunnel rücken auf oder schweben auf ihren Platz am Brett
    const w = wagen[i]; if (w.k >= 1) continue; w.k = Math.min(1, w.k + dt / w.s); const e = w.k * w.k * (3 - 2 * w.k); w.o.position.lerpVectors(w.a.p, w.b.p, e); w.o.position.y += Math.sin(w.k * Math.PI) * w.h; w.o.quaternion.slerpQuaternions(w.a.q, w.b.q, e); w.o.scale.setScalar(w.a.s + (w.b.s - w.a.s) * e);
    if (w.k >= 1 && w.weg) { board.remove(w.o); wagen.splice(i, 1); }
  }
  for (let i = ghosts.length - 1; i >= 0; i--) { const f = ghosts[i]; f.k += dt / .6; const k = Math.min(1, f.k); f.o.position.y = f.y + k * k * 5; f.o.scale.setScalar(Math.max(.01, 1 - k * k)); if (k >= 1) { f.o.parent?.remove(f.o); ghosts.splice(i, 1); } }
  for (const r of board.userData.rods) if (r.wippe) { // die leichtere Seite steht höher; umgelegt wird erst, wenn alles liegt
    if (r.n === undefined || ruht(g)) { const n = neigung(g, r.a); if (r.n !== undefined && n !== r.n) snd.lever(); r.n = n; r.zu = [gesperrt(g, r.a), gesperrt(g, r.b)]; }
    [r.a, r.b].forEach((t, k) => { const u = board.userData.tubes[t].userData, n = k ? -r.n : r.n, ziel = .3 - n * .3; u.hoch = u.hoch === undefined ? ziel : u.hoch + (ziel - u.hoch) * (1 - Math.exp(-dt * 9)); const m = r.e[k].material; m.color.set(r.zu[k] ? '#ff2a2a' : '#2ee06a'); m.emissive.set(r.zu[k] ? '#b00000' : '#0f9a3c'); });
  }
  for (const r of board.userData.rods) { // Stange folgt den beiden Röhrenenden
    const [p, q] = [r.a, r.b].map((t, k) => { const u = board.userData.tubes[t].userData, m = g.tr.tubes[t], l = u.len + .2 + (r.wippe ? (m.x < 0 ? .22 : .5) * Math.max(0, m.dx) : 0); /* nach unten zeigende Röhren: Lampe weiter außen, sonst verdeckt sie die hinterste Murmel */ return r.e[k].position.set(m.x + m.dx * Math.cos(u.ang) * l, kit.MY + (r.wippe ? .66 : .3) + (u.hoch || 0) + Math.sin(u.ang) * l, m.z + m.dz * Math.cos(u.ang) * l); });
    axis.subVectors(q, p); const l = axis.length(); r.m.position.addVectors(p, q).multiplyScalar(.5); r.m.scale.y = l; r.m.quaternion.setFromUnitVectors(Y, axis.multiplyScalar(1 / l));
  }
  for (let i = chains.length - 1; i >= 0; i--) { const c = chains[i]; if (c.los && (c.k += dt / .55) >= 1) { c.o.parent?.remove(c.o); c.o.dispose(); chains.splice(i, 1); continue; } c.pa = c.los ? c.pa : c.a.m.position.clone(); c.pb = c.los ? c.pb : c.b.m.position.clone(); kit.strecke(c.o, c.pa, c.pb, c.k); }
  for (const o of melting) { o.s -= dt * 2.2; o.m.scale.setScalar(Math.max(.01, o.s)); if (o.s <= 0) { o.m.parent?.remove(o.m); melting.delete(o); } }
  for (const o of balls.values()) { o.k = Math.min(1, o.k + dt / HOP); o.m.visible = o.cup >= 0 || !!o.jar || !!o.park || board.userData.tubes[o.t].userData.rise > 0; const q = target(o), e = (1 - o.k) ** 2; place(o.m, q.x + o.off.x * e, q.y + o.off.y * (1 - o.k * o.k), q.z + o.off.z * e); }
}
function grow(dt) { for (const f of trophies) if (f.k < 1) { f.wait -= dt; if (f.wait > 0) continue; f.k = Math.min(1, f.k + dt / .35); f.m.scale.setScalar(Math.max(.01, .78 * board.userData.mass * (1 + 2.2 * (f.k - 1) ** 3 + 1.2 * (f.k - 1) ** 2))); } }
const place0 = (c, k) => g.home.length ? g.home.indexOf(c) : k; // Mulde: beim Doppelring die der Farbe
function trophy(c, k, wait) { const b = kit.marble(c, save.sym), [x, y, z] = board.userData.bowl(k, board.userData.colors); b.position.set(x, y, z); b.scale.setScalar(wait ? .01 : .78 * board.userData.mass); b.children.forEach(s => { if (s.isSprite) s.position.copy(upL); }); board.add(b); if (wait) trophies.push({ m: b, k: 0, wait }); }

// Röhre samt Inhalt nach oben wegfliegen lassen, ihr Platz wird gleich neu besetzt
function fort(t, zu) {
  const p = board.userData.tubes[t], u = p.userData; u.ck.visible = !!zu; u.seal = 0; p.traverse(o => { o.sd = o.userData; o.userData = {}; }); const o = p.clone(); p.traverse(x => { x.userData = x.sd; delete x.sd; }); board.add(o); ghosts.push({ o, k: 0, y: o.position.y });
  for (const b of inTube[t]) { balls.delete(b.key); const a = b.m.position.clone(); flying.push({ m: b.m, a, b: a.clone().setY(a.y + 5), h: 0, k: 0, s: .55 }); } inTube[t] = [];
}

/* ---------- Ereignisse aus dem Spielkern ---------- */
function event(e, t, m) {
  if (e === 'out') { const o = inTube[t].pop(); o.path = 0; o.cup = g.cups.indexOf(m); shift(o); snd.tick(); }
  if (e === 'in') { const o = balls.get(id(m)); o.cup = -1; o.t = t; o.d = 0; o.v = 4; if (g.flow[t]) { o.path = 1; inTube[t].unshift(o); } else inTube[t].push(o); shift(o); snd.clack(); const a = g.tubes[t], c = m & 15; if (a.length === 4 && a.every(x => (x & 15) === c) && !atHome(g, t, c)) toast(`${NAMES[c]} ist vollständig, gehört aber auf den ${ringAdj(g.home.indexOf(c) % 2)} Ring.`, 3200); }
  if (e === 'jin') { const o = balls.get(id(m)); o.cup = -1; o.jar = g.jar.length; shift(o); snd.clack(); }
  if (e === 'jout') { const o = balls.get(id(m)); o.jar = 0; o.cup = g.cups.indexOf(m); shift(o); for (const b of balls.values()) if (b.jar) { const k = g.jar.findIndex(x => balls.get(id(x)) === b) + 1; if (k !== b.jar) { b.jar = k; shift(b); } } snd.tick(); }
  if (e === 'pin') { const o = balls.get(id(m)); o.cup = -1; o.park = g.park.length; shift(o); snd.clack(); }
  if (e === 'pout') { const o = balls.get(id(m)); o.park = 0; o.cup = g.cups.indexOf(m); shift(o); snd.tick(); for (const b of balls.values()) if (b.park) { const k = g.park.findIndex(x => balls.get(id(x)) === b) + 1; if (k !== b.park) { b.park = k; shift(b); } } }
  if (e === 'show') { const b = balls.get(id(m)).m; b.userData.hidden = false; kit.look(b, save.sym); snd.knock(); }
  if (e === 'thaw') { snd.crack(); for (const o of balls.values()) { const i = o.m.userData.ice; if (i && !(o.cup < 0 && !o.jar && !o.park && g.veil[o.t])) { melting.add({ m: i, s: 1 }); o.m.userData.ice = null; } } }
  if (e === 'kette') { const c = chains.find(c => c.nr === t); if (c) { c.los = true; for (const o of [c.a, c.b]) if (o.m.userData.reif) { melting.add({ m: o.m.userData.reif, s: 1 }); o.m.userData.reif = null; } } snd.crack(); toast('Die Kette ist aufgesprungen.', 1800); }
  if (e === 'swap') { for (const o of balls.values()) if (o.cup === t || o.cup === m) { o.cup = o.cup === t ? m : t; shift(o); } snd.tick(); }
  if (e === 'stone') { const q = board.userData.stones[t]; if (q) { melting.add({ m: q, s: 1 }); board.userData.stones[t] = null; } snd.crack(); }
  if (e === 'open') { const q = board.userData.lids[t]; if (q) { melting.add({ m: q, s: 1 }); board.userData.lids[t] = null; } snd.lever(); toast('Ein weiterer Platz auf der Bahn ist frei.', 2000); }
  if (e === 'deck') { // obere Röhre fliegt weg, die untere fährt hoch (m: die obere war fertig)
    fort(t, m); const u = board.userData.tubes[t].userData; u.ck.visible = false; u.rise = 0; if (!u.sofort) u.delay = 0; if (u.deckG) u.deckG.visible = false;
    g.won = g.won.map(w => w.t === t ? { ...w, t: -1 } : w); g.tubes[t].forEach((x, j) => { lay(x, t, j); }); for (const b of inTube[t]) b.m.position.copy(target(b)); orient(); snd.lever();
  }
  if (e === 'teller') { // halbe Drehung: Die Inhalte sind im Spielkern schon getauscht. Ab 100: Die vordere war fertig, fliegt weg, und die hintere bleibt vorn
    const ende = m > 99, u = m % 100, q = board.userData.teller.find(q => q.t === t), a = board.userData.tubes; if (ende) { fort(t, true); a[t].userData.ck.visible = false; a[u].userData.weg = q.ende = true; q.schild.visible = false; g.won = g.won.map(w => w.t === t ? { ...w, t: -1 } : w); }
    [inTube[t], inTube[u]] = [inTube[u], inTube[t]]; for (const k of [t, u]) for (const o of inTube[k]) o.t = k; const w = a[t].userData.ang; a[t].userData.ang = a[u].userData.ang; a[u].userData.ang = w; q.k = 1; snd.lever();
  }
  if (e === 'nach') { // die nächste Röhre aus dem Tunnel fliegt zum Platz t, die übrigen rücken auf
    const w = wagen.find(w => !w.weg && w.nr === 0), tb = board.userData.tubes[t], u = tb.userData; if (w) { w.weg = true; fahre(w, { p: new T.Vector3(tb.position.x, kit.MY, tb.position.z), q: new T.Quaternion().setFromAxisAngle(Y, tb.rotation.y).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -u.idle)), s: 1 }, .62, 2.6); }
    wagen.forEach(o => { if (!o.weg) { o.nr--; fahre(o, parkplatz(o.nr), .5, 0); } }); board.userData.tunnel.rahmen.visible = g.nach.length > 0; u.delay = .62; u.sofort = true; toast('Nachschub aus dem Tunnel!', 1600);
  }
  if (e === 'pull') { // t: Farbe, m: die vier Murmeln
    const J = g.tr.jar; m.forEach((x, i) => { const o = balls.get(id(x)), b = o ? o.m : kit.marble(x & 15, save.sym); if (o) { balls.delete(o.key); const l = inTube[o.t]?.indexOf(o); if (o.cup < 0 && l >= 0) inTube[o.t].splice(l, 1); } else { const k = lower.findIndex(a => a?.includes(x)), q = g.tr.tubes[Math.max(0, k)], n = warten.findIndex(a => a.includes(x)); board.add(b); b.position.set(q.x + q.dx * 2, .2, q.z + q.dz * 2); if (k < 0 && n >= 0) b.position.set(...board.userData.tunnel.ort(Math.min(n, g.nach.length))); }
      b.visible = true; b.userData.hidden = false; kit.look(b, save.sym); if (b.userData.ice) { melting.add({ m: b.userData.ice, s: 1 }); b.userData.ice = null; } flying.push({ m: b, a: b.position.clone(), b: new T.Vector3(J.x, 1, J.z), h: 3, k: -i * .16, s: .7 }); });
    if (board.userData.tunnel) schlange(); g.won = [...g.won, { c: t, t: -1 }]; trophy(t, g.done - 1, 1.2); snd.lever(); setTimeout(() => snd.pop(g.done), 900);
  }
  if (e === 'wechsel') board.userData.tubes.forEach((p, t) => { // Schloss springt weiter: die kleine Murmel rückt auf, Leisten und Ring nehmen ihre Farbe an
    const S = p.userData.schloss, L = g.wechsel[t] || []; if (!S.length || S.length - S.filter(q => !q.da).length === L.length) return; for (const q of S) { q.ziel = L.indexOf(q.c); if (q.ziel < 0) q.da = 0; } const q = S.find(q => q.c === L[0]); for (const [o, n] of p.userData.farbig) o.material = q ? q.m : n; if (!g.lock[t]) snd.lever();
  });
  if (e === 'platz') board.userData.rings.forEach((r, i) => { if (r.userData.farbe && !g.eigen[i]) { r.userData.farbe.visible = false; r.geometry = board.userData.rings.find(q => !q.userData.farbe).geometry; r.material = kit.mat.brass; } }); // Farbplatz ist jetzt für alle da
  if (e === 'load') { board.userData.magnet.userData.k = 1; snd.crack(); toast('Der Magnet ist geladen. Tippe ihn an und wähle dann eine Farbe.', 3600); }
  if (e === 'key') { // Schlüssel löst sich und fliegt zum abgeschlossenen Bereich
    const o = [...balls.values()].find(o => o.m.userData.key) || flying.find(f => f.m.userData.key), k = o?.m.userData.key, z = g.veil.map((v, i) => v === BEREICH ? g.tr.tubes[i] : 0).filter(Boolean); snd.crack(); toast('Der Schlüssel öffnet den verdeckten Bereich!', 2600);
    if (k && z.length) { const a = o.m.position.clone(); a.y += .5; o.m.remove(k); o.m.userData.key = null; board.add(k); const mi = f => z.reduce((s, m) => s + f(m), 0) / z.length; flying.push({ m: k, a, b: new T.Vector3(mi(m => m.x + m.dx * 2.1), .7, mi(m => m.z + m.dz * 2.1)), h: 2.6, k: 0, s: .62, gross: 1.5 }); }
  }
  if (e === 'wende') return umdrehen(m);
  if (e === 'rise' && m) board.userData.tubes[t].userData.delay = .5;
  if (e === 'rise') snd.lever();
  if (e === 'flap') snd.knock();
  if (e === 'turn') { const u = board.userData.tubes[t].userData; u.spin = 1; inTube[t].reverse(); for (const o of inTube[t]) { o.d = u.len - o.d; o.v = 0; } snd.lever(); }
  if (e === 'lock') {
    // Verdeckte Murmeln, die nie oben lagen, spätestens beim Verschließen aufdecken
    for (const x of m) { const b = balls.get(id(x))?.m; if (b?.userData.hidden) { b.userData.hidden = false; kit.look(b, save.sym); snd.knock(); } }
    const u = board.userData.tubes[t].userData; u.seal = .75; u.n = g.done; g.won = [...g.won, { c: m[0] & 15, t }]; trophy(m[0] & 15, place0(m[0] & 15, g.done - 1), .75); }
}

/* ---------- Hilfen ----------
   Extraplatz: save.plus = { n Level, v, h schon genutzt (vorn, hinten) }. Er bleibt auch nach „Neu“, bis ein anderes Level Hilfe braucht oder das Level geschafft ist */
const plus = () => save.plus?.n === save.lvl ? save.plus : { n: save.lvl, v: 0, h: 0 };
const mitPlus = lv => { const p = plus(); return { ...lv, c: lv.c + p.v, ...(lv.rs && { rs: { ...lv.rs, c: lv.rs.c + p.h } }) }; };
const seite = () => g.hinten || !ALL[save.lvl - 1].rs ? 'v' : 'h', platzFrei = () => !plus()[seite()];
function breiter(z) { z.eigen = [...z.eigen, ...Array(z.tr.rings).fill(0)]; const H = z.cups.length / z.tr.rings, a = []; const f = x => { const o = []; for (let r = 0; r < z.tr.rings; r++) o.push(...x.slice(r * H, (r + 1) * H), 0); return o; }; z.cups = f(z.cups); z.go = f(z.go); return z; }
function extraplatz() {
  if (dreh || won(g)) return; snd.wake(); if (!platzFrei()) { snd.nope(); return toast(`Den Extraplatz hast du ${ALL[save.lvl - 1].rs ? 'auf dieser Seite' : 'in diesem Level'} schon genutzt.`, 2800); }
  if (!settled(g)) { snd.nope(); return toast('Warte kurz, bis alle Murmeln liegen.', 2200); }
  const p = { ...plus() }, vorn = !!g.hinten; p[seite()] = 1; save.plus = p; keep(); $('veil').hidden = true; ratlos(); merk.clear(); sel = -1;
  hist = hist.map(z => !!z.hinten === vorn ? breiter(z) : z.hinten ? { ...z, hinten: { ...z.hinten, c: z.hinten.c + 1 } } : z); // auch nach „Zurück“ bis auf die Vorderseite bleibt der Platz hinten erhalten
  if (hinten && !vorn) hinten.g = breiter(copy(hinten.g)); build(breiter(copy(g))); snd.pop(3); $('track').classList.add('neu'); setTimeout(() => $('track').classList.remove('neu'), 1600);
  toast(`Ein Platz mehr auf ${g.tr.rings > 1 ? 'jedem Ring' : 'der Bahn'}. Er bleibt, bis du das Level geschafft hast.`, 3200); dirty = 3;
}
// Tipp: rat rechnet im Hintergrund, ziel ist das, was als Nächstes angetippt werden soll, weg die Zahl der Züge, die noch zurück müssen
let rat = null, ziel = -1, weg = 0; const merk = new Map();
const zeiger = new T.Mesh(new T.TorusGeometry(.62, .1, 12, 40).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#2be071', emissive: '#0f9a3c', roughness: .35 }));
function ratlos() { rat = null; ziel = -1; weg = 0; zeiger.removeFromParent(); $('bUndo').classList.remove('puls'); $('bTipp').classList.remove('denkt'); }
function fragen() { if (over || dreh || wendet(g) || rat) return; snd.wake(); ratlos(); rat = { p: null, t: 0 }; $('bTipp').classList.add('denkt'); dirty = 3; }
function raten(dt) { // je Bild höchstens 9 ms; gerechnet wird erst, wenn alles liegt
  if (!settled(g)) return; if ((rat.t += dt) > .6 && !rat.s) { rat.s = 1; toast('Ich überlege kurz …', 60000); }
  rat.p ??= tipp(g, hist, mitPlus(bunt), merk); const bis = performance.now() + 9; let r = {}; while (!r.done && performance.now() < bis) r = rat.p.next(); if (!r.done) return;
  ratlos(); toast(''); const { zug, zurueck } = r.value;
  if (zurueck) { weg = zurueck; $('bUndo').classList.add('puls'); snd.tick(); return toast(`Von hier geht es nicht mehr weiter. Nimm ${zurueck === 1 ? 'einen Zug' : zurueck + ' Züge'} zurück.`, 6000); }
  if (zug === undefined) return toast('Hier finde ich keinen sicheren Weg. Ein Extraplatz oder „Neu“ hilft.', 5000);
  ziel = zug; snd.tick(); const n = g.tr.n; board.add(zeiger); if (zug === n) toast('Stell zuerst die Weiche um.', 4000); if (zug === n + 1) toast('Tippe auf das Sammelglas.', 4000); if (zug === n + 2) toast('Tippe auf das Abstellgleis.', 4000); if (zug > n + 3) toast('Dreh den Teller. Danach zeigt dir der nächste Tipp, wie es weitergeht.', 4500); if (zug === n + 3) toast(g.arm ? 'Schalte den Magneten erst wieder aus.' : 'Tippe auf den Magneten und hol dir dann den nächsten Tipp.', 5000);
}
function zeigen() { // grüner Ring um die vorderste Murmel oder das Bedienteil, bei Röhren leuchtet auch der Boden
  const n = g.tr.n, ts = ziel > n + 3 && board.userData.teller.find(q => q.t === ziel - n - 4), m = ts ? ts.schild.position : ziel > n ? g.tr.jar : ziel === n ? { x: 0, z: 0 } : g.tr.tubes[ziel], d = ziel < n ? slot(Math.max(0, g.tubes[ziel].length - 1), g.cap[ziel]) : 0, h = calm ? 0 : Math.sin(time * 6); zeiger.position.set(m.x + (m.dx || 0) * d, kit.MY + .25, m.z + (m.dz || 0) * d); zeiger.scale.setScalar((ziel < n || ts ? 1 : ziel === n ? 3.2 : 2) * (1 + .07 * h));
  if (ziel < n) { const w = board.userData.tubes[ziel].userData.glow; w.material.color.set('#2be071'); w.material.opacity = calm ? .7 : .6 + .25 * Math.sin(time * 6); }
}

/* ---------- Wendebrett ----------
   Der Spielkern hat die Rückseite schon übernommen. Das alte Brett kippt weg, das neue kommt von unten; so lange ruht die Bahn und Tippen zählt nicht */
let dreh = null;
let hinten = null; // Rückseite beim Umdrehen: Stellung, Zurück-Schritte bis dahin und ob gerade schon einmal „Neu“ gedrückt wurde
function umdrehen(n) {
  ratlos(); const alt = board, von = cam.position.clone(); g.won = g.won.map(w => ({ ...w, t: -1 })); hinten = { g: copy(g), hist: hist.slice(), neu: false }; such = {}; unsel(); glows.length = 0; board = null; build(g);
  dreh = { alt, von, nach: cam.position.clone(), k: 0, um: new T.Group() }; scene.add(dreh.um); dreh.um.add(alt, board); drehen(0); snd.lever();
  toast(`Umgedreht! ${n === 1 ? 'Eine Murmel' : n + ' Murmeln'} in ${NAMES[g.mit0]} ${n === 1 ? 'ist' : 'sind'} mitgekommen.`, 3200);
}
function drehen(dt) {
  dreh.k = Math.min(1, dreh.k + dt / (calm ? .05 : 1.25)); const k = dreh.k, e = k * k * (3 - 2 * k), vorn = e < .5; dreh.alt.visible = vorn; board.visible = !vorn;
  dreh.um.rotation.x = (vorn ? e : e - 1) * Math.PI; dreh.um.position.y = Math.sin(e * Math.PI) * 1.5; dreh.um.scale.setScalar(1 - .14 * Math.sin(e * Math.PI)); cam.position.lerpVectors(dreh.von, dreh.nach, e); if (k >= 1) gedreht();
}
function gedreht() { if (!dreh) return; const { alt, um, nach } = dreh; dreh = null; alt.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); scene.remove(um); if (board) { board.visible = true; scene.add(board); } cam.position.copy(nach); dirty = 3; }

/* ---------- Ablauf ---------- */
let chains = []; // Ketten zwischen zwei Murmeln: { o Glieder, a, b Murmeln, nr, k Fortschritt beim Aufspringen }
// Glastunnel: wagen { o Modell, nr Platz in der Schlange, a, b Anfang und Ende der Fahrt, k Fortschritt, s Dauer, h Bogenhöhe, weg fliegt aufs Brett }
let wagen = [], warten = [];
const parkplatz = k => { const [x, y, z] = board.userData.tunnel.ort(k), l = tubeLen(4) * kit.KLEIN; return { p: new T.Vector3(x, y, z - l / 2 - .06), q: new T.Quaternion(), s: kit.KLEIN }; };
const fahre = (w, b, s, h) => { w.a = { p: w.o.position.clone(), q: w.o.quaternion.clone(), s: w.o.scale.x }; w.b = b; w.k = 0; w.s = s; w.h = h; };
function schlange() { // Schlange neu aufstellen
  for (const w of wagen) if (!w.weg) board.remove(w.o); wagen = wagen.filter(w => w.weg); warten = g.nach.map(a => a.slice());
  g.nach.forEach((a, nr) => { const o = board.userData.wagen(a), b = parkplatz(nr); o.position.copy(b.p); o.scale.setScalar(b.s); board.add(o); wagen.push({ o, nr, k: 1 }); }); board.userData.tunnel.rahmen.visible = g.nach.length > 0; orient();
}
let lower = []; // untere Röhren der Doppeldecker, für die Herkunft fliegender Murmeln
const add = m => { const b = kit.marble(m, save.sym); board.add(b); const o = { m: b, key: id(m), cup: -1, t: 0, d: 0, v: 0, k: 1, off: new T.Vector3() }; balls.set(id(m), o); if (schwer(g, m)) kit.panzer(b); if (g.hinten && (m & 15) === g.mit0) kit.wende(b); const kn = kette(g, m); if (kn) kit.reifen(b, kn); if (g.key && id(m) === g.key) { b.userData.key = kit.key(); b.add(b.userData.key); } return o; };
const lay = (m, t, j) => { const o = add(m); o.t = t; o.d = g.flow[t] && !g.lock[t] ? .52 + (g.tubes[t].length - 1 - j) * .9 : slot(j, g.cap[t]); const i = o.m.userData.ice; if (i) i.rotation.y = Math.atan2(g.tr.tubes[t].dx, g.tr.tubes[t].dz); inTube[t].push(o); };
function build(state) {
  gedreht(); if (board) { scene.remove(board); board.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
  const ganz = bunt, lv = ganz.rs && !state.hinten ? { ...ganz.rs, w: ganz.w } : ganz; g = state; g.mit0 = ganz.mit?.[0]; g.farben = alle(ganz).length / 4; /* beim Wendebrett beide Seiten, danach richtet sich die Ablage */ g.platz = (lv.nach || []).length; board = kit.table(g, WORLDS[lv.w], save.sym); melting.clear(); scene.add(board); balls = new Map(); trophies = []; flying = []; ghosts = []; lower = g.deck.slice(); wagen = []; warten = []; over = false;
  const colors = alle(ganz).length / 4; board.userData.colors = colors; for (let k = 0; k < colors; k++) { const [x, , z] = board.userData.bowl(k, colors); board.userData.dim(x, z, g.home[k] || g.order[k]); }
  inTube = g.tubes.map(() => []);
  g.tubes.forEach((a, t) => a.forEach((m, j) => lay(m, t, j))); g.cups.forEach((m, i) => { if (m > 0) add(m).cup = i; });
  g.jar.forEach((m, k) => { add(m).jar = k + 1; });
  g.park.forEach((m, k) => { add(m).park = k + 1; });
  g.won.forEach(({ c, t }, k) => { if (t >= 0) { for (let j = 0; j < 4; j++) lay(c + 64 * (1000 + k * 4 + j), t, j); board.userData.tubes[t].userData.ck.visible = true; } trophy(c, place0(c, k), 0); });
  for (const o of balls.values()) o.m.position.copy(target(o));
  chains = g.chains.map(([a, b, nr]) => { const o = kit.chain(nr); board.add(o); return { o, a: balls.get(a), b: balls.get(b), nr, k: 0 }; });
  if (board.userData.tunnel) schlange(); camera(); orient(); pose(0); hud();
}
function orient() { upL.copy(upW).applyAxisAngle(Y, -board.rotation.y); board.traverse(o => { if (o.userData.level !== undefined) o.rotation.y = -o.userData.level - board.rotation.y; if (o.isSprite) { o.position.copy(upL); if (o.userData.turn) o.position.applyAxisAngle(Y, -o.userData.turn); } }); }
addEventListener('resize', () => { if (board) { orient(); hud(); dirty = 3; } });
// „Neu“: auf der Rückseite des Wendebretts zuerst nur diese Seite, direkt noch einmal gedrückt das ganze Level
function neu() {
  if (!hinten || g.hinten || !ALL[save.lvl - 1].rs || hinten.neu) return start(save.lvl, true);
  ratlos(); $('veil').hidden = true; sel = -1; hist = hinten.hist.slice(); build(copy(hinten.g)); hinten.neu = true; hud(); snd.tick(); toast('Rückseite neu gestartet. Noch einmal „Neu“ führt zurück zur Vorderseite.', 4200);
}
let bunt = null; // das laufende Level in seinen zufälligen Farben; „Neu“ behält sie, jeder andere Start mischt frisch
function start(n, gleich) {
  hinten = null; ratlos();
  turns = 0; save.lvl = n; keep(); hist = []; sel = -1; if (!gleich || !bunt) { bunt = umfaerben(ALL[n - 1]); merk.clear(); } const s = make(mitPlus(bunt)); s.won = []; build(s);
  world(WORLDS[ALL[n - 1].w]);
  $('feuerwerk')?.remove(); $('veil').hidden = true; toast(!save.hilfe ? 'Neu: Die Glühlampe gibt dir einen Tipp, das Pluszeichen einmal je Level einen Platz mehr auf der Bahn.' : ALL[n - 1].h || (n % 10 === 1 ? 'Kapitel ' + WORLDS[ALL[n - 1].w].name : ''), 7500); $('bTurn').hidden = !g.lever; if (!save.hilfe) { save.hilfe = 1; keep(); } hud();
}
const ringAdj = k => (turned ? ['oberen', 'unteren'] : ['linken', 'rechten'])[k];
const ringNom = k => ringAdj(k).slice(0, -1); // „der obere Ring“
const ringName = k => (turned ? ['oben', 'unten'] : ['links', 'rechts'])[k]; // je nach Hoch- oder Querformat
let turns = 0; // Erklärung nur bei den ersten Malen je Level
function turn() { if (over || !g.lever) return; snd.wake(); push(); tap(g, g.tr.n); snd.lever(); toast(turns++ > 2 || save.lvl > 203 ? '' : `Alles, was du kippst, fährt jetzt auf den ${ringAdj(+g.cross)} Ring.`, 2400); hud(); dirty = 3; }
function pressJar() {
  if (over || !g.glass || g.jout) return; snd.wake(); const u = board.userData.jar.userData, glow = c => { u.glow.material.color.set(c); u.k = 1; dirty = 3; };
  if (!canJar(g)) { snd.nope(); glow('#ff3b2f'); return toast(!g.jar.length ? 'Das Sammelglas ist leer. Murmeln ohne passende Röhre rollen von selbst hinein.' : g.jin.length ? 'Warte kurz, es rollt noch etwas ins Glas.' : 'Die Bahn ist voll. Das Glas braucht mindestens einen freien Platz.', 2800); }
  push(); toast(''); tap(g, g.tr.n + 1); glow('#12cfff'); hud();
}
function pressRail() {
  if (over || !g.rail || g.pout) return; snd.wake(); const u = board.userData.rail.userData, glow = c => { u.glow.material.color.set(c); u.k = 1; dirty = 3; };
  if (!canRail(g)) { snd.nope(); glow('#ff3b2f'); return toast(g.pin.length || g.abs.some(Boolean) ? 'Warte kurz, es fährt noch etwas aufs Abstellgleis.' : 'Die Bahn ist voll. Für die Rückfahrt braucht es mindestens einen freien Platz.', 2800); }
  if (g.park.length) { push(); toast(''); tap(g, g.tr.n + 2); glow('#12cfff'); } else { ratlos(); tap(g, g.tr.n + 2); snd.lever(); toast(g.sig ? 'Signal an: Was du als Nächstes kippst, fährt aufs Abstellgleis.' : 'Signal aus.', 2600); } hud(); dirty = 3;
}
function pressMag() {
  if (over) return; snd.wake(); const u = board.userData.magnet.userData, glow = c => { u.glow.material.color.set(c); u.k = 1; dirty = 3; };
  if (!canTap(g, g.tr.n + 3)) { snd.nope(); glow('#ff3b2f'); const c = g.load.find(c => c && !g.won.some(w => w.c === c)); return toast(c ? `Der Magnet lädt sich auf, sobald ${NAMES[c]} fertig ist.` : 'Der Magnet ist verbraucht.', 2800); }
  ratlos(); tap(g, g.tr.n + 3); snd.lever(); toast(g.arm ? 'Tippe eine Röhre an: Alle vier Murmeln ihrer vordersten Farbe fliegen zum Magneten.' : 'Magnet aus.', 4000); dirty = 3;
}
function push() { ratlos(); if (hinten) hinten.neu = false; const c = copy(g); c.arm = 0; c.pend.fill(0); c.abs.fill(0); c.jout = c.pout = 0; hist.push(c); if (hist.length > 200) hist.shift(); }
function press(t) {
  if (dreh || wendet(g)) return; if (t === -2) return turn(); if (t === -3) return g.load.length ? pressMag() : g.rail ? pressRail() : pressJar();
  if (over || t < 0) return; snd.wake(); if (t > g.tr.n + 3) t = g.disc[t - g.tr.n - 4] - 1;
  if (g.pend[t] || g.lock[t] || g.up[t] > 0) return;
  if (g.disc[t] < 0) { // hintere Röhre auf dem Drehteller: Tippen dreht ihn
    if (g.disc[t] === WEG) return; const d = -g.disc[t] - 1; if (!canDisc(g, d)) { if (g.up[d] > 0) return; snd.nope(); flash(t, '#ff3b2f'); return toast(g.arm ? 'Der Magnet holt nur Farben, die vorn liegen. Schalte ihn aus, um den Teller zu drehen.' : 'Warte kurz, bis alle Murmeln liegen. Dann lässt sich der Teller drehen.', 2600); }
    push(); toast(''); tap(g, g.tr.n + 4 + d, event); hud(); return;
  }
  if (g.veil[t]) { snd.nope(); toast(g.veil[t] === BEREICH ? 'Dieser Bereich ist abgeschlossen. Lege die Murmel mit dem goldenen Schlüssel frei.' : `Diese Klappe öffnet sich, wenn ${NAMES[g.veil[t]]} fertig ist.`, 2500); return; }
  if (g.arm) { if (!canTap(g, t)) { snd.nope(); flash(t, '#ff3b2f'); return toast(g.tubes[t].length ? 'Warte kurz, bis alle Murmeln liegen.' : 'Diese Röhre ist leer. Wähle eine mit Murmeln.', 2200); } push(); toast(''); tap(g, t, event); flash(t, '#39e0ff'); hud(); return; } 
  const why = g.wippe[t] && g.tubes[t].length && !full(g) && !g.lock[t] ? !ruht(g) ? 'Warte kurz, bis alle Murmeln liegen. Dann stellt sich die Wippe ein.' : gesperrt(g, t) ? 'Diese Seite der Wippe ist zu leicht. Sie kippt nur, wenn ihre vorderste Murmel direkt zu einer gleichen rollen kann.' : '' : waits(g, t) ? `Diese Farbe wartet. Zuerst muss ${NAMES[g.order[g.done]]} fertig werden.` : g.flap[t] === 2 ? 'Die Klappe ist zu. Nach dem nächsten Zug ist sie offen.' : g.due[t] ? 'Warte kurz, die Röhre dreht sich gleich um.' : '';
  if (why) { snd.nope(); flash(t, '#ff3b2f'); return toast(why, 2600); }
  if (!canTap(g, t)) { snd.nope(); flash(t, '#ff3b2f'); if (g.tubes[t].length) toast(blocked(g, t) ? g.tr.rings < 2 ? full(g) ? 'Die Bahn ist voll.' : 'Der letzte freie Platz ist für eine andere Farbe reserviert.' : `Der ${ringNom(+g.cross)} Ring ist voll.${room(g, 1 - g.cross) > 0 ? ' Stell die Weiche um oder schaff dort Platz.' : ''}` : schwer(g, g.tubes[t].at(-1)) && frei(g) < 2 ? 'Die Stahlkugel braucht zwei freie Plätze auf der Bahn.' : kette(g, g.tubes[t].at(-1)) ? 'Diese Murmel hängt an der Kette. Leg erst ihr Gegenstück frei.' : !(g.tubes[t].at(-1) & ICE) ? 'Warte, bis die Zwillingsröhre fertig gekippt ist.' : 'Diese Murmel steckt im Eis. Mach erst eine Röhre fertig.', 2200); return; }
  push(); toast('');
  tap(g, t); flash(t, '#12cfff'); if (navigator.vibrate) try { navigator.vibrate(8); } catch { } hud();
}
function undo() { if (!hist.length) return; if (hinten) hinten.neu = false; toast(''); const rest = weg - 1; ratlos(); $('veil').hidden = true; const m = g.moves; build(hist.pop()); g.moves = m; hud(); snd.tick(); if (rest > 0) { weg = rest; $('bUndo').classList.add('puls'); toast(rest === 1 ? 'Noch einen Zug zurück.' : `Noch ${rest} Züge zurück.`, 4000); } }
const glows = [];
function flash(t, color) { const w = board.userData.tubes[t].userData.glow; w.material.color.set(color); w.userData.k = 1; glows.push(w); dirty = 3; }

const pipBg = c => c > PLAIN ? `repeating-linear-gradient(90deg,${COLORS[c]} 0 3px,#fff 3px 5px)` : COLORS[c];
function hud() {
  $('lvl').textContent = save.lvl > LEVELS.length ? 'Probe ' + (save.lvl - LEVELS.length) : ALL[save.lvl - 1].rs ? save.lvl + (g.hinten ? ' · vorn' : ' · hinten') : 'Level ' + save.lvl; const n = g.cups.filter(m => m > 0).length, b = g.cups.filter(m => m === STONE).length, C = g.cups.length;
  const two = g.tr.rings > 1, H = C / g.tr.rings, part = r => { const a = g.cups.slice(r * H, (r + 1) * H), n = a.filter(m => m > 0).length, w = a.filter(m => gewicht(m) >= 0).length, b = a.filter(m => m === STONE).length, z = a.map(barred).filter(Boolean); const F = g.eigen.slice(r * H, (r + 1) * H).map((c, i) => c && [c, a[i] > 0]).filter(Boolean), v = F.length, m = n - F.filter(x => x[1]).length; if (v) return F.map(([c, x]) => `<i class="r" style="${x ? 'background' : 'border'}-color:${COLORS[c]};${x ? 'border-color:#fff' : ''}"></i>`).join('') + Array.from({ length: H - v }, (_, i) => i >= H - v - z.length ? `<i class="z" style="background:${pipBg(z[i - H + v + z.length])}"></i>` : `<i class="${i < m ? 'f' : i >= H - v - z.length - b ? 's' : ''}"></i>`).join(''); // Farbplätze zuerst
    return a.map((_, i) => i >= H - z.length ? `<i class="z" style="background:${pipBg(z[i - H + z.length])}"></i>` : `<i class="${i < n ? 'f' : i < n + w ? 'g' : i >= H - z.length - b ? 's' : ''}"></i>`).join(''); };
  $('pips').innerHTML = part(0) + (two ? '<b></b>' + part(1) : ''); $('track').classList.toggle('warn', two ? [0, 1].some(r => g.cups.slice(r * H, (r + 1) * H).every(Boolean)) : g.cups.filter(Boolean).length >= C - 1 && n > 0); $('pips').className = C > 6 ? 'many' : '';
  $('track').setAttribute('aria-label', `${n + g.cups.filter(m => gewicht(m) >= 0).length} von ${C} Schalen auf der Bahn belegt${b ? `, ${b} durch Steine blockiert` : ''}${g.cups.some(barred) ? `, ${g.cups.filter(barred).length} noch gesperrt` : ''}`); $('bUndo').disabled = !hist.length; $('bPlatz').classList.toggle('leer', !platzFrei());
  board.userData.chevs.forEach(c => c.rotation.z = g.dir > 0 ? 0 : Math.PI); $('turnT').textContent = 'nach ' + ringName(+g.cross); $('bTurn').querySelector('svg').style.transform = `rotate(${(turned ? -90 : 180) + (g.cross ? 180 : 0)}deg)`; $('bTurn').setAttribute('aria-label', 'Weiche, zeigt nach ' + ringName(+g.cross));
}
let tt; function toast(s, ms = 2500) { clearTimeout(tt); const e = $('toast'); if (!s) return e.classList.remove('show'); e.textContent = s; e.classList.add('show'); tt = setTimeout(() => e.classList.remove('show'), ms); }
function card(html, on) { $('card').innerHTML = html; $('veil').hidden = false; toast(''); $('card').onclick = e => { const b = e.target.closest('[data-a]'); if (b) on(b.dataset.a); }; $('card').focus(); }
const close = () => { $('veil').hidden = true; };

let endT = 0, such = {};
// Zum Abschluss des letzten Levels: Feuerwerk über dem ganzen Bild
function feuerwerk() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const c = document.createElement('canvas'), x = c.getContext('2d'), P = [], t0 = performance.now(); c.id = 'feuerwerk'; c.width = innerWidth; c.height = innerHeight; document.body.append(c); let next = 0, alt = t0;
  const bild = t => {
    const dt = Math.min(.05, (t - alt) / 1000), s = (t - t0) / 1000; alt = t; x.clearRect(0, 0, c.width, c.height);
    if (s > next && s < 11) { next = s + .25 + Math.random() * .4; const X = c.width * (.12 + Math.random() * .76), Y = c.height * (.1 + Math.random() * .5), f = COLORS[1 + Math.random() * PLAIN | 0], v = 120 + Math.random() * 160; for (let i = 0; i < 60; i++) { const a = i / 60 * 2 * Math.PI, w = v * (.55 + Math.random() * .5); P.push({ x: X, y: Y, u: Math.cos(a) * w, v: Math.sin(a) * w, l: 1, f, r: 2 + Math.random() * 3 }); } if (Math.random() < .5) snd.pop(1 + Math.random() * 8 | 0); }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.l -= dt * .6; if (p.l <= 0) { P.splice(i, 1); continue; } p.u *= 1 - dt * 1.4; p.v = p.v * (1 - dt * 1.4) + 70 * dt; p.x += p.u * dt; p.y += p.v * dt; x.globalAlpha = Math.min(1, p.l * 1.6); x.fillStyle = p.f; x.beginPath(); x.arc(p.x, p.y, p.r * (.5 + p.l * .5), 0, 7); x.fill(); }
    if (s < 13.5 && c.isConnected) requestAnimationFrame(bild); else c.remove();
  }; requestAnimationFrame(bild);
}
function finish() {
  if (won(g)) {
    over = true; const n = save.lvl, b = save.best[n]; if (save.plus?.n === n) delete save.plus; const rec = !b || g.moves < b; if (rec && n <= LEVELS.length) save.best[n] = g.moves; if (n <= LEVELS.length) save.open = Math.max(save.open, Math.min(LEVELS.length, n + 1)); keep(); snd.fanfare(); const last = n === LEVELS.length, probe = n > LEVELS.length, k = !probe && (n % 10 === 0 || last) ? (n - 1) / 10 | 0 : -1; if (last || n === 500) feuerwerk();
    // Kapitelende: das Andenken der Welt überreichen
    const titel = last ? `Alle ${LEVELS.length} Level geschafft!` : k < 0 ? 'Geschafft!' : kapitel(k).name + ' geschafft!', text = n === 500 ? '<p>Du hast den Goldenen Palast erobert und jede Murmel an ihren Platz gebracht. Respekt! Jetzt wartet die Weltreise auf dich.</p>' : last ? '<p>Du bist am Ende des Weges angekommen. Die Reise geht bald weiter.</p>' : '';
    card(`${k < 0 ? `<h2>${titel}</h2>` : `<div class="kopf voll"><span class="mund">${bild(k, 54)}</span><div><h2>${titel}</h2><p>Dein Andenken: ${ANDENKEN[k][0]}</p></div></div>`}${text}<p>${g.moves} Züge${probe ? '.' : rec ? (b ? ', neuer Bestwert!' : '.') : `, dein Bestwert ist ${b}.`}</p><div class="row"><button class="alt" data-a="again">Nochmal</button>${k < 0 ? '' : `<button class="${last ? 'go' : 'alt'}" data-a="karte">Weltkarte</button>`}${last ? '' : '<button class="go" data-a="next">Weiter</button>'}</div>`, a => { start(a === 'again' || last ? n : n === ALL.length ? LEVELS.length + 1 : n + 1); if (a === 'karte') atlas(); });
  } else {
    over = true; snd.nope();
    card(`<h2>${g.tr.rings < 2 && full(g) ? 'Die Bahn ist voll' : 'Nichts geht mehr'}</h2><p>${full(g) ? g.tr.rings > 1 ? 'Beide Ringe sind voll, auch die Weiche hilft nicht mehr.' : 'Keine Murmel passt mehr in eine Röhre.' : 'Keine Röhre lässt sich mehr kippen.'} Nimm ein paar Züge zurück oder fang neu an.</p><div class="row"><button class="alt" data-a="new">Neu</button>${platzFrei() ? '<button class="alt" data-a="platz">Extraplatz</button>' : ''}<button class="go" data-a="undo">Zug zurück</button></div>`, a => a === 'new' ? neu() : a === 'platz' ? extraplatz() : undo());
  }
}
function advance(dt) {
  time += dt;
  if (dreh) drehen(dt); else if (!over) { // die Bahn dreht immer
    let ds = speed() * dt, ch = false; const ev = (e, t, m) => { ch = true; event(e, t, m); };
    while (ds > 1e-6) { const d = Math.min(DS, ds); step(g, d, ev); ds = dreh ? 0 : ds - d; } if (ch) hud();
    if (ch) endT = 0;
  }
  pose(dt); grow(dt); drift(dt);
  for (let i = glows.length - 1; i >= 0; i--) { const w = glows[i]; w.userData.k -= dt * 2.5; w.material.opacity = Math.max(0, w.userData.k) * .6; if (w.userData.k <= 0) glows.splice(i, 1); }
  board.userData.tubes.forEach((p, t) => { const w = p.userData.glow; if (t === sel || t === ziel || glows.includes(w)) return; const on = waits(g, t); if (on) w.material.color.set('#ffb300'); w.material.opacity = on ? .55 : 0; });
  if (sel >= 0 && !glows.length) { const w = board.userData.tubes[sel].userData.glow; w.material.color.set('#12cfff'); w.material.opacity = .4; }
  if (rat && !dreh) raten(dt); if (ziel >= 0) zeigen();
  // Festgefahren? Im Hintergrund prüfen, höchstens 3 ms je Bild, und dann nur einen Hinweis geben
  if (g.moves !== such.m || g !== such.g) such = { g, m: g.moves, p: null, fertig: false };
  if (!over && !dreh && !rat && !such.fertig && settled(g) && !won(g) && !lost(g)) {
    such.p ??= sackgasse(copy(g)); const bis = performance.now() + 3; let r = {}; while (!r.done && performance.now() < bis) r = such.p.next();
    if (r.done) { such.fertig = true; if (r.value) { snd.nope(); toast('Hier geht es nicht mehr weiter. Nimm ein paar Züge zurück oder hol dir einen Tipp.', 6000); } }
  }
  if (!over && (won(g) || lost(g))) { endT += dt; if (endT > 1.6) { endT = 0; finish(); } } else endT = 0;
}
const active = () => $('veil').hidden && $('karte').hidden;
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
  board.worldToLocal(hit); if (g.tr.rings > 1 && Math.abs(hit.x) < .75 && Math.abs(hit.z) < 2.7) return -2; if ((g.glass || g.rail || g.load.length) && Math.hypot(hit.x - g.tr.jar.x, hit.z - g.tr.jar.z) < JAR + .25) return -3; let b = -1, best = 1.15;
  g.tr.tubes.forEach((m, i) => { const x = hit.x - m.x, z = hit.z - m.z, l = tubeLen(g.cap[i]), a = Math.min(l, Math.max(.3, x * m.dx + z * m.dz)), q = Math.hypot(x - m.dx * a, z - m.dz * a); if (q < best) { best = q; b = i; } }); return b;
}
function unsel() { if (sel >= 0) board.userData.tubes[sel].userData.glow.material.opacity = 0; sel = -1; dirty = 3; }
$('view').addEventListener('pointerdown', e => { unsel(); press(pick(e)); });
addEventListener('keydown', e => {
  if (!$('veil').hidden) { if (e.key === 'Escape' && !over) close(); return; }
  if (!$('karte').hidden) { if (e.key === 'Escape') zuKarte(); return; }
  const n = g.tr.n, d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (d) { const s = sel; unsel(); sel = s < 0 ? 0 : (s + d + n) % n; e.preventDefault(); }
  else if ((e.key === ' ' || e.key === 'Enter') && sel >= 0 && e.target.tagName !== 'BUTTON') { press(sel); e.preventDefault(); }
  else if (e.key === 'z' || e.key === 'Backspace') undo(); else if (e.key === 't') fragen(); else if (e.key === 'p') extraplatz(); else if (e.key === 'w') turn(); else if (e.key === 'g') g.load.length ? pressMag() : g.rail ? pressRail() : pressJar();
});
$('bUndo').onclick = undo; $('bTurn').onclick = turn; $('bNew').onclick = neu; $('bTipp').onclick = fragen; $('bPlatz').onclick = extraplatz;
// Offen ist ein Level, wenn das vorige gelöst ist; in den Einstellungen lassen sich alle öffnen
const isOpen = n => save.all || n > LEVELS.length || n <= save.open || !!save.best[n - 1];
const done = n => !!save.best[n] || n < save.open, KAP = Math.ceil(LEVELS.length / 10), REISE = 50; // REISE: erste Welt der Weltreise
const kapitel = i => { const v = i * 10 + 1, b = Math.min(LEVELS.length, v + 9); let gut = 0; for (let n = v; n <= b; n++) if (done(n)) gut++; return { v, b, gut, alle: b - v + 1, name: WORLDS[LEVELS[v - 1].w].name }; };
function atlas() { // Weltkarte öffnen; sie rollt zur Station des aktuellen Levels
  if (over) return; const da = Math.min(KAP - 1, (save.lvl - 1) / 10 | 0), orte = Array.from({ length: KAP }, (_, i) => { const k = kapitel(i); return { ...k, bg: WORLDS[LEVELS[k.v - 1].w].bg, offen: isOpen(k.v), hier: i === da }; }), m = karte(orte, REISE);
  $('stand').textContent = `${orte.reduce((s, o) => s + o.gut, 0)} von ${LEVELS.length} Leveln gelöst, ${m.fertig} Andenken`; $('rolle').innerHTML = m.html; $('karte').hidden = false; toast(''); $('rolle').scrollTop = m.y(da) - $('rolle').clientHeight * .55; $('rolle').focus();
}
function zuKarte() { $('karte').hidden = true; dirty = 3; }
function ort(i) { // eine Station: ihre zehn Level
  const k = kapitel(i), item = n => { const b = save.best[n]; return `<button data-a="${n}" class="${n === save.lvl ? 'cur' : done(n) ? 'ok' : ''}" ${isOpen(n) ? '' : 'disabled'} aria-label="Level ${n}${done(n) ? ', gelöst' : isOpen(n) ? '' : ', gesperrt'}">${n}<small>${b ? b + ' Züge' : ''}</small></button>`; };
  let h = ''; for (let n = k.v; n <= k.b; n++) h += item(n); const voll = k.gut === k.alle;
  card(`<div class="kopf ${voll ? 'voll' : 'matt'}"><span class="mund">${bild(i, 54)}</span><div><h2>${k.name}</h2><p>${voll ? 'Andenken: ' + ANDENKEN[i][0] : `${k.gut} von ${k.alle} gelöst`}</p></div></div><div class="grid">${h}</div><div class="row"><button class="alt" data-a="x">Zur Karte</button></div>`, a => { if (a === 'x') return close(); zuKarte(); start(+a); });
}
$('bMenu').onclick = atlas; $('bZu').onclick = zuKarte;
$('rolle').onclick = e => { const b = e.target.closest('.ort'); if (!b) return; const i = +b.dataset.w; if (isOpen(i * 10 + 1)) ort(i); else { toast(`${kapitel(i).name} öffnet sich, sobald Level ${i * 10} geschafft ist.`, 2600); } };
function settings() {
  const o = (k, s) => `<button class="opt" data-a="${k}" aria-pressed="${save[k]}"><span>${s}</span><span>${save[k] ? 'An' : 'Aus'}</span></button>`, tempo = `<button class="opt" data-a="tempo"><span>Tempo der Bahn</span><span>${TEMPO[save.tempo][0]}</span></button>`;
  card(`<h2>Einstellungen</h2>${tempo}${o('snd', 'Klänge')}${o('sym', 'Symbole auf den Murmeln')}${o('all', 'Alle Level öffnen')}${app.installable() ? '<button class="opt" data-a="app"><span>Als App installieren</span><span>Los</span></button>' : ''}${PROBE.length ? '<button class="opt" data-a="probe"><span>Neue Elemente testen</span><span>Los</span></button>' : ''}<button class="opt" data-a="such"><span>Version <span id="ver"></span></span><span>Update suchen</span></button><div class="row"><button class="go" data-a="x">Fertig</button></div>`, a => {
    if (a === 'x') return close(); if (a === 'probe') return start(LEVELS.length + 1); if (a === 'app') { close(); return app.install(); } if (a === 'such') { app.search(); close(); return toast('Suche läuft. Gibt es etwas Neues, erscheint oben ein Knopf.', 4000); } save[a] = a === 'tempo' ? (save.tempo + 1) % 3 : !save[a]; keep(); snd.sound.on = save.snd; if (a === 'snd') snd.wake();
    board.traverse(m => { if (m.userData.f) kit.look(m, save.sym); }); dirty = 3; settings();
  });
  app.version().then(v => { const e = $('ver'); if (e) e.textContent = v; });
}
$('bSet').onclick = () => { if (!over) settings(); };

app.offline(() => { $('upd').hidden = false; }); $('upd').onclick = () => location.reload();
start(save.lvl); $('load').classList.add('off'); requestAnimationFrame(frame);
if (manual) window.spiel = { atlas, ort, finish, save, get g() { return g; }, get over() { return over; }, press: t => t > g.tr.n + 3 ? press(t) : t > g.tr.n + 2 ? pressMag() : t > g.tr.n + 1 ? pressRail() : t > g.tr.n ? pressJar() : t === g.tr.n ? turn() : press(t), start, advance, undo, fragen, extraplatz, get ziel() { return ziel; }, get weg() { return weg; }, get rat() { return !!rat; }, card: () => !$('veil').hidden && $('card').textContent, settled: () => !dreh && settled(g), get dreh() { return dreh; }, draw: () => gl.render(scene, cam), xy: t => { const m = t > g.tr.n ? { x: g.tr.jar.x, z: g.tr.jar.z, dx: 0, dz: 0 } : g.tr.tubes[t], d = t > g.tr.n ? 0 : slot(1, g.cap[t]), v = new T.Vector3(m.x + m.dx * d, .8, m.z + m.dz * d); board.localToWorld(v).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, balls: () => [...balls.values()], LEVELS: ALL };
