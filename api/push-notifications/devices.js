import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc, serverTimestamp } from "firebase/firestore";

// Firebase config (should match src/firebase.js)
const firebaseConfig = {
  apiKey: "AIzaSyDQdVeHujhwpOA9Pda2GcAv3HBkRDUBGVY",
  authDomain: "live-cricket-tv-hd-591c1.firebaseapp.com",
  projectId: "live-cricket-tv-hd-591c1",
  storageBucket: "live-cricket-tv-hd-591c1.firebasestorage.app",
  messagingSenderId: "591190434639",
  appId: "1:591190434639:web:ba8dcb27e0279e1a599b3a",
  measurementId: "G-R1Z5H1JRDJ"
};

let app, db;
try {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
} catch (error) {
  console.error("Firebase init error in API:", error);
}

export default async function handler(req, res) {
  // CORS configuration
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,PATCH,DELETE,POST,PUT");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { token, deviceId, platform } = req.body;
    if (!token || !deviceId) {
      return res.status(400).json({ error: "Missing token or deviceId" });
    }

    // ── Sirf mobile platforms allow hain (android / ios) ──────────────────
    const mobilePlatforms = ["android", "ios"];
    if (!mobilePlatforms.includes((platform || "").toLowerCase())) {
      return res.status(200).json({
        success: true,
        message: `Platform '${platform}' skipped — only mobile devices are registered.`,
      });
    }

    const deviceRef = doc(db, "devices", deviceId);

    await setDoc(deviceRef, {
      token,
      deviceId,
      platform: platform || "unknown",
      active: true,
      lastSeen: serverTimestamp(),
      updatedAt: serverTimestamp()
    }, { merge: true });

    return res.status(200).json({ success: true, message: "Device registered in Firestore" });
  } catch (error) {
    console.error("API error:", error);
    return res.status(500).json({ error: error.message });
  }
}
