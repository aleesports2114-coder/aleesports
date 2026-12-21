import { connectMongo, AdId, Category, setCorsHeaders } from "./_lib/mongo.js";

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

export default async function handler(req, res) {
  setCorsHeaders(res, "GET, OPTIONS");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET") {
    return res.status(405).json({ status: false, error: "Method not allowed. Use GET." });
  }

  try {
    const token = extractBearerToken(req);
    if (!isValidSecretToken(token)) {
      return res.status(401).json({
        status: false,
        error:
          "Unauthorized: Missing or invalid Bearer token. Set header: Authorization: Bearer alee_sports_2026_secure",
      });
    }

    await connectMongo();

    const filter = {};
    if (req.query?.category_id) {
      filter.categoryId = String(req.query.category_id).trim();
    }

    const [docs, categories] = await Promise.all([
      AdId.find(filter).sort({ createdAt: -1 }).lean(),
      Category.find().lean(),
    ]);

    const nameMap = new Map(categories.map((c) => [String(c._id), c.name]));

    const data = docs.map((doc) => ({
      category_id: doc.categoryId,
      category_name: nameMap.get(doc.categoryId) || doc.categoryName || "",
      ads: {
        app_open: {
          label: "App Open Ad",
          ad_id: doc.appOpen ?? "",
        },
        interstitial: {
          label: "Interstitial Ad",
          ad_id: doc.interstitial ?? "",
        },
        native: {
          label: "Native Ad",
          ad_id: doc.native ?? "",
        },
        banner: {
          label: "Banner Ad",
          ad_id: doc.banner ?? "",
        },
      },
    }));

    return res.status(200).json({
      status: true,
      data,
    });
  } catch (err) {
    console.error("Ad IDs public API error:", err);
    return res.status(500).json({ status: false, error: err.message });
  }
}
