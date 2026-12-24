// Sucht die Probelevel für den Doppelring (Vorstufe zu Paket C)
import { writeFileSync } from 'node:fs';
import { random, solve, robust, luck, weit } from './solver.mjs';
// offen: so viele Farben dürfen höchstens fertig werden, ohne die Weiche je umzustellen
const P = [
  { n: 8, f: 5, c: 3, e: 2, w: 0, goal: .85, offen: 3, h: 'Die Weiche zeigt, auf welchen Ring alles Gekippte fährt. Jede Farbe wird nur auf dem Ring fertig, in dem ihre Scheibe liegt.' },
  { n: 8, f: 6, c: 3, e: 1, w: 3, goal: .2, offen: 1, h: 'Sechs Farben, wenig Platz: Stell die Weiche vor jedem Kippen bewusst.' },
  { n: 10, f: 8, c: 3, e: 2, hid: 7, w: 14, goal: 0, offen: 1, h: 'Zehn Röhren, acht Farben und verdeckte Murmeln.' }];
// Einzelne neu suchen: node tools/probe.mjs 1 3
const nur = process.argv.slice(2).map(Number), alt = nur.length ? (await import('../probe.js')).PROBE : [];
const out = P.map((p, i) => {
  if (nur.length && !nur.includes(i + 1)) return alt[i];
  let best = null, gap = 9; const t0 = Date.now();
  while (Date.now() - t0 < 70000) {
    const lv = random({ s: 'doppel', heim: 1, ...p }); if (weit(lv, true, 60) > p.offen) continue; // schnelle Vorauswahl
    let ok = null; for (let v = 0; v < 4 && !ok; v++) { const s = solve(lv, 1500, v); if (!s) break; if (robust(lv, s, 40)) ok = s; }
    if (!ok) continue; const auf = weit(lv, true, 1500), zu = weit(lv, false, 1500); if (Math.max(auf, zu) > p.offen) continue;
    const q = luck(lv, 80), g = Math.abs(q - p.goal) + ok.length * .004 + Math.max(auf, zu) * .1; if (g < gap && robust(lv, ok, 250)) { gap = g; best = { ...lv, w: p.w, h: p.h, sol: ok, q: +q.toFixed(2), auf, zu }; }
  }
  if (!best) throw Error('Probe ' + (i + 1) + ': nichts gefunden');
  console.log(`Probe ${i + 1}: ${best.sol.length} Schritte, davon ${best.sol.filter(t => t === p.n).length}-mal Weiche, planlos ${best.q}, fertige Farben ohne Umstellen: zweiter Ring ${best.auf}, erster Ring ${best.zu} von ${p.f}`); return best;
});
writeFileSync(new URL('../probe.js', import.meta.url), '// Erzeugt mit tools/probe.mjs: Probelevel, zählen nicht zum Fortschritt\nexport const PROBE = [\n' + out.map(l => '  ' + JSON.stringify(l)).join(',\n') + '\n];\n');
