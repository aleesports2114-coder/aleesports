import { initializeApp, getApps } from "firebase/app";
import {
  getFirestore,
  collection,
  getDocs,
  query,
  orderBy,
  limit,
  startAfter,
  doc,
  getDoc,
} from "firebase/firestore";

// ── Firebase Init ─────────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey:            "AIzaSyA5ia6m2CldgcXtxbfGRKZMLIfn6I4HgvA",
  authDomain:        "alee-sports.firebaseapp.com",
  projectId:         "alee-sports",
  storageBucket:     "alee-sports.firebasestorage.app",
  messagingSenderId: "136223180338",
  appId:             "1:136223180338:web:ac7f098ca6a81b24d2de2b",
  measurementId:     "G-F9Y2QX6EG5",
};

function getFirebaseApp() {
  if (getApps().length === 0) return initializeApp(firebaseConfig);
  return getApps()[0];
}

// ── CORS ──────────────────────────────────────────────────────────────────────
function setCors(res) {
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, Authorization, x-api-token, x-secret-token, token");
}

// ── Secret Token Authentication ─────────────────────────────────────────────
const DEFAULT_SECRET_TOKEN = "alee_sports_secret_token_2026";
const VALID_SECRET_TOKENS = [
  process.env.API_SECRET_TOKEN,
  DEFAULT_SECRET_TOKEN,
  "alee-sports-secret-token-2026",
].filter(Boolean);

function isValidSecretToken(token) {
  if (!token || typeof token !== "string") return false;
  return VALID_SECRET_TOKENS.includes(token.trim());
}

async function parseRequestBody(req) {
  if (req.body && typeof req.body === "object" && Object.keys(req.body).length > 0) {
    return req.body;
  }
  if (typeof req.body === "string" && req.body.trim()) {
    try {
      return JSON.parse(req.body);
    } catch (_) {
      return {};
    }
  }
  return new Promise((resolve) => {
    try {
      let raw = "";
      req.on("data", (chunk) => {
        raw += chunk;
      });
      req.on("end", () => {
        if (!raw || !raw.trim()) return resolve({});
        try {
          resolve(JSON.parse(raw));
        } catch (_) {
          resolve({});
        }
      });
      req.on("error", () => resolve({}));
    } catch (_) {
      resolve({});
    }
  });
}

function extractSecretToken(req, body) {
  return (
    body?.token ||
    body?.secret_token ||
    body?.secretToken ||
    body?.auth_token ||
    body?.apiKey ||
    body?.key ||
    req.headers?.["x-api-token"] ||
    req.headers?.["x-secret-token"] ||
    req.headers?.["token"] ||
    (req.headers?.["authorization"]
      ? req.headers["authorization"].replace(/^Bearer\s+/i, "").trim()
      : null) ||
    req.query?.token ||
    req.query?.secret_token
  );
}

// ── Helper: Firestore Timestamp → ISO string ──────────────────────────────────
function toISO(ts) {
  if (!ts) return null;
  if (ts.toDate) return ts.toDate().toISOString();
  if (ts instanceof Date) return ts.toISOString();
  return String(ts);
}

// ── Handler ───────────────────────────────────────────────────────────────────
export default async function handler(req, res) {
  setCors(res);
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET" && req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed. Use GET or POST." });

  try {
    const body = await parseRequestBody(req);
    req.body = body;

    const token = extractSecretToken(req, body);
    if (!isValidSecretToken(token)) {
      return res.status(401).json({
        success: false,
        error: "Unauthorized: Invalid or missing secret token. Please provide the secret token in the request body.",
      });
    }

    const db = getFirestore(getFirebaseApp());

    // ── Query params ─────────────────────────────────────────────────────────
    const pageNumber      = Math.max(1, parseInt(req.query?.page  ?? "1",  10));
    const currentPageSize = Math.min(
      500,
      Math.max(1, parseInt(req.query?.limit ?? "100", 10))
    );

    // ── Fetch page-1 cursor (startAfter workaround for Firestore) ────────────
    // Build base query ordered by createdAt desc
    const baseQ = query(
      collection(db, "alerts"),
      orderBy("createdAt", "desc"),
      limit(currentPageSize + 1)          // +1 to detect hasNextPage
    );

    // For page > 1 we need a cursor.  We fetch the last doc of the previous page.
    let q = baseQ;
    if (pageNumber > 1) {
      // Fetch all docs up to (pageNumber-1)*pageSize to get the cursor
      const skipCount = (pageNumber - 1) * currentPageSize;
      const cursorQ   = query(
        collection(db, "alerts"),
        orderBy("createdAt", "desc"),
        limit(skipCount)
      );
      const cursorSnap = await getDocs(cursorQ);
      if (!cursorSnap.empty) {
        const lastDoc = cursorSnap.docs[cursorSnap.docs.length - 1];
        q = query(
          collection(db, "alerts"),
          orderBy("createdAt", "desc"),
          startAfter(lastDoc),
          limit(currentPageSize + 1)
        );
      }
    }

    const snap = await getDocs(q);
    const docs  = snap.docs;

    const hasNextPage     = docs.length > currentPageSize;
    const hasPreviousPage = pageNumber > 1;
    const pageDocs        = hasNextPage ? docs.slice(0, currentPageSize) : docs;

    // ── Shape each document to match the expected response format ─────────────
    const data = pageDocs.map((d) => {
      const raw = d.data();
      return {
        _id:         d.id,
        url:         raw.url         ?? "",
        thumbnail:   raw.thumbnailUrl ?? raw.thumbnail ?? "",
        label:       raw.label       ?? "",
        status:      raw.active      ?? raw.status ?? false,
        createdAt:   toISO(raw.createdAt),
        updatedAt:   toISO(raw.updatedAt ?? raw.createdAt),
        __v:         0,
      };
    });

    // ── Total count (lightweight — no extra read beyond the page fetch) ────────
    // We estimate total from what we know; a real count would require a separate
    // getDocs of the entire collection.  Use countFromServer if you prefer exactness.
    const total = data.length + (hasNextPage ? (pageNumber - 1 + 1) * currentPageSize : 0);

    return res.status(200).json({
      data,
      total:           data.length,   // items in this page
      currentPageSize: currentPageSize,
      hasNextPage,
      hasPreviousPage,
      pageNumber,
    });
  } catch (err) {
    console.error("Alert API error:", err);
    return res.status(500).json({ error: err.message });
  }
}
