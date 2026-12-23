// Erzeugt 100 Level in 10 Kapiteln. Behalten wird nur, was lösbar, vom Zeitpunkt unabhängig und passend schwer ist.
// Alle: npm run levels, einzelne neu: npm run levels -- 7 12
import { writeFileSync } from 'node:fs';
import { random, solve, robust, luck } from './solver.mjs';
import { LEVELS as OLD } from '../levels.js';

// sh: Bahnformen im Wechsel, x(k, d): Zusatzelemente im k-ten Level des Kapitels, h: Hinweise (Nummer im Kapitel → Text)
const part = (k, n) => Math.round((.4 + k * .09) * n);
const CH = [
  { sh: ['oval'], x: () => ({}), h: { 0: 'Tippe eine Röhre an: Sie kippt, und ihre obersten gleichen Murmeln rollen auf die Bahn.', 1: 'Murmeln suchen zuerst eine Röhre, in der ihre Farbe oben liegt. Nur sonst nehmen sie eine leere.', 3: 'Achte auf die Schalen oben: Ist die Bahn voll und nichts passt, ist Schluss.' } },
  { sh: ['kreis', 'oval'], x: k => k > 3 ? { k3: 1 + (k > 6) } : {}, h: { 0: 'Neue Bahn: der Kreis.', 4: 'Neu: Kurze Röhren haben nur 3 Plätze. Sie werden nie fertig, taugen aber als Zwischenlager.' } },
  { sh: ['oval', 'bohne', 'kreis'], x: k => ({ hid: part(k, 8) }), h: { 0: 'Neu: Verdeckte Murmeln zeigen ihre Farbe erst, wenn sie oben liegen.', 1: 'Neue Bahn: die Bohne.' } },
  { sh: ['bohne', 'oval', 'kreis'], x: k => ({ ice: part(k, 5) }), h: { 0: 'Neu: Eismurmeln stecken fest. Alles Eis taut, sobald eine Röhre fertig ist.' } },
  { sh: ['acht', 'acht', 'oval'], x: k => k % 3 === 2 ? { hid: 6, ice: 3 } : k > 3 ? { hid: 5 } : {}, h: { 0: 'Neue Bahn: die Acht mit Brücke. Folge den Pfeilen.' } },
  { sh: ['oval', 'kreis', 'bohne'], x: k => ({ lock: 1 + (k > 5), k5: k > 3 ? 1 : 0 }), h: { 0: 'Neu: Die Röhre mit farbigem Rand nimmt nur ihre Farbe an.', 4: 'Neu: Lange Röhren fassen 5. Fertig sind sie, wenn nur die vier Murmeln einer Farbe darin liegen.' } },
  { sh: ['kreis', 'bohne', 'acht'], c: 3, x: k => k % 2 ? { k5: 1 } : {}, h: { 0: 'Hier gibt es nur 3 Schalen. Überlege, was du auf die Bahn schickst.' } },
  { sh: ['bohne', 'acht', 'oval', 'kreis'], x: k => ({ hid: 12 + k, k3: k > 4 ? 1 : 0 }), h: { 0: 'Dichter Nebel: Fast alles ist verdeckt. Mit Zurück darfst du nachsehen.' } },
  { sh: ['oval', 'kreis', 'acht'], x: k => ({ ice: 4 + (k >> 1), lock: k % 2 }), h: { 0: 'Tiefes Eis: Such zuerst die Farbe, die du ohne Tauen fertig bekommst.' } },
  { sh: ['oval', 'bohne', 'acht', 'kreis'], x: k => ({ hid: 5 + k, ice: 2 + (k >> 2), lock: k % 2, k3: k % 3 === 1 ? 1 : 0, k5: k % 3 === 1 ? 1 : 0 }), h: { 0: 'Letztes Kapitel: Jetzt kommt alles zusammen.', 9: 'Level 100: das große Finale mit allen zehn Farben.' } }
];
const MAXN = { oval: 12, bohne: 12, kreis: 10, acht: 8 }, MINN = { oval: 4, bohne: 6, kreis: 6, acht: 8 };
// Schwierigkeit 0 bis 1: steigt über die Kapitel, in der Kapitelmitte gibt es eine Verschnaufpause
const WAVE = [0, .05, .1, .15, .19, .09, .16, .22, .27, .36];
function plan(i) {
  const ch = i / 10 | 0, k = i % 10, C = CH[ch], d = Math.min(1, ch * .072 + WAVE[k]), x = C.x(k), s = i === 99 ? 'oval' : C.sh[k % C.sh.length];
  let f = i === 99 ? 10 : Math.min(9, Math.round(3 + d * 7.5)); const need = () => f + Math.max(1, x.lock || 0) + (x.k3 ? 1 : 0);
  if (s === 'acht') f = Math.min(f, 7 - (x.k3 ? 1 : 0) - (x.lock > 1 ? 1 : 0)); if (s === 'kreis') f = Math.min(f, 8);
  let n = Math.max(MINN[s], Math.ceil(need() / 2) * 2); while (n > MAXN[s]) { f--; n = Math.max(MINN[s], Math.ceil(need() / 2) * 2); }
  return { s, n, f, c: C.c ? [C.c] : d < .12 ? [5] : d < .45 ? [5, 4] : [5, 4, 3], e: x.lock ? 0 : 1, ...x, hid: Math.min(x.hid || 0, f * 3 - 2), goal: (1 - d) ** 3, w: ch, h: C.h[k] || '' };
}
const HEAD = `// Erzeugt mit tools/gen.mjs. s Form, t Röhren (unten → oben; +16 verdeckt, +32 Eis), k Plätze, c Schalen, o Farbschloss, w Welt, h Hinweis,
// sol geprüfte Lösung (Röhrennummern), q Gewinnquote bei planlosem Tippen
export const LEVELS = [\n`;
const only = process.argv.slice(2).map(Number), out = [];
for (let i = 0; i < 100; i++) {
  if (only.length && !only.includes(i + 1) && OLD[i]) { out.push(OLD[i]); continue; }
  const p = plan(i), t0 = Date.now(); let t1 = t0, best = null, gap = 9;
  while (!best || Date.now() - t0 < (only.length ? 40000 : 4500)) {
    // Findet sich nichts, wird eine Farbe weniger verwendet
    if (!best && Date.now() - t1 > 8000) { t1 = Date.now(); p.f--; p.hid = Math.min(p.hid, p.f * 3 - 2); }
    const lv = random({ ...p, c: p.c[Math.random() * p.c.length | 0] }), sol = solve(lv, 1500); if (!sol || !robust(lv, sol, 60)) continue;
    const q = luck(lv, 80), g = Math.abs(q - p.goal); if (g < gap) { gap = g; best = { ...lv, w: p.w, ...(p.h && { h: p.h }), sol, q: +q.toFixed(2) }; } if (g < .04 + p.goal * .08) break;
  }
  out.push(best); console.log(`${i + 1}: ${p.s} ${p.n} Röhren, ${p.f} Farben, ${best.c} Schalen, ${best.sol.length} Züge, planlos ${(best.q * 100).toFixed(0)} % (Ziel ${(p.goal * 100).toFixed(0)})`);
}
writeFileSync(new URL('../levels.js', import.meta.url), HEAD + out.map(l => '  ' + JSON.stringify(l)).join(',\n') + '\n];\n');
