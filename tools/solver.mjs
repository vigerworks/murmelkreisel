import { lohnt, alle, kette, schwer, track, tubeLen, atHome, make, copy, tap, canTap, rest, won, lost, step, DS, HID, ICE } from '../core.js';
// Bewertung einer Stellung: fertige Farben, Murmeln auf der Bahn, Farbwechsel in den Röhren, Murmeln fern der Heimat
// Rückseite des Wendebretts: So viele Farbwechsel liegen dort noch. Ohne sie sähe das Umdrehen wie ein Rückschritt aus und der Testspieler würde es meiden
const wechsel = new WeakMap(), rest2 = l => { if (!wechsel.has(l)) wechsel.set(l, l.t.reduce((s, a) => s + a.filter((m, i) => i && (m & 15) !== (a[i - 1] & 15)).length, 0) + (l.n || []).length * 1.5 + (l.b || 0) + (l.x ? 4 : 0)); return wechsel.get(l); };
const wert = g => g.done * 5 - (g.hinten ? 6 + rest2(g.hinten) : 0) - (g.key ? 4 : 0) - g.chains.length * 1.5 - g.jar.length * .8 - g.park.length * .6 - g.cups.filter(Boolean).length - g.tubes.reduce((s, a, t) => s + a.filter((m, i) => i && (m & 15) !== (a[i - 1] & 15)).length + (g.home.length ? .5 * a.filter(m => !atHome(g, t, m & 15)).length : 0), 0);
const key = g => (g.hinten ? 'v' : '') + g.dir + (g.tr.rings > 1 ? +g.cross + ':' + g.cups.slice(0, g.cups.length / 2).filter(Boolean).map(m => m & 15).sort().join() : '') + '|' + g.tubes.map((a, i) => g.lock[i] ? 'x' : a.map(m => (m & 63) + (schwer(g, m) ? 64 : 0) + 128 * kette(g, m)).join()).join('|') + '/' + g.cups.filter(Boolean).map(m => (m & 15) + (schwer(g, m) ? 64 : 0)).sort().join() + '/' + g.veil.join() + g.flap.join('') + (g.disc.some(Boolean) ? 'd' + g.disc.join() : '') + (g.rail ? '/' + g.sig + g.park.map(m => m & 15).join() : '') + (g.load.length ? '/' + g.mag + g.arm : '') + (g.nach.length ? '/n' + g.nach.length : '') + (g.deck.some(Boolean) ? '/' + g.deck.map(a => a ? a.length : 0).join('') : '') + (g.glass ? '/' + g.jar.map(m => m & 15).sort().join() : '');
// Gibt die Zugfolge zurück, null ohne Lösung; solve.all = true, wenn wirklich alles durchsucht wurde
// noise > 0 mischt die Reihenfolge der Versuche und führt so zu anderen Lösungen
// sicher = true lässt nur Züge zu, die zu jedem Zeitpunkt des Tippens dasselbe ergeben
function gleich(g, zug) {
  let k0 = null; for (let i = 0; i < 12; i++) { const h = copy(g); for (const t of zug) { for (let w = i * 19; w > 0; w--) step(h, DS); if (!tap(h, t)) return false; rest(h); } const k = key(h); if (k0 === null) k0 = k; else if (k !== k0) return false; } return true;
}
export function solve(lv, max = 6000, noise = 0, from = null, sicher = false) {
  const seen = new Set(), lang = lv.rs ? 84 : 60; let n = 0; solve.all = true; if (lv.rs) max *= 2;
  const go = (g, path) => {
    if (won(g)) return path; if (lost(g)) return null; if (path.length > lang) { solve.all = false; return null; }
    const k = key(g); if (seen.has(k)) return null; if (++n > max) { solve.all = false; return null; } seen.add(k);
    const next = [];
    // Wenden lohnt nur zusammen mit dem nächsten Tippen, deshalb als Doppelzug
    // Beim Doppelring kann das Umstellen allein schon Murmeln in Bewegung setzen
    const two = g.tr.rings > 1; if (two && !solve.fest && canTap(g, g.tr.n)) { const h = copy(g); tap(h, g.tr.n); rest(h); next.push([[g.tr.n], h, wert(h) - .4 + Math.random() * noise]); }
    for (const flip of g.lever && !solve.fest ? [0, 1] : [0]) { const b = copy(g); if (flip) { tap(b, g.tr.n); if (two) rest(b); } for (let t = 0; t <= g.tr.n + 1; t++) if (t !== g.tr.n && canTap(b, t)) {
      const h = copy(b); tap(h, t); rest(h);
      next.push([flip ? [g.tr.n, t] : [t], h, wert(h) - flip * .4 + Math.random() * noise]);
    } }
    // Drehteller: drehen und gleich kippen; drehen allein nur, wenn dann etwas hineinrollt
    for (let d = 0; d < g.tr.n; d++) if (g.disc[d] > 0) { const D = g.tr.n + 4 + d; if (!canTap(g, D)) continue; const b = copy(g), voll = b.cups.filter(Boolean).length; tap(b, D); rest(b); next.push([[D], b, wert(b) - (b.cups.filter(Boolean).length < voll ? .2 : 6) + Math.random() * noise]);
      for (let t = 0; t < g.tr.n; t++) if (canTap(b, t) && lohnt(g, d, t)) { const h = copy(b); tap(h, t); rest(h); next.push([[D, t], h, wert(h) - .5 + Math.random() * noise]); } }
    if (g.rail) { // Abstellgleis: zurückholen, oder Signal und nächster Kippzug als Doppelzug
      const G = g.tr.n + 2; if (g.park.length) { if (canTap(g, G)) { const h = copy(g); tap(h, G); rest(h); next.push([[G], h, wert(h) + Math.random() * noise]); } }
      else for (let t = 0; t < g.tr.n; t++) if (canTap(g, t)) { const h = copy(g); if (!h.sig) tap(h, G); tap(h, t); rest(h); next.push([g.sig ? [t] : [G, t], h, wert(h) - .2 + Math.random() * noise]); }
    }
    if (g.mag) { const da = new Set(); for (let t = 0; t < g.tr.n; t++) { // Magnet: jede sichtbare Farbe einmal probieren
      const c = g.tubes[t].at(-1) & 15; if (!g.tubes[t].length || da.has(c)) continue; const h = copy(g); if (!h.arm) tap(h, g.tr.n + 3); if (!tap(h, t)) continue; da.add(c); rest(h); next.push([g.arm ? [t] : [g.tr.n + 3, t], h, wert(h) - 3 + Math.random() * noise * 2]);
    } }
    next.sort((a, b) => b[2] - a[2]);
    for (const [t, h] of next) { if (sicher && (seen.has(key(h)) || !gleich(g, t))) continue; const r = go(h, [...path, ...t]); if (r) return r; } return null;
  };
  return go(from ? copy(from) : make(lv), []);
}
// Spielt eine Lösung mit zufälligen Pausen nach: Sie darf nicht vom Zeitpunkt des Tippens abhängen
export function robust(lv, path, tries = 40) {
  for (let i = 0; i < tries; i++) {
    const g = make(lv, Math.random() * 20);
    for (const t of path) { const w = Math.random() * 150; for (let k = 0; k < w; k++) step(g, DS); if (!tap(g, t)) return false; rest(g); }
    if (!won(g)) return false;
  }
  return true;
}
// Anteil gewonnener Partien, wenn jemand planlos tippt
export function luck(lv, tries = 150) {
  let w = 0;
  for (let i = 0; i < tries; i++) {
    const g = make(lv); let last = -1;
    for (let k = 0; k < 80 && !won(g) && !lost(g); k++) { const o = []; for (let t = 0; t <= g.tr.n + 3; t++) if (canTap(g, t) && (t !== last || Math.random() < .1)) o.push(t); if (!o.length) break; tap(g, last = o[Math.random() * o.length | 0]); rest(g); }
    if (won(g)) w++;
  }
  return w / tries;
}
// Sackgassen: Anteil der möglichen Züge entlang der Lösung, nach denen das Level nicht mehr zu gewinnen ist (Stichprobe)
export function traps(lv, path, samples = 24) {
  const at = [], g = make(lv); path.forEach(t => { for (let i = 0; i < g.tr.n; i++) if (i !== t && i !== g.twin[t] - 1 && canTap(g, i)) at.push([copy(g), i]); tap(g, t); rest(g); });
  if (!at.length) return 1; let bad = 0; const pick = mix(at).slice(0, samples); for (const [h, i] of pick) { tap(h, i); rest(h); if (!solve(lv, 250, 0, h)) bad++; } return bad / pick.length;
}
// Doppelring: Wie viele Farben werden höchstens fertig, wenn die Weiche nie umgestellt wird? (offen = true oder false)
export function weit(lv, offen, max = 500) {
  const g0 = make(lv); g0.cross = offen; const seen = new Set(), todo = [g0]; let best = 0, n = 0;
  while (todo.length && n++ < max) { // die aussichtsreichsten Stellungen zuerst
    todo.sort((a, b) => a.wert - b.wert); const g = todo.pop(); best = Math.max(best, g.done); if (won(g)) return best;
    for (let t = 0; t < g.tr.n; t++) if (canTap(g, t)) { const h = copy(g); tap(h, t); rest(h); const k = key(h); if (!seen.has(k)) { seen.add(k); h.wert = wert(h); todo.push(h); } }
  }
  weit.alles = !todo.length; return best; // alles: wirklich jede Stellung geprüft
}
const R = n => Math.random() * n | 0, mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
// p: s Form, n Röhren, f Farben, c Schalen, e leere Röhren, k3/k5 Zahl kurzer und langer Röhren, hid, ice, lock, d,
// vf/ve gefüllte und leere verborgene Röhren (ve zählt zu e), one Einbahnröhren, twin Zwillingspaare, b Steine,
// chain Länge einer Kette verborgener Röhren (in vf enthalten), flap Klappenröhren, order feste Reihenfolge, spin Drehröhren, grow gesperrte Schalen, flow Durchlaufröhren, jar Plätze im Sammelglas, rail Plätze auf dem Abstellgleis, muster Paare aus einfarbiger und gestreifter Sorte,
// key Röhren im abgeschlossenen Bereich (öffnet die Schlüsselmurmel), deck Doppeldecker (je vier Murmeln in der unteren Röhre), steel Stahlkugeln, kette Paare aus Kettenmurmeln, tunnel wartende Röhren im Glastunnel, magnet Zahl der Magnetladungen (voll: die erste von Anfang an)
export const tellerpaare = (s, n) => { const T = track(s, n).tubes, o = []; for (let a = 0; a < n - 1; a++) { const p = T[a], q = T[a + 1], x = q.x - p.x, z = q.z - p.z, l = x * p.dx + z * p.dz; if (p.dx * q.dx + p.dz * q.dz > .999 && Math.abs(l) < .9 && Math.hypot(x, z) < 2.3 && [p, q].every(m => Math.hypot(m.x + m.dx * 4, m.z + m.dz * 4) > Math.hypot(m.x, m.z) + 1)) o.push([a, a + 1]); } return o; };
export function random(p) {
  let tight = 0;
  for (;;) {
    const paare = p.nur ? [] : mix([[1, 11], [2, 12], [3, 13], [4, 14]]).slice(0, p.muster || 0).flat(), col = p.nur ? mix([...p.nur]) : mix([...paare, ...mix([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(c => !paare.includes(c))).slice(0, p.f - paare.length)]), bag = mix([...col.flatMap(c => [c, c, c, c]), ...(p.teil ? Array(p.teil[1]).fill(p.teil[0]) : [])]); // jede Farbe genau einmal
    const k = mix([...Array(p.k3 || 0).fill(3), ...Array(p.k5 || 0).fill(5), ...Array(p.n - (p.k3 || 0) - (p.k5 || 0)).fill(4)]), t = k.map(() => []), o = k.map(() => 0), order = mix(k.map((_, i) => i));
    if (p.k5 && /quadrat|rechteck/.test(p.s) && track(p.s, p.n).tubes.some((r, i) => k[i] > 4 && Math.abs(r.x + r.dx * 3) < Math.abs(r.x) + 1)) continue; // lange Röhren im Innern lägen auf den Fortschrittsmulden
    const locks = order.filter(i => k[i] > 3).slice(0, p.lock || 0); locks.forEach((i, j) => o[i] = col[j]);
    const use = order.filter(i => !o[i]).slice(0, p.n - (p.lock || 0) - (p.e || 0)); const dk = mix(use.filter(i => k[i] === 4)).slice(0, p.deck || 0), unten = k.map(() => 0); for (const i of dk) unten[i] = bag.splice(0, 4); const folge = Array.from({ length: p.tunnel || 0 }, () => bag.splice(0, 4)); if ([...unten, ...folge].some(a => a && new Set(a).size < 3)) continue; if (dk.length < (p.deck || 0) || use.reduce((s, i) => s + k[i], 0) < bag.length) { if (++tight > 500) throw Error('zu wenig Platz'); continue; }
    for (let i = 0; bag.length; i++) { const a = t[use[i % use.length]]; if (a.length < k[use[i % use.length]]) a.push(bag.pop()); }
    if (t.some(a => a.length > 1 && new Set(a).size === 1)) continue;
    const v = k.map(() => 0), r = k.map(() => 0), z = k.map(() => 0), keys = mix([...col]), full4 = mix(use.filter(i => k[i] > 3 && t[i].length && !unten[i]));
    full4.splice(0, p.one || 0).forEach(i => r[i] = 1);
    const vs = [...full4.splice(0, p.vf || 0), ...order.filter(i => !o[i] && !use.includes(i)).slice(0, p.ve || 0)];
    for (const i of vs) { const at = vs.indexOf(i), prev = at && at < (p.chain || 0) ? t[vs[at - 1]] : null, c = keys.findIndex(x => !t[i].includes(x) && (!prev || prev.includes(x))); v[i] = c < 0 ? 0 : keys.splice(c, 1)[0]; } if (v.filter(Boolean).length < (p.vf || 0) + (p.ve || 0)) continue;
    let halter = -1, stelle = 0; if (p.key) { // Bereich aus benachbarten Röhren auf einer Seite, Schlüssel tief in einer anderen Röhre
      const half = p.n / 2, start = mix(k.map((_, i) => i)).find(a => a % half + p.key <= half && Array.from({ length: p.key }, (_, j) => a + j).every(i => full4.includes(i))); if (start === undefined) { if (++tight > 2000) throw Error('kein Platz für den Bereich'); continue; }
      for (let j = 0; j < p.key; j++) { v[start + j] = 99; full4.splice(full4.indexOf(start + j), 1); } halter = full4.find(i => t[i].length > 2) ?? -1; if (halter < 0) { if (++tight > 2000) throw Error('kein Halter'); continue; } full4.splice(full4.indexOf(halter), 1); stelle = R(Math.max(1, t[halter].length - 2)); if (t[halter].slice(stelle).every(c => c === t[halter][stelle])) continue;
    }
    let heim = null; if (p.heim) { // Heimatringe: Farbschloss auf dem Ring seiner Farbe, auf jedem Ring genug Röhren zum Fertigmachen
      const half = p.n / 2, seite = [[], []]; o.forEach((c, i) => { if (c) seite[+(i >= half)].push(c); }); const max = [Math.ceil(p.f / 2), p.f >> 1];
      for (const c of mix([...col])) if (!seite[0].includes(c) && !seite[1].includes(c)) seite[seite[0].length < max[0] ? 0 : 1].push(c);
      const taugt = [0, 1].map(q => k.filter((x, i) => +(i >= half) === q && x > 3 && !r[i]).length);
      if (seite[0].length !== max[0] || seite[1].length !== max[1] || taugt[0] < max[0] || taugt[1] < max[1]) { if (++tight > 2000) throw Error('Ringe passen nicht'); continue; }
      heim = []; for (let i = 0; i < p.f; i++) heim.push(seite[i % 2][i >> 1]);
    }
    if (p.twin) { // nur Nachbarn, deren Enden nah beieinander liegen
      const T = track(p.s, p.n).tubes, end = i => [T[i].x + T[i].dx * tubeLen(k[i]), T[i].z + T[i].dz * tubeLen(k[i])], cand = []; for (const a of use) for (const b of use) if (a < b && (b === a + 1 || !/quadrat|rechteck/.test(p.s)) && a !== halter && b !== halter && !v[a] && !v[b] && !unten[a] && !unten[b] && Math.hypot(end(a)[0] - end(b)[0], end(a)[1] - end(b)[1]) < 3.3) cand.push([a, b]);
      let made = 0; for (const [a, b] of mix(cand)) if (made < p.twin && !z[a] && !z[b]) { z[a] = b + 1; z[b] = a + 1; made++; } if (made < p.twin) { if (++tight > 500) throw Error('keine Zwillinge möglich'); continue; }
    }
    const wi = k.map(() => 0); if (p.wippe) { // Nachbarn wie bei den Zwillingen, beide gefüllt
      const T = track(p.s, p.n).tubes, end = i => [T[i].x + T[i].dx * tubeLen(k[i]), T[i].z + T[i].dz * tubeLen(k[i])], cand = []; for (const a of full4) for (const b of full4) if (a + 1 === b && a !== halter && b !== halter && !z[a] && !z[b] && Math.hypot(end(a)[0] - end(b)[0], end(a)[1] - end(b)[1]) < (p.s === 'klee' ? 4.2 : 3.4)) cand.push([a, b]);
      let made = 0; for (const [a, b] of mix(cand)) if (made < p.wippe && !wi[a] && !wi[b]) { wi[a] = b + 1; wi[b] = a + 1; full4.splice(full4.indexOf(a), 1); full4.splice(full4.indexOf(b), 1); made++; } if (made < p.wippe) { if (++tight > 500) throw Error('keine Wippe möglich'); continue; }
    }
    const dt = k.map(() => 0); if (p.teller) { // Drehteller: zwei gefüllte, gleich gerichtete Nachbarn an der Außenseite der Bahn
      const cand = tellerpaare(p.s, p.n).filter(([a, b]) => [a, b].every(i => full4.includes(i) && k[i] === 4 && !z[i] && !wi[i])); let made = 0;
      for (const q of mix(cand)) { const [a, b] = mix(q); if (made < p.teller && !dt[a] && !dt[b]) { dt[a] = b + 1; dt[b] = -a - 1; full4.splice(full4.indexOf(a), 1); full4.splice(full4.indexOf(b), 1); made++; } } if (made < p.teller) { if (++tight > 500) throw Error('kein Drehteller möglich'); continue; }
    }
    // Wechselschloss: zwei Farben nacheinander. Die erste ist oft die unterste Murmel, damit sie dort auch fertig werden kann. Sperrfarbe: eine Farbe, die nicht vorn in dieser Röhre liegt, bevorzugt an einer leeren Röhre
    const T0 = track(p.s, p.n).tubes, aussen = i => !/quadrat|rechteck/.test(p.s) || Math.abs(T0[i].x + T0[i].dx * 3) > Math.abs(T0[i].x) + 1; // im Innern läge das Schild auf der Ablage
    const ws = k.map(() => 0), nf = k.map(() => 0), rest = mix([...col]), nimm = f => rest.splice(Math.max(0, rest.findIndex(f)), 1)[0]; if (p.teil) rest.splice(rest.indexOf(p.teil[0]), 1);
    if (p.zwei) { const w = full4.filter(i => !z[i] && aussen(i)).slice(0, p.zwei); if (w.length < p.zwei || rest.length < 2 * p.zwei) { if (++tight > 500) throw Error('kein Platz für Wechselschlösser'); continue; } for (const i of w) { full4.splice(full4.indexOf(i), 1); ws[i] = [nimm(c => Math.random() < .5 && c === t[i][0]), nimm(c => Math.random() < .5 || !t[i].includes(c))]; } }
    if (p.nie) { const leer = order.filter(i => !o[i] && !use.includes(i) && !v[i] && k[i] > 3 && aussen(i)), w = [...(Math.random() < .75 ? leer : []), ...full4.filter(i => !z[i] && aussen(i))].slice(0, p.nie); if (w.length < p.nie || rest.length < p.nie) { if (++tight > 500) throw Error('kein Platz für Sperrfarben'); continue; } for (const i of w) { nf[i] = nimm(c => c !== t[i].at(-1)); if (full4.includes(i)) full4.splice(full4.indexOf(i), 1); } }
    const fp = []; if (p.platz) { if (rest.length < p.platz) continue; for (let i = 0; i < p.platz; i++) fp.push(rest.pop()); }
    const sp = k.map(() => 0), dreh = full4.filter(i => !z[i] && t[i].length > 2 && t[i][0] !== t[i].at(-1)).slice(0, p.spin || 0); dreh.forEach(i => { sp[i] = 1; full4.splice(full4.indexOf(i), 1); }); if (dreh.length < (p.spin || 0)) { if (++tight > 500) throw Error('kein Platz für Drehröhren'); continue; }
    const du = k.map(() => 0), lauf = full4.filter(i => k[i] === 4 && !z[i] && t[i].length > 2 && t[i][0] !== t[i].at(-1)).slice(0, p.flow || 0); lauf.forEach(i => { du[i] = 1; full4.splice(full4.indexOf(i), 1); }); if (lauf.length < (p.flow || 0)) { if (++tight > 500) throw Error('kein Platz für Durchlaufröhren'); continue; }
    const fl = k.map(() => 0); full4.filter(i => !z[i]).slice(0, p.flap || 0).forEach(i => fl[i] = 1 + R(2)); if (fl.filter(Boolean).length < (p.flap || 0)) { if (++tight > 500) throw Error('kein Platz für Klappen'); continue; }
    if (keys.length < (p.grow || 0)) { if (++tight > 500) throw Error('zu wenige Farben zum Freischalten'); continue; }
    const pos = f => mix(t.flatMap((a, i) => a.map((_, j) => [i, j]).filter(([i, j]) => f(j, a) && !(i === halter && j === stelle))));
    pos((j, a) => j < a.length - 1).slice(0, p.hid || 0).forEach(([i, j]) => t[i][j] |= HID); pos(() => true).filter(([i, j]) => !(t[i][j] & HID)).slice(0, p.ice || 0).forEach(([i, j]) => t[i][j] |= ICE);
    if (p.hid) for (const a of [...unten, ...folge]) if (a) for (let j = 0; j < 3; j++) if (Math.random() < .4) a[j] |= HID;
    // Stahlkugeln: offen sichtbar, nicht ganz unten, jede in einer anderen Farbe und Röhre
    const stahl = []; if (p.steel) { for (const [i, j] of pos(j => j > 0)) if (stahl.length < p.steel && !(t[i][j] & (HID | ICE)) && t[i][j] !== p.teil?.[0] && !stahl.some(([a, b]) => a === i || (t[a][b] & 15) === t[i][j])) stahl.push([i, j]); if (stahl.length < p.steel) continue; }
    // Kettenmurmeln: offen sichtbar, je Röhre höchstens eine; die erste sperrt meist gleich ihre Röhre, die zweite liegt unter fremden Farben
    const glied = []; if (p.kette) {
      const belegt = new Set(stahl.map(a => a[0])), vorne = (i, j) => j === t[i].length - 1, da = pos(() => true).filter(([i, j]) => !v[i] && !dt[i] && !(t[i][j] & (HID | ICE)) && !belegt.has(i));
      for (let q = 0; q < p.kette; q++) { const nah = Math.random() < .7, a = da.find(([i, j]) => !belegt.has(i) && (!nah || vorne(i, j))); if (!a) break; belegt.add(a[0]); const b = da.find(([i, j]) => !belegt.has(i) && !vorne(i, j)); if (!b) break; belegt.add(b[0]); glied.push([...a, ...b]); }
      if (glied.length < p.kette) continue;
    }
    if (p.magnet && keys.length < p.magnet) continue;
    const lv = { s: p.s, t, c: p.c }; if (p.deck) lv.e = unten; if (p.tunnel) lv.nach = folge; if (p.key) lv.x = [halter, stelle]; if (p.steel) lv.i = stahl; if (p.kette) lv.n = glied; if (p.magnet) lv.m = p.voll ? [0] : keys.splice(0, p.magnet); if (p.k3 || p.k5) lv.k = k; if (p.lock) lv.o = o; if (p.d) lv.d = 1; if (v.some(Boolean)) lv.v = v; if (p.one) lv.r = r; if (p.twin) lv.z = z; if (p.wippe) lv.wi = wi; if (p.zwei) lv.ws = ws; if (p.nie) lv.nf = nf; if (p.platz) lv.fp = fp; if (p.teller) lv.dt = dt; if (p.b) lv.b = p.b; if (p.flap) lv.f = fl; if (p.spin) lv.u = sp; if (p.flow) lv.l = du; if (p.jar) lv.j = p.jar; if (p.rail) lv.p = p.rail; if (p.grow) lv.g = keys.splice(0, p.grow); if (p.heim) lv.y = heim; if (p.order) lv.a = mix([...col]); return lv;
  }
}

// Wendebrett: v und h beschreiben Vorder- und Rückseite, dazu kommt eine Farbe, die auf beiden liegt (vorn ein bis drei Murmeln)
export function wendebrett(v, h) {
  const bunt = mix([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), f = v.f + h.f + 1; if (f > 10) bunt.splice(R(10), 0, ...mix([11, 12, 13, 14]).slice(0, f - 10));
  const c = bunt.splice(bunt.findIndex(x => x > 4 && x < 11 && x !== 6), 1)[0], // nur Sorten ohne gestreiftes Gegenstück, nicht Weiß: Dort wäre das Goldband schlecht zu erkennen
     da = v.teil || 1 + R(3), nv = bunt.splice(0, v.f), vorn = random({ ...v, nur: nv, teil: [c, da] }), rs = random({ ...h, nur: bunt.splice(0, h.f), teil: [c, 4 - da] });
  const r = mix(rs.t.map((_, i) => i)).find(i => !rs.t[i].length && !rs.v?.[i] && !rs.o?.[i] && (!rs.k || rs.k[i] > 3)); if (r === undefined) throw Error('kein Platz für die gemeinsame Farbe');
  return { ...vorn, rs, mit: [c, r] };
}

// Wendebrett: beide Seiten getrennt messen (Anteil der Farben, den der Testspieler je Seite schafft). Zusammen gemessen verdeckt eine leichte Vorderseite eine schwere Rückseite
export const rueckseite = lv => { const [f, r] = lv.mit, n = alle({ ...lv, rs: null }).filter(m => (m & 15) === f).length; return { ...lv.rs, t: lv.rs.t.map((a, i) => i === r ? Array(n).fill(f) : a) }; };
export function seiten(lv, n) {
  const F = alle(lv).length / 4, v = new Set(alle({ ...lv, rs: null }).map(m => m & 15)).size - 1; let s = 0; for (let i = 0; i < n; i++) s += Math.min(1, mensch(lv, 1) * F / v); return [s / n, mensch(rueckseite(lv), n)];
}

// Schwierigkeit aus Sicht eines Menschen: Wie oft kommt der Löser mit nur 150 Stellungen durch? Level, die Volker geschafft hat, liegen bei .8 bis 1
export const quote = (lv, n = 20) => { let k = 0; for (let i = 0; i < n; i++) if (solve(lv, 150, .5 + i % 6 * .5)) k++; return k / n; };

// Spielt wie ein Mensch ohne langes Vorausrechnen: immer der Zug, der gerade am besten aussieht. Ergebnis: Anteil fertiger Farben im Schnitt.
// Level, die Volker zu schwer waren, lagen alle unter .1; geschaffte meist über .17. ladungen begrenzt, wie oft der Magnet benutzt wird
export function mensch(lv, n = 40, ladungen = 9) {
  const f = alle(lv).length / 4, w = wert; let d = 0; for (let r = 0; r < n; r++) {
    const g = make(lv, Math.random() * 20); let mag = 0; for (let k = 0; k < (lv.rs ? 160 : 110) && !won(g) && !lost(g); k++) {
      let b = null, bw = -1e9; const nimm = (h, m) => { const v = w(h) + m - (lost(h) ? 50 : 0) + Math.random() * 2.5; if (v > bw) { bw = v; b = h; } };
      for (let t = 0; t <= g.tr.n + 1; t++) if (t !== g.tr.n && canTap(g, t)) { const h = copy(g); tap(h, t); rest(h); nimm(h, 0); }
      if (g.tr.rings > 1) for (let t = 0; t < g.tr.n; t++) { const h = copy(g); tap(h, g.tr.n); rest(h); if (canTap(h, t)) { tap(h, t); rest(h); nimm(h, -.3); } }
      for (let d = 0; d < g.tr.n; d++) if (g.disc[d] > 0 && canTap(g, g.tr.n + 4 + d)) { const b = copy(g), voll = b.cups.filter(Boolean).length; tap(b, g.tr.n + 4 + d); rest(b); if (b.cups.filter(Boolean).length < voll) nimm(b, 0); for (let t = 0; t < g.tr.n; t++) if (canTap(b, t) && lohnt(g, d, t)) { const h = copy(b); tap(h, t); rest(h); nimm(h, -.4); } }
      if (g.mag && mag < ladungen) { const da = new Set(); for (let t = 0; t < g.tr.n; t++) { const c = g.tubes[t].at(-1) & 15; if (!g.tubes[t].length || da.has(c)) continue; const h = copy(g); tap(h, g.tr.n + 3); if (!tap(h, t)) continue; da.add(c); rest(h); nimm(h, -4); } }
      if (!b) break; if (b.mag < g.mag) mag++; Object.assign(g, b);
    } d += g.done / f;
  } return d / n;
}
