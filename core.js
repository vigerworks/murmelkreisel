// Spielregeln ohne Grafik. Eine Murmel ist eine Zahl: Farbe (Bits 0-3) + 16 * laufende Nummer.
export const CAP = 4, R = 1.35, DS = .2;
export const TIP = 3.8; // so weit läuft die Bahn, bis eine angetippte Röhre gekippt ist
export const col = m => m & 15;

// Bahn: zwei Geraden (Länge 2L) und zwei Halbkreise (Radius R). s läuft von 0 bis len.
export function track(n) {
  const h = n / 2, pitch = { 4: 3.2, 6: 2.9, 8: 2.7, 10: 2.5 }[n], L = h * pitch / 2, bow = Math.PI * R, len = 4 * L + 2 * bow;
  const u = [], side = [], mouth = [];
  for (let i = 0; i < n; i++) {
    const right = i < h, k = right ? i : n - 1 - i;
    u[i] = -L + (k + .5) * pitch; side[i] = right ? 1 : -1;
    mouth[i] = right ? u[i] + L : 2 * L + bow + (L - u[i]);
  }
  return { n, pitch, L, len, u, side, mouth };
}
// Punkt auf der Bahn, off = Abstand zur Mittellinie nach außen
export function at(tr, s, off = 0) {
  const { L, len } = tr, bow = Math.PI * R, q = R + off; s = ((s % len) + len) % len;
  if (s < 2 * L) return [s - L, q];
  s -= 2 * L; if (s < bow) { const a = s / R; return [L + Math.sin(a) * q, Math.cos(a) * q]; }
  s -= bow; if (s < 2 * L) return [L - s, -q];
  s -= 2 * L; const a = s / R; return [-L - Math.sin(a) * q, -Math.cos(a) * q];
}

// Level: { t: Röhren (unten → oben, Farben), c: Anzahl Schalen auf der Bahn }
export function make(lv, ph = 0) {
  let id = 0;
  return { tr: track(lv.t.length), tubes: lv.t.map(a => a.map(c => c + 16 * ++id)), lock: lv.t.map(() => false), pend: lv.t.map(() => 0), wait: lv.t.map(() => 0), cups: Array(lv.c).fill(0), ph, done: 0, moves: 0 };
}
export const copy = g => ({ ...g, tubes: g.tubes.map(a => a.slice()), lock: g.lock.slice(), pend: g.pend.slice(), wait: g.wait.slice(), cups: g.cups.slice() });
export const top = a => a.length ? col(a[a.length - 1]) : 0;
export const run = a => { let k = 0; const c = top(a); while (k < a.length && col(a[a.length - 1 - k]) === c) k++; return k; };
export const fits = (g, t, c) => { const a = g.tubes[t]; return !g.lock[t] && !g.pend[t] && a.length < CAP && (!a.length || top(a) === c); };
export const full = g => g.cups.every(Boolean);
export const canTap = (g, t) => !g.lock[t] && !g.pend[t] && g.tubes[t].length > 0 && !full(g);
export function tap(g, t) { if (!canTap(g, t)) return false; g.pend[t] = run(g.tubes[t]); g.wait[t] = TIP; g.moves++; return true; }

// Bahn um ds (höchstens DS) weiterdrehen; meldet Ereignisse an die Grafik
export function step(g, ds, ev) {
  const { len, mouth, n } = g.tr, C = g.cups.length;
  for (let i = 0; i < C; i++) {
    const s = (g.ph + i * len / C) % len;
    for (let t = 0; t < n; t++) {
      const d = (mouth[t] - s + len) % len; if (d >= ds) continue;
      const m = g.cups[i], a = g.tubes[t];
      if (m) {
        if (!fits(g, t, col(m))) continue;
        a.push(m); g.cups[i] = 0; ev?.('in', t, m);
        if (a.length === CAP && run(a) === CAP) { g.lock[t] = true; g.done++; const all = a.splice(0); ev?.('lock', t, all); }
      } else if (g.pend[t] && g.wait[t] <= 0) {
        g.cups[i] = a.pop(); g.pend[t]--; ev?.('out', t, g.cups[i]);
        if (full(g)) g.pend.fill(0); // Bahn voll: der Rest bleibt in der Röhre
      }
    }
  }
  for (let t = 0; t < n; t++) if (g.wait[t] > 0) g.wait[t] -= ds;
  g.ph = (g.ph + ds) % len;
}
export const settled = g => !g.pend.some(Boolean) && !g.cups.some(m => m && g.tubes.some((_, t) => fits(g, t, col(m))));
export const won = g => !g.cups.some(Boolean) && g.tubes.every(a => !a.length);
export const lost = g => full(g) && settled(g);
export function rest(g) { let k = 0; while (!settled(g) && k++ < 5000) step(g, DS); return g; }
