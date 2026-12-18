import { initializeApp, getApps } from "firebase/app";
import { getFirestore, doc, setDoc, serverTimestamp } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyA5ia6m2CldgcXtxbfGRKZMLIfn6I4HgvA",
  authDomain: "alee-sports.firebaseapp.com",
  projectId: "alee-sports",
  storageBucket: "alee-sports.firebasestorage.app",
  messagingSenderId: "136223180338",
  appId: "1:136223180338:web:ac7f098ca6a81b24d2de2b",
  measurementId: "G-F9Y2QX6EG5"
};

function getFirebaseApp() {
  if (getApps().length === 0) return initializeApp(firebaseConfig);
  return getApps()[0];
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
    const { token, deviceId, platform } = req.body || {};
    if (!token || !deviceId) {
      return res.status(400).json({ error: "Missing token or deviceId" });
    }

    const normalizedPlatform = String(platform || "").trim().toLowerCase();
    if (normalizedPlatform !== "android") {
      return res.status(400).json({
        success: false,
        error: "Only android devices can be registered for push notifications.",
      });
    }

    const db = getFirestore(getFirebaseApp());

    // Store in deviceTokens collection (used across Dashboard, Notifications page, and FCM sending)
    const deviceRef = doc(db, "deviceTokens", deviceId);

    await setDoc(
      deviceRef,
      {
        token,
        deviceId,
        platform: "android",
        active: true,
        lastSeen: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    return res.status(200).json({
      success: true,
      message: "Android device registered in Firestore",
      deviceId,
    });
  } catch (error) {
    console.error("Device registration error:", error);
    return res.status(500).json({ error: error.message });
  }
}
