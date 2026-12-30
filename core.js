// Spielregeln ohne Grafik. Eine Murmel ist eine Zahl: Farbe (Bits 0-3) + 16 verdeckt + 32 Eis + 64 * laufende Nummer.
export const NEED = 4, DS = .2;   // NEED: so viele Murmeln hat jede Farbe
export const TIP = 3.8;           // so weit läuft die Bahn, bis eine angetippte Röhre gekippt ist
export const HID = 16, ICE = 32;
export const col = m => m & 15, id = m => m >> 6;
export const PLATZ = .76;         // Abstand, den zwei Mulden der Ablage brauchen; darunter werden sie kleiner gezeichnet
// Größe der Mulden und ihrer Murmeln (1 = normal), damit sich bei vielen Farben nichts überschneidet
export const muldenmass = (tr, all) => { const P = Array.from({ length: all }, (_, k) => tr.bowl(k, all)); let d = PLATZ; P.forEach((a, i) => P.slice(0, i).forEach(b => { d = Math.min(d, Math.hypot(a[0] - b[0], a[1] - b[1])); })); return d / PLATZ; };
export const EDGE = .62;          // Bahnmitte bis Röhrenmündung
export const slot = (j, cap) => .52 + (cap - 1 - j) * .9, tubeLen = cap => slot(0, cap) + .56;

/* ---------- Bahnformen ----------
   path(p): Mittellinie für p = 0..1 als [x, z, Höhe]; tubes: [p, Richtung x, Richtung z]; bowl: Plätze der Fortschrittsmurmeln */
// Die Röhren stehen schräg (LEAN Grad), damit im Hochformat Breite und Höhe ausgenutzt werden
const PITCH = { 4: 2.8, 6: 2.5, 8: 2.15, 10: 1.9, 12: 1.8 }, LEAN = { 4: 46, 6: 50, 8: 50, 10: 48, 12: 44 }, rad = Math.PI / 180;
function oval(n, bend = 0) {
  const R = 1.2, h = n / 2, L = h * PITCH[n] / 2, bow = Math.PI * R, len = 4 * L + 2 * bow, f = x => bend * (Math.cos(x / (L + R) * Math.PI / 2) - .5);
  const raw = s => {
    if (s < 2 * L) return [s - L, R]; s -= 2 * L; if (s < bow) return [L + Math.sin(s / R) * R, Math.cos(s / R) * R];
    s -= bow; if (s < 2 * L) return [L - s, -R]; s -= 2 * L; return [-L - Math.sin(s / R) * R, -Math.cos(s / R) * R];
  };
  const tubes = Array.from({ length: n }, (_, i) => { const right = i < h, k = right ? i : n - 1 - i, u = -L + (k + .5) * PITCH[n]; const v = right ? 1 : -1, a = LEAN[n] * rad; return [(right ? u + L : 2 * L + bow + L - u) / len, -v * Math.sin(a), v * Math.cos(a)]; });
  return { path: p => { const [x, z] = raw(p * len); return [x, z + f(x), 0]; }, tubes, bowl: (k, all) => { const x = (k - (all - 1) / 2) * Math.min(1.05, (2 * L + .3) / Math.max(1, all - 1)); return [x, f(x)]; } };
}
function kreis(n) {
  const R = { 6: 2.2, 8: 2.5, 10: 3 }[n];
  const dir = a => { const sx = Math.sin(a) < 0 ? -1 : 1, sz = Math.cos(a) < 0 ? -1 : 1, near = Math.asin(Math.abs(Math.sin(a))) / rad, f = near > 45 ? 90 : Math.min(74, near + 50); return [sx * Math.sin(f * rad), f === 90 ? 0 : sz * Math.cos(f * rad)]; }; // zur Längsachse geneigt
  return { path: p => [Math.sin(p * 2 * Math.PI) * R, Math.cos(p * 2 * Math.PI) * R, 0], tubes: Array.from({ length: n }, (_, i) => { const p = (i + .5) / n, a = p * 2 * Math.PI; return [p, ...dir(a)]; }), bowl: (k, all) => { const [a, r] = kranz(k, all, Math.min(R - 1.25, .62 / Math.sin(Math.PI / Math.max(3, all))), R - 1.06); return [Math.sin(a) * r, Math.cos(a) * r]; } };
}
function acht() { // liegende Acht, ein Ast läuft über eine Brücke
  const A = 6.4, B = 1.95, q = [.95, .45], lean = 40 * rad, t = [...q.slice().reverse(), ...q.map(a => Math.PI - a), ...q.slice().reverse().map(a => Math.PI + a), ...q.map(a => 2 * Math.PI - a)];
  const up = d => { const k = Math.min(1, Math.max(0, (3.25 - Math.abs(d)) / 2.15)); return 1.3 * k * k * (3 - 2 * k); };
  return { path: p => { const a = p * 2 * Math.PI, x = A * Math.cos(a), z = B * Math.sin(2 * a); return [x, z, p > .1 && p < .4 ? up(Math.hypot(x, z)) : 0]; }, tubes: t.map(a => { const c = Math.cos(a); return [a / 2 / Math.PI, Math.sign(c) * (Math.abs(c) < .75 ? -1 : 1) * Math.sin(lean), Math.sign(Math.sin(2 * a)) * Math.cos(lean)]; }), bowl: (k, all) => [(k % 2 ? 1 : -1) * (2.75 + (k >> 1) * (all > 8 ? .66 : .78)), 0] };
}
// Doppelring: zwei Kreise berühren sich in der Mitte (s = 0), der zweite ist das Spiegelbild und dreht wie ein Zahnrad gegenläufig
const DR = 1.6;
function doppel(n) {
  const D = DR + .6, L = n === 8 ? [[104, 144], [152, 144]] : [[88, 136], [120, 168], [180, 180]];
  const half = L.flatMap(([a, f]) => (a === 180 ? [1] : [1, -1]).map(v => [v > 0 ? 1 - a / 360 : a / 360, Math.cos(f * rad), v * Math.sin(f * rad)])); // v: Seite
  return { rings: 2, path: p => { const a = p * 2 * Math.PI; return [-D + DR * Math.cos(a), -DR * Math.sin(a), 0]; }, tubes: half, bowl: (k, all) => { const v = k % 2 ? 1 : -1, m = v < 0 ? Math.ceil(all / 2) : all >> 1, a = (k >> 1) / m * 2 * Math.PI, r = m > 1 ? Math.min(.58, .5 / Math.sin(Math.PI / Math.max(m, 3)) * .72) : 0; return [v * (D + Math.cos(a) * r), Math.sin(a) * r]; } };
}
// Herz: Spitze unten im Bild, flache Kerbe oben. Die Kurve wird geglättet, damit die Murmeln keine Ecke fahren.
// Die Röhren zeigen auf beiden Seiten spiegelbildlich nach unten außen und werden nach ihrem Abstand zueinander verteilt; HERZ: Mitte der Reihe
const HERZ = { 8: -1.15, 10: -1.2 };
function herz(n) {
  const N = 720, h = n / 2, B = 3.05, S = n === 8 ? 5.7 : 6.7, bahn = (P, q) => { const L = [0]; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } let j = 0; return Array.from({ length: q }, (_, i) => { const s = i / q * L.at(-1); while (L[j + 1] < s) j++; const k = (s - L[j]) / (L[j + 1] - L[j]), a = P[j], b = P[(j + 1) % P.length]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }); };
  let P = bahn(Array.from({ length: N }, (_, i) => { const a = i / N * 2 * Math.PI; return [(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 14.5 * S, B * Math.sin(a) ** 3]; }), N);
  for (let k = 0; k < GLATT; k++) P = P.map((_, i) => [0, 1].map(c => (P[(i + N - 4) % N][c] + 2 * P[i][c] + P[(i + 4) % N][c]) / 4));
  const xs = P.map(p => p[0]), mitte = (Math.min(...xs) + Math.max(...xs)) / 2; P = bahn(P.map(([x, z]) => [mitte - x, z]), N);
  const D = n === 8 ? 1.4 : 1.33, a = 60 * rad, sa = Math.sin(a), ca = Math.cos(a), oben = Math.min(...P.filter(p => Math.abs(p[1]) < .1).map(p => p[0])), unten = Math.max(...P.map(p => p[0]));
  const links = Array.from({ length: h }, (_, k) => { const w = HERZ[n] + (k - (h - 1) / 2) * D; let b = 0, bd = -99; P.forEach((p, i) => { const d = Math.abs(p[0] * ca + p[1] * sa - w), r = p[0] * sa - p[1] * ca; if (d < .03 && r > bd) { bd = r; b = i; } }); return [b / N, sa, -ca]; });
  const tubes = [...links.map(([p, x, z]) => [1 - p, x, -z]), ...links.slice().reverse()];
  // Ablage: wenige Mulden in einer Spalte, viele in Reihen, die nach unten schmaler werden wie das Herz
  const REIHEN = { 9: [4, 3, 2], 10: [4, 3, 2, 1], 11: [4, 4, 2, 1], 12: [4, 4, 3, 1], 13: [4, 4, 3, 2], 14: [4, 4, 3, 2, 1] };
  const herzig = (k, all) => { const z = REIHEN[Math.max(9, all)]; let j = 0; while (k >= z[j]) k -= z[j++]; return [oben + 1.35 + j * .84, (k - (z[j] - 1) / 2) * .84]; };
  const M0 = oben + 1.05, M1 = unten - 1.75; return { path: p => { const f = (p % 1) * N, i = Math.floor(f) % N, k = f - Math.floor(f), q = P[(i + 1) % N]; return [P[i][0] + (q[0] - P[i][0]) * k, P[i][1] + (q[1] - P[i][1]) * k, 0]; }, tubes, bowl: (k, all) => { const d = Math.min(1, (M1 - M0) / Math.max(1, all - 1)); if (d < PLATZ) return herzig(k, all); return [(M0 + M1) / 2 + (k - (all - 1) / 2) * d, 0]; } };
}
// Ablage im Kreis: Passen die Mulden nicht nebeneinander auf einen Ring (alt: Halbmesser), liegen einige in der Mitte. max: weiter nach außen geht es nicht
function kranz(k, all, alt, max) {
  if (all < 2 || 2 * alt * Math.sin(Math.PI / all) >= PLATZ) return [k / all * 2 * Math.PI, all > 1 ? alt : 0];
  const innen = all < 10 ? 1 : all < 12 ? 2 : all < 14 ? 3 : 4, aus = all - innen, r = Math.min(max, .4 / Math.sin(Math.PI / aus));
  // beide Ringe beginnen oben im Bild und sind links und rechts gleich
  return k < aus ? [(k / aus - .25) * 2 * Math.PI, r] : [((k - aus + (innen === 4 ? .5 : 0)) / innen - .25) * 2 * Math.PI, innen < 2 ? 0 : Math.max(innen > 2 ? .43 : .36, Math.min(r - .7, .4 / Math.sin(Math.PI / innen)))];
}
const GLATT = 240;
// Kleeblatt: Kreis mit vier runden Ausbuchtungen, längs etwas gestreckt; in jeder münden zwei Röhren
function klee() {
  const R = 2.75, A = .62, sx = 1.25, sz = .98, r = a => R - A * Math.cos(4 * a), w = [.5 - .27, .5 + .27].map(x => x * Math.PI / 2), T = [[w[0], 45], [w[1], 76]];
  const tubes = [0, 1, 2, 3].flatMap(k => (k % 2 ? T.slice().reverse() : T).map(([a, f]) => { const b = k === 0 ? a : k === 1 ? Math.PI - a : k === 2 ? Math.PI + a : 2 * Math.PI - a; return [b / 2 / Math.PI, Math.sign(Math.sin(b)) * Math.sin(f * rad), Math.sign(Math.cos(b)) * Math.cos(f * rad)]; }));
  return { path: p => { const a = p * 2 * Math.PI; return [Math.sin(a) * r(a) * sx, Math.cos(a) * r(a) * sz, 0]; }, tubes, bowl: (k, all) => { const [a, d] = kranz(k, all, Math.min(1.25, .6 / Math.sin(Math.PI / Math.max(3, all))), 1.27); return [Math.sin(a) * d * 1.15, Math.cos(a) * d]; } };
}
// Quadrat (Idee von Volker): drei Reihen Röhren, über der Bahn, im Innern und unter der Bahn. Die inneren hängen an der oberen Kante, darunter liegen die Mulden
// Das Rechteck ist genauso hoch, aber breiter: gleiche Murmeln, mehr Luft zwischen den Röhren
export const QUAD = 3.42, BREIT = 4.3;
function quadrat(n, F = QUAD) { // E halbe Höhe, F halbe Breite
  const E = QUAD, r = 1.3, g = [2 * (F - r), 2 * (E - r)], b = Math.PI / 2 * r, len = 2 * (g[0] + g[1]) + 4 * b, reihen = { 8: [3, 2, 3], 10: [3, 4, 3], 12: [4, 4, 4] }[n], eng = F > QUAD ? 1.65 : 1.28, weit = F > QUAD ? 2 : 1.6;
  // Umlauf: untere Kante (x = E), rechte (z = -F), obere (x = -E), linke (z = F), jeweils mit der folgenden Ecke
  const raw = s => {
    for (let k = 0; ; k = (k + 1) % 4) { const L = g[k % 2], h = k % 2 ? E : F; if (s >= L + b) { s -= L + b; continue; } const u = Math.min(s, L), w = Math.max(0, s - L) / r, a = h - r - u - Math.sin(w) * r, c = (k % 2 ? F : E) - r + Math.cos(w) * r; return k === 0 ? [c, a] : k === 1 ? [a, -c] : k === 2 ? [-c, -a] : [-a, c]; }
  };
  const unten = z => (F - r - z) / len, oben = z => (g[0] + g[1] + 2 * b + z + F - r) / len, lage = m => Array.from({ length: m }, (_, i) => (i - (m - 1) / 2) * (m > 3 ? eng : weit));
  const tubes = [...lage(reihen[0]).map(z => [oben(z), -1, 0]), ...lage(reihen[1]).map(z => [oben(z), 1, 0]), ...lage(reihen[2]).map(z => [unten(z), 1, 0])];
  return { path: p => [...raw((p % 1) * len), 0], tubes, bowl: (k, all) => { const zeile = all > 8 ? Math.ceil(all / 2) : all, j = k % zeile, m = k < zeile ? zeile : all - zeile; return [E - .68 - (all > 8 ? k < zeile ? 1.09 : .38 : .6), (j - (m - 1) / 2) * Math.min(F > QUAD ? .95 : .78, (2 * F - 2.2) / Math.max(1, zeile - 1))]; } };
}
// Dreieck: Spitze oben im Bild, runde Ecken. An beiden Seiten drei Röhren, die nach oben außen zeigen, unten zwei oder vier, die nach unten zeigen
// Mulden in Reihen, die nach unten breiter werden wie das Dreieck
function dreieck(n) {
  const r = 1.3, A = -3.2, B = 2.5, F = 2.35, V = [[B, F], [B, -F], [A, 0]], kante = V.map((p, i) => { const q = V[(i + 1) % 3], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return { p, l, u, n: [-u[1], u[0]] }; });
  for (const k of kante) if (k.n[0] * k.p[0] + k.n[1] * k.p[1] < 0) k.n = k.n.map(x => -x); // Normale nach außen
  const ecke = kante.map((k, i) => { const m = kante[(i + 1) % 3]; return Math.acos(k.n[0] * m.n[0] + k.n[1] * m.n[1]) * r; }), len = kante.reduce((s, k, i) => s + k.l + ecke[i], 0);
  const raw = s => { for (let i = 0; ; i = (i + 1) % 3) { const k = kante[i]; if (s < k.l) return [k.p[0] + k.u[0] * s + k.n[0] * r, k.p[1] + k.u[1] * s + k.n[1] * r]; s -= k.l; if (s < ecke[i]) { const v = V[(i + 1) % 3], a = s / r; return [v[0] + (k.n[0] * Math.cos(a) + k.u[0] * Math.sin(a)) * r, v[1] + (k.n[1] * Math.cos(a) + k.u[1] * Math.sin(a)) * r]; } s -= ecke[i]; } };
  const u = n - 6, w = 70 * rad, S = 1.95, M = kante[1].l / 2 + .1, unten = Array.from({ length: u }, (_, i) => [(F - ((u - 1) / 2 - i) * (u > 2 ? 1.45 : 1.8)) / len, 1, 0]);
  const links = [-1, 0, 1].map(j => [(kante[0].l + ecke[0] + M + j * S) / len, -Math.sin(w), -Math.cos(w)]), rechts = [-1, 0, 1].map(j => [(kante[0].l + ecke[0] + kante[1].l + ecke[1] + kante[2].l - M + j * S) / len, -Math.sin(w), Math.cos(w)]);
  const ZEILEN = { 1: [1], 2: [2], 3: [3], 4: [1, 3], 5: [2, 3], 6: [2, 4], 7: [3, 4], 8: [1, 3, 4], 9: [2, 3, 4], 10: [1, 2, 3, 4], 11: [1, 2, 4, 4], 12: [1, 3, 4, 4], 13: [1, 3, 4, 5], 14: [2, 3, 4, 5] };
  return { path: p => [...raw((p % 1) * len), 0], tubes: [...unten, ...links, ...rechts], bowl: (k, all) => { const z = ZEILEN[all], m = z.length; const f = m > 3 ? 1 : 1.15; let j = 0; while (k >= z[j]) k -= z[j++]; return [B + r - (m > 3 ? 1.12 : 1.5) - (m - 1 - j) * .84 * f, (k - (z[j] - 1) / 2) * .8 * f]; } };
}
const SHAPES = { klee, dreieck, quadrat: n => quadrat(n), rechteck: n => quadrat(n, BREIT), herz, doppel, oval: n => oval(n), bohne: n => oval(n, 1.3), kreis, acht };

const cache = {};
export function track(shape, n) {
  const key = shape + n; if (cache[key]) return cache[key];
  const def = SHAPES[shape](n), N = 4000, P = [], S = [0];
  for (let i = 0; i <= N; i++) { P.push(def.path(i === N ? 0 : i / N)); if (i) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
  const len = S[N], M = Math.round(len / .05), T = []; let j = 0;
  for (let i = 0; i <= M; i++) { const s = i / M * len; while (j < N - 1 && S[j + 1] < s) j++; const k = (s - S[j]) / (S[j + 1] - S[j] || 1); T.push([0, 1, 2].map(c => P[j][c] + (P[j + 1][c] - P[j][c]) * k)); }
  const tr = { shape, n, len, T, M, bowl: def.bowl, rings: def.rings || 1 };
  tr.tubes = def.tubes.map(([p, dx, dz]) => {
    const f = p * N, i = Math.floor(f), s = S[i] + (S[i + 1] - S[i]) * (f - i), [x, z] = at(tr, s), [nx, nz] = normal(tr, s), c = nx * dx + nz * dz;
    // wide, off: Breite und Versatz der Öffnung im Bahnrand, weil die Röhre schräg ankommt
    const along = (nz * dx - nx * dz) / Math.abs(c);
    return { s, wide: .42 / Math.abs(c), off: along * .5, dx, dz, side: Math.sign(c), x: x + dx * EDGE / Math.abs(c), z: z + dz * EDGE / Math.abs(c) };
  });
  if (tr.rings > 1) tr.tubes.push(...tr.tubes.map(t => ({ ...t, x: -t.x, dx: -t.dx, ring: 1 })));
  if (tr.rings < 2) tr.jar = spot(tr);
  tr.mouth = tr.tubes.map(t => t.s); return cache[key] = tr;
}
// Platz für das Sammelglas: außen an der Bahn, frei von Röhren, und so, dass das Brett möglichst wenig wächst
export const JAR = 1.02;
function spot(tr) {
  const L = tubeLen(4) + .55, seg = (x, z, t) => { const a = Math.max(0, Math.min(L, (x - t.x) * t.dx + (z - t.z) * t.dz)); return Math.hypot(x - t.x - t.dx * a, z - t.z - t.dz * a); };
  let hu = 0, hv = 0; for (const t of tr.tubes) { hu = Math.max(hu, Math.abs(t.x + t.dx * L)); hv = Math.max(hv, Math.abs(t.z + t.dz * L)); }
  let best = null, bw = 1e9; for (let i = 0; i < 200; i++) for (const side of [-1, 1]) {
    const s = i / 200 * tr.len, [nx, nz] = normal(tr, s), [x, z, y] = at(tr, s); if (y > .05) continue; const D = EDGE + JAR + .12, X = x + nx * side * D, Z = z + nz * side * D;
    if (tr.tubes.some(t => seg(X, Z, t) < JAR + .62)) continue; let nah = 0; for (let k = 0; k < 160; k++) { const [u, v] = at(tr, k / 160 * tr.len); if (Math.hypot(u - X, v - Z) < JAR + .62) nah = 1; } if (nah) continue;
    if (tr.shape !== 'acht' && X * nx * side + Z * nz * side < 0) continue; // nicht auf der Mittelinsel
    const w = Math.max(0, Math.abs(X) + JAR - hu) * 2 + Math.max(0, Math.abs(Z) + JAR - hv) * 2 - Math.min(...tr.tubes.map(t => seg(X, Z, t))) * .1; if (w < bw - 1e-6) { bw = w; best = { s, side, x: X, z: Z, dx: nx * side, dz: nz * side }; }
  }
  return best;
}
export function normal(tr, s) { const a = at(tr, s - .06), b = at(tr, s + .06), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }
// Punkt auf der Bahn [x, z, Höhe], off = Abstand zur Mittellinie
export function at(tr, s, off = 0, ring = 0) {
  const { len, T, M } = tr, f = (((s % len) + len) % len) / len * M, i = Math.min(M - 1, Math.floor(f)), k = f - i, a = T[i], b = T[i + 1];
  const p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  if (off) { const [nx, nz] = normal(tr, s); p[0] += nx * off; p[1] += nz * off; } if (ring) p[0] = -p[0]; return p;
}
// Ring und Bahnposition einer Schale; beim Doppelring gehört die zweite Hälfte der Schalen zum zweiten Ring
export function cup(g, i) { const C = g.cups.length / g.tr.rings; return [g.ph + (i % C) * g.tr.len / C, i < C ? 0 : 1]; }

/* ---------- Spielzustand ----------
   Level: s Form, t Röhren (unten → oben), k Plätze je Röhre, c Schalen (beim Doppelring je Ring), o Farbschloss je Röhre (0 = keins), d Richtungshebel,
   v verborgene Röhre (Farbe, die sie öffnet), r Einbahnröhre (1 = nimmt nichts auf), z Zwilling (Nummer der Partnerröhre + 1), b Zahl der Steine auf der Bahn,
   a Abfolge, in der die Farben fertig werden müssen, f Klappenröhre (1 anfangs offen, 2 anfangs zu; wechselt nach jedem Zug),
   u Drehröhre (1 = dreht sich nach jedem eigenen Kippen um, das Unterste liegt dann an der Öffnung),
   g wachsende Bahn: Farbliste, jede schaltet eine gesperrte Schale frei (gesperrte zählen bei c mit; beim Doppelring abwechselnd je Ring),
   l Durchlaufröhre (1 = Neues kommt hinten hinein, gekippt wird vorn; für Neues zählt die Farbe am hinteren Ende),
   j Plätze im Sammelglas (nicht beim Doppelring): Murmeln ohne passende Röhre rollen hinein, Zug n + 1 kippt so viele zurück auf die Bahn, wie dort Platz haben,
   p Plätze auf dem Abstellgleis (nicht beim Doppelring, nicht mit Sammelglas): Zug n + 2 schaltet das Signal, dann fährt der nächste Kippzug dorthin; steht etwas darauf, holt er es zurück,
   e Doppeldecker: Inhalt der unteren Röhre (0 = keine); sie kommt hoch, sobald die obere leer gekippt oder fertig ist,
   m Magnet: Farben, die ihn je einmal aufladen (0 = von Anfang an geladen). Zug n + 3 schaltet ihn scharf, dann holt der Tipp auf eine Röhre alle vier Murmeln ihrer vorderen Farbe,
   x Schlüsselmurmel [Röhre, Platz von unten]: Liegt sie frei, öffnen sich alle Röhren mit v = 99 (abgeschlossener Bereich),
   i Stahlkugeln [[Röhre, Platz von unten], ...]: brauchen auf der Bahn zwei Schalen (nicht beim Doppelring, nicht mit Sammelglas oder Abstellgleis),
   n Kettenmurmeln [[Röhre, Platz, Röhre, Platz], ...]: je zwei verbundene Murmeln; keine von beiden rollt und auf keine rollt etwas, bis beide ganz vorn liegen (dann springt die Kette auf),
   nach Glastunnel [[vier Murmeln], ...] (nicht beim Doppelring): wartende Röhren, die nächste zuerst. Ist eine Röhre fertig und liegt alles, nimmt die nächste ihren Platz ein,
   wi Wippe (Nummer der Partnerröhre + 1): Nur die Seite mit mehr Gewicht lässt sich kippen, bei Gleichstand beide; die leichtere nur, wenn ihre vorderste Murmel direkt zu einer gleichfarbigen kann oder sonst nichts mehr geht; hineinrollen dürfen Murmeln überall. Eine Stahlkugel wiegt doppelt.
     Gekippt wird erst, wenn alles liegt. Ist eine Seite fertig, rastet die Wippe ein und die andere ist frei,
   ws Wechselschloss: [Farbe jetzt, Farbe danach] oder 0. Hinein darf immer nur genau die erste Farbe. Wird sie woanders fertig, springt das Schloss auf die nächste; nach der letzten ist die Röhre frei,
   nf Sperrfarbe je Röhre (0 = keine): Diese eine Farbe nimmt die Röhre nie auf, bis sie fertig ist,
   fp Farbplätze auf der Bahn (nicht mit Doppelring, Stahlkugel, Sammelglas, Abstellgleis): Farbliste, je eine Schale nimmt nur diese Farbe auf, bis sie fertig ist. Eine Murmel dieser Farbe nimmt immer zuerst ihren Farbplatz
     und verlässt ihn zuletzt, so hängt nichts vom Zeitpunkt ab,
   dt Drehteller: Bei den zwei Röhren t (vorn) und u (hinten) steht u + 1 und -(t + 1). Nur die vordere hat Anschluss an die Bahn. Zug n + 4 + t dreht den Teller,
     beliebig oft und ohne als Zug zu zählen, aber nur, wenn alles liegt. Kippt man vorn und liegt hinten dieselbe Farbe an der Öffnung, dreht er sich danach von selbst (selbst),
     falls sonst keine Röhre passt; ohne das wäre eine auf beide Seiten verteilte Farbe eine Sackgasse. Ist die vordere fertig, dreht sich die hintere von selbst nach vorn und bleibt dort,
   rs Wendebrett: Rückseite als vollständiges Level (eigene Form, Röhren, Schalen und Elemente). mit [Farbe, Röhre hinten]: Diese eine Farbe liegt auf beiden Seiten.
     Sind alle anderen Farben der Vorderseite fertig und liegt alles, dreht sich das Brett; ihre Murmeln von vorn liegen dann in der genannten, sonst leeren Röhre,
   y Heimat der Farben beim Doppelring: Farbliste, gerade Stellen gehören zum ersten Ring, ungerade zum zweiten; nur dort wird eine Farbe fertig */
export const STONE = -1;          // Stein in einer Schale; verschwindet mit einer fertigen Röhre
export const barred = m => m <= -64 ? -m >> 6 : 0; // gesperrte Schale: Farbe, die sie öffnet
// Stahlkugel: In der zweiten Schale liegt ihr Gegengewicht (-2 - Nummer der Stahlkugel), bis sie die Bahn verlässt
export const gewicht = m => m <= -2 && m > -64 ? -2 - m : -1;
export const schwer = (g, m) => g.heavy.length > 0 && m > 0 && g.heavy.includes(id(m));
export const frei = g => { let k = 0; for (const m of g.cups) if (!m) k++; return k; };
function belasten(g, i) { const C = g.cups.length, w = -2 - g.heavy.indexOf(id(g.cups[i])); for (let d = 1; d < C; d++) for (const j of [(i + d) % C, (i - d + C) % C]) if (!g.cups[j]) { g.cups[j] = w; return; } }
function entlasten(g, m) { if (schwer(g, m)) { const j = g.cups.indexOf(-2 - g.heavy.indexOf(id(m))); if (j >= 0) g.cups[j] = 0; } }
const RISE = 5;                   // so weit läuft die Bahn, bis eine verborgene Röhre hochgefahren ist
// Alle Murmeln eines Levels, beim Wendebrett beide Seiten
export const alle = lv => [...lv.t, ...(lv.e || []).filter(Boolean), ...(lv.nach || [])].flat().concat(lv.rs ? alle(lv.rs) : []);
// Dasselbe Rätsel in zufälligen Farben. Wie leicht sich die Sorten unterscheiden lassen, bleibt gleich: Einfarbige bleiben einfarbig, Gestreifte gestreift
// (11 bis 14 sind 1 bis 4 mit Streifen), und eine Farbe steht nur dann neben ihrer gestreiften Schwester, wenn das im Level schon so ist.
// Die gemeinsame Farbe des Wendebretts bekommt nur Sorten, auf denen das Goldband gut zu sehen ist
export function umfaerben(lv, zufall = Math.random) {
  const mix = a => { for (let i = a.length; i > 1;) { const j = zufall() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const da = [...new Set(alle(lv).map(m => m & 15))], neu = {}, grund = mix([1, 2, 3, 4]), paar = da.filter(c => c > 10 && da.includes(c - 10));
  for (const c of paar) { const n = grund.pop(); neu[c] = n + 10; neu[c - 10] = n; }
  for (const c of da) if (c > 10 && !neu[c]) neu[c] = grund.pop() + 10;
  const frei = mix([...grund, 5, 6, 7, 8, 9, 10]), nimm = ok => frei.splice(frei.findIndex(ok), 1)[0], c0 = lv.mit?.[0];
  if (c0) neu[c0] = nimm(c => c > 4 && c !== 6);
  for (const c of da) neu[c] ??= nimm(() => true);
  const f = c => neu[c] ?? c, m = x => x & ~15 | f(x & 15), reihe = a => a && a.map(m); // 0 und 99 (Schlüsselbereich) sind keine Farben
  const um = l => { const o = { ...l, t: l.t.map(reihe) }; for (const k of ['nach', 'e']) if (l[k]) o[k] = l[k].map(reihe); for (const k of ['o', 'v', 'a', 'y', 'g', 'm', 'nf', 'fp']) if (l[k]) o[k] = l[k].map(f); if (l.ws) o.ws = l.ws.map(z => z && z.map(f)); if (l.rs) o.rs = um(l.rs); if (l.mit) o.mit = [f(l.mit[0]), l.mit[1]]; return o; };
  return um(lv);
}
export const top = a => a.length ? col(a[a.length - 1]) : 0;
// Kettenmurmel: Nummer ihrer Kette (ab 1), solange diese noch hält, sonst 0
export const kette = (g, m) => { if (!g.chains.length) return 0; const x = id(m), k = g.chains.find(k => k[0] === x || k[1] === x); return k ? k[2] : 0; };
export function run(a, g) { // so viele Murmeln rollen beim Kippen heraus: gleiche Farbe, offen, nicht vereist
  let k = 0; const c = top(a); while (k < a.length) { const m = a[a.length - 1 - k]; if (col(m) !== c || m & ICE || (k && m & HID) || g && kette(g, m)) break; k++; } return k;
}
const reveal = (g, t, ev) => { if (g.disc[t] < 0) return; const a = g.tubes[t]; for (const j of g.flow[t] ? [a.length - 1, 0] : [a.length - 1]) if (a[j] & HID) { a[j] &= ~HID; ev?.('show', t, a[j]); } }; // Durchlaufröhre: beide Enden sind sichtbar
// Steine gleichmäßig auf die Schalen verteilen
function stones(lv) { const c = Array(lv.c).fill(0); for (let i = 0; i < (lv.b || 0); i++) c[Math.floor(i * lv.c / lv.b)] = STONE; return c; }
// Gesperrte Schalen gleichmäßig auf die noch leeren verteilen
function bars(cups, lv, rings) {
  const H = cups.length / rings; for (let r = 0; r < rings; r++) { const mine = (lv.g || []).filter((_, k) => k % rings === r), frei = []; for (let i = r * H; i < (r + 1) * H; i++) if (!cups[i]) frei.push(i); mine.forEach((c, k) => cups[frei[Math.floor((k + .5) * frei.length / mine.length)]] = -64 * c); }
  return cups;
}
// Farbplätze gleichmäßig auf die noch leeren Schalen verteilen
const farbplaetze = (cups, P) => { const o = cups.map(() => 0), frei = cups.map((m, i) => m ? -1 : i).filter(i => i >= 0); P.forEach((c, k) => { o[frei[Math.floor((k + .5) * frei.length / P.length)]] = c; }); return o; };
// Darf eine Murmel der Farbe c in die freie Schale i? Ist ihr eigener Farbplatz frei, wartet sie auf ihn
const nimmt = (g, i, c) => !g.cups[i] && (g.eigen[i] === c || !g.eigen[i] && !g.eigen.some((p, k) => p === c && !g.cups[k]));
// Kein Platz auf der Bahn für die Farbe c
export const voll = (g, c) => !g.cups.some((m, i) => !m && (!g.eigen[i] || g.eigen[i] === c));
export function make(lv, ph = 0) {
  let n = 0; const N = lv.t.length, z = () => Array(N).fill(0);
  const tr = track(lv.s, N), g = { tr, cross: false, tausch: 0, via: z(), go: Array(tr.rings > 1 ? 2 * lv.c : lv.c).fill(0), cap: lv.k || Array(N).fill(4), only: lv.ws ? lv.ws.map((w, t) => w ? w[0] : lv.o ? lv.o[t] : 0) : lv.o || z(), wechsel: lv.ws || z(), nie: lv.nf || z(), lever: !!lv.d || tr.rings > 1, dir: 1, veil: (lv.v || z()).slice(), up: z(), oneway: lv.r || z(), twin: lv.z || z(), order: lv.a || [], home: lv.y || [], flap: (lv.f || z()).slice(), spin: lv.u || z(), wippe: lv.wi || z(), disc: lv.dt || z(), selbst: z(), flow: lv.l || z(), glass: lv.j || 0, jar: [], jout: 0, jwait: 0, jin: [], log: [], rail: lv.p || 0, park: [], pin: [], pout: 0, sig: 0, abs: z(), due: z(), turn: 0, tubes: lv.t.map(a => a.map(c => c + 64 * ++n)), deck: (lv.e || z()).map(a => a ? a.map(c => c + 64 * ++n) : null), nach: (lv.nach || []).map(a => a.map(c => c + 64 * ++n)), load: lv.m || [], mag: (lv.m || []).filter(c => !c).length, arm: 0, lock: Array(N).fill(false), pend: z(), wait: z(), cups: bars(tr.rings > 1 ? [...stones({ c: lv.c, b: Math.ceil((lv.b || 0) / 2) }), ...stones({ c: lv.c, b: (lv.b || 0) >> 1 })] : stones(lv), lv, tr.rings), ph, done: 0, moves: 0 };
  g.eigen = farbplaetze(g.cups, lv.fp || []); g.hinten = lv.rs || null; g.mit = lv.mit || null; g.ruhe = 0; g.vorn = lv.rs ? new Set(alle({ ...lv, rs: null }).map(col)).size - 1 : 0;
  g.heavy = (lv.i || []).map(([t, j]) => id(g.tubes[t][j])); g.chains = (lv.n || []).map(([t, j, u, i], k) => [id(g.tubes[t][j]), id(g.tubes[u][i]), k + 1]); g.key = lv.x ? id(g.tubes[lv.x[0]][lv.x[1]]) : 0; for (let t = 0; t < N; t++) reveal(g, t); return g;
}
// Wendebrett: Vorderseite gelöst? Dann wird die Rückseite zum Spielfeld. Zähler und fertige Farben bleiben erhalten.
// Die Rückseite beginnt immer gleich, egal wie die Vorderseite gelöst wurde
const RUHE = 13; // so weit läuft die Bahn noch, damit man die letzte Farbe fertig werden sieht
export const wendet = g => !!g.hinten && g.done >= g.vorn;
function wenden(g, ev) {
  const [c, r] = g.mit, n = [...g.tubes, ...g.deck.filter(Boolean), ...g.nach, g.cups.filter(m => m > 0)].flat().filter(m => col(m) === c).length, { done, moves } = g;
  Object.assign(g, make({ ...g.hinten, t: g.hinten.t.map((a, i) => i === r ? Array(n).fill(c) : a) }), { done, moves }); ev?.('wende', r, n);
}
// Schlüssel: Liegt seine Murmel vorn in einer sichtbaren Röhre oder hat sie ihre Röhre verlassen, geht der Bereich auf
export const BEREICH = 99;
function schluessel(g, ev) {
  const t = g.tubes.findIndex(a => a.some(m => id(m) === g.key)); if (t >= 0 && !g.lock[t] && (g.veil[t] || g.disc[t] < 0 || g.pend[t] || id(g.tubes[t].at(-1)) !== g.key)) return;
  g.key = 0; ev?.('key', t, 0); g.veil.forEach((v, k) => { if (v === BEREICH) { g.veil[k] = 0; g.up[k] = RISE * 1.8; ev?.('rise', k, 1); } });
}
// Ketten: Liegen beide Murmeln ganz vorn in sichtbaren Röhren, springt die Kette auf. Auf eine Kettenmurmel rollt nichts, solange die Kette hält (takes);
// einmal freigelegt bleibt sie also vorn, und der Zeitpunkt spielt keine Rolle. Ist eine der beiden schon fertig, geht die Kette auch auf
function vorn(g, x) { // 0 nein, 1 liegt vorn, 2 nicht mehr im Spiel
  for (let t = 0; t < g.tr.n; t++) { const a = g.tubes[t], j = a.findIndex(m => id(m) === x); if (j >= 0) return +(!g.veil[t] && g.disc[t] >= 0 && j === a.length - 1); }
  return g.deck.some(a => a && a.some(m => id(m) === x)) || g.nach.some(a => a.some(m => id(m) === x)) ? 0 : 2;
}
function ketten(g, ev) { const auf = g.chains.filter(k => { const a = vorn(g, k[0]), b = vorn(g, k[1]); return a > 1 || b > 1 || a && b; }); if (auf.length) { g.chains = g.chains.filter(k => !auf.includes(k)); auf.forEach(k => ev?.('kette', k[2], k)); } }
export const copy = g => ({ ...g, deck: g.deck.slice(), nach: g.nach.slice(), tubes: g.tubes.map(a => a.slice()), lock: g.lock.slice(), pend: g.pend.slice(), wait: g.wait.slice(), veil: g.veil.slice(), up: g.up.slice(), flap: g.flap.slice(), due: g.due.slice(), selbst: g.selbst.slice(), via: g.via.slice(), go: g.go.slice(), jar: g.jar.slice(), jin: g.jin.slice(), park: g.park.slice(), pin: g.pin.slice(), abs: g.abs.slice(), log: g.log.slice(), cups: g.cups.slice() });
const there = (g, t) => !g.lock[t] && !g.veil[t] && g.up[t] <= 0 && g.disc[t] >= 0; // Röhre ist sichtbar und in Betrieb
const whole = a => a.length === NEED && a.every(m => col(m) === col(a[0]));
export const atHome = (g, t, c) => !g.home.length || g.home.indexOf(c) % 2 === (g.tr.tubes[t].ring ? 1 : 0);
export const waits = (g, t) => !g.lock[t] && whole(g.tubes[t]) && atHome(g, t, top(g.tubes[t])); // vollständig, aber die Farbe ist noch nicht dran
const angekettet = (g, t) => g.chains.length > 0 && !g.flow[t] && g.tubes[t].length > 0 && kette(g, g.tubes[t].at(-1)) > 0;
const takes = (g, t, c) => there(g, t) && !angekettet(g, t) && g.flap[t] !== 2 && !g.oneway[t] && !g.pend[t] && g.tubes[t].length < g.cap[t] && (!g.only[t] || g.only[t] === c) && g.nie[t] !== c;
// Passt genau: gleiche Farbe liegt oben, oder leere Röhre mit Farbschloss in dieser Farbe
const match = (g, t, c) => takes(g, t, c) && (g.tubes[t].length ? (g.flow[t] ? col(g.tubes[t][0]) : top(g.tubes[t])) === c : g.only[t] === c);
// Reihenfolge der Ziele: genau passende Röhre, dann leere mit mindestens 4 Plätzen, zuletzt leere mit 3
const rang = (g, t) => g.cap[t] >= NEED ? 1 : 0;
const free = (g, t, c) => takes(g, t, c) && !g.tubes[t].length;
// Beim Doppelring zählt für eine Murmel nur der Ring, auf dem sie gerade ist
const near = (g, a, b) => g.tr.rings < 2 || g.tr.tubes[a].ring === g.tr.tubes[b].ring;
export const fits = (g, t, c) => match(g, t, c) || (free(g, t, c) && !g.selbst.some(x => Math.abs(x) === c) && !g.tubes.some((_, i) => near(g, t, i) && (match(g, i, c) || (rang(g, i) > rang(g, t) && free(g, i, c)))));
// Keine freie Schale mehr, die an Röhre t vorbeikommt
export const full = (g, t) => { const C = g.cups.length; if (g.tr.rings < 2 || t === undefined) return g.cups.every(Boolean); const r = g.tr.tubes[t].ring ? 1 : 0; return g.cups.slice(r * C / 2, (r + 1) * C / 2).every(Boolean); };
// Doppelring: Ring, zu dem Röhre t gerade kippt, und freie Schalen dort abzüglich der Murmeln, die schon unterwegs sind
const own = (g, t) => g.tr.tubes[t].ring ? 1 : 0;
export const room = (g, r) => { const H = g.cups.length / 2; let k = 0; for (let i = 0; i < H; i++) { if (!g.cups[r * H + i]) k++; if (g.cups[(1 - r) * H + i] > 0 && g.go[(1 - r) * H + i]) k--; } return k; };
const dest = (g, t) => g.via[t] ? 1 - own(g, t) : own(g, t);
// Kippen geht nur, wenn der Ring, auf den die Weiche zeigt, Platz hat
export const blocked = (g, t) => g.tr.rings < 2 ? voll(g, top(g.tubes[t])) : room(g, +g.cross) < 1;
// Wippe: 1 schwerere Seite, -1 leichtere, 0 Gleichstand oder eingerastet
const last = (g, t) => g.tubes[t].reduce((s, m) => s + (schwer(g, m) ? 2 : 1), 0);
export const neigung = (g, t) => { const p = g.wippe[t] - 1; return p < 0 || g.lock[t] || g.lock[p] ? 0 : Math.sign(last(g, t) - last(g, p)); };
// Gesperrt ist nur die leichtere Seite, und auch die nicht, wenn ihre vorderste Murmel gleich zu einer gleichfarbigen rollen kann oder wenn sich sonst keine Röhre mehr kippen lässt.
// (Geändert nach Volkers Bild zu Level 702: Ohne diese Ausnahmen war die Wippe oft der einzige Grund, warum nichts mehr ging)
const zuLeicht = (g, t) => neigung(g, t) < 0 && !(g.tubes[t].length && g.tubes.some((a, u) => u !== t && fits(g, u, col(g.tubes[t].at(-1))) && (a.length || g.only[u])));
export const gesperrt = (g, t) => g.wippe[t] > 0 && zuLeicht(g, t) && g.tubes.some((_, u) => u !== t && kippbar(g, u) && !(g.wippe[u] && zuLeicht(g, u)));
export const ruht = g => !g.turn && calm(g);
const kippbar = (g, t) => there(g, t) && g.flap[t] !== 2 && !waits(g, t) && !g.pend[t] && !g.due[t] && run(g.tubes[t], g) > 0 && !(schwer(g, g.tubes[t].at(-1)) && frei(g) < 2);
const tips = (g, t) => kippbar(g, t) && !gesperrt(g, t);
const pair = (g, t) => g.twin[t] ? [t, g.twin[t] - 1] : [t]; // Zwillinge kippen gemeinsam
export const canJar = g => g.jar.length > 0 && !g.jout && !g.jin.length && g.cups.some(m => !m); // Glas kippen: so viele Murmeln, wie Schalen frei sind, die ältesten zuerst
// Abstellgleis: leer lässt sich das Signal jederzeit schalten, besetzt braucht die Rückfahrt eine freie Schale
export const canRail = g => g.rail > 0 && !g.pout && !g.pin.length && !g.abs.some(Boolean) && (!g.park.length || g.cups.some(m => !m));
// Magnet scharf: Jede sichtbare Röhre mit Inhalt lässt sich wählen, sobald alles liegt
const pullable = (g, t) => there(g, t) && g.tubes[t].length > 0 && !g.turn && calm(g);
// Drehteller: Inhalte tauschen, die Grafik zeigt es als halbe Drehung
export const WEG = -99; // leerer hinterer Platz, nachdem die vordere Röhre fertig war
export const canDisc = (g, t) => g.disc[t] > 0 && !g.lock[t] && !g.arm && ruht(g);
function drehe(g, t, ev, ende) { const u = g.disc[t] - 1;[g.tubes[t], g.tubes[u]] = [g.tubes[u], g.tubes[t]]; g.up[t] = RISE; if (ende) { g.disc = g.disc.map((d, i) => i === t ? 0 : i === u ? WEG : d); g.lock[t] = false; } ev?.('teller', t, u + (ende ? 100 : 0)); reveal(g, t, ev); }
// Lohnt es sich, vor dem Kippen von t den Teller d zu drehen? Nur, wenn t auf dem Teller liegt oder ihre vorderste Farbe dort hineinrollen könnte
export const lohnt = (g, d, t) => t === d || [d, g.disc[d] - 1].some(u => !g.tubes[u].length || top(g.tubes[u]) === top(g.tubes[t]));
export const canTap = (g, t) => !wendet(g) && (t > g.tr.n + 3 ? canDisc(g, t - g.tr.n - 4) : t > g.tr.n + 2 ? g.mag > 0 : g.arm && t < g.tr.n ? pullable(g, t) : t > g.tr.n + 1 ? canRail(g) : t > g.tr.n ? canJar(g) : t === g.tr.n ? g.lever : there(g, t) && !(g.wippe[t] && !ruht(g)) && !blocked(g, t) && !pair(g, t).some(i => g.pend[i]) && pair(g, t).some(i => tips(g, i)));
// t = Röhre, oder tr.n für den Richtungshebel bzw. die Weiche des Doppelrings.
// Weiche: Sie zeigt auf einen Ring (cross: false = erster, true = zweiter). Alles Gekippte fährt dorthin und sucht dort seine Röhre.
// Jede Murmel merkt sich ihr Ziel beim Kippen (via, go). Es kippt nur, was der Zielring aufnehmen kann, deshalb bleibt nie eine auf dem falschen Ring. Der Zeitpunkt des Tippens spielt so keine Rolle
export function tap(g, t, ev) {
  if (!canTap(g, t)) return false;
  if (t > g.tr.n + 3) { drehe(g, t - g.tr.n - 4, ev); return true; }
  if (t > g.tr.n + 2) { g.arm = 1 - g.arm; return true; }
  if (g.arm && t < g.tr.n) { pull(g, top(g.tubes[t]), ev); return true; }
  if (t > g.tr.n + 1) { if (g.park.length) { g.moves++; g.turn++; g.pout = Math.min(g.park.length, g.cups.filter(m => !m).length); g.jwait = TIP * .6; } else g.sig = 1 - g.sig; } else if (t > g.tr.n) { g.moves++; g.turn++; g.jout = Math.min(g.jar.length, g.cups.filter(m => !m).length); g.jwait = TIP * .6; } else if (t === g.tr.n) { if (g.tr.rings > 1) g.cross = !g.cross; else g.dir = -g.dir; } else { g.moves++; g.turn++; for (const i of pair(g, t)) if (tips(g, i)) { const c = top(g.tubes[i]), u = g.disc[i] - 1; if (u >= 0 && top(g.tubes[u]) === c && g.tubes[u].length < g.cap[u] && !kette(g, g.tubes[u].at(-1)) && !g.tubes.some((_, k) => k !== i && match(g, k, c))) g.selbst[i] = c; g.via[i] = g.tr.rings > 1 ? +(own(g, i) !== +g.cross) : 0; g.pend[i] = run(g.tubes[i], g); if (g.sig) { g.abs[i] = 1; g.sig = 0; } g.wait[i] = TIP; g.due[i] = g.spin[i]; } } return true;
}
// Magnet: alle vier Murmeln einer Farbe von überall her holen, auch aus Eis, unter Klappen und aus unteren Röhren; die Farbe ist damit fertig
function pull(g, c, ev) {
  const weg = [], ohne = a => a.filter(m => col(m) !== c || !weg.push(m));
  g.tubes = g.tubes.map(ohne); g.deck = g.deck.map(a => { if (!a) return a; const b = ohne(a); return b.length ? b : null; }); g.nach = g.nach.map(ohne).filter(a => a.length); g.jar = ohne(g.jar); g.park = ohne(g.park);
  g.cups = g.cups.map(m => m > 0 && col(m) === c ? (weg.push(m), 0) : m); weg.forEach(m => entlasten(g, m)); g.log = g.log.filter(i => !weg.some(m => id(m) === i));
  g.mag--; g.arm = 0; g.moves++; g.turn++; g.done++; ev?.('pull', c, weg); folgen(g, c, ev); g.tubes.forEach((_, t) => { if (there(g, t)) reveal(g, t, ev); }); finish(g, ev);
}
// Was eine fertige Farbe auslöst: Eis taut, ein Stein verschwindet, Schlösser, Klappen und Magnet reagieren.
// Eis taut nur in sichtbaren Röhren; eine jetzt auftauchende Röhre bringt ihr Eis noch mit
// Eine fertige oder ausgetauschte Röhre braucht ihr Wechselschloss und ihre Sperrfarbe nicht mehr
function schildWeg(g, t, ev) { if (g.wechsel[t]) { g.wechsel = g.wechsel.map((w, i) => i === t ? 0 : w); g.only = g.only.map((o, i) => i === t ? 0 : o); ev?.('wechsel', 0, 0); } if (g.nie[t]) { g.nie = g.nie.map((x, i) => i === t ? 0 : x); ev?.('nie', 0, 0); } }
function folgen(g, c, ev) {
  if (g.tubes.some((b, k) => !g.veil[k] && b.some(x => x & ICE))) { g.tubes = g.tubes.map((b, k) => g.veil[k] ? b : b.map(x => x & ~ICE)); ev?.('thaw', 0, 0); }
  const st = g.cups.indexOf(STONE); if (st >= 0) { g.cups[st] = 0; ev?.('stone', st, 0); }
  g.cups.forEach((m, k) => { if (barred(m) === c) { g.cups[k] = 0; ev?.('open', k, 0); } });
  g.veil.forEach((v, k) => { if (v === c) { g.veil[k] = 0; g.up[k] = RISE; ev?.('rise', k, 0); } });
  if (g.wechsel.some(w => w && w.includes(c))) { const alt = g.wechsel; g.wechsel = alt.map(w => w && w.includes(c) ? w.length > 1 ? w.filter(x => x !== c) : 0 : w); g.only = g.only.map((o, t) => alt[t] ? g.wechsel[t] ? g.wechsel[t][0] : 0 : o); ev?.('wechsel', c, 0); }
  if (g.nie.includes(c)) { g.nie = g.nie.map(x => x === c ? 0 : x); ev?.('nie', c, 0); }
  if (g.eigen.includes(c)) { g.eigen = g.eigen.map(x => x === c ? 0 : x); ev?.('platz', c, 0); }
  if (g.load.includes(c)) { g.mag++; ev?.('load', 0, 0); }
}
// Doppeldecker: Leer gekippt fliegt die obere Röhre sofort weg, damit nichts in sie zurückrollt und das Brett sich nicht festfährt; eine fertige geht am Ende des Zuges
const ready = (g, t) => !!g.deck[t] && !g.veil[t] && g.up[t] <= 0 && !g.pend[t] && (g.lock[t] || !g.tubes[t].length);
// Vollständige Röhren verschließen, bei fester Reihenfolge nur die Farbe, die dran ist; das kann weitere wartende auslösen
function finish(g, ev) {
  for (let t = 0; t < g.tr.n; t++) {
    if (!waits(g, t) || g.veil[t] || g.disc[t] < 0) continue; const c = top(g.tubes[t]); if (g.order.length && g.order[g.done] !== c) continue;
    g.lock[t] = true; g.done++; const all = g.tubes[t].splice(0); ev?.('lock', t, all);
    schildWeg(g, t, ev); folgen(g, c, ev);
    t = -1;
  }
}
// Freie Schale auf dem anderen Ring, möglichst nah am Kontaktpunkt; ist er voll, wird mit der Murmel getauscht, die dort am längsten kreist
function berth(g, i) {
  const H = g.cups.length / 2, from = i < H ? H : 0; let best = -1, bd = 1e9;
  for (let j = from; j < from + H; j++) if (!g.cups[j]) { const s = cup(g, j)[0] % g.tr.len, d = Math.min(s, g.tr.len - s); if (d < bd) { bd = d; best = j; } } if (best >= 0) return best;
  for (const x of g.log) for (let j = from; j < from + H; j++) if (g.cups[j] > 0 && id(g.cups[j]) === x) return j;
  return -1;
}
// Weiche: Kreist auf dem anderen Ring eine Murmel, für die es auf dem angezeigten Ring eine passende Röhre gibt, darf sie hinüber (die am längsten kreist, zuerst)
function rover(g) {
  if (g.tr.rings < 2) return -1; const H = g.cups.length / 2, from = g.cross ? 0 : H, r = +g.cross;
  for (const x of g.log) for (let i = from; i < from + H; i++) if (g.cups[i] > 0 && id(g.cups[i]) === x && g.tubes.some((_, t) => own(g, t) === r && fits(g, t, col(g.cups[i])))) return i;
  return -1;
}
// Bahn um ds (höchstens DS) weiterdrehen; meldet Ereignisse an die Grafik
// Röhre muss den Rest behalten: kein Platz mehr. Beim Doppelring wartet sie, solange unterwegs noch etwas Platz macht
// Eine Stahlkugel wartet auf zwei freie Schalen, solange noch etwas rollt, das Platz macht
// Ebenso wartet der Rest einer Gruppe, deren Stahlkugel schon rollt. Sonst bliebe er liegen und die Stahlkugel käme in dieselbe Röhre zurück (Volker, Level 640)
const imZug = (g, t) => g.heavy.length > 0 && g.cups.some(m => schwer(g, m) && col(m) === col(g.tubes[t].at(-1)));
const zu = (g, t) => schwer(g, g.tubes[t].at(-1)) ? frei(g) < 2 && still(g) : g.tr.rings < 2 ? voll(g, top(g.tubes[t])) && (!imZug(g, t) || still(g)) && !(g.abs[t] && g.pin.length) : !g.tausch && room(g, dest(g, t)) < 1 && still(g);
export function step(g, ds, ev) {
  const { len, mouth, n } = g.tr, C = g.cups.length;
  const two = g.tr.rings > 1, H = two ? C / 2 : C;
  for (let i = 0; i < C; i++) {
    const s = (g.ph + (i % H) * len / H) % len, ring = i < H ? undefined : 1;
    if (two && g.go[i] && g.cups[i] > 0 && (len - s) % len < ds) { // am Kontaktpunkt hinüber
      const j = berth(g, i); if (j >= 0) { [g.cups[i], g.cups[j]] = [g.cups[j], g.cups[i]]; g.go[i] = g.go[j] = 0; ev?.('swap', i, j); }
    }
    for (let t = 0; t < n; t++) {
      if (two && g.tr.tubes[t].ring !== ring) continue;
      const d = ((mouth[t] - s) * g.dir + 2 * len) % len; if (d >= ds) continue;
      const m = g.cups[i], a = g.tubes[t];
      if (m < 0) continue;
      if (m) {
        if (g.eigen[i] && g.cups.some((x, k) => k !== i && x > 0 && !g.eigen[k] && col(x) === col(m))) continue; // zuerst rollen ihresgleichen von den gewöhnlichen Plätzen
        if (g.go[i] || g.rail && g.pin.includes(id(m)) || !fits(g, t, col(m))) continue;
        if (g.flow[t]) a.unshift(m); else a.push(m); g.cups[i] = 0; entlasten(g, m); if (g.glass || two) { g.log = g.log.filter(x => x !== id(m)); g.jin = g.jin.filter(x => x !== id(m)); } ev?.('in', t, m);
        if (whole(a)) finish(g, ev);
      } else if (g.pend[t] && g.wait[t] <= 0 && nimmt(g, i, top(a)) && (!two || g.tausch || room(g, dest(g, t)) > 0) && !(schwer(g, a.at(-1)) && frei(g) < 2)) {
        g.cups[i] = a.pop(); if (schwer(g, g.cups[i])) belasten(g, i); g.pend[t]--; g.go[i] = two ? g.via[t] : 0; g.tausch = 0; if (g.abs[t]) g.pin.push(id(g.cups[i])); if (g.glass || two) g.log.push(id(g.cups[i])); ev?.('out', t, g.cups[i]);
        for (let k = 0; k < n; k++) { if (g.pend[k] && zu(g, k)) g.pend[k] = 0; if (!g.pend[k]) reveal(g, k, ev); } // Bahn voll: der Rest bleibt in der Röhre
      }
    }
  }
  if (g.glass) { // Sammelglas: freigegebene Murmeln rollen hinein, beim Kippen eine je freie Schale hinaus
    for (let i = 0; i < C; i++) {
      const s = (g.ph + i * len / C) % len, d = ((g.tr.jar.s - s) * g.dir + 2 * len) % len, m = g.cups[i]; if (d >= ds) continue;
      if (m > 0 && g.jin.includes(id(m))) { g.jin = g.jin.filter(x => x !== id(m)); g.log = g.log.filter(x => x !== id(m)); g.jar.push(m); g.cups[i] = 0; ev?.('jin', 0, m); }
      else if (!m && g.jout && g.jwait <= 0) { g.cups[i] = g.jar.splice(--g.jout, 1)[0]; g.log.push(id(g.cups[i])); ev?.('jout', 0, g.cups[i]); }
    }
    if (g.jwait > 0) g.jwait -= ds;
  }
  if (g.rail) { // Abstellgleis: hinein fährt nur, was das Signal dorthin geschickt hat
    for (let i = 0; i < C; i++) {
      const s = (g.ph + i * len / C) % len, d = ((g.tr.jar.s - s) * g.dir + 2 * len) % len, m = g.cups[i]; if (d >= ds) continue;
      if (m > 0 && g.pin.includes(id(m))) { g.pin = g.pin.filter(x => x !== id(m)); g.park.push(m); g.cups[i] = 0; ev?.('pin', 0, m); }
      else if (!m && g.pout && g.jwait <= 0) { g.cups[i] = g.park.splice(--g.pout, 1)[0]; ev?.('pout', 0, g.cups[i]); }
    }
    if (g.jwait > 0) g.jwait -= ds; for (let t = 0; t < n; t++) if (g.abs[t] && !g.pend[t]) g.abs[t] = 0;
  }
  for (let t = 0; t < n; t++) { if (g.wait[t] > 0) g.wait[t] -= ds; if (g.up[t] > 0) g.up[t] -= ds; }
  for (let t = 0; t < n; t++) if (g.selbst[t] && !g.pend[t]) { if (g.selbst[t] > 0) { g.selbst[t] *= -1; drehe(g, t, ev); } else if (g.up[t] <= 0) g.selbst[t] = 0; }
  g.ph = (g.ph + g.dir * ds + len) % len;
  if (two) { // Eigener Ring voll, Zielring frei: Die Murmel, die am längsten kreist, macht die Durchfahrt frei. Reicht der Platz dann nicht, tauscht die gekippte am Kontaktpunkt
    if (!g.pend.some(Boolean)) g.tausch = 0; const t = g.tausch ? -1 : g.pend.findIndex((p, k) => p && g.via[k] && full(g, k) && room(g, dest(g, k)) > 0);
    if (t >= 0 && still(g)) { const o = own(g, t) * H; for (const x of g.log) { const i = g.cups.findIndex((m, j) => j >= o && j < o + H && m > 0 && id(m) === x); if (i >= 0) { g.go[i] = 1; g.tausch = 1; break; } } }
  }
  if (g.disc.some(d => d > 0) && !g.turn && calm(g)) { const t = g.disc.findIndex((d, t) => d > 0 && g.lock[t]); if (t >= 0) drehe(g, t, ev, true); }
  // Glastunnel: Die nächste Röhre rückt auf den Platz einer fertigen nach; ab da läuft es wie beim Doppeldecker
  if (g.nach.length && !g.turn && calm(g)) { const t = g.lock.findIndex((l, t) => l && !g.deck[t] && !(g.disc[t] > 0)); if (t >= 0) { g.nach = g.nach.slice(); g.deck[t] = g.nach.shift(); schildWeg(g, t, ev); ev?.('nach', t, g.deck[t]); } }
  if (g.deck.some(Boolean)) for (let t = 0; t < n; t++) if (ready(g, t) && (!g.lock[t] || !g.turn && calm(g))) { const voll = g.lock[t]; g.tubes[t] = g.deck[t].slice(); g.deck[t] = null; g.lock[t] = false; g.up[t] = RISE; reveal(g, t); ev?.('deck', t, voll); }
  if (g.key) schluessel(g, ev);
  if (two && !g.turn && calm(g)) { // alles steht: eine nach der anderen hinüberschicken, was auf dem angezeigten Ring gebraucht wird
    const i = rover(g); if (i >= 0) g.go[i] = 1;
  }
  // Bahn inzwischen voll: Was noch in Röhre oder Glas wartet, bleibt dort
  for (let k = 0; k < n; k++) if (g.pend[k] && zu(g, k)) { g.pend[k] = 0; reveal(g, k, ev); }
  if (full(g)) g.jout = g.pout = 0;
  // Klappen wechseln und Drehröhren drehen, wenn alle Murmeln des Zuges angekommen sind
  if (g.turn && calm(g)) { if (g.turn & 1 && g.flap.some(Boolean)) { g.flap = g.flap.map(f => f && 3 - f); ev?.('flap', 0, 0); }
    g.turn = 0; for (let t = 0; t < n; t++) if (g.due[t]) { g.due[t] = 0; if (!g.lock[t] && g.tubes[t].length > 1) { g.tubes[t].reverse(); g.up[t] = RISE; ev?.('turn', t, 0); reveal(g, t, ev); } } // Drehröhren drehen sich um
  } else if (wants(g) && calm(g)) g.jin = g.log.filter(x => g.cups.some(m => m > 0 && id(m) === x)).slice(0, g.glass - g.jar.length); // was am längsten kreist, zuerst
  if (g.chains.length) ketten(g, ev);
  if (wendet(g) && !g.turn && calm(g) && (g.ruhe += ds) > RUHE) wenden(g, ev);
}
// Kommt eine Murmel aus Schale i an Röhre t vorbei?
const meets = (g, i, t) => g.tr.rings < 2 || (i < g.cups.length / 2) === !g.tr.tubes[t].ring;
const wants = g => g.glass > g.jar.length && !g.jin.length && !g.jout && g.cups.some(m => m > 0); // Es kreist noch etwas, das ins Glas passt
const still = g => !g.jout && !g.pout && !g.pin.length && !g.jin.length && !g.up.some(u => u > 0) && !g.cups.some((m, i) => m > 0 && (g.go[i] || g.tubes.some((_, t) => meets(g, i, t) && fits(g, t, col(m)))));
const calm = g => !g.pend.some(Boolean) && still(g);
export const settled = g => !g.turn && !wendet(g) && !(g.nach.length && g.lock.some(Boolean)) && !g.disc.some((d, t) => d > 0 && g.lock[t]) && !g.tubes.some((_, t) => ready(g, t)) && !wants(g) && !g.go.some(Boolean) && calm(g) && rover(g) < 0;
export const won = g => !g.hinten && !g.jar.length && !g.deck.some(Boolean) && !g.nach.length && !g.park.length && !g.cups.some(m => m > 0) && g.tubes.every(a => !a.length);
// Das Glas hilft nur weiter, wenn etwas daraus passt oder der Zug eine Klappe öffnet
const jarHelps = g => canJar(g) && (g.flap.includes(2) || g.jar.some(m => g.tubes.some((_, t) => fits(g, t, col(m)))));
const railHelps = g => g.park.length > 0 && canRail(g) && (g.flap.includes(2) || g.park.some(m => g.tubes.some((_, t) => fits(g, t, col(m)))));
const stuck = g => !won(g) && settled(g) && !(g.mag > 0 && g.tubes.some((a, t) => there(g, t) && a.length)) && !jarHelps(g) && !railHelps(g) && !g.tubes.some((_, t) => canTap(g, t));
// Beim Doppelring hilft vielleicht noch die Weiche
const turned = g => { const h = copy(g); h.cross = !h.cross; return h; };
const fest = g => stuck(g) && (g.tr.rings < 2 || stuck(turned(g)));
// Drehteller: Verloren ist erst, wenn in keiner Stellung der Teller mehr etwas geht
export const lost = g => { if (!fest(g)) return false; const T = g.disc.flatMap((d, t) => d > 0 && !g.lock[t] ? [t] : []); for (let k = 1; k < 1 << T.length; k++) { const h = copy(g); T.forEach((t, i) => { if (k >> i & 1) { drehe(h, t); h.up[t] = 0; } }); if (!fest(h)) return false; } return true; };
// Sackgasse: Sind von hier aus nur noch wenige Stellungen erreichbar und keine davon ist gewonnen? Arbeitet in kleinen Schritten (yield), Ergebnis true oder false
export const bild = g => [g.hinten ? 1 : 0, g.dir, +g.cross, g.mag, g.arm, g.sig, g.flap.join(''), g.veil.join() + (g.disc.some(Boolean) ? ':' + g.disc.join() : ''), g.deck.map(a => a ? 1 : 0).join('') + g.nach.length, g.tubes.map((a, t) => g.lock[t] ? 'x' : a.map(m => (m & 63) + (schwer(g, m) ? 64 : 0) + 128 * kette(g, m)).join()).join('|'), g.cups.map((m, i) => m > 0 ? (g.tr.rings > 1 && i >= g.cups.length / 2 ? 100 : 0) + col(m) + (schwer(g, m) ? 64 : 0) : 0).sort().join(), g.jar.map(col).join(), g.park.map(col).join()].join('/');
export function* sackgasse(g0, max = 60) {
  const seen = new Set([bild(g0)]), todo = [g0]; while (todo.length) {
    const g = todo.pop(); for (let t = 0; t < (g.disc.some(Boolean) ? 2 * g.tr.n : g.tr.n) + 4; t++) if (canTap(g, t)) {
      const h = copy(g); tap(h, t); for (let k = 0; !settled(h) && k < 6000; k++) { step(h, DS); if (k % 40 === 39) yield; } if (won(h)) return false;
      const b = bild(h); if (!seen.has(b)) { if (seen.size >= max) return false; seen.add(b); todo.push(h); } yield;
    }
  }
  return true;
}
export function rest(g) { let k = 0; while (!settled(g) && k++ < 6000) step(g, DS); return g; }
