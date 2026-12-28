// Prüft alle Level: Murmelzahl je Farbe, Lösung zu 200 zufälligen Zeitpunkten, keine verlorene Murmel bei wildem Tippen
import { LEVELS as BASE } from '../levels.js';
import { PROBE } from '../probe.js';
const LEVELS = [...BASE, ...PROBE];
import { make, step, tap, DS } from '../core.js';
import { robust } from './solver.mjs';
let ok = true; const err = s => { ok = false; console.error('FEHLER', s); };
LEVELS.forEach((lv, i) => {
  const c = {}; [...lv.t, ...(lv.e || []).filter(Boolean), ...(lv.nach || [])].flat().forEach(x => c[x & 15] = (c[x & 15] || 0) + 1); if (Object.values(c).some(x => x !== 4)) err(`Level ${i + 1}: Farbe nicht genau viermal`);
  if (!robust(lv, lv.sol, 200)) err(`Level ${i + 1}: Lösung`);
  for (let r = 0; r < 100; r++) {
    const g = make(lv, Math.random() * 9), N = [...lv.t, ...(lv.e || []).filter(Boolean), ...(lv.nach || [])].flat().length;
    for (let k = 0; k < 3000; k++) {
      if (Math.random() < .05) tap(g, Math.random() * (lv.t.length + 4) | 0);
      step(g, Math.random() * DS);
      if (g.nach.flat().length + g.deck.reduce((s, a) => s + (a?.length || 0), 0) + g.jar.length + g.park.length + g.tubes.flat().length + g.cups.filter(m => m > 0).length + g.done * 4 !== N) { err(`Level ${i + 1}: Murmel verloren`); break; }
    }
  }
});
console.log(ok ? `${LEVELS.length} Level in Ordnung` : 'Es gibt Fehler'); process.exit(ok ? 0 : 1);
