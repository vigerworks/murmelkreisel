// Als App installieren und offline spielen
let offer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; });
addEventListener('appinstalled', () => { offer = null; });
export const installable = () => !!offer;
export async function install() { const o = offer; offer = null; if (o) { o.prompt(); await o.userChoice; } }
let reg = null;
export const search = () => reg?.update().catch(() => { }); // nach einer neuen Fassung suchen
export const version = async () => { try { return (await caches.keys()).filter(k => k.startsWith('murmelkreisel-')).pop()?.slice(14, 20) || ''; } catch { return ''; } };
// onUpdate wird gerufen, wenn eine neuere Fassung geladen ist; sie gilt ab dem nächsten Laden der Seite
export function offline(onUpdate) {
  try { // in eingebetteten Seiten ist der Zugriff gesperrt, dort läuft das Spiel einfach ohne Offline-Teil
    if (!('serviceWorker' in navigator)) return;
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; }).catch(() => { });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) onUpdate(); });
    // Eine App aus dem Hintergrund lädt die Seite nicht neu, deshalb beim Zurückkehren selbst nachsehen
    document.addEventListener('visibilitychange', () => { if (!document.hidden) search(); });
  } catch { }
}
