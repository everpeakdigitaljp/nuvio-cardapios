// Jarvis · Nuvio — deixa o app instalável e mostra os avisos.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ls) => {
    const c = ls.find((x) => x.url.indexOf('/jarvis') >= 0);
    return c ? c.focus() : self.clients.openWindow('/jarvis');
  }));
});
