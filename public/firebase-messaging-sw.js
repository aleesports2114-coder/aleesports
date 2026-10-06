// firebase-messaging-sw.js
// This service worker handles background FCM push notifications.
// It MUST be in the /public root so it is served at /firebase-messaging-sw.js

importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

// ── Firebase config (must match src/firebase.js) ──────────────────────────
firebase.initializeApp({
  apiKey: "AIzaSyDQdVeHujhwpOA9Pda2GcAv3HBkRDUBGVY",
  authDomain: "live-cricket-tv-hd-591c1.firebaseapp.com",
  projectId: "live-cricket-tv-hd-591c1",
  storageBucket: "live-cricket-tv-hd-591c1.firebasestorage.app",
  messagingSenderId: "591190434639",
  appId: "1:591190434639:web:ba8dcb27e0279e1a599b3a",
});

const messaging = firebase.messaging();

// Background message handler
messaging.onBackgroundMessage((payload) => {
  console.log('[SW] Background message received:', payload);

  // FCM automatically shows notification when notification field exists.
  // We only need to manually show when there's extra data (e.g. image).
  const imageUrl = payload.data?.imageUrl || payload.notification?.image;

  const notificationTitle =
    payload.notification?.title ??
    payload.data?.title ??
    'New Notification';

  const notificationOptions = {
    body:  payload.notification?.body ?? payload.data?.body ?? '',
    icon:  imageUrl ?? '/favicon.svg',
    image: imageUrl ?? undefined,
    badge: '/favicon.svg',
    data:  payload.data,
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

// Handle notification click — open the app
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = 'https://dev-zone-streaming-panel.vercel.app/notifications';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url === targetUrl && 'focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(targetUrl);
    })
  );
});
