import { initializeApp, getApps } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import { GoogleAuth } from "google-auth-library";
import serviceAccount from "./serviceAccount.json" assert { type: "json" };

// ── Firebase Client ──────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyDQdVeHujhwpOA9Pda2GcAv3HBkRDUBGVY",
  authDomain: "live-cricket-tv-hd-591c1.firebaseapp.com",
  projectId: "live-cricket-tv-hd-591c1",
  storageBucket: "live-cricket-tv-hd-591c1.firebasestorage.app",
  messagingSenderId: "591190434639",
  appId: "1:591190434639:web:ba8dcb27e0279e1a599b3a",
};

function getClientApp() {
  if (getApps().length === 0) {
    return initializeApp(firebaseConfig);
  }

  return getApps()[0];
}

// ── Get FCM Access Token ─────────────────────────────────────────────────────
async function getFCMAccessToken() {
  const credentials = process.env.FCM_SERVICE_ACCOUNT_JSON
    ? JSON.parse(process.env.FCM_SERVICE_ACCOUNT_JSON)
    : serviceAccount;

  const auth = new GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/firebase.messaging"],
  });

  const client = await auth.getClient();
  const tokenResponse = await client.getAccessToken();

  return tokenResponse.token;
}

// ── Send FCM Message ─────────────────────────────────────────────────────────
async function sendFCMMessage(message) {
  const accessToken = await getFCMAccessToken();

  const projectId =
    process.env.FIREBASE_PROJECT_ID || serviceAccount.project_id;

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
    throw new Error(
      data?.error?.message || `FCM error: ${response.status}`
    );
  }

  return data;
}

// ── Main Handler ────────────────────────────────────────────────────────────
export default async function handler(req, res) {
  // ── CORS ──────────────────────────────────────────────────────────────────
  const allowedOrigin =
    "https://dev-zone-streaming-panel-zit2.vercel.app";

  res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET,OPTIONS,POST"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Accept, Authorization"
  );

  // Preflight request
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Only POST allowed
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed",
    });
  }

  try {
    const {
      title,
      body,
      imageUrl,
      screen,
      topic,
      deviceIds,
    } = req.body;

    if (!title || !body) {
      return res.status(400).json({
        error: "title and body are required",
      });
    }

    const notification = {
      title,
      body,
    };

    const dataPayload = {};

    if (imageUrl) {
      dataPayload.imageUrl = imageUrl;
    }

    if (screen) {
      dataPayload.screen = screen;
    }

    let results = [];

    // ── Case 1: Send to Topic ───────────────────────────────────────────────
    if (topic) {
      const result = await sendFCMMessage({
        topic,
        notification,
        data: dataPayload,
        android: {
          notification: {
            image: imageUrl || undefined,
          },
        },
        apns: imageUrl
          ? {
              payload: {
                aps: {},
              },
              fcm_options: {
                image: imageUrl,
              },
            }
          : undefined,
      });

      results.push(result);
    }

    // ── Case 2: Send to Specific Devices ────────────────────────────────────
    else if (deviceIds && deviceIds.length > 0) {
      const db = getFirestore(getClientApp());

      const snapshot = await getDocs(
        collection(db, "devices")
      );

      const tokens = snapshot.docs
        .filter((doc) => deviceIds.includes(doc.id))
        .map((doc) => doc.data().token)
        .filter(Boolean);

      for (const token of tokens) {
        try {
          const result = await sendFCMMessage({
            token,
            notification,
            data: dataPayload,
            android: {
              notification: {
                image: imageUrl || undefined,
              },
            },
            apns: imageUrl
              ? {
                  payload: {
                    aps: {},
                  },
                  fcm_options: {
                    image: imageUrl,
                  },
                }
              : undefined,
          });

          results.push(result);
        } catch (err) {
          results.push({
            token: token.slice(0, 10) + "...",
            error: err.message,
          });
        }
      }
    }

    // ── Case 3: Send to All Devices ────────────────────────────────────────
    else {
      const db = getFirestore(getClientApp());

      const snapshot = await getDocs(
        collection(db, "devices")
      );

      const tokens = snapshot.docs
        .map((doc) => doc.data().token)
        .filter(Boolean);

      for (const token of tokens) {
        try {
          const result = await sendFCMMessage({
            token,
            notification,
            data: dataPayload,
            android: {
              notification: {
                image: imageUrl || undefined,
              },
            },
            apns: imageUrl
              ? {
                  payload: {
                    aps: {},
                  },
                  fcm_options: {
                    image: imageUrl,
                  },
                }
              : undefined,
          });

          results.push({
            token: token.slice(0, 10) + "...",
            ...result,
          });
        } catch (err) {
          results.push({
            token: token.slice(0, 10) + "...",
            error: err.message,
          });
        }
      }
    }

    const successCount = results.filter(
      (r) => !r.error
    ).length;

    return res.status(200).json({
      success: true,
      sent: successCount,
      total: results.length,
      results,
    });
  } catch (error) {
    console.error("Send notification error:", error);

    return res.status(500).json({
      error: error.message,
    });
  }
}