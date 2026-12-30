// Tipps: sucht von einer Stellung aus einen Weg zum Ziel. Arbeitet in kleinen Schritten (yield), damit das Spiel dabei flüssig bleibt
import { lohnt, DS, make, copy, tap, canTap, step, settled, won, lost, bild, atHome } from './core.js';

const wert = g => g.done * 5 + (g.hinten ? -40 : 0) - (g.key ? 4 : 0) - g.chains.length * 1.5 - g.jar.length * .8 - g.park.length * .6 - g.cups.filter(Boolean).length - g.tubes.reduce((s, a, t) => s + a.filter((m, i) => i && (m & 15) !== (a[i - 1] & 15)).length + (g.home.length ? .5 * a.filter(m => !atHome(g, t, m & 15)).length : 0), 0);
function* ruhen(g) { for (let k = 0; !settled(g) && k < 6000; k++) { step(g, DS); if (k % 40 === 39) yield; } return g; }
// Alle sinnvollen Züge einer ruhenden Stellung; Weiche, Gleis und Magnet stehen immer zusammen mit dem Zug, für den man sie braucht
function zuege(g) {
  const n = g.tr.n, o = [], da = new Set(); for (let t = 0; t < n; t++) if (canTap(g, t)) o.push([t]); if (canTap(g, n + 1)) o.push([n + 1]);
  if (g.tr.rings > 1) for (let t = 0; t < n; t++) o.push([n, t]);
  for (let d = 0; d < n; d++) if (g.disc[d] > 0 && canTap(g, n + 4 + d)) { o.push([n + 4 + d]); for (let t = 0; t < n; t++) if (g.disc[t] >= 0 && lohnt(g, d, t)) o.push([n + 4 + d, t]); }
  if (g.rail && canTap(g, n + 2)) { if (g.park.length) o.push([n + 2]); else if (!g.sig) for (let t = 0; t < n; t++) if (canTap(g, t)) o.push([n + 2, t]); }
  if (g.mag) for (let t = 0; t < n; t++) { const c = g.tubes[t].at(-1) & 15; if (g.tubes[t].length && !g.veil[t] && !da.has(c)) { da.add(c); o.push([n + 3, t]); } }
  return o;
}
function* spiele(g, zug) { const h = copy(g); for (const t of zug) { if (!tap(h, t)) return null; yield* ruhen(h); } return h; }
// Geht der Zug immer gleich aus, egal wann man tippt?
function* sicher(g, zug, ziel) { for (let i = 1; i < 5; i++) { const h = copy(g); for (let k = i * 23; k > 0; k--) step(h, DS); yield; const e = yield* spiele(h, zug); if (!e || bild(e) !== ziel) return false; } return true; }
// Tiefensuche, die besten Züge zuerst. Ergebnis: Liste von Zügen, oder null
export function* loesen(g0, max = 300) {
  const seen = new Set(); let n = 0;
  function* geh(g, tiefe) {
    if (won(g)) return []; if (tiefe > 90 || lost(g)) return null; const b = bild(g); if (seen.has(b) || ++n > max) return null; seen.add(b); const w = [];
    for (const z of zuege(g)) { const h = yield* spiele(g, z); if (h && bild(h) !== b) w.push([z, h, wert(h) - (z.length > 1 ? .4 : 0) - (z[0] === g.tr.n + 3 ? 3 : 0) + (!tiefe && (yield* sicher(g, z, bild(h))) ? 100 : 0)]); yield; }
    w.sort((a, b) => b[2] - a[2]); for (const [z, h] of w) { const r = yield* geh(h, tiefe + 1); if (r) return [z, ...r]; if (n > max) return null; } return null;
  }
  return yield* geh(g0, 0);
}
/* Tipp zur Stellung g. merk: bekannte gute Stellungen (Bild → nächstes Tippen und wie viele danach noch folgen), wird ergänzt. hist: frühere Stellungen für den Fall einer Sackgasse.
   Ergebnis: { zug } nächstes Tippen, { zurueck } so viele Züge zurück bis zu einer lösbaren Stellung, oder {} */
export function* tipp(g0, hist, lv, merk) {
  const rein = g => { const c = copy(g); c.arm = 0; return c; }, g = rein(g0), ziel = bild(g);
  const setze = (b, z, rest) => { if (!(merk.get(b)?.[1] <= rest)) merk.set(b, [z, rest]); }; // der kürzere Rest gewinnt, so führen Tipps nie im Kreis
  function* merken(h, zuege) { const a = zuege.flat(), neu = []; for (const z of a) { neu.push([bild(h), z]); if (!tap(h, z)) return; yield* ruhen(h); } if (won(h)) neu.forEach(([b, z], i) => setze(b, z, a.length - i)); }
  if (!merk.size) { // die geprüfte Lösung, wenn sie in diesen Farben und mit dieser Bahn bis zum Ende trägt
    const h = make(lv), neu = []; let ok = true; for (const t of lv.sol || []) { neu.push([bild(h), t]); if (!tap(h, t)) { ok = false; break; } yield* ruhen(h); } if (ok && won(h)) neu.forEach(([b, t], i) => setze(b, t, neu.length - i));
  }
  // Ist der Magnet schon scharf, zählt gleich die Röhre; braucht es ihn gerade nicht, erst wieder ausschalten
  const M = g.tr.n + 3, scharf = (z, danach) => ({ zug: !g0.arm ? z : z === M ? danach : M });
  if (merk.has(ziel)) { const z = merk.get(ziel)[0], h = copy(g); if (z === M) tap(h, z); return scharf(z, merk.get(bild(h))?.[0]); }
  const weg = yield* loesen(g); if (weg) { yield* merken(copy(g), weg); return scharf(weg[0][0], weg[0][1]); }
  for (let k = 1; k <= hist.length; k++) { const h = rein(hist[hist.length - k]); if (merk.has(bild(h))) return { zurueck: k }; const w = yield* loesen(h, 120); if (w) { yield* merken(h, w); return { zurueck: k }; } }
  return {};
}
