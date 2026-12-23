// Als App installieren und offline spielen
let offer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; });
addEventListener('appinstalled', () => { offer = null; });
export const installable = () => !!offer;
export async function install() { const o = offer; offer = null; if (o) { o.prompt(); await o.userChoice; } }
// onUpdate wird gerufen, wenn eine neuere Fassung geladen ist; sie gilt ab dem nächsten Öffnen
export function offline(onUpdate) {
  try { // in eingebetteten Seiten ist der Zugriff gesperrt, dort läuft das Spiel einfach ohne Offline-Teil
    if (!('serviceWorker' in navigator)) return;
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) onUpdate(); });
  } catch { }
}
