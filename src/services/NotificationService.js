/**
 * NotificationService.js
 * Web equivalent of Flutter NotificationService.
 *
 * Handles:
 *  - Notification permission request
 *  - Service-worker registration (for background FCM)
 *  - FCM token retrieval
 *  - Device registration with backend
 *  - Foreground message listener
 *  - Token refresh re-registration
 */

import { getToken, onMessage } from 'firebase/messaging';
import { messaging } from '../firebase';

// ── Constants ──────────────────────────────────────────────────────────────
const DEVICE_ID_KEY = 'persistent_device_id';
const REGISTER_URL = '/push-notifications/devices';

// VAPID public key from Firebase Console:
//   Project Settings → Cloud Messaging → Web Push certificates → Key pair
const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY || '';

// ── Helpers ────────────────────────────────────────────────────────────────

function generateUUID() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant
  const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0'));
  return (
    hex.slice(0, 4).join('') +
    '-' +
    hex.slice(4, 6).join('') +
    '-' +
    hex.slice(6, 8).join('') +
    '-' +
    hex.slice(8, 10).join('') +
    '-' +
    hex.slice(10, 16).join('')
  );
}

function getOrCreateDeviceId() {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = generateUUID();
    localStorage.setItem(DEVICE_ID_KEY, id);
    console.log('🆕 Generated new device ID:', id);
  } else {
    console.log('♻️ Reusing device ID:', id);
  }
  return id;
}

async function registerDevice({ token, deviceId, platform }) {
  try {
    const response = await fetch(REGISTER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ token, deviceId, platform: platform || 'web' }),
      signal: AbortSignal.timeout(15000),
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Device registered for push notifications:', data);
    } else {
      const body = await response.text();
      console.warn(`⚠️ Registration failed [${response.status}]: ${body}`);
    }
  } catch (e) {
    console.error('❌ Registration request error:', e);
  }
}

// ── Main Service ───────────────────────────────────────────────────────────

const NotificationService = {
  /**
   * Call once at app startup.
   * Mirrors Flutter NotificationService.init()
   */
  async init() {
    try {
      // 1. Check browser support
      if (!('Notification' in window)) {
        console.warn('🔕 This browser does not support notifications.');
        return;
      }
      if (!('serviceWorker' in navigator)) {
        console.warn('🔕 Service workers not supported in this browser.');
        return;
      }
      if (!messaging) {
        console.warn('🔕 Firebase Messaging is not initialized.');
        return;
      }

      // 2. Request permission (mirrors requestPermission in Flutter)
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        console.warn('🔕 Push notification permission denied.');
        return;
      }

      // 3. Register the Firebase service worker
      const swRegistration = await navigator.serviceWorker.register(
        '/firebase-messaging-sw.js',
        { scope: '/' }
      );
      await navigator.serviceWorker.ready;
      try {
        await swRegistration.update();
      } catch (_) {}
      console.log('⚙️ Service worker registered:', swRegistration.scope);

      // 4. Get FCM token
      const tokenOptions = {
        serviceWorkerRegistration: swRegistration,
      };
      if (VAPID_KEY && VAPID_KEY.trim()) {
        tokenOptions.vapidKey = VAPID_KEY.trim();
      }

      let token;
      try {
        token = await getToken(messaging, tokenOptions);
      } catch (tokenErr) {
        console.error(
          '❌ FCM Token Error: Could not get FCM token for alee-sports.',
          tokenErr
        );
        if (!VAPID_KEY) {
          console.info(
            '💡 Tip: Generate a Web Push certificate (VAPID key) in Firebase Console:\n' +
            'Project Settings → Cloud Messaging → Web configuration → Generate key pair\n' +
            'Then set VITE_FIREBASE_VAPID_KEY in your .env.local file.'
          );
        }
        return;
      }

      if (!token) {
        console.error('❌ FCM token is null — skipping device registration.');
        return;
      }
      console.log('🔑 FCM Token:', token);

      // 5. Get (or create) persistent device ID
      const deviceId = getOrCreateDeviceId();

      // 6. Platform is "web"
      const platform = 'web';

      // 7. Register with backend
      await registerDevice({ token, deviceId, platform });

      // 8. Listen to foreground messages (app is open/focused)
      onMessage(messaging, (payload) => {
        console.log('📩 Foreground message received:', payload);
        this._showForegroundNotification(payload);
      });

      console.log('🚀 NotificationService initialized successfully.');
    } catch (e) {
      console.error('⚠️ NotificationService.init error:', e);
    }
  },

  /**
   * Shows a browser Notification when the app is in the foreground.
   * (Service worker handles background notifications automatically.)
   */
  _showForegroundNotification(payload) {
    try {
      const title =
        payload.notification?.title ??
        payload.data?.title ??
        'New Notification';

      const options = {
        body: payload.notification?.body ?? payload.data?.body ?? '',
        icon: payload.data?.imageUrl ?? payload.notification?.image ?? '/favicon.svg',
        image: payload.data?.imageUrl ?? payload.notification?.image,
        data: payload.data,
      };

      // Use service worker to show notification (required for image support)
      if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.ready.then((registration) => {
          registration.showNotification(title, options);
        });
      } else {
        new Notification(title, options);
      }
    } catch (e) {
      console.error('❌ Error showing foreground notification:', e);
    }
  },

  /**
   * Returns the current FCM token (useful for displaying in the UI).
   */
  async getCurrentToken() {
    if (!messaging) return null;
    try {
      const swRegistration = await navigator.serviceWorker.getRegistration('/');
      const tokenOptions = {
        serviceWorkerRegistration: swRegistration,
      };
      if (VAPID_KEY && VAPID_KEY.trim()) {
        tokenOptions.vapidKey = VAPID_KEY.trim();
      }
      return await getToken(messaging, tokenOptions);
    } catch (e) {
      console.error('❌ Could not get FCM token:', e);
      return null;
    }
  },
};

export default NotificationService;
