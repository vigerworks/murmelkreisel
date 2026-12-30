// Prüft alle Level: Murmelzahl je Farbe, Lösung zu 200 zufälligen Zeitpunkten, keine verlorene Murmel bei wildem Tippen
import { LEVELS as BASE } from '../levels.js';
import { PROBE } from '../probe.js';
const LEVELS = [...BASE, ...PROBE];
import { alle, make, step, tap, canTap, copy, rest, run, won, lost, DS } from '../core.js';
import { robust } from './solver.mjs';
let ok = true; const err = s => { ok = false; console.error('FEHLER', s); };
const bild = g => [!!g.hinten, g.tubes.map((a, t) => g.lock[t] ? 'x' : a.map(m => m & 63).join()).join('|'), g.cups.filter(m => m > 0).map(m => m & 15).sort().join(), g.flap.join(''), g.jar.length, g.nach.length].join('/');
LEVELS.forEach((lv, i) => {
  const c = {}; alle(lv).forEach(x => c[x & 15] = (c[x & 15] || 0) + 1); if (Object.values(c).some(x => x !== 4)) err(`Level ${i + 1}: Farbe nicht genau viermal`);
  if (!robust(lv, lv.sol, 200)) err(`Level ${i + 1}: Lösung`);
  for (let r = 0; r < 100; r++) {
    const g = make(lv, Math.random() * 9), N = alle(lv).length;
    for (let k = 0; k < 3000; k++) {
      if (Math.random() < .05) tap(g, Math.random() * (g.disc.some(Boolean) ? 2 * g.tr.n + 4 : g.tr.n + 4) | 0);
      step(g, Math.random() * DS);
      if ((g.hinten ? alle(g.hinten).length : 0) + g.nach.flat().length + g.deck.reduce((s, a) => s + (a?.length || 0), 0) + g.jar.length + g.park.length + g.tubes.flat().length + g.cups.filter(m => m > 0).length + g.done * 4 !== N) { err(`Level ${i + 1}: Murmel verloren`); break; }
    }
  }
  // Kein Zug darf wirkungslos bleiben, wenn eine freie Röhre die gekippte Farbe aufnehmen würde (so war es bei Stahlkugeln in Level 640).
  // Ausgenommen: Die Röhre ist einfarbig, oder darunter liegt dieselbe Farbe fest (Eis, Kette) und zieht sie nach der Regel „passende Röhre zuerst“ wieder an
  if (lv.s !== 'doppel') for (let r = 0; r < 4; r++) {
    const g = make(lv); for (let k = 0; k < 60 && !won(g) && !lost(g); k++) {
      const o = []; for (let t = 0; t < g.tr.n; t++) if (canTap(g, t)) o.push(t); if (!o.length) break; const t = o[Math.random() * o.length | 0], c = g.tubes[t].at(-1) & 15, vor = bild(g), unter = g.tubes[t].at(-1 - run(g.tubes[t], g)), frei = unter && (unter & 15) !== c && g.tubes.some((a, u) => u !== t && !a.length && !g.lock[u] && !g.veil[u] && g.disc[u] >= 0 && g.up[u] <= 0 && g.flap[u] !== 2 && !g.oneway[u] && g.cap[u] >= 4 && (!g.only[u] || g.only[u] === c));
      tap(g, t); rest(g); if (frei && bild(g) === vor) { err(`Level ${i + 1}: Zug ohne Wirkung trotz freier Röhre`); r = 9; break; }
    }
  }
});
console.log(ok ? `${LEVELS.length} Level in Ordnung` : 'Es gibt Fehler'); process.exit(ok ? 0 : 1);
