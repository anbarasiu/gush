// Loaded by sw.js. The Gatsby version of Gush left an offline copy on returning visitors' devices.
// When this worker takes over from it, clear that copy and reload any page still showing the old site.
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter((name) => name.startsWith('gatsby-plugin-offline'));
    if (!old.length) return;
    await Promise.all(old.map((name) => caches.delete(name)));
    await self.clients.claim();
    const pages = await self.clients.matchAll({ type: 'window' });
    // Not awaited: the reload waits for this worker to finish activating.
    pages.forEach((page) => page.navigate(page.url).catch(() => {}));
  })());
});
