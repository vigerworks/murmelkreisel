// Sucht die Probelevel für den Doppelring (Vorstufe zu Paket C)
import { writeFileSync } from 'node:fs';
import { random, solve, robust, luck } from './solver.mjs';
const P = [
  { n: 8, f: 4, c: 3, e: 4, w: 0, goal: .5, h: 'Doppelring: Jeder Ring hat eigene Röhren. „Weiche“ schickt alle kreisenden Murmeln auf den anderen Ring.' },
  { n: 8, f: 7, c: 3, e: 1, w: 3, goal: .1, h: 'Nur eine freie Röhre für beide Ringe. Auf jeden Ring passen drei Murmeln.' },
  { n: 10, f: 9, c: 3, e: 1, hid: 7, w: 14, goal: 0, h: 'Zehn Röhren, neun Farben und verdeckte Murmeln.' }];
const out = P.map((p, i) => {
  let best = null, gap = 9; const t0 = Date.now();
  while (!best || Date.now() - t0 < 45000) {
    const lv = random({ s: 'doppel', ...p }); let ok = null; for (let v = 0; v < 4 && !ok; v++) { const s = solve(lv, 1500, v); if (!s) break; if (robust(lv, s, 40)) ok = s; }
    if (!ok) continue; const q = luck(lv, 80), g = Math.abs(q - p.goal) + ok.length * .004; if (g < gap && robust(lv, ok, 250)) { gap = g; best = { ...lv, w: p.w, h: p.h, sol: ok, q: +q.toFixed(2) }; }
  }
  console.log(`Probe ${i + 1}: ${best.sol.length} Züge, davon ${best.sol.filter(t => t === p.n).length}-mal Weiche, planlos ${best.q}`); return best;
});
writeFileSync(new URL('../probe.js', import.meta.url), '// Erzeugt mit tools/probe.mjs: Probelevel, zählen nicht zum Fortschritt\nexport const PROBE = [\n' + out.map(l => '  ' + JSON.stringify(l)).join(',\n') + '\n];\n');
