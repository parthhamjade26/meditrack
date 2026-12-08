self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = { body: event.data.text() };
    }
  }

  event.waitUntil(self.registration.showNotification(payload.title || 'MediTrack', {
    body: payload.body || 'Did you take your pills?',
    tag: payload.tag || 'nightly-medication-reminder',
    data: { url: payload.url || '/' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
    const appWindow = windows.find((client) => new URL(client.url).origin === self.location.origin);
    if (appWindow) return appWindow.focus();
    return clients.openWindow(event.notification.data.url);
  }));
});
