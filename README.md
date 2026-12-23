# Murmelkreisel

3D-Sortierspiel im Browser für Handy und Laptop (Prototyp, Paket 1). Vorbild für das Prinzip: Loop Sort. Optik, Holz, Glas und Klänge stammen aus Marble Attaq.

## Regeln

- Röhre antippen: Ihre obersten gleichfarbigen Murmeln rollen nacheinander auf freie Schalen der Rundbahn.
- Eine Murmel fällt in die erste Röhre in Rollrichtung, die leer ist oder in der ihre Farbe oben liegt.
- Vier gleiche Murmeln in einer Röhre: Die Röhre ist fertig und wird sichtbar gefüllt verschlossen, in der Mitte erscheint eine Murmel als Fortschritt.
- Die Bahn dreht immer. Zum Ausgeben kippt die Röhre an, ein Riegel hält die übrigen Murmeln zurück.
- Sind alle Schalen belegt und nichts passt mehr, ist das Level verloren. Züge lassen sich zurücknehmen.

## Starten

    python3 -m http.server 8000

Danach http://localhost:8000 öffnen.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `core.js` | Regeln und Bahngeometrie, ohne Grafik |
| `levels.js` | 5 Testlevel mit geprüfter Lösung (erzeugt) |
| `scene.js` | 3D-Modelle |
| `game.js` | Ablauf, Eingabe, Oberfläche |
| `sound.js` | Klänge, live erzeugt |
| `three.module.min.js` | three.js r186 (MIT), gekürzt mit `tools/three.sh` |
| `tools/solver.mjs` | Löser, Zeitprüfung, Schwierigkeitsmaß |
| `tools/gen.mjs` | Levelgenerator: `npm run levels` |
| `tools/pruefen.mjs` | Prüfung aller Level: `npm test` |
| `fonts/` | Lilita One und Nunito (Open Font License) |
