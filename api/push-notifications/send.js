import { initializeApp, getApps } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import admin from "firebase-admin";
import fs from "fs";
import path from "path";

// Normal Firebase Client SDK for Firestore reading
const firebaseConfig = {
  apiKey: "AIzaSyDQdVeHujhwpOA9Pda2GcAv3HBkRDUBGVY",
  authDomain: "live-cricket-tv-hd-591c1.firebaseapp.com",
  projectId: "live-cricket-tv-hd-591c1",
  storageBucket: "live-cricket-tv-hd-591c1.firebasestorage.app",
  messagingSenderId: "591190434639",
  appId: "1:591190434639:web:ba8dcb27e0279e1a599b3a",
};

function getFirebaseClientApp() {
  if (getApps().length === 0) return initializeApp(firebaseConfig);
  return getApps()[0];
}

// Initialize Firebase Admin for sending FCM
function initAdmin() {
  if (admin.apps.length > 0) return admin.app();
  
  let serviceAccount;
  if (process.env.FCM_SERVICE_ACCOUNT_JSON) {
    try {
      serviceAccount = JSON.parse(process.env.FCM_SERVICE_ACCOUNT_JSON);
    } catch (e) {
      console.error("Invalid FCM_SERVICE_ACCOUNT_JSON format");
    }
  } else {
    try {
      const keyPath = path.resolve(process.cwd(), "api", "push-notifications", "serviceAccount.json");
      if (fs.existsSync(keyPath)) {
        serviceAccount = JSON.parse(fs.readFileSync(keyPath, "utf8"));
      } else {
        const altPath = path.resolve(process.cwd(), "api", "push-notifications", "serviceAccount.json");
        if (fs.existsSync(altPath)) serviceAccount = JSON.parse(fs.readFileSync(altPath, "utf8"));
      }
    } catch (e) {
      console.error("Could not read local serviceAccount.json:", e.message);
    }
  }

  if (!serviceAccount) {
    throw new Error("Missing Firebase Service Account Key. Please set FCM_SERVICE_ACCOUNT_JSON environment variable.");
  }

  return admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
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
    const adminApp = initAdmin();
    const messaging = adminApp.messaging();

    const { title, body, imageUrl, screen, sendToAll, topic, deviceIds } = req.body;

    if (!title || !body) {
      return res.status(400).json({ error: "title and body are required" });
    }

    const dataPayload = {
      ...(imageUrl && { imageUrl }),
      ...(screen && { screen }),
    };

    let results = [];

    // Case 1: Send to a specific topic
    if (topic) {
      const response = await messaging.send({
        topic: topic,
        notification: { title, body, imageUrl },
        data: dataPayload
      });
      results.push({ messageId: response, topic });
    }
    // Case 2: Send to specific device IDs
    else if (deviceIds && deviceIds.length > 0) {
      const app = getFirebaseClientApp();
      const db = getFirestore(app);
      const snapshot = await getDocs(collection(db, "devices"));
      const devices = snapshot.docs
        .filter(doc => deviceIds.includes(doc.id))
        .map(doc => doc.data());

      const tokens = devices.map(d => d.token).filter(Boolean);
      if (tokens.length > 0) {
        const response = await messaging.sendEachForMulticast({
          tokens: tokens,
          notification: { title, body, imageUrl },
          data: dataPayload
        });
        results.push({ sentCount: response.successCount, failureCount: response.failureCount });
      }
    }
    // Case 3: Send to all devices (default)
    else {
      const app = getFirebaseClientApp();
      const db = getFirestore(app);
      const snapshot = await getDocs(collection(db, "devices"));
      const tokens = snapshot.docs.map(doc => doc.data().token).filter(Boolean);

      if (tokens.length > 0) {
        // Send in batches of 500 (FCM limit)
        const batchSize = 500;
        for (let i = 0; i < tokens.length; i += batchSize) {
          const batchTokens = tokens.slice(i, i + batchSize);
          const response = await messaging.sendEachForMulticast({
            tokens: batchTokens,
            notification: { title, body, imageUrl },
            data: dataPayload
          });
          results.push({ sentCount: response.successCount, failureCount: response.failureCount });
        }
      }
    }

    return res.status(200).json({
      success: true,
      sent: results.length > 0,
      results,
    });
  } catch (error) {
    console.error("Send notification error:", error);
    return res.status(500).json({ error: error.message });
  }
}
