import mongoose from "mongoose";

const DEFAULT_MONGODB_URI =
  "mongodb+srv://aleesports2114_db_user:alee123@cluster0.p3ovbes.mongodb.net/alee-sports?retryWrites=true&w=majority";

const globalCache = globalThis.__mongooseCache || { conn: null, promise: null };
globalThis.__mongooseCache = globalCache;

export async function connectMongo() {
  if (globalCache.conn && mongoose.connection.readyState === 1) {
    return globalCache.conn;
  }

  const uri = process.env.MONGODB_URI || DEFAULT_MONGODB_URI;

  if (!globalCache.promise) {
    globalCache.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 10000,
      })
      .then((m) => m)
      .catch((err) => {
        globalCache.promise = null;
        throw err;
      });
  }

  globalCache.conn = await globalCache.promise;
  return globalCache.conn;
}

const CategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    imageUrl: { type: String, default: "" },
    description: { type: String, default: "—" },
    status: { type: String, default: "Active" },
    order: { type: Number, default: 0 },
  },
  { timestamps: true, collection: "categories" }
);

const SubCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    imageUrl: { type: String, default: "" },
    description: { type: String, default: "—" },
    categories: { type: [String], default: [] },
    status: { type: String, default: "Active" },
    order: { type: Number, default: 0 },
  },
  { timestamps: true, collection: "subCategories" }
);

const VideoSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    subCategoryId: { type: String, default: null },
    subCategoryName: { type: String, default: null },
    imageUrl: { type: String, default: "" },
    videoUrls: { type: [String], default: [] },
    clearKey1: { type: String, default: "" },
    clearKey2: { type: String, default: "" },
    description: { type: String, default: "—" },
    highlights: { type: Boolean, default: false },
    status: { type: String, default: "Active" },
    order: { type: Number, default: 0 },
  },
  { timestamps: true, collection: "videos" }
);

const AlertSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    url: { type: String, default: "" },
    thumbnailUrl: { type: String, default: "" },
    active: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "alerts" }
);

const AdIdSchema = new mongoose.Schema(
  {
    categoryId: { type: String, required: true, unique: true, trim: true },
    categoryName: { type: String, required: true, trim: true },
    appOpen: { type: String, default: "", trim: true },
    interstitial: { type: String, default: "", trim: true },
    native: { type: String, default: "", trim: true },
    banner: { type: String, default: "", trim: true },
  },
  { timestamps: true, collection: "adIds" }
);

export const Category =
  mongoose.models.Category || mongoose.model("Category", CategorySchema);

export const SubCategory =
  mongoose.models.SubCategory || mongoose.model("SubCategory", SubCategorySchema);

export const Video =
  mongoose.models.Video || mongoose.model("Video", VideoSchema);

export const Alert =
  mongoose.models.Alert || mongoose.model("Alert", AlertSchema);

export const AdId =
  mongoose.models.AdId || mongoose.model("AdId", AdIdSchema);

export function serializeDoc(doc) {
  if (!doc) return null;
  const plain = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
  const id = String(plain._id ?? plain.id ?? "");
  delete plain._id;
  delete plain.__v;
  return {
    id,
    ...plain,
    createdAt: plain.createdAt instanceof Date ? plain.createdAt.toISOString() : plain.createdAt ?? null,
    updatedAt: plain.updatedAt instanceof Date ? plain.updatedAt.toISOString() : plain.updatedAt ?? null,
  };
}

export function setCorsHeaders(res, methods = "GET, POST, PUT, PATCH, DELETE, OPTIONS") {
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", methods);
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Accept, Authorization, x-api-token, x-secret-token, token"
  );
}

export function getRequestId(req) {
  return req.query?.id || req.body?.id || null;
}

export function isValidObjectId(id) {
  return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}

export async function parseRequestBody(req) {
  if (req.body && typeof req.body === "object" && Object.keys(req.body).length > 0) {
    return req.body;
  }
  if (typeof req.body === "string" && req.body.trim()) {
    try {
      return JSON.parse(req.body);
    } catch {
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
        } catch {
          resolve({});
        }
      });
      req.on("error", () => resolve({}));
    } catch {
      resolve({});
    }
  });
}

export function createCrudHandler(Model, { buildCreatePayload, buildUpdatePayload, label }) {
  return async function handler(req, res) {
    setCorsHeaders(res);
    if (req.method === "OPTIONS") return res.status(200).end();

    try {
      await connectMongo();

      if (req.method === "GET") {
        const docs = await Model.find().sort({ createdAt: -1 }).lean();
        return res.status(200).json({ success: true, data: docs.map(serializeDoc) });
      }

      req.body = await parseRequestBody(req);

      if (req.method === "POST") {
        const { payload, error } = buildCreatePayload(req.body || {});
        if (error) return res.status(400).json({ success: false, error });
        const created = await Model.create(payload);
        return res.status(201).json({ success: true, data: serializeDoc(created) });
      }

      if (req.method === "PUT" || req.method === "PATCH") {
        const id = getRequestId(req);
        if (!id || !isValidObjectId(id)) {
          return res.status(400).json({ success: false, error: `Valid ${label} id is required` });
        }
        const { payload, error } = buildUpdatePayload(req.body || {});
        if (error) return res.status(400).json({ success: false, error });

        const updated = await Model.findByIdAndUpdate(id, payload, { returnDocument: "after" }).lean();
        if (!updated) {
          return res.status(404).json({ success: false, error: `${label} not found` });
        }
        return res.status(200).json({ success: true, data: serializeDoc(updated) });
      }

      if (req.method === "DELETE") {
        const id = getRequestId(req);
        if (!id || !isValidObjectId(id)) {
          return res.status(400).json({ success: false, error: `Valid ${label} id is required` });
        }
        const deleted = await Model.findByIdAndDelete(id).lean();
        if (!deleted) {
          return res.status(404).json({ success: false, error: `${label} not found` });
        }
        return res.status(200).json({ success: true, id });
      }

      return res.status(405).json({ success: false, error: "Method not allowed" });
    } catch (err) {
      console.error(`${label} API error:`, err);
      return res.status(500).json({ success: false, error: err.message });
    }
  };
}

