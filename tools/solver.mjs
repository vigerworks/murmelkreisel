import { make, copy, tap, canTap, rest, won, lost, step, DS, HID, ICE } from '../core.js';
const key = g => g.dir + '|' + g.tubes.map((a, i) => g.lock[i] ? 'x' : a.map(m => m & 63).join()).join('|') + '/' + g.cups.filter(Boolean).map(m => m & 15).sort().join();
// Gibt die Zugfolge zurück, null ohne Lösung; solve.all = true, wenn wirklich alles durchsucht wurde
// noise > 0 mischt die Reihenfolge der Versuche und führt so zu anderen Lösungen
export function solve(lv, max = 6000, noise = 0) {
  const seen = new Set(); let n = 0; solve.all = true;
  const go = (g, path) => {
    if (won(g)) return path; if (lost(g)) return null; if (path.length > 60) { solve.all = false; return null; }
    const k = key(g); if (seen.has(k)) return null; if (++n > max) { solve.all = false; return null; } seen.add(k);
    const next = [];
    // Wenden lohnt nur zusammen mit dem nächsten Tippen, deshalb als Doppelzug
    for (const flip of g.lever ? [0, 1] : [0]) for (let t = 0; t < g.tr.n; t++) if (canTap(g, t)) {
      const h = copy(g); if (flip) tap(h, g.tr.n); tap(h, t); rest(h);
      next.push([flip ? [g.tr.n, t] : [t], h, h.done * 5 - h.cups.filter(Boolean).length - flip * .4 + Math.random() * noise - h.tubes.reduce((s, a) => s + a.filter((m, i) => i && (m & 15) !== (a[i - 1] & 15)).length, 0)]);
    }
    next.sort((a, b) => b[2] - a[2]);
    for (const [t, h] of next) { const r = go(h, [...path, ...t]); if (r) return r; } return null;
  };
  return go(make(lv), []);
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
    for (let k = 0; k < 80 && !won(g) && !lost(g); k++) { const o = []; for (let t = 0; t <= g.tr.n; t++) if (canTap(g, t) && (t !== last || Math.random() < .1)) o.push(t); if (!o.length) break; tap(g, last = o[Math.random() * o.length | 0]); rest(g); }
    if (won(g)) w++;
  }
  return w / tries;
}
const R = n => Math.random() * n | 0, mix = a => { for (let i = a.length - 1; i; i--) { const j = R(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
// p: s Form, n Röhren, f Farben, c Schalen, e leere Röhren, k3/k5 Zahl kurzer und langer Röhren, hid, ice, lock, d
export function random(p) {
  let tight = 0;
  for (;;) {
    const col = mix([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, p.f), bag = mix(col.flatMap(c => [c, c, c, c])); // jede Farbe genau einmal
    const k = mix([...Array(p.k3 || 0).fill(3), ...Array(p.k5 || 0).fill(5), ...Array(p.n - (p.k3 || 0) - (p.k5 || 0)).fill(4)]), t = k.map(() => []), o = k.map(() => 0), order = mix(k.map((_, i) => i));
    const locks = order.filter(i => k[i] > 3).slice(0, p.lock || 0); locks.forEach((i, j) => o[i] = col[j]);
    const use = order.filter(i => !o[i]).slice(0, p.n - (p.lock || 0) - (p.e || 0)); if (use.reduce((s, i) => s + k[i], 0) < bag.length) { if (++tight > 500) throw Error('zu wenig Platz'); continue; }
    for (let i = 0; bag.length; i++) { const a = t[use[i % use.length]]; if (a.length < k[use[i % use.length]]) a.push(bag.pop()); }
    if (t.some(a => a.length > 1 && new Set(a).size === 1)) continue;
    const pos = f => mix(t.flatMap((a, i) => a.map((_, j) => [i, j]).filter(([, j]) => f(j, a))));
    pos((j, a) => j < a.length - 1).slice(0, p.hid || 0).forEach(([i, j]) => t[i][j] |= HID); pos(() => true).filter(([i, j]) => !(t[i][j] & HID)).slice(0, p.ice || 0).forEach(([i, j]) => t[i][j] |= ICE);
    const lv = { s: p.s, t, c: p.c }; if (p.k3 || p.k5) lv.k = k; if (p.lock) lv.o = o; if (p.d) lv.d = 1; return lv;
  }
}
