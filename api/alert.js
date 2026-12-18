import { connectMongo, Alert, setCorsHeaders } from "./_lib/mongo.js";

// ── Secret Token Authentication ─────────────────────────────────────────────
// Hard-coded Bearer Token — only Authorization: Bearer <token> is accepted.
const BEARER_TOKEN = "alee_sports_2026_secure";

function extractBearerToken(req) {
  const authHeader = req.headers?.["authorization"] || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return null;
  return authHeader.slice(7).trim();
}

function isValidSecretToken(token) {
  if (!token || typeof token !== "string") return false;
  return token.trim() === BEARER_TOKEN;
}

function toISO(ts) {
  if (!ts) return null;
  if (ts instanceof Date) return ts.toISOString();
  return String(ts);
}

// ── Handler ───────────────────────────────────────────────────────────────────
export default async function handler(req, res) {
  setCorsHeaders(res, "GET, POST, OPTIONS");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use GET or POST." });
  }

  try {
    const token = extractBearerToken(req);
    if (!isValidSecretToken(token)) {
      return res.status(401).json({
        success: false,
        error:
          "Unauthorized: Missing or invalid Bearer token. Set header: Authorization: Bearer alee_sports_2026_secure",
      });
    }

    await connectMongo();

    const pageNumber = Math.max(1, parseInt(req.query?.page ?? "1", 10));
    const currentPageSize = Math.min(
      500,
      Math.max(1, parseInt(req.query?.limit ?? "100", 10))
    );
    const skipCount = (pageNumber - 1) * currentPageSize;

    const docs = await Alert.find()
      .sort({ createdAt: -1 })
      .skip(skipCount)
      .limit(currentPageSize + 1)
      .lean();

    const hasNextPage = docs.length > currentPageSize;
    const hasPreviousPage = pageNumber > 1;
    const pageDocs = hasNextPage ? docs.slice(0, currentPageSize) : docs;

    const data = pageDocs.map((raw) => ({
      _id: String(raw._id),
      url: raw.url ?? "",
      thumbnail: raw.thumbnailUrl ?? raw.thumbnail ?? "",
      label: raw.label ?? "",
      status: raw.active ?? raw.status ?? false,
      createdAt: toISO(raw.createdAt),
      updatedAt: toISO(raw.updatedAt ?? raw.createdAt),
      __v: 0,
    }));

    return res.status(200).json({
      data,
      total: data.length,
      currentPageSize,
      hasNextPage,
      hasPreviousPage,
      pageNumber,
    });
  } catch (err) {
    console.error("Alert API error:", err);
    return res.status(500).json({ error: err.message });
  }
}
