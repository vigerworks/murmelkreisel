// Sucht zufällig Level und behält nur solche, die lösbar, vom Zeitpunkt unabhängig und passend schwer sind.
import { writeFileSync } from 'node:fs';
import { random, solve, robust, luck } from './solver.mjs';
// Farben, Röhren, Schalen, volle Röhren, Gewinnquote beim planlosen Tippen von–bis
const PLAN = [[3, 4, 5, 3, .9, 1], [5, 6, 5, 5, .5, .75], [6, 8, 4, 6, .28, .45], [7, 8, 5, 7, .06, .16], [7, 10, 5, 9, .01, .06]];
const out = PLAN.map(([f, n, c, v, lo, hi], i) => {
  for (;;) {
    const lv = random(f, n, c, v), p = solve(lv, 2000); if (!p || !robust(lv, p)) continue;
    const [w] = luck(lv, 300); if (w < lo || w > hi) continue;
    console.log(`Level ${i + 1}: ${p.length} Züge, planlos gewonnen ${(w * 100).toFixed(0)} %`);
    return { ...lv, sol: p };
  }
});
writeFileSync(new URL('../levels.js', import.meta.url), '// Erzeugt mit tools/gen.mjs. t = Röhren (unten → oben), c = Schalen auf der Bahn, sol = geprüfte Lösung\nexport const LEVELS = [\n' + out.map(l => '  ' + JSON.stringify(l)).join(',\n') + '\n];\n');
