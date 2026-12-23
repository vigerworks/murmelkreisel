// Sucht zufällig Level und behält nur solche, die lösbar, vom Zeitpunkt unabhängig und passend schwer sind.
// Alle: npm run levels, einzelne: npm run levels -- 7 12
import { writeFileSync } from 'node:fs';
import { random, solve, robust, luck } from './solver.mjs';
import { LEVELS as OLD } from '../levels.js';
// lo-hi: gewünschte Gewinnquote bei planlosem Tippen, w: Welt, h: Hinweis beim Start
const PLAN = [
  { s: 'oval', n: 4, f: 3, c: 5, e: 1, lo: .9, hi: 1, w: 0, h: 'Tippe eine Röhre an: Sie kippt, und ihre obersten gleichen Murmeln rollen auf die Bahn.' },
  { s: 'oval', n: 6, f: 5, c: 5, e: 1, lo: .45, hi: .8, w: 0, h: 'Murmeln fallen in die erste passende oder leere Röhre in Pfeilrichtung.' },
  { s: 'kreis', n: 6, f: 5, c: 5, e: 1, lo: .3, hi: .6, w: 1, h: 'Der Kreis: weniger Weg, gleiche Regeln.' },
  { s: 'oval', n: 8, f: 6, c: 4, e: 1, k3: 2, lo: .2, hi: .5, w: 1, h: 'Neu: Kurze Röhren haben nur 3 Plätze. Sie werden nie fertig, taugen aber als Zwischenlager.' },
  { s: 'bohne', n: 8, f: 7, c: 5, e: 1, k5: 2, lo: .12, hi: .35, w: 1, h: 'Neu: Lange Röhren fassen 5. Fertig sind sie, wenn nur die vier Murmeln einer Farbe darin liegen.' },
  { s: 'oval', n: 6, f: 5, c: 5, e: 1, hid: 5, lo: .3, hi: .7, w: 2, h: 'Neu: Verdeckte Murmeln zeigen ihre Farbe erst, wenn sie oben liegen.' },
  { s: 'kreis', n: 8, f: 7, c: 5, e: 1, hid: 8, lo: .06, hi: .25, w: 2, h: 'Verdeckte Murmeln im Kreis. Mit Zurück darfst du nachsehen.' },
  { s: 'oval', n: 6, f: 5, c: 5, e: 1, ice: 4, lo: .15, hi: .6, w: 3, h: 'Neu: Eismurmeln stecken fest. Alles Eis taut, sobald eine Röhre fertig ist.' },
  { s: 'acht', n: 8, f: 7, c: 6, e: 1, ice: 3, lo: .1, hi: .35, w: 3, h: 'Die Acht mit Brücke: Folge den Pfeilen, die Reihenfolge der Röhren ist hier anders.' },
  { s: 'bohne', n: 8, f: 6, c: 4, e: 1, lock: 1, lo: .15, hi: .5, w: 4, h: 'Neu: Die Röhre mit farbigem Rand nimmt nur ihre Farbe an.' },
  { s: 'kreis', n: 10, f: 8, c: 5, e: 0, lock: 2, lo: .03, hi: .2, w: 4, h: 'Zwei Farbschlösser und nichts frei: Räum zuerst die passenden Farben frei.' },
  { s: 'oval', n: 8, f: 6, c: 4, e: 1, d: 1, save: 1, lo: .1, hi: .5, w: 2, h: 'Neu: Mit „Wenden“ läuft die Bahn andersherum. Das kostet keinen Zug und kann dir welche sparen.' },
  { s: 'acht', n: 8, f: 6, c: 4, e: 1, d: 1, save: 1, hid: 6, lo: .02, hi: .3, w: 4, h: 'Wenden auf der Acht, dazu verdeckte Murmeln.' },
  { s: 'bohne', n: 10, f: 8, c: 5, e: 1, k3: 1, k5: 1, ice: 4, hid: 5, lo: .01, hi: .12, w: 3, h: 'Alles gemischt: Eis, verdeckte Murmeln, kurze und lange Röhren.' },
  { s: 'oval', n: 12, f: 10, c: 6, e: 1, lock: 1, hid: 6, ice: 3, d: 1, save: 1, lo: 0, hi: .08, w: 0, h: 'Das große Finale: alle zehn Farben.' }
];
const HEAD = `// Erzeugt mit tools/gen.mjs. s Form, t Röhren (unten → oben; +16 verdeckt, +32 Eis), k Plätze, c Schalen, o Farbschloss, d Hebel, w Welt, h Hinweis,
// sol geprüfte Lösung (Röhrennummer; Zahl der Röhren = Wenden), q Gewinnquote bei planlosem Tippen
export const LEVELS = [\n`;
const write = out => writeFileSync(new URL('../levels.js', import.meta.url), HEAD + out.map(l => '  ' + JSON.stringify(l)).join(',\n') + '\n];\n');
const only = process.argv.slice(2).map(Number), out = PLAN.map((p, i) => {
  if (only.length && !only.includes(i + 1) && OLD[i]) return OLD[i];
  let best = null, gap = 9; const t0 = Date.now();
  for (let k = 0; ; k++) {
    if (best && Date.now() - t0 > 15000) break; if (Date.now() - t0 > 90000) { console.log("Level", i + 1, "nichts gefunden"); return null; };
    const lv = random(p); const sol = solve(lv, 1500); if (!sol || !robust(lv, sol)) continue;
    if (p.d) { const q = { ...lv }; delete q.d; const s2 = solve(q, 1500); if (!sol.includes(p.n) || (s2 && s2.length < sol.filter(t => t < p.n).length + p.save)) continue; } // der Hebel muss Züge sparen
    const w = luck(lv, 120), d = Math.max(p.lo - w, w - p.hi, 0); if (d < gap) { gap = d; best = { ...lv, w: p.w, h: p.h, sol, q: +w.toFixed(2) }; } if (!d) break;
  }
  console.log(`Level ${i + 1}: ${p.s}, ${p.f} Farben, ${best.sol.length} Züge, planlos gewonnen ${(best.q * 100).toFixed(0)} %${gap ? ' (außerhalb des Ziels)' : ''}, ${((Date.now() - t0) / 1000).toFixed(1)} s`); return best;
});
write(out);
