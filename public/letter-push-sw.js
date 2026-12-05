/* This worker does not intercept requests, cache private content or fetch user data. */
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

// Payload-free notification: even if an endpoint is abused, never trust push data.
self.addEventListener('push', event => {
  event.waitUntil(self.registration.showNotification('تیا', {
    body: 'خبر تازه‌ای در تیا داری.',
    icon: '/brand/theia-icon-light-192.webp',
    tag: 'theia-letter-update',
    renotify: false,
    lang: 'fa',
    dir: 'rtl',
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    // Fixed same-origin inbox route; do not use attacker-controlled notification data.
    const target = new URL('/?next=letter#/letter', self.location.origin).href;
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      const url = new URL(client.url);
      if (url.origin !== self.location.origin || !['/', '/index.html'].includes(url.pathname)) continue;
      try {
        const navigated = await client.navigate(target);
        if (navigated) { await navigated.focus(); return; }
      } catch { /* Fall back to the fixed app destination. */ }
    }
    await self.clients.openWindow(target);
  })());
});
