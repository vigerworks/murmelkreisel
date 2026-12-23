import { make, copy, tap, canTap, rest, won, lost, step, col, DS } from '../core.js';
const key = g => g.tubes.map((a, i) => g.lock[i] ? 'x' : a.map(col).join('')).join('|') + '/' + g.cups.filter(Boolean).map(col).sort().join('');
export function solve(lv, max = 6000) {
  const seen = new Set(); let n = 0;
  const go = (g, path) => {
    if (won(g)) return path; if (lost(g) || path.length > 45) return null;
    const k = key(g); if (seen.has(k) || ++n > max) return null; seen.add(k);
    const next = [];
    for (let t = 0; t < g.tr.n; t++) if (canTap(g, t)) { const h = copy(g); tap(h, t); rest(h); next.push([t, h, h.done * 5 - h.cups.filter(Boolean).length - h.tubes.reduce((s, a) => s + a.filter((m, i) => i && col(m) !== col(a[i - 1])).length, 0)]); }
    next.sort((a, b) => b[2] - a[2]);
    for (const [t, h] of next) { const r = go(h, [...path, t]); if (r) return r; }
    return null;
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
  let w = 0, l = 0;
  for (let i = 0; i < tries; i++) {
    const g = make(lv); let last = -1;
    for (let k = 0; k < 60 && !won(g) && !lost(g); k++) { const o = g.tubes.map((_, t) => t).filter(t => canTap(g, t) && (t !== last || Math.random() < .1)); if (!o.length) break; tap(g, last = o[Math.random() * o.length | 0]); rest(g); }
    if (won(g)) w++; if (lost(g)) l++;
  }
  return [w / tries, l / tries];
}
export function random(colors, n, c, fill = colors) {
  for (;;) {
    const b = []; for (let i = 0; i < fill; i++) for (let k = 0; k < 4; k++) b.push(1 + i % colors);
    for (let i = b.length - 1; i; i--) { const j = Math.random() * (i + 1) | 0;[b[i], b[j]] = [b[j], b[i]]; }
    const t = Array.from({ length: n }, () => []); for (let i = 0; i < b.length; i++) t[i >> 2].push(b[i]);
    for (let i = n - 1; i; i--) { const j = Math.random() * (i + 1) | 0;[t[i], t[j]] = [t[j], t[i]]; }
    if (t.every(a => !a.length || new Set(a).size > 1)) return { t, c };
  }
}
