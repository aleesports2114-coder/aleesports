import { initializeApp, getApps } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import { GoogleAuth } from "google-auth-library";

// ── Service Account (embedded to avoid Vercel JSON import issues) ────────────
const SERVICE_ACCOUNT = process.env.FCM_SERVICE_ACCOUNT_JSON
  ? JSON.parse(process.env.FCM_SERVICE_ACCOUNT_JSON)
  : {
      type: "service_account",
      project_id: "live-cricket-tv-hd-591c1",
      private_key_id: "7acca2e13c048d21f3e9517150685335d62be978",
      private_key:
        "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC2eJj9jSiBIcu9\n9s/VGzSUF6TUBN8e4afexOvZ6XfVSxFokKSAXRc+wBVsLVD1wnL5C6HGpziKHGM0\nnlxD7VnE/NFTYmQuLv9EQfPsfC7xD+9Fz6LUtyLcOB3va9RvOisVVzYVuDKv129k\nspKr2Jr78hFvQPxMMP/Vr3b1CHunas0pn3vBd1xBrBGkP9B3kpHadhePr0GfvyD5\nQwuXUlptNPlYY1MXMZUXxUK8cQCcBBF+FdxyD+Y0l/p3qmUTiCOC7EzW+YOIbn9W\nrNm+nHg81Ct7X9S1qIyginTJLTQhf44aIaE99Bt3Ne/9WPh4llepT/wIlSpB7yqi\nYb3jbcExAgMBAAECggEADFyvQL5HeDgp7XzDJ9ToAwB3EkYiN51iGh2NPP4sOC8V\nxtfFzUyBPqcUzHdlfMDnuSeoliTOF81Ei1QPPCrgYhAevl90GgzlDmLJe8QOChbi\nRwCCL5cYrYK/xHCxu7ddI9z8tQv9oxwdV90hQrMyDM+hjsAAV8kaDAgPLxqcBgOA\n+Q3MM2JHxlxclmm79oj773qBeu4xuYmFvqk0aXrCcYS8l3GTpI9UORpR/7aIqxWu\nBU1ZMtpMdiypEUBdYLvZNrRKV7epV+bHuT3FKX0f4lOhh6wJZ/KZWrfxoQJzI3CC\nRIIuH8HTDN5L+MAGhp/Gfd5sUz002PtosOK5HdyagQKBgQDnCnJb7iTM/mjcbcKJ\nBY5I2AHNB7UCYAJrSsrd5PrGRW5P09D5FPmKTAZ7oAVvbbnkenXuJvPtOhy/um4R\nowT87S6+ywVS6f6o9QF9Tk9Z+P13feXqPEuI06rCyGMn+Vrsfoi3bHhoSCXjYqUT\npJ5Z8x0MUXvj6tJybCtKiSgx5QKBgQDKLu4W/k6v+a75FsJUznHsRPc76yrfUnYt\nmU/fIKGdmF78w96+NbV1yJmyssK5N5w3c4RXcwmPyJm3Zm+a3yTw7nJPFYZZPC5c\nJWN/E3S1IQqabioOOQRgqyB7hO+huicR3cMylfvEyYHurWJK2DfPuK7joGibURnb\nBR9Fp28NXQKBgQDY8WREki8YFeOc56t9QixCliHKxevfmQtsd8RZ60LWnidg6cIV\nwO44P/7uYmn4IY4lzh+iSg1Nuf14wrPL98kdPhFgsf4DxxiKydRmNvwnvbczVpJn\nCcrbZfW4BLWmuWv5GS+DHGVLdkOtadkbwr22NKQYBwNQFhUZwBw+Vt/ZSQKBgEiB\nF+SrAfDdaz/sR3g+KGCAQuD77n3zhmnHxvrPKuXnFHk0jJZNkGtSqruIm4fsR1sj\nU9xAZrdnSqiYVYGGcCrud5OgtnMdv8pPpiSWB45E8RZ8VxyOmeFIvPdOrtiidwxT\nKILlgkoJsUy0ZMFOVIVrR1xd0+WO6eS/K33BE3QJAoGACdhQc4z9aaDgRJPNcuME\npnuwY2x+8awdp+L24kkhFwsC3g3boPbmdkn7yOvUMeLhBaqD1cjRh6TydjSGoZsz\nYpMneVxuN5Uz3wy6fCtcGIKqq0LQqp+P6XBTR4Lmm49/7MftV7KxGFtZPqkZvNX+\nT6OqIbyE0PuEaAjPhcRp80Y=\n-----END PRIVATE KEY-----\n",
      client_email:
        "firebase-adminsdk-fbsvc@live-cricket-tv-hd-591c1.iam.gserviceaccount.com",
      client_id: "117682554249501816430",
      auth_uri: "https://accounts.google.com/o/oauth2/auth",
      token_uri: "https://oauth2.googleapis.com/token",
      auth_provider_x509_cert_url:
        "https://www.googleapis.com/oauth2/v1/certs",
      client_x509_cert_url:
        "https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-fbsvc%40live-cricket-tv-hd-591c1.iam.gserviceaccount.com",
      universe_domain: "googleapis.com",
    };

// ── Firebase Client SDK for reading Firestore ────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyDQdVeHujhwpOA9Pda2GcAv3HBkRDUBGVY",
  authDomain: "live-cricket-tv-hd-591c1.firebaseapp.com",
  projectId: "live-cricket-tv-hd-591c1",
  storageBucket: "live-cricket-tv-hd-591c1.firebasestorage.app",
  messagingSenderId: "591190434639",
  appId: "1:591190434639:web:ba8dcb27e0279e1a599b3a",
};

function getClientApp() {
  if (getApps().length === 0) return initializeApp(firebaseConfig);
  return getApps()[0];
}

// ── Get OAuth2 token for FCM v1 API ──────────────────────────────────────────
async function getFCMAccessToken() {
  const auth = new GoogleAuth({
    credentials: SERVICE_ACCOUNT,
    scopes: ["https://www.googleapis.com/auth/firebase.messaging"],
  });
  const client = await auth.getClient();
  const tokenResponse = await client.getAccessToken();
  return tokenResponse.token;
}

// ── Send single FCM message via HTTP v1 API ──────────────────────────────────
async function sendFCMMessage(message) {
  const accessToken = await getFCMAccessToken();
  const projectId = SERVICE_ACCOUNT.project_id;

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
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,POST");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed" });

  try {
    const { title, body, imageUrl, screen, topic, deviceIds, sendToAll } = req.body;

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
      ...(imageUrl && {
        webpush: {
          notification: { image: imageUrl },
          fcm_options: { link: screen || '/' },
        },
      }),
    });

    let results = [];

    // ── 1. Topic broadcast ───────────────────────────────────────────────────
    if (topic && topic.trim()) {
      const result = await sendFCMMessage(buildMessage({ topic: topic.trim() }));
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

      // All tokens (android + ios) — web FCM tokens bhi include karo
      let docList = snapshot.docs.filter((d) => d.data().token);

      // Agar specific device IDs hain toh filter karo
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
          const result = await sendFCMMessage(buildMessage({ token }));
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