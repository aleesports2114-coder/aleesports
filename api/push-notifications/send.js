import { initializeApp, getApps } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import { GoogleAuth } from "google-auth-library";
import fs from "fs";
import path from "path";

// ── Firebase Client SDK for reading Firestore ────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyA5ia6m2CldgcXtxbfGRKZMLIfn6I4HgvA",
  authDomain: "alee-sports.firebaseapp.com",
  projectId: "alee-sports",
  storageBucket: "alee-sports.firebasestorage.app",
  messagingSenderId: "136223180338",
  appId: "1:136223180338:web:ac7f098ca6a81b24d2de2b",
  measurementId: "G-F9Y2QX6EG5"
};

function getClientApp() {
  if (getApps().length === 0) return initializeApp(firebaseConfig);
  return getApps()[0];
}

function getServiceAccount() {
  if (process.env.FCM_SERVICE_ACCOUNT_JSON) {
    try {
      return typeof process.env.FCM_SERVICE_ACCOUNT_JSON === "string"
        ? JSON.parse(process.env.FCM_SERVICE_ACCOUNT_JSON)
        : process.env.FCM_SERVICE_ACCOUNT_JSON;
    } catch (e) {
      console.error("Failed to parse FCM_SERVICE_ACCOUNT_JSON:", e);
    }
  }

  try {
    const saPath = path.resolve(process.cwd(), "api/push-notifications/serviceAccount.json");
    if (fs.existsSync(saPath)) {
      const parsed = JSON.parse(fs.readFileSync(saPath, "utf8"));
      if (parsed && parsed.project_id) return parsed;
    }
  } catch (e) {}

  return null;
}

// ── Get OAuth2 token for FCM v1 API ──────────────────────────────────────────
async function getFCMAccessToken(serviceAccount) {
  const auth = new GoogleAuth({
    credentials: serviceAccount,
    scopes: ["https://www.googleapis.com/auth/firebase.messaging"],
  });
  const client = await auth.getClient();
  const tokenResponse = await client.getAccessToken();
  return tokenResponse.token;
}

// ── Send single FCM message via HTTP v1 API ──────────────────────────────────
async function sendFCMMessage(message, serviceAccount) {
  const accessToken = await getFCMAccessToken(serviceAccount);
  const projectId = serviceAccount.project_id || "alee-sports";

  const response = await fetch(
    `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ message }),
    }
  );

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || `FCM error ${response.status}`);
  }
  return data;
}

// ── Handler ──────────────────────────────────────────────────────────────────
export default async function handler(req, res) {
  // CORS must be set first — before any await — so OPTIONS preflight works
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,POST");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed" });

  try {
    const serviceAccount = getServiceAccount();
    if (!serviceAccount || !serviceAccount.client_email) {
      return res.status(500).json({
        error: "FCM Service Account is not configured.",
        details: "Please place serviceAccount.json in api/push-notifications/ or set FCM_SERVICE_ACCOUNT_JSON in .env.local",
      });
    }

    const { title, body, imageUrl, screen, topic, deviceIds, sendToAll } = req.body || {};

    if (!title || !body)
      return res.status(400).json({ error: "title and body are required" });

    const notification = { title, body, ...(imageUrl && { image: imageUrl }) };
    const dataPayload = {};
    if (imageUrl) dataPayload.imageUrl = imageUrl;
    if (screen)   dataPayload.screen   = screen;

    const buildMessage = (target) => ({
      ...target,
      notification,
      data: dataPayload,
      android: {
        notification: {
          ...(imageUrl && { image: imageUrl }),
        },
      },
      ...(imageUrl && {
        apns: { payload: { aps: {} }, fcm_options: { image: imageUrl } },
      }),
      webpush: {
        notification: {
          title,
          body,
          ...(imageUrl && { image: imageUrl }),
        },
        fcm_options: { link: screen || "/" },
      },
    });

    let results = [];

    // ── 1. Topic broadcast ───────────────────────────────────────────────────
    if (topic && topic.trim()) {
      const result = await sendFCMMessage(buildMessage({ topic: topic.trim() }), serviceAccount);
      results.push({ ok: true, topic: topic.trim(), ...result });

    // ── 2. All devices OR specific device IDs ────────────────────────────────
    } else {
      // Resolve tokens from Firestore
      const db = getFirestore(getClientApp());
      const snapshot = await getDocs(collection(db, "deviceTokens"));

      if (snapshot.empty) {
        return res.status(200).json({
          success: true,
          sent: 0,
          total: 0,
          message: "No registered devices found in Firestore.",
          results: [],
        });
      }

      // All tokens with valid token field
      let docList = snapshot.docs.filter((d) => d.data().token);

      // Filter by selected device IDs if not sending to all
      if (!sendToAll && deviceIds && deviceIds.length > 0) {
        docList = docList.filter((d) => deviceIds.includes(d.id));
      }

      const tokens = docList.map((d) => d.data().token).filter(Boolean);

      if (tokens.length === 0) {
        return res.status(200).json({
          success: true,
          sent: 0,
          total: 0,
          message: "No valid FCM tokens found for selected devices.",
          results: [],
        });
      }

      // Send to each token individually
      for (const token of tokens) {
        try {
          const result = await sendFCMMessage(buildMessage({ token }), serviceAccount);
          results.push({ ok: true, token: token.slice(0, 20) + "...", ...result });
        } catch (err) {
          results.push({ ok: false, token: token.slice(0, 20) + "...", error: err.message });
        }
      }
    }

    const successCount = results.filter((r) => r.ok !== false).length;
    const failCount = results.filter((r) => r.ok === false).length;

    return res.status(200).json({
      success: true,
      sent: successCount,
      failed: failCount,
      total: results.length,
      results,
    });
  } catch (error) {
    console.error("Send notification error:", error);
    return res.status(500).json({ error: error.message });
  }
}
