// firebase-messaging-sw.js
// This service worker handles background FCM push notifications.
// It MUST be in the /public root so it is served at /firebase-messaging-sw.js

importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

// ── Firebase config (must match src/firebase.js) ──────────────────────────
firebase.initializeApp({
  apiKey: "AIzaSyA5ia6m2CldgcXtxbfGRKZMLIfn6I4HgvA",
  authDomain: "alee-sports.firebaseapp.com",
  projectId: "alee-sports",
  storageBucket: "alee-sports.firebasestorage.app",
  messagingSenderId: "136223180338",
  appId: "1:136223180338:web:ac7f098ca6a81b24d2de2b",
  measurementId: "G-F9Y2QX6EG5"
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
