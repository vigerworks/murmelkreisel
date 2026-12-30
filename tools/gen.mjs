// Erzeugt die Level, 10 je Kapitel. Behalten wird nur, was lösbar, vom Zeitpunkt unabhängig und passend schwer ist.
// Fehlende ergänzen: npm run levels, einzelne neu: npm run levels -- 7 12. Vorhandene Level bleiben sonst unverändert.
import { writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { random, wendebrett, solve, robust, luck, traps, quote, mensch, seiten } from './solver.mjs';
import { alle, gesperrt as sperrt, schwer, make, copy, canTap, tap, step, settled, won, DS } from '../core.js';
import { LEVELS as OLD } from '../levels.js';

// sh: Bahnformen im Wechsel, x(k, d): Zusatzelemente im k-ten Level des Kapitels, h: Hinweise (Nummer im Kapitel → Text)
const part = (k, n) => Math.round((.4 + k * .09) * n);
const CH = [
  { sh: ['oval'], x: () => ({}), h: { 0: 'Tippe eine Röhre an: Sie kippt, und ihre obersten gleichen Murmeln rollen auf die Bahn.', 1: 'Murmeln suchen zuerst eine Röhre, in der ihre Farbe oben liegt. Nur sonst nehmen sie eine leere.', 3: 'Achte auf die Schalen oben: Ist die Bahn voll und nichts passt, ist Schluss.' } },
  { sh: ['kreis', 'oval'], x: k => k > 3 ? { k3: 1 + (k > 6) } : {}, h: { 0: 'Neue Bahn: der Kreis.', 2: 'Neu: Keine freie Röhre! Dafür hat die Bahn mehr Plätze. Nutze sie als Ablage.', 4: 'Neu: Kurze Röhren haben nur 3 Plätze und werden nie fertig. Leer werden sie nur genommen, wenn sonst nichts frei ist.' } },
  { sh: ['oval', 'bohne', 'kreis'], x: k => ({ hid: part(k, 8) }), h: { 0: 'Neu: Verdeckte Murmeln zeigen ihre Farbe erst, wenn sie oben liegen.', 1: 'Neue Bahn: die Bohne.' } },
  { sh: ['bohne', 'oval', 'kreis'], x: k => ({ ice: part(k, 5) }), h: { 0: 'Neu: Eismurmeln stecken fest. Alles Eis taut, sobald eine Röhre fertig ist.' } },
  { sh: ['acht', 'acht', 'oval'], x: k => k % 3 === 2 ? { hid: 6, ice: 3 } : k > 3 ? { hid: 5 } : {}, h: { 0: 'Neue Bahn: die Acht mit Brücke. Folge den Pfeilen.' } },
  { sh: ['oval', 'kreis', 'bohne'], x: k => ({ lock: 1 + (k > 5), k5: k > 4 ? 1 : 0 }), h: { 0: 'Neu: Die Röhre mit farbigem Rand nimmt nur ihre Farbe an.', 5: 'Neu: Lange Röhren fassen 5. Fertig sind sie, wenn nur die vier Murmeln einer Farbe darin liegen.' } },
  { sh: ['kreis', 'bohne', 'acht'], c: 3, x: k => k % 2 ? { k5: 1 } : {}, h: { 0: 'Hier gibt es meist nur 3 Plätze auf der Bahn. Überlege, was du losschickst.' } },
  { sh: ['bohne', 'acht', 'oval', 'kreis'], x: k => ({ hid: 12 + k, k3: k > 4 ? 1 : 0 }), h: { 0: 'Dichter Nebel: Fast alles ist verdeckt. Mit Zurück darfst du nachsehen.' } },
  { sh: ['oval', 'kreis', 'acht'], x: k => ({ ice: 4 + (k >> 1), lock: k % 2 }), h: { 0: 'Tiefes Eis: Such zuerst die Farbe, die du ohne Tauen fertig bekommst.' } },
  { sh: ['oval', 'bohne', 'acht', 'kreis'], x: k => ({ hid: 5 + k, ice: 2 + (k >> 2), lock: k % 2, k3: k % 3 === 1 ? 1 : 0, k5: k % 3 === 1 ? 1 : 0 }), h: { 0: 'Letztes Kapitel: Jetzt kommt alles zusammen.', 9: 'Level 100: das große Finale mit allen zehn Farben.' } }
];
const MAXN = { oval: 12, bohne: 12, kreis: 10, acht: 8 }, MINN = { oval: 4, bohne: 6, kreis: 6, acht: 8 };
// Schwierigkeit 0 bis 1: steigt über die Kapitel, in der Kapitelmitte gibt es eine Verschnaufpause
const WAVE = [0, .05, .1, .15, .19, .09, .16, .22, .27, .36];
// Drei Spielarten: normal (3-5 Plätze, freie Röhre), voll (6-9 Plätze, keine freie Röhre), groß (viele Farben, 6-7 Plätze, freie Röhre)
function plan(i) {
  const ch = i / 10 | 0, k = i % 10, C = CH[ch], d = Math.min(1, ch * .072 + WAVE[k]), x = C.x(k), s = i === 99 ? 'oval' : C.sh[k % C.sh.length];
  const base = { s, goal: (1 - d) ** 3, w: ch, h: C.h[k] || '' };
  if (ch && (k === 2 || k === 6 || k === 8)) {
    const lang = k === 6 && ch < 7, n = Math.min(MAXN[s], Math.max(MINN[s], lang ? 8 : d < .4 ? 6 : d < .8 ? 8 : 10)); // lang: volle 9 Plätze
    return { ...base, art: 'voll', n, f: n, c: lang ? [9] : n < 8 ? [6, 7, 8, 9] : [7, 8, 9], e: 0, hid: Math.min(x.hid || 0, n * 3 - 2), ice: Math.min(x.ice || 0, 2) };
  }
  const big = ch > 1 && (k === 4 || k === 9);
  if (big && i < 99) { // genau eine freie Röhre, sonst wird es zu leicht
    const n = s === 'acht' || d < .5 ? 8 : 10; return { ...base, art: 'groß', n, f: n - 1, c: n < 10 ? [6] : [6, 7], e: 1, hid: Math.min(x.hid || 0, n * 3 - 5), ice: x.ice || 0 };
  }
  let f = i === 99 ? 10 : Math.min(9, Math.round(3 + d * 7.5)); const need = () => f + Math.max(1, x.lock || 0) + (x.k3 ? 1 : 0);
  if (s === 'acht') f = Math.min(f, 7 - (x.k3 ? 1 : 0) - (x.lock > 1 ? 1 : 0)); if (s === 'kreis') f = Math.min(f, 8);
  let n = Math.max(MINN[s], Math.ceil(need() / 2) * 2); while (n > MAXN[s]) { f--; n = Math.max(MINN[s], Math.ceil(need() / 2) * 2); }
  return { ...base, art: big ? 'groß' : 'normal', n, f, c: big ? [6, 7] : C.c ? [C.c] : d < .12 ? [5] : d < .45 ? [5, 4] : [5, 4, 3], e: x.lock ? 0 : 1, ...x, hid: Math.min(x.hid || 0, f * 3 - 2) };
}
// Ab Level 101: feste Tabelle, je Zeile ein Kapitel. Form und Röhrenzahl, dann Elemente:
// V/v gefüllte/leere verborgene Röhre, E Einbahn, S Steine, Z Zwillinge, h verdeckt, i Eis, l Farbschloss, k kurze, g lange Röhre, e zusätzliche leere, T keine freie Röhre,
// dahinter wahlweise die freien Plätze auf der Bahn;
// K wartende Röhren im Glastunnel, X Kettenmurmeln (je ein Paar), H Stahlkugel, Y/YY Schlüsselmurmel mit abgeschlossenem Bereich aus 2/3 Röhren, B Doppeldecker, N Magnet (NN zwei Ladungen), M Paar aus einfarbiger und gestreifter Sorte, A Abstellgleis, R Durchlaufröhre, J/JJ Sammelglas mit 2/3 Plätzen, U Drehröhre, W gesperrte Schale (wachsende Bahn), Q feste Reihenfolge, F Klappenröhre, C/D Kette aus zwei/drei verborgenen Röhren
const FORM = { t: 'dreieck', o: 'oval', k: 'kreis', b: 'bohne', a: 'acht', d: 'doppel', h: 'herz', q: 'quadrat', r: 'rechteck', c: 'klee' };
const TAB = [
  ['o6 v', 'o6 V', 'k8 vh', 'o8 Vi', 'b8 vk', 'o8 Tvh', 'a8 Vh', 'k8 Vil', 'b10 Vvh', 'o10 VVih'],
  ['o6 E', 'k6 E', 'o8 Eh', 'b8 EV', 'o8 El', 'k8 EEi', 'a8 Evh', 'o10 EEgh', 'b10 EVk', 'o10 EEVih'],
  ['o6 S', 'k8 S', 'b8 Sv', 'o8 Si', 'a8 Sh', 'o8 TS', 'k8 SEh', 'o10 SVl', 'b10 TSh', 'o10 SEVh'],
  ['o6 Z', 'o8 Z', 'k8 Zh', 'b8 ZS', 'o8 Zk', 'o10 ZZi', 'k10 ZEh', 'o10 ZVg', 'b10 TZh', 'o12 ZSVh'],
  ['o8 VE', 'k8 SZ', 'a8 SVi', 'b10 EZh', 'o10 TSV', 'k10 VZl', 'o10 EShg', 'b10 ZVik', 'a8 SVhi', 'o12 VESZh'],
  ['o6 Q', 'k6 Q', 'o8 Qh', 'b8 QS', 'o8 Qih', 'a8 QVh', 'o8 TQh', 'k10 QSgh', 'b10 QVkh', 'o10 TQSVh'],
  ['o6 F', 'o8 F', 'k8 Fh', 'b8 FQ', 'o8 Flh', 'o10 FFZh', 'a8 FSh', 'o10 FEh', 'k10 FVih', 'b10 FFQSh'],
  ['o8 Ce', 'k8 Ce', 'o8 Ch', 'b10 CE', 'o10 CSh', 'o10 CQkh', 'k10 Cih', 'b10 CZgh', 'o10 TCh', 'o10 DESh 345'],
  ['o8 QE', 'k8 FS', 'a8 Cih', 'o10 ZQh', 'b10 FVgh', 'o10 TSQh', 'k10 ElFh', 'b10 ZCh', 'a8 SFQh', 'o12 QFVSh'],
  ['o8 FZ', 'b8 QVh', 'o10 ESih', 'k10 CFh', 'b10 QZkh', 'o10 TVSh', 'o10 EEQgh', 'o10 CQh 45', 'o12 FFZih', 'o12 DQFEShe 5'],
  ['d8 ee', 'd8 e', 'd8 eh', 'd8 ei', 'd10 eh', 'd8 elh', 'd10 eEh', 'd10 ekh', 'd8 h 3', 'd10 eVh'],
  ['o8 Fl', 'd8 eS', 'o10 QZh', 'd10 eih', 'b10 CEh', 'd10 eSh', 'k10 FSlh', 'd10 eVih', 'o10 TSVh', 'd10 eEih'],
  ['d8 eF', 'a8 CSh', 'd10 elh', 'o10 EEQh', 'd10 eFh', 'b10 ZVgh', 'd10 elih', 'k10 SEQh', 'd10 eCh', 'o12 CFSeh'],
  ['d8 eZ', 'k8 Qih', 'd10 ekih', 'o10 FZlh', 'd10 eZh', 'b10 TSh', 'd10 eFih', 'a8 VSQh', 'd10 eSVh', 'd10 eEFh'],
  ['d8 eV', 'b8 FQh', 'd10 eSih', 'o10 CElh', 'd10 eZlh', 'k10 FVih', 'd10 eCgh', 'o12 ZSQeh', 'd10 eEVh', 'd10 eFSVh'],
  ['o6 U', 'k8 U', 'o8 Uh', 'b10 UUkh', 'o10 UZh', 'k10 UVih', 'd10 eUh', 'o10 UUSgh', 'b10 UQh', 'o12 UUFSh'],
  ['d8 eU', 'a8 USh', 'o10 UUTh', 'k10 UElh', 'b10 UCh', 'd10 eUZh', 'o10 UFih', 'a8 UVQh', 'd10 eUUSh', 'o12 UUEQVhe'],
  ['o6 WW', 'k8 WW', 'o8 WWh', 'b8 WWU', 'o10 WWih', 'o10 WWSh', 'd8 eWWh', 'k10 WWElh', 'b10 WWUZh', 'o10 WWWVvh'],
  ['o8 WWF', 'a8 WWh', 'd10 eUh', 'b10 WWQh', 'o10 UWWkh', 'k10 CWWh', 'o10 TWWh', 'd10 eWWih', 'b10 UFSh', 'o12 WWUZQh'],
  ['o8 WWVi', 'k10 UUEh', 'd10 eFlh', 'o10 WWZSh', 'b10 TUUh', 'd10 eWWUh', 'o10 CWWgh', 'a8 UQih', 'd10 eVEUh', 'o12 WWWUFCSeh 34'],
  ['o6 R', 'k8 RR', 'o8 Rh', 'b10 RRkh', 'o10 RZh', 'k10 RVih', 'd10 eRh', 'o10 RRSh', 'b10 RQh', 'o12 RRUSh'],
  ['d8 eR', 'a8 RSh', 'o10 RRTh', 'k10 RElh', 'b10 RCh', 'd10 eRUh', 'o10 RFih', 'a8 RVQh', 'd10 eWWRh', 'o12 RRUWWQh'],
  ['o6 J', 'k8 J', 'o8 Jh', 'b8 JR', 'o10 Jih', 'o10 JJSh', 'd10 eRZh', 'k10 JElh', 'b10 JJTh', 'o12 JJRVvh'],
  ['o8 JJF', 'a8 Jh', 'd10 eRih', 'b10 JQh', 'o10 JUUh', 'k10 JCh', 'o10 JWWh', 'd10 eFRh', 'b10 JJTSh', 'o12 JJRUQh'],
  ['o8 JVi', 'k10 JJEh', 'd10 eRlh', 'o10 JWWRh', 'b10 JTUh', 'd10 eRWWSh', 'o10 JCkh', 'a8 RQih', 'd10 eVRUh', 'o12 JJRUWWFCSeh 34'],
  ['o6 M', 'k8 MM', 'o8 MMh', 'b10 MMih', 'o10 MMMRh', 'k10 MMUh', 'd10 eMMh', 'o10 MMZSh', 'b10 MMQh', 'o12 MMMMTh'],
  ['d8 eMM', 'a8 MMSh', 'o10 MMJh', 'k10 MMElh', 'b10 MMCh', 'd10 eMMRh', 'o10 MMFih', 'a8 MMVQh', 'd10 eMMWWh', 'o12 MMMMJJUTh'],
  ['o6 A', 'k8 A', 'o8 Ah', 'b8 AM', 'o10 Aih', 'o10 ASh', 'd10 eMMSh', 'k10 AElh', 'b10 ATh', 'o12 AMMVvh'],
  ['o8 AF', 'a8 Ah', 'd10 eMUih', 'b10 AQh', 'o10 AURh', 'k10 ACh', 'o10 AWWh', 'd10 eMFRh', 'b10 ATSh', 'o12 AMMUQRh'],
  ['o8 AVi', 'k10 AEMh', 'd10 eMMlh', 'o10 AWWRh', 'b10 ATUh', 'd10 eMWWSh', 'o10 ACkh', 'a8 MMQih', 'd10 eMVUh', 'o12 AMMRUWWFCSeh 34'],
  ['o6 B', 'k8 BB', 'o8 BBh', 'b10 BBih', 'o10 BBRh', 'k10 BBBh', 'o10 BBUh', 'b10 BBTh', 'o10 BBQh', 'o12 BBBVh'],
  ['o8 BF', 'a8 BSh', 'd10 eMUh', 'k10 BBElh', 'o10 BWWh', 'b10 BCh', 'd10 eMRh', 'o10 BBJh', 'b10 BZih', 'o12 BBMRUh'],
  ['o6 N', 'o8 NTh', 'k8 Nh', 'b10 NBTh', 'o10 NTih', 'k10 NBTh', 'o10 NSTh', 'o10 NBRTh', 'b10 NTh', 'o12 NBVvh'],
  ['o8 NFT', 'a8 NTh', 'd10 eMUih', 'b10 NBTUh', 'o10 NWWTh', 'k10 NElh', 'd10 eMSFh', 'o10 NBTkh', 'b10 NCTh', 'o12 NBMRUh'],
  ['o8 NBi', 'k10 BVh', 'd10 eMMlh', 'o10 NTRh', 'b10 BAh', 'o10 NBTh', 'd10 eMWWUh', 'a8 BNTh', 'b10 NBCh', 'o12 NBBMRUWWFSh 45'],
  ['o8 Y', 'k8 Y', 'o10 YYh', 'b10 YBh', 'o10 Yih', 'k10 YUh', 'd10 eYh', 'o10 YRSh', 'b10 YTh', 'o12 YYBMh'],
  ['d8 eMh', 'd10 eMUh', 'd10 eYh', 'd10 eMRh', 'd10 eMSh', 'd10 eMWWh', 'd10 eYUh', 'd10 eMZh', 'd10 eMFRh', 'd10 eMYUh'],
  ['o8 BBh', 'o10 NTh', 'b10 BBBh', 'o10 NNTh', 'k10 BBYh', 'o10 NNTBh', 'b10 BBUh', 'k10 NNTih', 'o10 BBBRh', 'o12 NNBBBMh'],
  ['o10 JYh', 'b10 BQh', 'k10 VEih', 'o10 CWWh', 'b10 ZRSh', 'o10 NBYh', 'd10 eMYFh', 'a8 VQh', 'o10 JRUh', 'o12 YYNBMRh'],
  ['o10 YBih', 'k10 NNTBh', 'd10 eYSh', 'b10 JBUh', 'o10 YWWRh', 'o10 NTBFh', 'd10 eMRWWh', 'k10 VBSh', 'b10 YYBNh', 'o12 YYNNBBMUWWRSh 56'],
  ['o6 H', 'k6 H', 'o8 Hh', 'b8 HHh', 'o8 HVh', 'k8 HSh', 'o10 HHh', 'b10 HBh', 'o10 HTh', 'o12 HHVBh'],
  ['o8 HEh', 'o8 JRh', 'k8 HUh', 'd10 eMMh', 'b10 HBh', 'o8 HWWh', 'k10 NTh', 'o10 HHRh', 'd10 eYSh', 'o12 HHMVh'],
  ['o8 HRh', 'k8 BBh', 'o10 HYh', 'b10 HZh', 'a8 HVh', 'o8 Hih', 'd10 eMRh', 'o10 HNTh', 'b10 HCh', 'o12 HHYRh'],
  ['o8 HFh', 'd10 eMMh', 'b8 HBh', 'o10 JMh', 'k10 HWWh', 'o8 HQh', 'o10 HBUh', 'd10 eFMh', 'k10 HNTBh', 'o12 HHBMWWh'],
  ['o8 HWWi', 'a8 HEh', 'o10 HYih', 'd10 eMUh', 'b10 HRBh', 'o8 HHh', 'k10 HNTh', 'o10 HHUSh', 'b10 YYBh', 'o12 HHHYNBMh'],
  ['o6 X', 'k6 X', 'o8 Xh', 'h8 Xh', 'o8 HXh', 'q8 XVh', 'q8 XXh', 'b10 XBh', 'h10 XVh', 'o12 XXHVh'],
  ['o8 XSh', 'h8 HEh', 'k8 XUh', 'd10 eMMh', 'b10 XRh', 'q8 XWWh', 'k10 NTh', 'h10 HXBh', 'd10 eYFh', 'q12 XXBh'],
  ['h8 XRh', 'q8 HBh', 'o10 XYh', 'r10 XZh', 'a8 XEh', 'o8 Xih', 'd10 eMUh', 'h10 XNTh', 'b10 HHCh', 'o12 XXYBh'],
  ['o8 XFh', 'd10 eMSh', 'h8 XBh', 'o10 JMh', 'r10 HXVh', 'o8 XQh', 'q8 HXh', 'd10 eMRh', 'h10 XNTBh', 'r12 XXHBWWh'],
  ['o8 XWWi', 'a8 HXh', 'h10 XYih', 'd10 eYMh', 'r10 XRBh', 'q8 XXh', 'k10 HNTh', 'h10 HXSh', 'o10 XNYBh', 'o12 XXHNYBMh'],
  ['o6 K', 'q8 K', 'o8 Kh', 'r10 Kh', 'q8 KXh', 'o8 KHh', 'r10 KVh', 'q10 KKh', 'b10 KBh', 'r10 KKXHh'],
  ['q8 KSh', 'c8 KRh', 'r10 XVh', 'd10 eMMh', 'o10 KXh', 'q8 KWWh', 'r10 HXBh', 'c8 KVh', 'd10 eYFh', 'r10 KKHVh'],
  ['q8 HRh', 'r10 KRh', 'o10 KYh', 'q8 KZh', 'b10 XHh', 'r10 Kih', 'd10 eMUh', 'o10 KNh', 'c8 KXBh', 'q10 KXBh'],
  ['r10 KFh', 'd10 eMSh', 'q8 KXh', 'r10 HXVh', 'r10 KHVh', 'h8 KQh', 'q8 KHUh', 'd10 eMRh', 'r10 KXVh', 'r12 XXHBh'],
  ['q8 KWWi', 'r10 HXh', 'o10 KYih', 'd10 eYMh', 'c8 KXRh', 'q10 KKh', 'o10 KNh', 'h8 KHXh', 'r10 KKXBh', 'o12 KKXHYNh'],
  // a/b: Wendebrett, vorn a, hinten b
  ['o6/k6', 'q8 h/o6 h', 'r10 KVh', 'o8 Xh/q8 h', 'q8 KHh', 'r8 Hh/c8 h', 'o10 XRh', 'q8 Vh/r8 Xh', 'r10 KXh', 'q8 XRh/r8 HVh'],
  ['q8 Rh/o8 h', 'o10 KYh', 'o8 Zh/r8 h', 'd10 eMMh', 'r8 Xh/q8 Rh', 'c8 KHh', 'b10 XBh', 'q8 Rh/k8 Hh', 'r10 HVRh', 'r8 XZh/q8 HRh'],
  ['r8 Uh/o8 Vh', 'q8 KRh', 'd10 eYh', 'q8 Hh/r8 Xh', 'o10 KXZh', 'r8 Sh/c8 Kh', 'q10 KKh', 'k8 Xh/q8 Vh', 'r10 KHXh', 'r8 HVh/c8 KXh'],
  ['q8 Fh/o8 h', 'r10 XFh', 'o8 Eh/h8 Xh', 'd10 eMRh', 'q8 KHUh', 'r8 Vh/q8 Xh', 'o10 KNh', 'c8 Hh/r8 Rh', 'q10 KXVh', 'q8 KHh/r8 XBh'],
  ['r8 ih/q8 h', 'o10 KYih', 'q8 Xih/r8 Hh', 'd10 eMSh', 'r10 KXVih', 'c8 Fh/o8 Xh', 'q10 KKHh', 'b10 XYBh', 'r8 KUh/q8 HXh', 'r8 KXh/k6 HBh'],
  // P Wippe
  ['o8 P', 'q8 Ph', 'r10 KPh', 'o8 HPh', 'r8 Ph/q8 h', 'q8 XPh', 'd10 eMMh', 'r10 PVh', 'q8 KHPh', 'r8 XPh/o8 Vh'],
  ['r10 KPh', 'k8 Ph', 'q8 KXh', 'r10 HPSh', 'o8 Ph/r8 Xh', 'c8 PFh', 'r10 PPh', 'd10 eYh', 'q8 XHPh', 'q8 KPh/o6 HBh'],
  ['q8 PUh', 'r10 KPRh', 'q8 PZh', 'r8 Kh/q8 Ph', 'b10 PBh', 'q10 PPHh', 'd10 eMMRh', 'r8 KXPh', 'r10 PHVh', 'q8 XVh/r8 PHh'],
  ['r8 PEh', 'q8 Kih', 'r10 PXih', 'o10 PNh', 'q8 PVh/c8 h', 'r10 KKPh', 'd10 eSh', 'h8 PHh', 'q10 PVXh', 'r8 PXh/o8 KPh'],
  ['q8 PFh', 'r8 Ph/o8 Ph', 'r10 HPVh', 'c8 PXh', 'd10 eMZh', 'q8 KUPh', 'r10 PPXh', 'o8 Xh/r8 PHh', 'r10 KXPVh', 'r8 KPXh/o8 PHh'],
  // O Wechselschloss, I Sperrfarbe, Form t Dreieck
  ['t8 O', 'q8 Oh', 't8 POh', 'r10 KOh', 'q8 XOh', 't10 OOIh', 'd10 eMMh', 'r10 HOh', 'q8 KPOh', 'r8 XOh/t8 h'],
  ['r8 OOh', 't8 Kh', 'q8 HOIh', 'r10 PXOh', 'q8 Vh/r8 Oh', 'c8 FOh', 'r10 KOOh', 'd10 eYh', 't10 KOIh', 'q8 KOh/o6 Hh'],
  ['q8 UOh', 't8 POh', 'r10 ZXOh', 'r8 Oh/t8 Xh', 'o10 BOh', 'q10 XOOh', 'd10 eMRh', 't8 KXh', 'r10 VOIh', 'r8 PXh/q8 Oh'],
  ['t8 Oih', 'q8 XOIh', 'r10 XOih', 'k8 OIh', 'q8 Oh/r8 Hh', 't10 KPXh', 'd10 eSh', 'h8 HOh', 'r10 KXOh', 'q8 POh/t8 Kh'],
  ['r8 FOh', 't8 EOh', 'q8 XOIh', 'r8 Oh/o8 Ph', 'd10 eMZh', 't10 VOOh', 'r10 PPOh', 'q8 VXOh', 'r10 KPOh', 'r8 KXOh/t8 OOh'],
  // L Drehteller
  ['q8 L', 'r8 Lh', 't10 Lh', 'q8 KLh', 'r10 LOOh', 'q8 HLh', 'd10 eMMh', 'r10 LLh', 'q8 XLh', 'r8 LOh/t8 OOh'],
  ['r10 LLh', 't8 POIh', 'q8 KLh', 'r10 XLh', 'q8 Lh/r8 Vh', 't10 HLTh', 'r10 KLOOh', 'd10 eYh', 'q8 PLh', 'r8 LOh/q8 OOh'],
  ['q8 ULh', 'r10 KLOh', 't8 POh', 'r8 Oh/q8 Lh', 'b10 KOIh', 'r10 HLLh', 'd10 eMRh', 'q8 KLOh', 't10 VLTh', 'r8 LXh/r8 Ph'],
  ['r8 Lih', 'q8 POIh', 'r10 LOOih', 'k8 Lh', 'q8 Lh/t8 Oh', 'r10 KPLTh', 'd10 eSh', 'h8 Lh', 't10 KLOh', 'q8 KLTh/r8 XLh'],
  ['q8 FLh', 't8 XOIh', 'r10 LOOh', 'r8 Lh/o8 Xh', 'd10 eMZh', 'q8 KXLh', 'r10 PLLh', 'q8 VLOh', 'r10 KPLh', 'r8 KLOh/q8 HLh'],
  // G Farbplatz auf der Bahn
  ['q8 G', 'r8 Gh', 't8 GIh', 'q8 KGh', 'r10 OGh', 'q8 XGh', 'd10 eMMh', 'r10 PGh', 'q8 LGh', 'r8 OGh/q8 OOh'],
  ['r10 GGh', 't10 KGh', 'q8 OGh', 'r8 OGIh', 'q8 Gh/t8 Hh', 'r10 POGh', 'q10 GGh', 'd10 eYh', 'r10 KLGh', 'q8 XGh/r8 Lh'],
  ['q8 UGh', 'r10 ZGh', 't8 POGh', 'r8 Lh/q8 Gh', 'o10 BGh', 'r10 KXGh', 'd10 eMRh', 'q8 OOGh', 't10 LGIh', 'r8 OGh/r8 OOh'],
  ['r8 Gih', 'q8 PGh', 'r10 XOOih', 'k8 GIh', 'q8 Oh/r8 Gh', 'r10 LOOh', 'd10 eSh', 'h8 GIh', 'q8 KPGh', 'r8 OGh/t8 XIh'],
  ['r10 FGh', 't8 EGh', 'q8 KOGh', 'r8 OGh/c8 OIh', 'd10 eMZh', 'r10 OOGh', 'q8 VXGh', 't10 PGGh', 'r10 KOGIh', 'r8 KOGh/q8 OXh']
];
const TIPS = {
  801: 'Neu: der Drehteller. Nur die vordere Röhre ist mit der Bahn verbunden. Tippe die hintere an, dann dreht er sich. Drehen zählt nicht als Zug.', 802: 'Du bestimmst, welche Röhre Murmeln aufnimmt. Dreh den Teller, bevor du kippst.', 803: 'Liegt hinten dieselbe Farbe an der Öffnung, dreht sich der Teller nach dem Kippen von selbst.', 804: 'Ist die vordere Röhre fertig, kommt die hintere nach vorn und bleibt dort.', 808: 'Zwei Drehteller auf einem Brett.', 811: 'Schweiz: Hier läuft alles wie ein Uhrwerk.', 821: 'Jordanien: Drehteller, Durchlauf und Zwillinge.', 831: 'Chile: Drehteller und Eis.', 841: 'Antarktis: am kältesten Ende der Welt ist alles dabei.', 850: 'Level 850: Drehteller auf beiden Seiten, dazu Tunnel, Wechselschloss und Stahlkugel. Viel Erfolg!',
  851: 'Neu: der Farbplatz. Der bunte Platz auf der Bahn nimmt nur seine Farbe. Ist sie fertig, ist er für alle frei.', 852: 'Alle anderen Farben rollen am Farbplatz vorbei. Rechne ihn also nicht mit, wenn du kippst.', 853: 'Farbplatz und Sperrfarbe zusammen.', 861: 'Indonesien: zwei Farbplätze auf der Bahn.', 871: 'Argentinien: Hier dreht, wippt und rollt alles.', 881: 'Österreich: Farbplatz und Eis.', 891: 'Kolumbien: alles bunt gemischt.', 900: 'Level 900: Tunnel, Farbplatz, Wechselschlösser und Kette. Viel Erfolg!',
  751: 'Neu: das Wechselschloss. Hinein darf nur die Farbe der großen Murmel, keine andere. Die kleine zeigt, welche danach dran ist.', 752: 'Wird die große Farbe in einer anderen Röhre fertig, springt das Schloss auf die kleine um.', 753: 'Sind beide Farben fertig, ist die Röhre frei für alle.', 756: 'Neu: die Sperrfarbe. Diese eine Farbe darf nie in die Röhre, alle anderen schon.', 761: 'Irland: zwei Wechselschlösser auf einem Brett.', 771: 'Südafrika: Hier dreht, wippt und sortiert alles.', 781: 'Mongolei: Wechselschlösser und Eis.', 791: 'Kuba: alles bunt gemischt.', 800: 'Level 800: Tunnel, Kette, Stahlkugel und Wechselschlösser auf beiden Seiten. Viel Erfolg!',
  701: 'Neu: die Wippe. Nur die schwerere Röhre lässt sich kippen (grüne Lampe). Bei Gleichstand gehen beide.', 702: 'Auch die leichtere Röhre wird grün, wenn ihre vorderste Murmel direkt zu einer gleichen rollen kann.', 704: 'Eine Stahlkugel wiegt auf der Wippe doppelt.', 711: 'Norwegen: Wippen, Tunnel und Ketten.', 717: 'Zwei Wippen auf einem Brett.', 721: 'Hawaii: Hier dreht, wippt und rollt alles.', 731: 'Nepal: hoch hinaus mit der Wippe.', 741: 'Madagaskar: alles bunt gemischt.', 750: 'Level 750: zwei Seiten, zwei Wippen, Tunnel, Kette und Stahlkugel. Viel Erfolg!',
  651: 'Neu: das Wendebrett. Ist die Vorderseite gelöst, dreht es sich um. Die Farbe mit dem Goldband liegt auf beiden Seiten.', 652: 'Die Farbe mit dem Goldband wird erst auf der Rückseite fertig. Sammle vorn die anderen Farben.', 654: 'Vorn eine Kette, hinten das Quadrat.', 656: 'Vorn eine Stahlkugel, hinten das Kleeblatt.', 661: 'Marokko: Durchlauf, Zwillinge und zwei Seiten.', 671: 'Thailand: Drehröhren, Steine und Wendebretter.', 681: 'Neuseeland: Klappen, Ketten und Wendebretter.', 691: 'Finnland: Hier wird es eisig, auf beiden Seiten.', 700: 'Level 700: zwei volle Seiten mit Tunnel, Ketten, Stahlkugel und Doppeldecker. Viel Erfolg!',
  601: 'Neu: der Glastunnel. Ist eine Röhre fertig, nimmt die nächste aus dem Tunnel genau ihren Platz ein.', 602: 'Im Tunnel siehst du schon, was kommt. Die Röhre im goldenen Rahmen ist als Nächste dran.', 605: 'Tunnel und Kette zusammen.', 606: 'Tunnel und Stahlkugel zusammen.', 608: 'Zwei Röhren warten im Tunnel.', 612: 'Neue Bahnform: das Kleeblatt.', 621: 'Australien: Durchlauf, Schlüssel und Zwillinge am Tunnel.', 631: 'Türkei: Klappen, Ketten und Nachschub.', 641: 'Peru: Eis, Schlösser und Nachschub.', 650: 'Level 650: zwei Röhren im Tunnel, Kette, Stahlkugel, Schlüssel und Magnet. Viel Erfolg!',
  551: 'Neu: Kettenmurmeln. Zwei Murmeln hängen zusammen und rollen erst, wenn beide ganz vorn liegen. Dann springt die Kette auf.', 552: 'Schau, wo das andere Ende der Kette steckt, und grab es zuerst aus.', 554: 'Neue Bahnform: das Herz.', 555: 'Kette und Stahlkugel zusammen.', 556: 'Neue Bahnform: das Quadrat, mit Röhren oben, in der Mitte und unten.', 557: 'Zwei Ketten: Überlege, welche du zuerst öffnest.', 574: 'Noch eine neue Bahnform: das Rechteck. Und Zwillinge kippen auch hier gemeinsam.', 561: 'Schottland: Steine auf der Bahn und Ketten im Brett.', 571: 'Mexiko: Die Kette trifft auf Durchlauf, Schlüssel und Zwillinge.', 581: 'China: Klappen, feste Reihenfolge und Ketten.', 591: 'Brasilien: Eis, Schlösser und Ketten.', 600: 'Level 600: zwei Ketten, Stahlkugel, Schlüssel, Magnet und Doppeldecker. Viel Spaß!',
  501: 'Neu: die Stahlkugel. Sie ist so schwer, dass sie auf der Bahn zwei Plätze braucht: einen für sich, einen für ihr Gegengewicht.', 502: 'Ist auf der Bahn nur ein Platz frei, bleibt die Stahlkugel in ihrer Röhre.', 504: 'Zwei Stahlkugeln: Schick sie lieber nicht gleichzeitig los.', 508: 'Stahlkugel und Doppeldecker zusammen.', 509: 'Keine freie Röhre und eine schwere Kugel. Schaff erst Platz auf der Bahn.', 511: 'Venedig: Nach dem Finale geht es erst einmal ruhig weiter.', 521: 'Kenia: Die Stahlkugel trifft auf Durchlauf, Schlüssel und Kette.', 531: 'Indien: Hier wechseln sich leichte und schwere Kugeln ab.', 541: 'Island: Eis, Schlösser und schwere Kugeln.', 550: 'Level 550: drei Stahlkugeln, Schlüssel, Magnet und Doppeldecker. Gute Reise!',
  101: 'Neu: Unter der Klappe steckt eine Röhre. Sie taucht auf, sobald die Farbe auf der Klappe fertig ist.', 102: 'Verborgene Röhren können auch neue Murmeln mitbringen.', 106: 'Keine freie Röhre in Sicht. Welche Farbe öffnet dir eine?',
  111: 'Neu: Die Röhre mit Gitter ist eine Einbahnröhre. Murmeln kommen heraus, aber keine hinein.', 121: 'Neu: Steine belegen Plätze auf der Bahn. Mit jeder fertigen Röhre verschwindet einer.', 126: 'Volles Brett und Steine auf der Bahn: Mach schnell eine Farbe fertig.',
  131: 'Neu: Zwillingsröhren sind verbunden und kippen immer gemeinsam.', 141: 'Ab hier trifft alles aufeinander.', 150: 'Level 150: Klappe, Gitter, Steine und Zwillinge auf einem Brett.',
  151: 'Neu: Die Farben müssen der Reihe nach fertig werden, so wie sie in der Mitte liegen. Der leuchtende Ring ist dran.', 153: 'Ist eine Farbe zu früh vollständig, wartet sie, bis sie an der Reihe ist.',
  161: 'Neu: Die Klappenröhre wechselt nach jedem Zug. Grün heißt offen, Rot heißt zu.', 171: 'Neu: Ketten. In der ersten verborgenen Röhre steckt die Farbe für die nächste.', 180: 'Drei verborgene Röhren hintereinander.', 191: 'Letztes Kapitel vor der 200. Alles kann vorkommen.', 200: 'Level 200: Reihenfolge, Klappe, Einbahn, Steine und eine Dreierkette.',
  201: 'Neu: der Doppelring. Alles Gekippte fährt auf den Ring, auf den die Weiche zeigt. Jede Farbe wird nur dort fertig, wo ihre Scheibe liegt.', 202: 'Überlege vor jedem Kippen: Gehört die Farbe nach oben oder nach unten? Umstellen kostet nichts.', 206: 'Das Farbschloss sitzt immer auf dem Ring seiner Farbe.',
  212: 'Steine liegen hier auf beiden Ringen.', 221: 'Doppelring und Klappenröhre: Umstellen zählt nicht als Zug, die Klappe wechselt nur beim Kippen.', 231: 'Zwillinge am Doppelring: Beide Röhren schicken ihre Murmeln auf denselben Ring.', 241: 'Halbzeit auf dem Weg zu 500. Hier trifft sich alles.', 250: 'Level 250: Doppelring mit Klappe, Steinen, verborgener Röhre und verdeckten Murmeln.',
  251: 'Neu: die Drehröhre. Hast du aus ihr gekippt, dreht sie sich um. Was unten lag, liegt dann an der Öffnung.', 252: 'Du kommst abwechselnd von beiden Seiten an die Murmeln. Überlege, was nach dem Drehen oben liegt.', 254: 'Zwei Drehröhren: Jede dreht sich nur, wenn du aus ihr kippst.', 261: 'Die Drehröhre trifft auf alles, was du schon kennst.', 270: 'Zwei Drehröhren, Einbahn, Reihenfolge und eine Klappe im Brett.',
  271: 'Neu: Die Bahn wächst. Ein Schloss auf der Bahn öffnet sich, sobald seine Farbe fertig ist. Dann hast du einen Platz mehr.', 274: 'Wachsende Bahn und Drehröhre zusammen.', 277: 'Auch auf dem Doppelring gibt es Schlösser, auf jedem Ring eins.', 280: 'Drei Schlösser: Am Anfang ist die Bahn eng, am Ende wird sie weit.', 291: 'Der Drachenhort: Hier hütet jede Röhre ein Geheimnis.', 300: 'Level 300: Schlösser, Drehröhre, Klappe, Kette und Steine. Viel Spaß beim großen Finale!',
  301: 'Neu: die Durchlaufröhre. Gekippt wird vorn, neue Murmeln kommen hinten hinein. Für sie zählt die Farbe am hinteren Ende.', 302: 'Was zuerst drin war, kommt auch zuerst wieder heraus.', 306: 'Hinten auffüllen, vorn leeren: Das geht in derselben Röhre.', 311: 'Die Durchlaufröhre trifft auf den Doppelring.', 320: 'Durchlaufröhren, Drehröhre, Schlösser und feste Reihenfolge.',
  321: 'Neu: das Sammelglas. Was in keine Röhre passt, rollt von selbst hinein. Tippe das Glas an, dann suchen alle Murmeln darin neu.', 322: 'Passt nicht alles auf die Bahn, rollt nur ein Teil aus dem Glas: was am längsten darin liegt, zuerst.', 324: 'Sammelglas und Durchlaufröhre zusammen.', 329: 'Keine freie Röhre, dafür ein Glas mit drei Plätzen.', 341: 'Das Nordmeer: Ab hier ist alles dabei.', 350: 'Level 350: Glas, Durchlauf, Drehröhre, Schlösser, Klappe, Kette und Steine. Viel Spaß!',
  451: 'Neu: der Schlüssel. Lege die Murmel mit dem goldenen Schlüssel frei, dann öffnet er den ganzen abgeschlossenen Bereich.', 452: 'Liegt die Schlüsselmurmel an der Öffnung, fliegt der Schlüssel von selbst los.', 454: 'Schlüssel und Doppeldecker zusammen.', 459: 'Keine freie Röhre: Erst der Schlüssel schafft Bewegung.', 461: 'Die Galaxie: noch einmal zwei Ringe und eine Weiche.', 463: 'Zwei Ringe und ein abgeschlossener Bereich.', 471: 'Hoch hinaus: Doppeldecker und Magnete.', 474: 'Neu: ein Magnet mit zwei Ladungen. Die erste hast du sofort. Danach zeigt der Kern, welche Farbe ihn noch einmal auflädt.', 481: 'Regenbogen: das Beste aus allen Kapiteln.', 491: 'Der Goldene Palast, das letzte Kapitel.', 499: 'Nur noch dieses eine Level bis zur 500!', 500: 'Level 500, das große Finale: Schlüssel, zwei Magnetladungen, Doppeldecker, Drehröhre, Durchlauf, Schlösser und Steine. Viel Glück!',
  401: 'Neu: der Doppeldecker, zu erkennen an den goldenen Leisten. Ist die obere Röhre leer oder fertig, kommt darunter eine zweite hoch.', 402: 'Zwei Doppeldecker: Überlege, welchen du zuerst öffnest.', 406: 'Drei Doppeldecker, zwölf Murmeln warten noch unten.', 411: 'Doppeldecker und Klappe zusammen.',
  421: 'Neu: der Magnet. Tippe ihn an und dann eine Röhre: Alle vier Murmeln ihrer vordersten Farbe fliegen zu ihm und sind fertig. Das geht nur einmal.', 423: 'Zeigt der Magnet einen farbigen Kern, ist er noch leer. Er lädt sich auf, sobald diese Farbe fertig ist.', 424: 'Der Magnet holt Murmeln auch aus dem unteren Stock.', 422: 'Keine freie Röhre: Ohne den Magneten geht hier nichts. Wähle die richtige Farbe.', 441: 'Die Goldmine: Doppeldecker, Magnet und alles, was du schon kennst.', 450: 'Level 450: Magnet, zwei Doppeldecker und fast alles andere. Viel Spaß!',
  351: 'Neu: gestreifte Murmeln. Rot und Rot gestreift sind zwei verschiedene Sorten und gehören nicht zusammen.', 352: 'Schau genau hin: einfarbig zu einfarbig, gestreift zu gestreift.', 360: 'Elf Sorten auf einem Brett und keine freie Röhre.', 361: 'Streifen auf dem Doppelring: Die Scheiben in der Mitte zeigen, welche Sorte wohin gehört.',
  371: 'Neu: das Abstellgleis. Tippe es an, dann leuchtet das Signal, und was du als Nächstes kippst, fährt dorthin. Noch ein Tipp holt es zurück.', 372: 'Das Gleis hält Murmeln auch von Röhren fern, in die sie sonst rollen würden.', 374: 'Abstellgleis und gestreifte Murmeln zusammen.', 379: 'Keine freie Röhre: Nutze das Gleis als Ablage.', 391: 'Das Feuerwerk: noch einmal alles, was du kennst.', 400: 'Level 400: Gleis, Streifen, Durchlauf, Drehröhre, Schlösser, Klappe, Kette und Steine. Viel Spaß!'
};
// Ab Level 501: So viele Farben soll der menschenähnliche Testspieler im Schnitt fertig bekommen. Jedes Kapitel beginnt leicht und steigt in zwei Wellen
const ZIEL = [.92, .82, .72, .6, .5, .75, .62, .52, .45, .36], ZIEL2 = [.85, .74, .62, .5, .42, .66, .52, .43, .37, .32], ZIEL3 = [.8, .68, .56, .45, .38, .6, .47, .39, .33, .28]; // ab 551 etwas schwerer, ab 601 noch eine Idee (Rückmeldungen nach Level 550 und 600)
const GOAL = [.75, .6, .4, .3, .25, .35, .2, .15, .1, .02];
// Wendebrett: beide Seiten einzeln planen; zusammen höchstens 13 Farben, die gemeinsame mitgezählt
function plan2(i) {
  const [v, h] = TAB[(i / 10 | 0) - 10][i % 10].split('/'); if (!h) return seite(i, v);
  const a = seite(i, v), b = seite(i, h), p = { ...a, wv: a, wh: b, art: v + ' / ' + h, steel: a.steel + b.steel, kette: a.kette + b.kette, spin: a.spin + b.spin, wippe: a.wippe + b.wippe, zwei: a.zwei + b.zwei, nie: a.nie + b.nie, platz: a.platz + b.platz, teller: a.teller + b.teller, flow: a.flow + b.flow, b: Math.max(a.b, b.b) }; a.muster = b.muster = 0;
  a.f--; b.f--; while (a.f + b.f > 12) (a.f > b.f ? a : b).f--; p.f = a.f + b.f + 1; p.f0 = [a.f, b.f]; if (i >= 700) p.ziel = Math.max(.52, p.ziel); return p; // sonst bliebe für zwei machbare Seiten kein Spielraum
}
// Brett würfeln. c über 10 heißt beim Wendebrett: dichter Aufbau. Eine Seite ist dann randvoll (zwei lange Röhren), überzählige leere Röhren der anderen stecken unter Klappen; zusammen höchstens 14 Farben
const ziehe = (p, c) => {
  if (!p.wv) return random({ ...p, c }); const d = p.f0[0] + p.f0[1] + 1 - p.f, s = (q, x) => ({ ...q, ...x, c: Math.min(9, c % 10 + q.steel + q.platz) });
  if (c < 10) return wendebrett(s(p.wv, { f: p.f0[0] - (d > 1) }), s(p.wh, { f: p.f0[1] - (d > 0) })); // fehlen Farben, erst hinten, dann vorn eine weniger
  const m = q => q.n - q.e + q.tunnel + q.deck, v = p.wv, h = p.wh, erst = Math.random() < .5, x = erst ? v : h, y = erst ? h : v, a = Math.min(8, m(x)), b = Math.min(13 - a, m(y) - 1), zu = Math.min(2, m(y) - 1 - b), X = s(x, { f: a, k5: 2 }), Y = s(y, { f: b, ve: y.ve + zu, e: y.e + zu });
  return wendebrett({ ...(erst ? X : Y), teil: 2 }, erst ? Y : X);
};
function seite(i, code) {
  const ch = i / 10 | 0, k = i % 10, [form, el = '', cups] = code.split(' '), n = +form.slice(1), c = x => el.split(x).length - 1, T = c('T');
  const chain = c('D') ? 3 : c('C') ? 2 : 0, vf = c('V') + chain, ve = c('v'), one = c('E'), b = c('S') ? (n < 10 || i === 199 || form[0] === 'd' ? 2 : 3) : 0, lock = c('l'), k3 = c('k'), k5 = c('g'), e = (T || lock ? 0 : 1) + ve + c('e');
  const f = Math.min(14, n - e - one - k3 - lock + c('B') + c('K')), dop = form[0] === 'd', W = c('W'), J = c('J'), A = c('A'), B = c('B'), N = c('N'), frei = cups ? cups.split('').map(Number)  : dop ? (i >= 350 ? [2] : b ? [2, 3] : k > 5 ? [2, 3] : n > 9 ? [3, 4] : [3]) : (J || A || N) && k < 9 ? (T ? N ? [3, 4] : [4, 5, 6] : [3, 4]) : T ? (W ? [5, 6] : n < 10 ? [6, 7] : [7, 8]) : W ? (k < 2 ? [3] : [3, 4]) : k < 2 ? [5] : ch > 14 && k > 4 ? (n > 9 ? [3, 4, 5] : [3, 4]) : n > 9 ? [4, 5, 6] : [4, 5];
  return { s: FORM[form[0]], n, f, c: frei.map(x => x + (c('H') ? 1 : 0) + c('G') + (c('O') && i >= 750 ? 1 : 0)).map(x => dop ? x + Math.ceil(b / 2) + Math.ceil(W / 2) : Math.min(9, x + b + W)), steel: c('H'), kette: c('X'), tunnel: c('K'), ziel: i < 500 || dop ? 0 : i >= 600 ? ZIEL3[k] : i >= 550 ? ZIEL2[k] : Math.max(ZIEL[k], ch === 50 ? .5 - k * .01 : 0), spin: c('U'), flow: c('R'), jar: J && J + 1, rail: A ? 4 : 0, deck: B, key: c('Y') && c('Y') + 1, magnet: N, voll: N && ch === 42 && k < 2, muster: Math.max(c('M'), f - 10), grow: W, erste: [9, 10, 12, 13, 14, 15, 15, 16, 16, 19][k], heim: dop, b, e, vf, ve, one, chain, flap: c('F'), order: c('Q'), twin: c('Z'), wippe: c('P'), zwei: c('O'), nie: c('I'), platz: c('G'), teller: c('L'), lock, k3, k5, hid: c('h') ? 3 + (k >> 1) + (n > 9 ? 2 : 0) + (ch > 14 ? 2 : 0) : 0, ice: c('i') ? 2 + (k > 5) : 0, streng: N && T, goal: GOAL[k] * Math.max(.12, 1 - .05 * (ch - 10)) * (k === 9 && ch > 14 ? 0 : 1), w: ch, h: TIPS[i + 1] || '', art: el, neu: true };
}
// Ab Level 251: Jeder Zug der Lösung geht immer gleich aus, die erste Farbe lässt nicht zu lange auf sich warten (erste),
// und jede Drehröhre dreht sich im Lauf der Lösung mindestens einmal mit Wirkung (insgesamt mindestens zwei Drehungen)
// Überflüssige Drehungen des Tellers aus der Lösung streichen. Tippen zählt je Seite des Wendebretts, deshalb wird jeder Versuch ganz nachgespielt
function knapp(lv, sol) {
  const geht = a => { const g = make(lv); for (const t of a) { if (!tap(g, t)) return false; while (!settled(g)) step(g, DS); } return won(g); }, dreht = (a, i) => { const g = make(lv); for (let k = 0; k < i; k++) { tap(g, a[k]); while (!settled(g)) step(g, DS); } return a[i] > g.tr.n + 3; };
  for (let i = sol.length - 1; i >= 0; i--) if (sol[i] > 9 && dreht(sol, i)) { const a = sol.filter((_, k) => k !== i); if (geht(a) && robust(lv, a, 12)) sol = a; } return sol;
}
function fest(lv, p, v) {
  if (!solve(lv, 1000, v * 1.5)) return null; let sol = solve(lv, 700, v * 1.5, null, true); if (sol && p.teller) sol = knapp(lv, sol); if (!sol || sol.length > (p.wv ? 64 : p.f > 11 ? 56 : 46)) return null;
  const g = make(lv), auf = new Set(), schloss = []; let erste = 0, dreh = 0, hinten = 0, glas = 0, gleis = 0, stahl = new Set(), kett = 0, erstK = 0, mag = 0, ladung = 0, offen = 0, gesperrt = 0, anders = 0, drehs = 0, genutzt = 0; const seiteW = new Set(), gedreht = new Set(); sol.forEach((t, k) => { const n = g.tr.n, vs = g.hinten ? 1000 : 0; for (let x = 0; x < n; x++) if (sperrt(g, x) && g.tubes[x].length) { gesperrt++; seiteW.add(x + vs); } if (p.zwei + p.nie && (g.wechsel.some(Boolean) || g.nie.some(Boolean))) { const a = copy(g), b = copy(g), f = g => g.tubes.map(a => a.map(m => m & 15).join()).join('|'); b.only = b.only.map((o, i) => b.wechsel[i] ? 0 : o); b.wechsel = b.wechsel.map(() => 0); b.nie = b.nie.map(() => 0); for (const h of [a, b]) { tap(h, t); while (!settled(h)) step(h, DS); } if (f(a) !== f(b)) anders++; } if (t > n + 3) { drehs++; gedreht.add(t + vs); } if (t === n + 1) glas++; if (t === n + 2) gleis++; if (t === n + 3) { mag ||= g.done + 1; ladung++; if (!erste) erste = k + 2; } tap(g, t); while (!settled(g)) step(g, DS, (e, x, m) => { if (e === 'out' && schwer(g, m)) stahl.add(m + vs * 64); if (e === 'out' && g.eigen[g.cups.indexOf(m)]) genutzt++; if (e === 'in' && g.flow[x] && g.tubes[x].length > 1) hinten++; if (e === 'key') offen = k + 1; if (e === 'kette') { kett = k + 1; erstK ||= k + 1; } if (e === 'turn') { auf.add(x + vs); dreh++; } if (e === 'open') schloss.push([g.done, k]); if (e === 'lock' && !erste) erste = k + 1; }); });
  // Schlösser: das erste spätestens mit der dritten fertigen Farbe und vor zwei Dritteln der Züge, nach dem letzten bleiben noch mindestens zwei Farben
  if (p.grow && (schloss[0][0] > 3 || schloss[0][1] > sol.length * .66 || schloss.at(-1)[0] > p.f - 2)) return null;
  // Durchlaufröhre, Sammelglas und Abstellgleis müssen in der Lösung auch wirklich gebraucht werden
  if (stahl.size < (p.steel || 0)) return null;
  if (p.zwei + p.nie && anders < 2 || p.platz && genutzt < 1 + p.platz) return null; // Ohne Wechselschloss und Sperrfarbe rollten die Murmeln bei mindestens zwei Zügen anders; der Farbplatz wird oft genug benutzt
  // Drehteller: jeder wird in der Lösung mindestens einmal von Hand gedreht, zusammen mindestens zweimal
  if (p.teller && (gedreht.size < p.teller || drehs < 2)) return null;
  // Wippe: Sie legt sich in der Lösung um und sperrt oft genug eine gefüllte Röhre
  if (p.wippe && (gesperrt < 3 * p.wippe || seiteW.size < p.wippe + 1)) return null;
  if (p.kette && !p.wv && (erstK < 3 || erstK > sol.length * .6 || kett > sol.length * .8)) return null; // Ketten: nicht sofort, aber auch nicht erst zum Schluss offen
  if (p.flow && !hinten || p.jar && !glas || p.rail && !gleis) return null;
  // Magnet: Er muss gebraucht werden (ohne freie Röhre: ohne ihn findet sich keine Lösung) und nicht erst ganz am Ende
  // Schlüssel: Der Bereich geht nicht sofort auf, aber spätestens nach 60 % der Züge
  if (p.key && (offen < 3 || offen > sol.length * .6)) return null;
  if (p.magnet > ladung) return null;
  if (p.magnet && (!mag || mag > p.f - 2 || p.streng && solve({ ...lv, m: undefined }, 600))) return null;
  return erste <= p.erste + (p.streng ? 4 : 0) && dreh >= (p.spin ? 2 : 0) && auf.size >= (p.spin || 0) ? sol : null;
}
// Farben, die sich aus der Anfangsstellung ohne Magnet zuerst fertig machen lassen (höchstens zwei)
function frueh(lv) {
  const seen = new Set(), g0 = make({ ...lv, m: undefined }), todo = [[g0, []]]; let n = 0, best = []; const w = g => g.done * 9 - g.cups.filter(Boolean).length - g.tubes.reduce((s, a) => s + a.filter((m, i) => i && (m & 15) !== (a[i - 1] & 15)).length, 0);
  while (todo.length && n++ < 260) {
    todo.sort((a, b) => w(a[0]) - w(b[0])); const [g, a] = todo.pop(); if (a.length > best.length) best = a; if (best.length > 1) break;
    for (let t = 0; t < g.tr.n; t++) if (canTap(g, t)) { const h = copy(g), b = a.slice(); tap(h, t); while (!settled(h)) step(h, DS, (e, _, m) => { if (e === 'lock') b.push(m[0] & 15); }); const k = h.tubes.map(x => x.map(m => m & 63).join()).join('|') + h.cups.map(m => m & 15).sort(); if (!seen.has(k)) { seen.add(k); todo.push([h, b]); } }
  }
  return best;
}
function search(i, limit) {
  const p = i < 100 ? plan(i) : plan2(i), t0 = Date.now(); let t1 = t0, best = null, gap = 9;
  // Ab Level 501 lernt die Suche, bei wie vielen Plätzen der Testspieler dem Ziel am nächsten kommt
  const f0 = p.f, lehre = {}, weit = () => Math.min(.35, Math.max(0, Date.now() - t0 - 90000) / 1e6); if (p.ziel) { const zu = p.heim ? Math.ceil(p.b / 2) + Math.ceil(p.grow / 2) : p.b + p.grow + (p.wv ? 0 : p.platz), von = zu + (p.heim ? 2 : 3), bis = Math.min(9, Math.max(...p.c)); for (let c = Math.min(von, bis); c <= bis; c++) { lehre[c] = []; if (p.wv) lehre[c + 10] = []; } p.c = Object.keys(lehre).map(Number); }
  const platz = () => { if (!p.ziel || Math.random() < .15) return p.c[Math.random() * p.c.length | 0]; const w = c => { const a = lehre[c] || []; return a.length < 3 ? Math.random() * .1 : Math.abs(a.reduce((x, y) => x + y) / a.length - p.ziel); }; return p.c.slice().sort((a, b) => w(a) - w(b))[0]; };
  while (!best || Date.now() - t0 < limit) {
    // Findet sich nichts, wird eine Farbe weniger verwendet (bei vollen Brettern länger suchen)
    if (p.ziel) { if (!best && Date.now() - t1 > 45000) { t1 = Date.now(); p.f = p.f > f0 - 2 ? p.f - 1 : f0; for (const c in lehre) lehre[c] = []; } } // Farbzahl wechselt zwischen f0 und f0 - 2
    else if (!best && !p.streng && Date.now() - t1 > (p.chain === 3 ? 200000 : p.neu ? 60000 : p.art === 'voll' ? 90000 : 10000)) { t1 = Date.now(); if (i >= 400 && !p.weit) { p.weit = 1; p.c = p.c.map(x => x + 1); continue; } p.weit = 0; p.f--; if (i >= 400) { p.c = p.c.map(x => x - 1); continue; } if (p.art === 'voll') p.e = 0; if (p.neu) p.c = p.c.map(x => Math.max(p.heim ? 2 + Math.ceil(p.b / 2) + Math.ceil((p.grow || 0) / 2) : 3 + p.b + (p.grow || 0), x - 1)); p.hid = Math.min(p.hid, p.f * 3 - 2); }
    let lv, wahl = platz(); try { lv = ziehe(p, wahl); } catch { continue; }
    // Mit verborgenen Röhren passt eine zufällige Reihenfolge selten: dann die Reihenfolge einer gefundenen Lösung vorgeben
    if (p.order && p.vf + p.ve + (p.grow || 0) + (p.deck || 0) + (p.tunnel || 0)) { delete lv.a; const s0 = solve(lv, 1500, Math.random() * 3); if (!s0) continue; const g = make(lv), a = []; for (const t of s0) { tap(g, t); while (!settled(g)) step(g, DS, (e, _, m) => { if (e === 'lock') a.push(m[0] & 15); }); } lv.a = a; }
    // Schlösser sollen früh aufgehen: Farben nehmen, die in einer gefundenen Lösung als erste fertig werden
    if (p.grow) { const s0 = solve(lv, 1500, Math.random() * 2); if (!s0) continue; const g = make(lv), a = []; for (const t of s0) { tap(g, t); while (!settled(g)) step(g, DS, (e, _, m) => { if (e === 'lock') a.push(m[0] & 15); }); } lv.g = a.filter(c => !lv.v?.includes(c)).slice(0, p.grow); }
    // Magnet früh laden: mit einer Farbe, die sich ohne ihn als erste oder zweite fertig machen lässt
    if (p.magnet > 1) { // zwei Ladungen: die erste sofort, die zweite durch eine der nächsten Farben
      lv.m = [0]; const s0 = solve(lv, 1200, Math.random() * 2); if (!s0) continue; const g = make(lv), a = []; for (const t of s0) { tap(g, t, (e, x) => { if (e === 'pull') a.push(-x); }); while (!settled(g)) step(g, DS, (e, _, m) => { if (e === 'lock') a.push(m[0] & 15); }); } const b = a.filter(x => x > 0).slice(0, 3); if (!b.length) continue; lv.m = [0, b[Math.random() * b.length | 0]];
    } else if (p.magnet && !p.voll) { const a = p.streng && Math.random() < .5 ? [] : frueh(lv); lv.m = [a.length ? a[a.length - 1] : 0]; } // sonst ist er von Anfang an geladen
    // Doppelring: Lösungen über 42 Schritte werden abgewertet, sonst wird es mühsam
    for (let v = 0; v < (p.neu ? 5 : p.art === 'voll' ? 4 : 1); v++) {
      const sol = i < 250 ? solve(lv, 1500, v * 1.5) : fest(lv, p, v); if (!sol || !robust(lv, sol, 40)) continue;
      if (p.ziel) { // erst grob, dann genau messen; bei zwei Magnetladungen zählt auch, wie es ohne die zweite läuft
        const roh = mensch(lv, 10); (lehre[p.wv ? wahl : lv.c] ||= []).push(roh); if (Math.abs(roh - p.ziel) > .28 + weit() || quote(lv) < .6) break; let m = mensch(lv, 40); if (p.magnet > 1) m = Math.min(m, mensch(lv, 30, 1) + .15); if (p.wv && Math.min(...seiten(lv, 30)) < (i % 10 === 9 ? .42 : .5)) break; // jede Seite für sich muss machbar sein
        const g = Math.abs(m - p.ziel) + (m < (i < 550 ? .3 : i < 600 ? .26 : .24) ? 1 : 0); if (g < gap && g < (i < 600 ? .2 : i < 650 ? .15 : .12) + weit() && robust(lv, sol, 250)) { gap = g; best = { ...lv, w: p.w, ...(p.h && { h: p.h }), sol, q: +m.toFixed(2) }; } break;
      }
      if (i >= 450 && quote(lv) < (i % 10 === 9 ? .6 : .8)) break;
      const q = luck(lv, 80), g = Math.abs(q - p.goal) - (p.neu ? (i % 10 < 5 ? .2 : .8) * traps(lv, sol) : 0) + (p.heim ? Math.max(0, sol.length - 42) * .015 : 0); if (g < gap && robust(lv, sol, 250)) { gap = g; best = { ...lv, w: p.w, ...(p.h && { h: p.h }), sol, q: +q.toFixed(2) }; } break;
    }
    if (best && gap < (p.ziel ? .05 : .04 + p.goal * .08)) break;
  }
  return [i, best, p.ziel ? `${i + 1}: ${p.art}, ${new Set(alle(best).map(m => m & 15)).size} Farben, ${best.c} Plätze, ${best.sol.length} Züge, Testspieler ${best.q} (Ziel ${p.ziel}), ${(Date.now() - t0) / 1000 | 0} s` : `${i + 1}: ${p.art}, ${p.s} ${p.n} Röhren, ${p.f} Farben, ${best.c} Plätze, ${best.sol.length} Züge, planlos ${(best.q * 100).toFixed(0)} % (Ziel ${(p.goal * 100).toFixed(0)})`];
}
const HEAD = `// Erzeugt mit tools/gen.mjs. s Form, t Röhren (unten → oben; +16 verdeckt, +32 Eis), k Plätze, c Schalen, o Farbschloss, w Welt, h Hinweis,
// v verborgen bis Farbe, r Einbahn, z Zwilling + 1, b Steine, a Abfolge der Farben, f Klappe, y Heimatringe der Farben, u Drehröhre, g gesperrte Schalen, rs Rückseite des Wendebretts, mit [gemeinsame Farbe, Röhre hinten], e untere Röhren der Doppeldecker, m Farben, die den Magneten laden (0 = geladen), x Schlüsselmurmel [Röhre, Platz],
// nach wartende Röhren im Glastunnel, i Stahlkugeln [Röhre, Platz], n Ketten [Röhre, Platz, Röhre, Platz], sol geprüfte Lösung (Röhrennummern), q Gewinnquote bei planlosem Tippen (ab 501: Anteil fertiger Farben des Testspielers mensch)
export const LEVELS = [\n`;
if (!isMainThread) parentPort.on('message', ([i, limit]) => parentPort.postMessage(search(i, limit)));
else { // Arbeit auf alle Prozessorkerne verteilen
  const only = process.argv.slice(2).map(Number), ANZAHL = 100 + TAB.length * 10, out = OLD.slice(0, ANZAHL), todo = Array.from({ length: ANZAHL }, (_, i) => i).filter(i => only.length ? only.includes(i + 1) : !OLD[i]); let open = todo.length;
  const save = () => writeFileSync(new URL('../levels.js', import.meta.url), HEAD + Array.from(out, l => '  ' + JSON.stringify(l ?? null)).join(',\n') + '\n];\n');
  for (let k = 0; k < cpus().length; k++) {
    const w = new Worker(new URL(import.meta.url)), next = () => { if (todo.length) { const i = todo.shift(); w.postMessage([i, only.length && only.length < 12 ? 90000 : i < 100 ? 6000 : i < 500 ? 16000 : 60000]); } else w.terminate(); };
    w.on('message', ([i, lv, text]) => { out[i] = lv; console.log(text); save(); if (!--open) console.log('fertig'); next(); }); next();
  }
}
