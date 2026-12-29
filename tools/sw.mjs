// Schreibt sw.js neu: Dateiliste und Versionskennung aus dem Inhalt. Vor jedem Commit laufen lassen: npm run app
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url), dir = d => readdirSync(new URL(d, root)).filter(f => /\.(woff2|png)$/.test(f)).map(f => d + f);
const files = ['index.html', 'style.css', 'app.js', 'core.js', 'game.js', 'hilfe.js', 'karte.js', 'levels.js', 'probe.js', 'scene.js', 'sound.js', 'three.module.min.js', 'manifest.webmanifest', ...dir('fonts/'), ...dir('icons/')];
const h = createHash('sha256'); files.forEach(f => h.update(f).update(readFileSync(new URL(f, root))));
writeFileSync(new URL('sw.js', root), `// Erzeugt mit tools/sw.mjs, nicht von Hand ändern
const CACHE = 'murmelkreisel-${h.digest('hex').slice(0, 10)}';
const FILES = ${JSON.stringify(['./', ...files])};
addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('murmelkreisel-') && n !== CACHE).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
`);
console.log('sw.js aktualisiert,', files.length, 'Dateien');
