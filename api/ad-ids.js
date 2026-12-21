import {
  connectMongo,
  AdId,
  Category,
  setCorsHeaders,
  getRequestId,
  isValidObjectId,
  parseRequestBody,
} from "./_lib/mongo.js";

function extractAdFields(body = {}) {
  const ads = body.ads && typeof body.ads === "object" ? body.ads : {};
  const pick = (flatKey, nestedKey) => {
    const raw = body[flatKey] !== undefined ? body[flatKey] : ads[nestedKey]?.ad_id;
    return typeof raw === "string" ? raw.trim() : raw == null ? "" : String(raw).trim();
  };
  return {
    appOpen: pick("appOpen", "app_open"),
    interstitial: pick("interstitial", "interstitial"),
    native: pick("native", "native"),
    banner: pick("banner", "banner"),
  };
}

function formatAdminAdId(doc, categoryNameMap) {
  const categoryName = categoryNameMap?.get(doc.categoryId) || doc.categoryName || "";
  return {
    id: String(doc._id),
    category_id: doc.categoryId,
    category_name: categoryName,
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
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : doc.createdAt ?? null,
    updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : doc.updatedAt ?? null,
  };
}

export default async function handler(req, res) {
  setCorsHeaders(res);
  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    await connectMongo();

    if (req.method === "GET") {
      const [docs, categories] = await Promise.all([
        AdId.find().sort({ createdAt: -1 }).lean(),
        Category.find().lean(),
      ]);
      const nameMap = new Map(categories.map((c) => [String(c._id), c.name]));
      return res.status(200).json({
        status: true,
        success: true,
        data: docs.map((d) => formatAdminAdId(d, nameMap)),
      });
    }

    req.body = await parseRequestBody(req);

    if (req.method === "POST") {
      const categoryId = String(req.body?.categoryId ?? req.body?.category_id ?? "").trim();
      if (!categoryId || !isValidObjectId(categoryId)) {
        return res.status(400).json({
          success: false,
          error: "Please select a valid category.",
        });
      }

      const categoryDoc = await Category.findById(categoryId).lean();
      if (!categoryDoc) {
        return res.status(404).json({
          success: false,
          error: "Selected category not found.",
        });
      }

      const existing = await AdId.findOne({ categoryId }).lean();
      if (existing) {
        return res.status(409).json({
          success: false,
          error: "Ad IDs already exist for this category. Please edit the existing entry instead.",
        });
      }

      const adFields = extractAdFields(req.body);
      const created = await AdId.create({
        categoryId,
        categoryName: categoryDoc.name,
        ...adFields,
      });

      const nameMap = new Map([[categoryId, categoryDoc.name]]);
      return res.status(201).json({
        status: true,
        success: true,
        data: formatAdminAdId(created.toObject(), nameMap),
      });
    }

    if (req.method === "PUT" || req.method === "PATCH") {
      const id = getRequestId(req);
      if (!id || !isValidObjectId(id)) {
        return res.status(400).json({
          success: false,
          error: "Valid Ad IDs record id is required.",
        });
      }

      const existing = await AdId.findById(id).lean();
      if (!existing) {
        return res.status(404).json({
          success: false,
          error: "Ad IDs record not found.",
        });
      }

      const adFields = extractAdFields(req.body);
      const categoryDoc = await Category.findById(existing.categoryId).lean();
      const updated = await AdId.findByIdAndUpdate(
        id,
        {
          categoryName: categoryDoc?.name || existing.categoryName,
          ...adFields,
        },
        { returnDocument: "after" }
      ).lean();

      const nameMap = categoryDoc ? new Map([[existing.categoryId, categoryDoc.name]]) : new Map();
      return res.status(200).json({
        status: true,
        success: true,
        data: formatAdminAdId(updated, nameMap),
      });
    }

    if (req.method === "DELETE") {
      const id = getRequestId(req);
      if (!id || !isValidObjectId(id)) {
        return res.status(400).json({
          success: false,
          error: "Valid Ad IDs record id is required.",
        });
      }

      const deleted = await AdId.findByIdAndDelete(id).lean();
      if (!deleted) {
        return res.status(404).json({
          success: false,
          error: "Ad IDs record not found.",
        });
      }

      return res.status(200).json({ status: true, success: true, id });
    }

    return res.status(405).json({ success: false, error: "Method not allowed" });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({
        success: false,
        error: "Ad IDs already exist for this category. Please edit the existing entry instead.",
      });
    }
    console.error("Ad IDs API error:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
}
