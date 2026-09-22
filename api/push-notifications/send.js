import { initializeApp, getApps } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDQdVeHujhwpOA9Pda2GcAv3HBkRDUBGVY",
  authDomain: "live-cricket-tv-hd-591c1.firebaseapp.com",
  projectId: "live-cricket-tv-hd-591c1",
  storageBucket: "live-cricket-tv-hd-591c1.firebasestorage.app",
  messagingSenderId: "591190434639",
  appId: "1:591190434639:web:ba8dcb27e0279e1a599b3a",
};

function getFirebaseApp() {
  if (getApps().length === 0) return initializeApp(firebaseConfig);
  return getApps()[0];
}

// Sends FCM notification via HTTP v1 API using a server key (legacy)
async function sendFCMToToken(token, title, body, data = {}) {
  const serverKey = process.env.FCM_SERVER_KEY;
  if (!serverKey) throw new Error("FCM_SERVER_KEY environment variable is not set");

  const response = await fetch("https://fcm.googleapis.com/fcm/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `key=${serverKey}`,
    },
    body: JSON.stringify({
      to: token,
      notification: {
        title,
        body,
        image: data.imageUrl || undefined,
      },
      data,
    }),
  });
  return response.json();
}

async function sendFCMToTopic(topic, title, body, data = {}) {
  const serverKey = process.env.FCM_SERVER_KEY;
  if (!serverKey) throw new Error("FCM_SERVER_KEY environment variable is not set");

  const response = await fetch("https://fcm.googleapis.com/fcm/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `key=${serverKey}`,
    },
    body: JSON.stringify({
      to: `/topics/${topic}`,
      notification: { title, body, image: data.imageUrl || undefined },
      data,
    }),
  });
  return response.json();
}

export default async function handler(req, res) {
  // CORS
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,POST");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { title, body, imageUrl, screen, sendToAll, topic, deviceIds } = req.body;

    if (!title || !body) {
      return res.status(400).json({ error: "title and body are required" });
    }

    const notifData = {
      ...(imageUrl && { imageUrl }),
      ...(screen && { screen }),
    };

    let results = [];

    // Case 1: Send to a specific topic
    if (topic) {
      const result = await sendFCMToTopic(topic, title, body, notifData);
      results.push(result);
    }
    // Case 2: Send to specific device IDs
    else if (deviceIds && deviceIds.length > 0) {
      const app = getFirebaseApp();
      const db = getFirestore(app);
      const snapshot = await getDocs(collection(db, "devices"));
      const devices = snapshot.docs
        .filter(doc => deviceIds.includes(doc.id))
        .map(doc => doc.data());

      for (const device of devices) {
        if (device.token) {
          const result = await sendFCMToToken(device.token, title, body, notifData);
          results.push(result);
        }
      }
    }
    // Case 3: Send to all devices (default)
    else {
      const app = getFirebaseApp();
      const db = getFirestore(app);
      const snapshot = await getDocs(collection(db, "devices"));
      const devices = snapshot.docs.map(doc => doc.data());

      for (const device of devices) {
        if (device.token) {
          const result = await sendFCMToToken(device.token, title, body, notifData);
          results.push(result);
        }
      }
    }

    return res.status(200).json({
      success: true,
      sent: results.length,
      results,
    });
  } catch (error) {
    console.error("Send notification error:", error);
    return res.status(500).json({ error: error.message });
  }
}
