// Regeltests an kleinen, von Hand gebauten Brettern
import assert from 'node:assert/strict';
import { alle, umfaerben, neigung, copy, frei, make, tap, lost, canTap, rest, settled, won, sackgasse, step, col, STONE, ICE, HID, DS, barred } from '../core.js';
const go = (lv, taps, ph = 0) => { const g = make({ s: 'oval', c: 5, ...lv }, ph); for (const t of taps) { assert.ok(tap(g, t), 'Zug ' + t); rest(g); } return g; }, colors = a => a.map(col).join('');
for (let ph = 0; ph < 20; ph += 1.7) {
  let g = go({ t: [[1, 2], [], [], [3, 2], [], [1]] }, [0], ph); assert.equal(colors(g.tubes[3]), '322', 'passende vor leerer Röhre');
  g = go({ k: [4, 3, 3, 3, 4, 3], t: [[1, 2], [], [], [], [], []] }, [0], ph); assert.equal(colors(g.tubes[4]), '2', '4er vor 3er');
  // Einbahn: gleiche Farbe liegt oben, trotzdem kommt nichts hinein
  g = go({ r: [0, 0, 0, 1, 0, 0], t: [[1, 2], [3], [3], [3, 2], [3], []] }, [0], ph); assert.equal(colors(g.tubes[3]), '32'); assert.equal(colors(g.tubes[5]), '2');
  // Verborgen: erst nach Farbe 1 da, bringt ihr Eis mit
  const lv = { v: [0, 0, 0, 1, 0, 0], t: [[2, 1], [1, 1, 1], [2, 2], [3, 3 + ICE], [2], [3, 3]] };
  g = make({ s: 'oval', c: 5, ...lv }, ph); assert.equal(canTap(g, 3), false); tap(g, 0); rest(g); assert.equal(g.done, 1); assert.equal(g.veil[3], 0); assert.ok(g.tubes[3][1] & ICE, 'Eis bleibt');
  // Steine: einer weniger je fertiger Röhre
  g = go({ b: 2, t: [[2, 1], [1, 1, 1], [2, 2, 2], []] }, [0], ph); assert.equal(g.cups.filter(m => m === STONE).length, 1);
  // Zwillinge kippen beide, egal welche man antippt; ist einer leer, kippt der andere allein
  g = go({ z: [2, 1, 0, 0, 0, 0], t: [[3, 1], [3, 2], [], [], [], []] }, [1], ph); assert.equal(colors(g.tubes[0]) + colors(g.tubes[1]), '33');
  g = go({ z: [2, 1, 0, 0, 0, 0], t: [[], [3, 2], [], [], [], []] }, [0], ph); assert.equal(g.tubes[1].length, 1);
  // Feste Reihenfolge: Farbe 1 ist zuerst vollständig, wartet aber auf Farbe 2 und wird dann mit verschlossen
  g = go({ a: [2, 1], t: [[3, 1], [1, 1, 1], [2, 2, 2], [3, 3, 2], [3], []] }, [0], ph); assert.equal(g.done, 0); assert.equal(canTap(g, 1), false); tap(g, 3); rest(g); assert.equal(g.done, 2);
  // Klappe: im ersten Zug offen, danach zu, danach wieder offen; zu nimmt und gibt sie nichts
  g = go({ f: [0, 1, 0, 0, 0, 0], t: [[3, 2], [3, 2], [], [], [], []] }, [0], ph); assert.equal(colors(g.tubes[1]), '322'); assert.equal(g.flap[1], 2); assert.equal(canTap(g, 1), false); tap(g, 0); rest(g); assert.equal(canTap(g, 1), true);
  // Drehröhre: dreht sich nach dem eigenen Kippen um, wenn alles liegt; fremde Züge drehen sie nicht
  g = go({ u: [1, 0, 0, 0, 0, 0], t: [[1, 3, 4, 2], [4], [], [3, 2], [], [4, 1]] }, [0], ph); assert.equal(colors(g.tubes[0]), '431'); tap(g, 5); assert.equal(g.due[0], 0); rest(g); assert.equal(colors(g.tubes[0]), '4311'); tap(g, 0); assert.equal(canTap(g, 0), false); rest(g); assert.equal(colors(g.tubes[0]), '34');
  // Verdecktes am Boden wird nach dem Drehen sichtbar, Eis dort sperrt
  g = go({ u: [1, 0, 0, 0, 0, 0], t: [[1 + HID, 3, 2], [], [], [], [], []] }, [0], ph); assert.equal(g.tubes[0].at(-1) & HID, 0); g = go({ u: [1, 0, 0, 0, 0, 0], t: [[1 + ICE, 3, 2], [], [], [], [], []] }, [0], ph); assert.equal(canTap(g, 0), false);
  // Wachsende Bahn: gesperrte Schalen nehmen nichts auf und öffnen sich mit ihrer Farbe
  g = make({ s: 'oval', c: 3, g: [1, 2], t: [[4, 1], [1, 1, 1], [3, 2], [4, 3], [2, 4], [3, 4]] }, ph); assert.equal(g.cups.filter(m => !m).length, 1); tap(g, 0); rest(g); assert.equal(g.done, 1); assert.deepEqual(g.cups.map(barred).filter(Boolean), [2]); assert.equal(g.cups.filter(m => !m).length, 2);
  g = make({ s: 'doppel', c: 3, g: [1, 2], y: [1, 2], t: [[1, 2], [], [], [], [], [], [], []] }, ph); assert.deepEqual([0, 3].map(o => g.cups.slice(o, o + 3).map(barred).find(Boolean)), [1, 2]);
  // Durchlaufröhre: Neues kommt hinten hinein, gekippt wird vorn, beide Enden sind sichtbar
  g = go({ l: [0, 0, 0, 1, 0, 0], t: [[1, 2], [3], [3], [2 + HID, 3 + HID, 4], [3], []] }, [0], ph); assert.equal(colors(g.tubes[3]), '2234'); assert.equal(g.tubes[3][2] & HID, HID); assert.equal(g.tubes[3][1] & HID, 0); tap(g, 3); rest(g); assert.equal(colors(g.tubes[3]), '223'); assert.equal(colors(g.tubes[5]), '4');
  // Sammelglas: nur was nirgends passt, rollt hinein; beim Kippen sucht alles neu, ein Rest kommt zurück
  g = go({ c: 3, j: 2, t: [[5, 4, 1, 2], [3], [3], [3], [3], [4, 3]] }, [0], ph); assert.equal(colors(g.jar), '2'); assert.equal(g.cups.some(Boolean), false); tap(g, 0); rest(g); assert.equal(colors(g.jar), '21'); assert.equal(canTap(g, 7), true); tap(g, 0); rest(g); assert.equal(colors(g.jar), '21'); assert.equal(g.cups.filter(Boolean).length, 1); assert.equal(canTap(g, 7), true);
  g = go({ c: 3, j: 2, t: [[4, 1, 2], [3], [3], [3], [3], [4, 3]] }, [0, 0, 5, 5], ph); assert.ok(g.tubes.flat().length + g.jar.length + g.cups.filter(Boolean).length === 9);
  // Glas bei knapper Bahn: ein freier Platz genügt, das Älteste kommt zuerst, und nichts bleibt hängen
  g = make({ s: 'oval', c: 2, j: 2, t: [[5, 4, 1, 2], [3], [3], [3], [3], [4, 3]] }, ph); for (const t of [0, 0, 0]) { tap(g, t); rest(g); } assert.equal(colors(g.jar), '21'); assert.equal(g.cups.filter(Boolean).length, 1); tap(g, 7); rest(g); assert.equal(colors(g.jar), '14'); assert.equal(colors(g.cups.filter(Boolean)), '2');
  g = make({ s: 'oval', c: 2, j: 2, t: [[5, 4, 1, 2], [3], [3], [3], [3], [4, 3]] }, ph); for (const t of [0, 0]) { tap(g, t); rest(g); } tap(g, 7); tap(g, 0); let w = 0; while (!settled(g) && w++ < 6000) step(g, DS); assert.ok(w < 6000, 'Glas bleibt nicht hängen'); assert.equal(g.tubes.flat().length + g.jar.length + g.cups.filter(Boolean).length, 10);
  // Abstellgleis: Mit Signal fährt der nächste Kippzug dorthin, obwohl eine Röhre passt; danach sucht alles wieder normal
  g = make({ s: 'oval', c: 3, p: 4, t: [[1, 2, 2, 2], [3], [6, 2], [], [3], [4, 5]], k: [5, 4, 5, 4, 4, 4] }, ph); tap(g, 8); assert.equal(g.sig, 1); assert.equal(g.moves, 0); tap(g, 0); rest(g); assert.equal(colors(g.park), '222'); assert.equal(g.sig, 0); assert.equal(g.tubes[2].length, 2); tap(g, 5); rest(g); assert.equal(colors(g.tubes[3]), '5');
  { let k = 0; while (g.park.length && k++ < 4) { assert.ok(tap(g, 8)); rest(g); } } assert.equal(colors(g.tubes[2]), '62222');
  for (let w = 0; w < 40; w += 6) { g = make({ s: 'oval', c: 2, p: 4, t: [[1, 2, 2], [3, 4], [5, 6], [3], [3], [4, 5]] }, ph); for (const t of [8, 0, 1, 5, 8, 2]) { tap(g, t); for (let i = 0; i < w; i++) step(g, DS); } let q = 0; while (!settled(g) && q++ < 6000) step(g, DS); assert.ok(q < 6000, 'Gleis bleibt hängen'); }
  // Doppeldecker: Die untere Röhre kommt hoch, wenn die obere am Ende des Zuges leer ist, oder wenn sie fertig ist
  g = make({ s: 'oval', c: 4, t: [[1], [1, 1], [3], [4], [5], []], e: [[2, 3], 0, 0, 0, 0, 0] }, ph); tap(g, 0); rest(g); assert.equal(colors(g.tubes[0]), '23'); assert.equal(g.deck[0], null); assert.equal(colors(g.tubes[1]), '111');
  g = make({ s: 'oval', c: 4, t: [[1], [1, 1, 1], [3], [4], [5], []], e: [0, [2, 3], 0, 0, 0, 0] }, ph); tap(g, 0); rest(g); assert.equal(g.done, 1); assert.equal(g.lock[1], false); assert.equal(colors(g.tubes[1]), '23'); assert.equal(won(g), false);
  // Findet die Murmel nichts anderes, kreist sie weiter, die untere Röhre kommt trotzdem hoch
  g = make({ s: 'oval', c: 4, t: [[1], [2], [3], [4], [5], [6]], e: [[2, 3], 0, 0, 0, 0, 0] }, ph); tap(g, 0); rest(g); assert.equal(colors(g.tubes[0]), '23'); assert.equal(g.deck[0], null); assert.equal(g.cups.filter(Boolean).length, 1);
  { const pr = g => { const i = sackgasse(g); let r; do r = i.next(); while (!r.done); return r.value; }; assert.equal(pr(rest(make({ s: 'oval', c: 3, t: [[1, 1, 1], [2, 2], [3, 3, 3], [2, 2, 4], [4, 4, 1], [3, 4]] }, ph))), false); assert.equal(pr(rest(make({ s: 'oval', c: 3, t: [[1, 1], [1, 1], [2, 2], [2, 2], [3, 3], [3, 3]], r: [1, 1, 1, 1, 1, 1] }, ph))), true); }
  // Magnet: lädt sich mit seiner Farbe auf und holt vier Murmeln von überall, auch aus Eis, unter einer Klappe und aus der unteren Röhre
  g = make({ s: 'oval', c: 4, m: [1], v: [0, 0, 0, 5, 0, 0], e: [[2, 3], 0, 0, 0, 0, 0], t: [[1, 4], [1, 1, 1], [3, 2, 6 + ICE], [2, 5], [7, 2 + ICE], []] }, ph); assert.equal(canTap(g, 9), false); tap(g, 0); rest(g); tap(g, 0); rest(g); assert.equal(g.mag, 1); assert.equal(colors(g.tubes[0]), '23');
  assert.ok(tap(g, 9)); assert.equal(g.arm, 1); assert.ok(tap(g, 4)); rest(g); assert.equal(g.done, 2); assert.equal(g.mag, 0); assert.equal(g.arm, 0); assert.ok(!g.tubes.flat().some(m => col(m) === 2)); assert.equal(colors(g.tubes[3]), '5'); assert.equal(canTap(g, 9), false);
  // Schlüsselmurmel: Liegt sie frei, geht der abgeschlossene Bereich auf, vorher nicht; holt sie der Magnet, geht er auch auf
  { const lv = { s: 'oval', c: 5, v: [0, 0, 0, 99, 99, 0], x: [0, 0], t: [[1, 4, 2], [2], [4], [3, 1], [1, 3], []] }; g = make(lv, ph); assert.equal(canTap(g, 3), false); tap(g, 0); rest(g); assert.equal(g.veil[3], 99); tap(g, 0); rest(g); assert.equal(g.key, 0); assert.deepEqual(g.veil.filter(Boolean), []); assert.equal(canTap(g, 3), true); assert.equal(colors(g.tubes[0]), '1');
    g = make({ ...lv, m: [0], t: [[1, 4, 2], [2, 1], [4], [3, 1], [1, 3], []] }, ph); tap(g, 9); assert.ok(tap(g, 1)); rest(g); assert.equal(g.key, 0); assert.deepEqual(g.veil.filter(Boolean), []); }
  // Stahlkugel: belegt zwei Schalen, kippt nicht bei nur einer freien, und gibt beide wieder frei
  g = make({ s: 'oval', c: 3, i: [[0, 1]], t: [[1, 2], [3, 8], [4], [5], [6], [7]] }, ph); assert.ok(tap(g, 0)); rest(g); assert.equal(frei(g), 1); assert.equal(g.cups.filter(m => m > 0).length, 1); assert.equal(canTap(g, 1), true); tap(g, 1); rest(g); assert.equal(frei(g), 0);
  g = make({ s: 'oval', c: 2, i: [[0, 1]], t: [[1, 2], [3, 8], [4], [5], [6], [7]] }, ph); tap(g, 1); rest(g); assert.equal(canTap(g, 0), false, 'nur eine Schale frei');
  g = make({ s: 'oval', c: 2, i: [[0, 1]], t: [[1, 2], [3], [4, 2], [5], [6], [7]] }, ph); assert.ok(tap(g, 0)); rest(g); assert.equal(colors(g.tubes[2]), '422'); assert.equal(frei(g), 2);
  // Mitten in der Gruppe wartet sie, bis die Murmeln vor ihr gelandet sind; passt nichts, bleibt sie in der Röhre
  g = make({ s: 'oval', c: 2, i: [[0, 1]], t: [[1, 2, 2], [3], [4, 2], [5], [6], [7]] }, ph); tap(g, 0); rest(g); assert.equal(colors(g.tubes[2]), '4222'); assert.equal(frei(g), 2);
  g = make({ s: 'oval', c: 2, i: [[0, 1]], t: [[1, 2, 2], [3], [4], [5], [6], [7]] }, ph); tap(g, 0); rest(g); assert.equal(colors(g.tubes[0]), '122'); assert.equal(frei(g), 2); // die erste rollt zurück
  // Holt der Magnet sie von der Bahn, sind beide Schalen frei; hastiges Tippen lässt nichts hängen
  g = make({ s: 'oval', c: 3, m: [0], i: [[0, 1]], t: [[1, 2], [3, 2], [4, 2], [5, 2], [6], [7]], r: [0, 1, 1, 1, 0, 0] }, ph); tap(g, 0); rest(g); assert.equal(frei(g), 1); tap(g, 9); assert.ok(tap(g, 1)); rest(g); assert.equal(frei(g), 3); assert.equal(g.done, 1);
  for (let w = 0; w < 40; w += 3) { g = make({ s: 'oval', c: 3, i: [[0, 1], [2, 1]], t: [[1, 2, 2], [3, 4], [5, 6], [3], [3], [4, 5]] }, ph); for (const t of [0, 2, 1, 5, 0]) { tap(g, t); for (let i = 0; i < w; i++) step(g, DS); } let q = 0; while (!settled(g) && q++ < 6000) step(g, DS); assert.ok(q < 6000, 'Stahlkugel hängt'); assert.equal(g.cups.filter(m => m < 0).length, g.cups.filter(m => m > 0 && g.heavy.includes(m >> 6)).length); }
  // Kettenmurmeln: Röhre gesperrt, bis beide vorn liegen; dann ist die Kette für immer offen
  g = make({ s: 'oval', c: 4, n: [[0, 1, 1, 0]], t: [[1, 2], [3, 4], [5, 4], [6, 1], [7], [8]] }, ph); assert.equal(canTap(g, 0), false, 'Kette hält'); tap(g, 1); rest(g); assert.equal(colors(g.tubes[2]), '544'); assert.equal(g.chains.length, 0); assert.equal(canTap(g, 0), true); assert.equal(canTap(g, 1), true);
  // Gleiche Farbe davor verdeckt sie (Volker, Level 552): Die Kette hält, bis beide ganz vorn liegen. Auf eine Kettenmurmel rollt nichts
  g = make({ s: 'oval', c: 4, n: [[0, 0, 1, 0]], t: [[2, 2], [3, 4], [5, 4], [6], [7], []] }, ph); tap(g, 1); rest(g); assert.equal(colors(g.tubes[1]), '3'); assert.equal(g.chains.length, 1, 'Ende noch verdeckt'); tap(g, 0); rest(g); assert.equal(g.chains.length, 0); assert.equal(colors(g.tubes[0]), '22', 'nach dem Aufspringen rollt sie zurück');
  g = make({ s: 'oval', c: 4, n: [[0, 0, 1, 0]], t: [[2], [3, 4], [5, 2], [6], [7], [8]] }, ph); tap(g, 2); rest(g); assert.equal(colors(g.tubes[0]), '2', 'nichts rollt auf die Kette'); assert.equal(g.chains.length, 1);
  // Der Magnet holt eine der beiden: Die andere ist sofort frei
  g = make({ s: 'oval', c: 4, m: [0], n: [[0, 1, 1, 0]], t: [[1, 2], [3, 4], [5, 2], [6, 2], [7, 2], [8]] }, ph); tap(g, 9); tap(g, 2); rest(g); assert.equal(g.done, 1); assert.equal(g.chains.length, 0);
  // Wird eine Farbe samt Kettenmurmel fertig, geht die Kette auch auf
  g = make({ s: 'oval', c: 4, n: [[0, 0, 1, 0]], t: [[2, 2, 2], [3, 4], [5, 2], [6], [7], [8]] }, ph); tap(g, 2); rest(g); assert.equal(g.done, 1); assert.equal(g.chains.length, 0);
  // Glastunnel: Die nächste Röhre nimmt genau den Platz der fertigen ein, aber erst, wenn alles liegt; gewonnen ist erst, wenn der Tunnel leer ist
  g = make({ s: 'oval', c: 4, nach: [[1, 3, 3, 1], [1, 3, 3, 1]], t: [[2, 2, 2], [4, 2], [4, 4], [4], [], []] }, ph); { const wo = []; tap(g, 1); while (!settled(g)) step(g, DS, (e, t) => { if (e === 'nach') { wo.push(t); assert.equal(g.cups.some(m => m > 0 && (m & 15) === 2), false); } }); assert.deepEqual(wo, [0]); assert.equal(colors(g.tubes[0]), '1331'); assert.equal(g.lock[0], false); assert.equal(g.nach.length, 1); assert.equal(g.done, 1); assert.equal(won(g), false); }
  tap(g, 2); tap(g, 3); rest(g); assert.equal(g.done, 2); assert.equal(g.nach.length, 0); assert.equal(g.tubes.filter(a => colors(a) === '1331').length, 2); assert.equal(canTap(g, 0), true);
  // Der Magnet holt Murmeln auch aus dem Tunnel; dann rückt nichts nach, weil keine Röhre fertig ist
  g = make({ s: 'oval', c: 4, m: [0], nach: [[1, 3, 3, 1]], t: [[1], [1], [3], [3], [], []] }, ph); tap(g, 9); tap(g, 0); rest(g); assert.equal(g.done, 1); assert.equal(g.nach.length, 1); assert.equal(colors(g.nach[0]), '33');
  // Stahlkugel vorn in einer Dreiergruppe, drei Schalen (Level 640): Die ganze Gruppe zieht um, nichts bleibt liegen
  g = make({ s: 'oval', c: 3, i: [[0, 3]], t: [[1, 2, 2, 2], [3], [4], [5], [6], []] }, ph); tap(g, 0); rest(g); assert.equal(colors(g.tubes[0]), '1'); assert.equal(colors(g.tubes[5]), '222'); assert.equal(frei(g), 3);
  // Ohne freie Röhre bleibt alles beim Alten, und nichts hängt
  g = make({ s: 'oval', c: 3, i: [[0, 3]], t: [[1, 2, 2, 2], [3], [4], [5], [6], [7]] }, ph); tap(g, 0); rest(g); assert.equal(colors(g.tubes[0]), '1222'); assert.equal(frei(g), 3);
  // Doppelring: Die Weiche zeigt anfangs auf den ersten Ring (Röhren 0-3), umgestellt auf den zweiten (4-7)
  const dl = { s: 'doppel', c: 3, t: [[1, 2], [3, 1], [3, 1], [], [2], [3, 2], [1], []] };
  g = make(dl, ph); tap(g, 0); rest(g); assert.equal(colors(g.tubes[3]), '2');
  g = make(dl, ph); tap(g, 8); tap(g, 0); rest(g); assert.equal(g.tubes[3].length, 0); assert.equal(g.tubes[4].length + g.tubes[5].length, 4);
  g = make(dl, ph); tap(g, 4); rest(g); assert.equal(colors(g.tubes[0]), '122', 'vom zweiten auf den ersten Ring');
  // Umstellen während der Fahrt ändert für Murmeln, die schon unterwegs zu einer Röhre sind, nichts
  for (const w of [1, 9, 25, 40]) { g = make(dl, ph); tap(g, 0); for (let i = 0; i < w; i++) step(g, DS); tap(g, 8); rest(g); assert.equal(colors(g.tubes[3]), '2', 'Umstellen nach ' + w); }
  // Ist der angezeigte Ring voll, wird nichts angenommen; nach dem Umstellen geht es auf dem eigenen Ring. Es kippen nur so viele, wie Platz haben
  g = make({ s: 'doppel', c: 2, t: [[1, 2], [3, 4], [9, 3, 3, 3], [5], [6, 7], [6, 8], [6], [6]] }, ph); for (const t of [8, 0, 1]) { assert.ok(tap(g, t)); rest(g); } assert.equal(colors(g.cups.slice(2).filter(Boolean)).split('').sort().join(''), '24'); assert.equal(canTap(g, 2), false); tap(g, 8); rest(g); assert.equal(g.cups.slice(0, 2).some(Boolean), false); assert.ok(tap(g, 2)); rest(g); assert.equal(g.done, 1);
  // Kreisende Murmeln wechseln, sobald auf dem angezeigten Ring etwas passt, auch wenn er voll ist (dann im Tausch)
  g = make({ s: 'doppel', c: 2, t: [[1, 2], [3, 4], [9, 5], [5], [6, 7], [6, 8], [6, 2], [6]] }, ph); for (const t of [0, 1]) { tap(g, t); rest(g); } assert.equal(g.cups.slice(0, 2).every(Boolean), true); tap(g, 8); rest(g); assert.equal(colors(g.tubes[6]), '622'); assert.equal(g.cups.filter(Boolean).length, 1);
  // Drei gleiche kippen vollständig hinüber, auch wenn nur ein Platz frei ist und drüben eine Röhre wartet; ein voller eigener Ring versperrt den Weg nicht
  g = make({ s: 'doppel', c: 2, t: [[9, 3, 3, 3], [1], [1], [1], [6, 4], [6, 3], [5], [6]] }, ph); tap(g, 8); tap(g, 4); rest(g); tap(g, 0); rest(g); assert.equal(colors(g.tubes[5]) + colors(g.tubes[0]), '63339');
  g = make({ s: 'doppel', c: 2, t: [[1, 2], [1, 4], [9, 7], [5], [6, 8], [6], [6], [6]] }, ph); for (const t of [0, 1, 8, 4]) { assert.ok(tap(g, t)); rest(g); } assert.equal(g.cups.filter(Boolean).length, 3); assert.ok(tap(g, 2)); rest(g); assert.equal(g.tubes[2].length, 1); assert.ok(g.cups.slice(2).some(m => col(m) === 7), 'gekippte Murmel auf dem Zielring');
  // Schnell auf beiden Ringen getippt: Röhren mit entgegengesetztem Ziel blockieren sich nicht
  for (let w = 0; w < 30; w += 5) { g = make({ s: 'doppel', c: 2, t: [[1, 2], [1, 4, 4], [9, 7], [5], [6, 8, 8], [6, 3], [6], [6]] }, ph); tap(g, 0); for (const t of [4, 8, 1]) { for (let i = 0; i < w; i++) step(g, DS); tap(g, t); } let q = 0; while (!settled(g) && q++ < 6000) step(g, DS); assert.ok(q < 6000, 'blockiert sich'); }
  // Heimat: vier gleiche schließen nur auf dem richtigen Ring (Farbe 1 gehört auf den zweiten) und lassen sich sonst weiterkippen
  g = make({ s: 'doppel', c: 5, y: [2, 1], t: [[2, 1], [1, 1, 1], [2, 2, 2], [], [], [], [], []] }, ph); tap(g, 0); rest(g); assert.equal(g.done, 0); tap(g, 8); assert.ok(tap(g, 1)); rest(g); assert.equal(g.done, 1);
}
// Wippe: Röhre 0 (3 Murmeln) ist schwerer als Röhre 1 (2, vorn eine 3 ohne Ziel); nur sie kippt. Danach ist die andere Seite schwerer
for (let ph = 0; ph < 12; ph += 1.7) {
  const lv = { s: 'oval', c: 4, wi: [2, 1, 0, 0, 0, 0], t: [[1, 2, 2], [2, 3], [1], [1, 3, 3, 2], [], [3]].map((a, i) => i === 5 ? [] : a) }; let g = make(lv, ph);
  assert.equal(neigung(g, 0), 1); assert.equal(neigung(g, 1), -1); assert.ok(!canTap(g, 1)); assert.ok(tap(g, 0)); assert.ok(!canTap(g, 0) && !canTap(g, 1), 'erst wenn alles liegt'); rest(g);
  assert.equal(g.tubes[0].length, 1); assert.equal(neigung(g, 1), 1); assert.ok(canTap(g, 1));
  g = make({ ...lv, t: [[1, 2], [2, 1], [1], [1, 2, 2], [], []] }, ph); assert.equal(neigung(g, 0), 0); assert.ok(canTap(g, 0) && canTap(g, 1));
  g = make({ ...lv, t: [[1, 2], [2, 1], [1], [1, 2, 2], [], []], i: [[0, 1]] }, ph); assert.equal(neigung(g, 0), 1, 'Stahlkugel wiegt doppelt');
  // Leichtere Seite: frei, wenn ihre vorderste Murmel direkt zu einer gleichfarbigen kann oder wenn sonst nichts mehr geht
  g = make({ ...lv, t: [[1, 2, 3], [3, 2], [4, 2], [1, 4], [], []] }, ph); assert.equal(neigung(g, 1), -1); assert.ok(canTap(g, 1)); assert.ok(tap(g, 1)); rest(g); assert.equal(colors(g.tubes[2]), '422');
  g = make({ s: 'oval', c: 4, wi: [2, 1, 0, 0, 0, 0], n: [[0, 2, 2, 0]], t: [[1, 1, 3], [3, 2], [4, 1], [], [], []] }, ph); assert.equal(canTap(g, 0), false); assert.equal(canTap(g, 1), false); assert.ok(canTap(g, 2));
  g = make({ s: 'oval', c: 4, wi: [2, 1, 0, 0, 0, 0], n: [[0, 2, 1, 0]], t: [[1, 1, 3], [3, 2], [], [], [], []] }, ph); assert.ok(canTap(g, 1), 'gibt nach');
  g = make(lv, ph); g.lock[0] = true; assert.equal(neigung(g, 1), 0, 'eingerastet');
}
// Wechselschloss: nimmt immer nur die angezeigte Farbe; wird sie woanders fertig, springt es weiter, nach der letzten ist die Röhre frei
for (let ph = 0; ph < 12; ph += 1.7) {
  let ev = [], g = make({ s: 'dreieck', c: 4, ws: [0, 0, 0, 0, 0, 0, 0, [1, 2]], t: [[3, 1, 1], [1, 1], [2, 2, 2], [3, 3], [2], [3], [4, 4], []] }, ph); assert.ok(tap(g, 6)); rest(g); assert.equal(colors(g.tubes[7]), '', 'andere Farben nie');
  assert.equal(colors(g.tubes[6]), '44', 'die 4 rollt zurück'); assert.ok(tap(g, 0)); while (!settled(g)) step(g, DS, e => { if (e === 'wechsel') ev.push(e); });
  assert.equal(g.done, 1); assert.equal(ev.length, 1); assert.deepEqual(g.wechsel[7], [2]); assert.equal(g.only[7], 2); assert.ok(tap(g, 4)); rest(g); if (g.done < 2) { assert.ok(tap(g, 2)); rest(g); } assert.equal(g.wechsel[7], 0); assert.equal(g.only[7], 0, 'beide fertig: frei');
  g = make({ s: 'oval', c: 1, ws: [0, 0, 0, 0, 0, [1, 2]], t: [[1, 1, 1, 3], [1, 2, 1, 2], [2, 1, 2, 1], [1, 2, 1, 4], [2, 1, 2, 4], []], r: [1, 0, 0, 0, 0, 0] }, ph); assert.ok(tap(g, 0)); rest(g); assert.equal(colors(g.tubes[5]), '', 'auch bei voller Bahn nicht');
  // Wird die Farbe im Wechselschloss selbst fertig, verschwindet das Schild, statt auf die nächste Farbe zu springen
  g = make({ s: 'oval', c: 4, ws: [0, 0, 0, 0, 0, [1, 2]], t: [[3, 1], [2, 3], [2, 3], [2, 3], [2], [1, 1, 1]] }, ph); assert.ok(tap(g, 0)); rest(g); assert.ok(g.lock[5]); assert.equal(g.wechsel[5], 0); assert.equal(g.only[5], 0);
  // Sperrfarbe: alles außer dieser einen, bis sie fertig ist
  g = make({ s: 'oval', c: 4, nf: [0, 0, 0, 0, 0, 1], t: [[2, 1], [3, 4], [1, 1, 1], [2, 2, 2, 3], [3, 4, 3], []] }, ph); const h = copy(g); h.tubes[2] = [h.tubes[2][0], ...h.tubes[4].splice(0, 1)]; assert.ok(tap(h, 0)); rest(h); assert.equal(colors(h.tubes[5]), ''); assert.ok(h.cups.some(m => (m & 15) === 1));
  assert.ok(tap(h, 1)); rest(h); assert.equal(colors(h.tubes[5]), '4'); assert.ok(tap(g, 0)); rest(g); assert.equal(g.done, 1); assert.equal(g.nie[5], 0);
  // Farbplatz: nur für seine Farbe, sie nimmt ihn zuerst und verlässt ihn zuletzt; danach ist er frei
  const F = { s: 'oval', r: [1, 1, 1, 1, 0, 1], c: 2, fp: [1], t: [[1, 2, 3], [1, 2, 4], [2, 3, 1, 1], [3, 3, 2, 1], [4, 4, 4, 2], []] }; g = make(F, ph); assert.ok(tap(g, 0)); rest(g); assert.equal(g.cups.filter(Boolean).length, 1); assert.ok(!canTap(g, 1), 'der Farbplatz bleibt der 4 versperrt'); assert.ok(canTap(g, 2)); assert.ok(tap(g, 2)); rest(g);
  assert.equal(colors(g.tubes[2]), '231', 'nur eine 1 hat Platz'); assert.equal(g.cups[g.eigen.indexOf(1)] & 15, 1);
  g = make({ ...F, c: 3 }, ph); assert.ok(tap(g, 2)); rest(g); assert.equal(g.cups.filter(Boolean).length, 2); assert.equal(g.cups[g.eigen.indexOf(1)] & 15, 1, 'der Farbplatz ist immer dabei');
  g = make({ s: 'oval', c: 2, fp: [1], t: [[2, 1, 1], [1, 1], [2, 2, 2], [], [], []] }, ph); assert.ok(tap(g, 0)); rest(g); assert.equal(g.done, 1); assert.ok(g.eigen.every(p => !p), 'Farbe fertig: Platz frei');
}
// Wendebrett: Vorn sind 1 und 2 fertig, dann dreht es sich; die beiden 3er von vorn liegen hinten in Röhre 4, Zähler und fertige Farben bleiben
for (let ph = 0; ph < 12; ph += 1.7) {
  const lv = { s: 'oval', c: 5, t: [[1, 1, 1], [2, 2, 2], [3, 1], [3, 2], [], []], mit: [3, 4], rs: { s: 'quadrat', c: 4, t: [[4, 4, 3], [4, 4], [3], [], [], [], [], []] } };
  let g = make(lv, ph), vor, ev = []; assert.equal(alle(lv).length, 16); assert.ok(tap(g, 2)); rest(g); assert.equal(g.done, 1); assert.ok(g.hinten); vor = copy(g);
  assert.ok(tap(g, 3)); let q = 0; while (!settled(g) && q++ < 6000) step(g, DS, (e, t, n) => ev.push([e, t, n])); assert.deepEqual(ev.filter(e => e[0] === 'wende'), [['wende', 4, 2]]);
  assert.equal(g.tr.shape, 'quadrat'); assert.equal(g.done, 2); assert.equal(g.moves, 2); assert.equal(colors(g.tubes[4]), '33'); assert.ok(!won(g) && !g.hinten);
  assert.ok(vor.hinten && vor.tr.shape === 'oval' && vor.tubes[3].length === 2, 'Zurück über das Umdrehen'); assert.ok(tap(vor, 3)); rest(vor); assert.equal(vor.tr.shape, 'quadrat');
  for (const t of [0, 2, 1]) { assert.ok(tap(g, t)); rest(g); } assert.ok(won(g)); assert.equal(g.done, 4);
  // Beide Röhren gleichzeitig getippt: dasselbe Ergebnis
  g = make(lv, ph); tap(g, 2); tap(g, 3); rest(g); assert.equal(g.tr.shape, 'quadrat'); assert.equal(colors(g.tubes[4]), '33');
}
// Drehteller: nur die vordere Röhre hat Anschluss; Drehen zählt nicht als Zug und geht nur, wenn alles liegt; ist die vordere fertig, kommt die hintere nach vorn
for (let ph = 0; ph < 12; ph += 1.7) {
  const lv = { s: 'quadrat', c: 4, dt: [2, -1, 0, 0, 0, 0, 0, 0], t: [[3, 1, 1, 1], [2, 2, 2], [3, 1], [3, 2], [3], [], [], []] }, D = 12; let g = make(lv, ph);
  assert.ok(!canTap(g, 1)); assert.ok(tap(g, 3)); assert.ok(!canTap(g, D), 'erst wenn alles liegt'); rest(g); assert.equal(colors(g.tubes[1]), '222', 'hinten rollt nichts hinein'); assert.equal(colors(g.tubes[0]), '3111');
  g = make(lv, ph); assert.ok(tap(g, D)); assert.equal(g.moves, 0); rest(g); assert.equal(colors(g.tubes[0]), '222'); assert.ok(!canTap(g, 1)); assert.ok(tap(g, 3)); rest(g); assert.equal(g.done, 1);
  assert.equal(colors(g.tubes[0]), '3111', 'die hintere kommt nach vorn'); assert.equal(g.disc[0], 0); assert.ok(!canTap(g, D) && !canTap(g, 1)); assert.ok(tap(g, 0)); rest(g); assert.equal(g.done, 1); assert.ok(tap(g, 2)); rest(g); assert.equal(g.done, 2);
  // Eine Farbe auf beiden Seiten: Nach dem Kippen dreht sich der Teller von selbst
  for (const [a, b] of [[1, 3], [3, 1], [2, 2]]) { g = make({ ...lv, t: [Array(a).fill(1), Array(b).fill(1), [2, 3], [2, 3], [], [], [], []] }, ph); assert.ok(tap(g, 0)); rest(g); assert.equal(g.done, 1); }
  // Kreist eine passende Murmel, rollt sie nach dem Drehen hinein. Verloren ist erst, wenn auch Drehen nicht hilft
  g = make({ s: 'quadrat', c: 1, dt: [2, -1, 0, 0, 0, 0, 0, 0], r: [0, 0, 0, 1, 1, 1, 1, 1], t: [[3, 4, 3, 4], [2, 1, 1], [3, 4, 3, 1], [], [], [], [], []] }, ph); assert.ok(tap(g, 2)); rest(g); assert.equal(g.cups[0] & 15, 1); assert.ok(!lost(g)); assert.ok(tap(g, D)); rest(g); assert.equal(colors(g.tubes[0]), '2111');
  g = make({ s: 'quadrat', c: 1, dt: [2, -1, 0, 0, 0, 0, 0, 0], r: [0, 0, 0, 1, 1, 1, 1, 1], t: [[3, 4, 3, 4], [2, 3, 2, 3], [3, 4, 3, 1], [], [], [], [], []] }, ph); tap(g, 2); rest(g); assert.ok(lost(g));
}
// Umfärben: jede Musterlösung löst das Level auch in anderen Farben, Paare und gemeinsame Farbe bleiben erkennbar
const { LEVELS } = await import('../levels.js');
LEVELS.forEach((lv, i) => {
  for (let r = 0; r < 3; r++) {
    const u = umfaerben(lv), art = l => { const f = [...new Set(alle(l).map(m => m & 15))]; return [f.length, f.filter(c => c > 10).length, f.filter(c => c > 10 && f.includes(c - 10)).length].join(); };
    assert.equal(art(u), art(lv), 'Level ' + (i + 1)); assert.ok(alle(u).every(m => (m & 15) > 0 && (m & 15) < 15)); if (u.mit) assert.ok(u.mit[0] > 4 && u.mit[0] < 11 && u.mit[0] !== 6);
    const g = make(u); for (const t of lv.sol) { assert.ok(tap(g, t), 'Level ' + (i + 1)); rest(g); } assert.ok(won(g), 'Level ' + (i + 1));
  }
});
console.log('Regeln in Ordnung');
