import { initializeApp, getApps } from "firebase/app";
import {
  getFirestore,
  collection,
  getDocs,
  getDoc,
  setDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";
import {
  connectMongo,
  Category,
  SubCategory,
  Video,
  serializeDoc,
  parseRequestBody,
} from "../_lib/mongo.js";

// ── Firebase Init (Notifications / deviceTokens only) ─────────────────────────

const firebaseConfig = {
  apiKey: "AIzaSyA5ia6m2CldgcXtxbfGRKZMLIfn6I4HgvA",
  authDomain: "alee-sports.firebaseapp.com",
  projectId: "alee-sports",
  storageBucket: "alee-sports.firebasestorage.app",
  messagingSenderId: "136223180338",
  appId: "1:136223180338:web:ac7f098ca6a81b24d2de2b",
  measurementId: "G-F9Y2QX6EG5",
};

function getFirebaseApp() {
  if (getApps().length === 0) return initializeApp(firebaseConfig);
  return getApps()[0];
}

// ── CORS Headers ────────────────────────────────────────────────────────────────

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, Authorization");
}

// ── Secret Token Authentication ─────────────────────────────────────────────
// Hard-coded Bearer Token — only Authorization: Bearer <token> is accepted.

export const BEARER_TOKEN = "alee_sports_2026_secure";

export function extractBearerToken(req) {
  const authHeader = req.headers?.["authorization"] || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return null;
  return authHeader.slice(7).trim();
}

export function isValidSecretToken(token) {
  if (!token || typeof token !== "string") return false;
  return token.trim() === BEARER_TOKEN;
}

export { parseRequestBody };

// ── Nested Builder ──────────────────────────────────────────────────────────────
// Returns ONLY { app_name, videos: [ Category -> SubCategories -> Videos ] }
//
// Matching rules:
//   SubCategory -> Category : subCategory.categories[].includes(category.name)
//   Video -> SubCategory    : video.subCategoryId === subCategory.id

function buildCleanNested({ categories, subCategories, videos }) {
  return categories
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((cat) => {
      const linkedSubs = subCategories
        .filter((sub) => {
          const catsArr = Array.isArray(sub.categories) ? sub.categories : [];
          return catsArr.includes(cat.name);
        })
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

      const subcategories = linkedSubs.map((sub) => {
        const linkedVideos = videos
          .filter((vid) => vid.subCategoryId === sub.id)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .map((vid) => {
            const rawUrls = vid.videoUrls;
            let streamUrl = null;
            if (Array.isArray(rawUrls) && rawUrls.length > 0 && rawUrls[0]) {
              streamUrl = rawUrls[0];
            } else if (typeof rawUrls === "string" && rawUrls.trim()) {
              streamUrl = rawUrls.trim();
            }

            const videoObj = {
              id: vid.id,
              category_id: cat.id,
              subcategory_id: sub.id,
              label: vid.label || "",
              thumbnail: vid.imageUrl || vid.thumbnail || "",
              url: streamUrl || vid.url || null,
              description: vid.description ?? "-",
              highlights: Boolean(vid.highlights),
            };

            if (Array.isArray(rawUrls)) {
              videoObj.videoUrls = rawUrls;
            } else if (typeof rawUrls === "string" && rawUrls.trim()) {
              videoObj.videoUrls = [rawUrls.trim()];
            }

            const isActive =
              vid.status === "Active" ||
              vid.status === true ||
              (vid.status === undefined && vid.active !== false);
            if (!isActive) {
              videoObj.clearKey1 = vid.clearKey1 ?? "";
              videoObj.clearKey2 = vid.clearKey2 ?? "";
            }

            return videoObj;
          });

        return {
          subcategory_id: sub.id,
          subcategory_name: sub.name || "",
          subcategory_thumbnail: sub.imageUrl || sub.thumbnail || "",
          videos: linkedVideos,
        };
      });

      return {
        category_id: cat.id,
        category_name: cat.name || "",
        subcategories,
      };
    });
}

// ── POST: Nested Category → SubCategories → Videos (MongoDB) ─────────────────

async function handleNestedPost(categoryObj) {
  const catName = categoryObj.category_name || categoryObj.name;
  if (!catName) throw new Error("category_name or name is required");

  // 1. Category — find existing or create new
  let catDoc = await Category.findOne({ name: catName });
  if (!catDoc) {
    catDoc = await Category.create({
      name: catName,
      imageUrl: categoryObj.category_thumbnail || categoryObj.imageUrl || "",
      order: categoryObj.order ?? 0,
    });
  }
  const catId = String(catDoc._id);

  const createdSubs = [];
  const subs = Array.isArray(categoryObj.subcategories) ? categoryObj.subcategories : [];

  for (const sub of subs) {
    const subName = sub.subcategory_name || sub.name;
    if (!subName) continue;

    // 2. SubCategory — find existing or create; update categories[] if needed
    let subDoc = await SubCategory.findOne({ name: subName });
    if (subDoc) {
      const existingCats = Array.isArray(subDoc.categories) ? subDoc.categories : [];
      if (!existingCats.includes(catName)) {
        subDoc.categories = [...existingCats, catName];
        await subDoc.save();
      }
    } else {
      subDoc = await SubCategory.create({
        name: subName,
        imageUrl: sub.subcategory_thumbnail || sub.imageUrl || "",
        categories: [catName],
        order: sub.order ?? 0,
      });
    }
    const subId = String(subDoc._id);

    const createdVideos = [];
    const vids = Array.isArray(sub.videos) ? sub.videos : [];

    for (const vid of vids) {
      const vidLabel = vid.label;
      if (!vidLabel) continue;

      const rawUrls = vid.videoUrls || (vid.url ? [vid.url] : []);
      const videoUrls = Array.isArray(rawUrls)
        ? rawUrls.filter(Boolean)
        : [rawUrls].filter(Boolean);

      // 3. Video — find existing or create
      let vidDoc = await Video.findOne({ subCategoryId: subId, label: vidLabel });
      if (!vidDoc) {
        vidDoc = await Video.create({
          label: vidLabel,
          imageUrl: vid.thumbnail || vid.imageUrl || "",
          videoUrls,
          clearKey1: vid.clearKey1 || "",
          clearKey2: vid.clearKey2 || "",
          subCategoryId: subId,
          subCategoryName: subName,
          description: vid.description ?? "-",
          highlights: Boolean(vid.highlights),
          order: vid.order ?? 0,
        });
      }
      const vidId = String(vidDoc._id);

      const isVidActive =
        vid.status === "Active" ||
        vid.status === true ||
        (vid.status === undefined && vid.active !== false);
      const createdVidObj = {
        id: vidId,
        category_id: catId,
        subcategory_id: subId,
        label: vidLabel,
        thumbnail: vid.thumbnail || vid.imageUrl || "",
        url: vid.url || videoUrls[0] || null,
        videoUrls,
        description: vid.description ?? "-",
        highlights: Boolean(vid.highlights),
      };
      if (!isVidActive) {
        createdVidObj.clearKey1 = vid.clearKey1 || "";
        createdVidObj.clearKey2 = vid.clearKey2 || "";
      }
      createdVideos.push(createdVidObj);
    }

    createdSubs.push({
      subcategory_id: subId,
      subcategory_name: subName,
      subcategory_thumbnail: sub.subcategory_thumbnail || sub.imageUrl || "",
      videos: createdVideos,
    });
  }

  return {
    category_id: catId,
    category_name: catName,
    subcategories: createdSubs,
  };
}

// ── POST Handler ────────────────────────────────────────────────────────────

async function handlePost(req, res) {
  const body = req.body;

  if (!body || (typeof body !== "object" && !Array.isArray(body))) {
    return res.status(400).json({ error: "JSON body required" });
  }

  // ── Case 0: Flutter device-token registration { token, deviceId, platform } (Firestore) ─
  if (
    !Array.isArray(body) &&
    (body.token !== undefined || body.deviceId !== undefined || body.platform !== undefined) &&
    !body.category_name &&
    !body.subcategories &&
    !body.type
  ) {
    const { token, deviceId, platform } = body;

    if (!token) return res.status(400).json({ success: false, message: "token is required" });
    if (!deviceId) return res.status(400).json({ success: false, message: "deviceId is required" });
    if (!platform) return res.status(400).json({ success: false, message: "platform is required" });

    const normalizedPlatform = String(platform).trim().toLowerCase();
    if (normalizedPlatform !== "android") {
      return res.status(400).json({
        success: false,
        message: "Only android devices can be registered",
      });
    }

    const db = getFirestore(getFirebaseApp());
    const docRef = doc(db, "deviceTokens", deviceId);
    const docSnap = await getDoc(docRef);
    const isNew = !docSnap.exists();

    const writeData = {
      token,
      deviceId,
      platform: "android",
      updatedAt: serverTimestamp(),
      ...(isNew ? { createdAt: serverTimestamp() } : {}),
    };

    await setDoc(docRef, writeData, { merge: true });

    return res.status(200).json({
      success: true,
      message: "Device token registered successfully",
      data: { token, deviceId, platform: "android" },
    });
  }

  await connectMongo();

  // ── Case A: Array or wrapper object (videos/categories array) ────────────
  let itemsToProcess = null;
  if (Array.isArray(body)) {
    itemsToProcess = body;
  } else if (Array.isArray(body?.videos)) {
    itemsToProcess = body.videos;
  } else if (Array.isArray(body?.categories)) {
    itemsToProcess = body.categories;
  }

  if (itemsToProcess) {
    const results = [];
    for (const item of itemsToProcess) {
      results.push(await handleNestedPost(item));
    }
    return res.status(201).json({
      success: true,
      message: `${results.length} category/categories saved`,
      data: results,
    });
  }

  // ── Case B: Single nested category object ────────────────────────────────
  if (body.category_name || body.subcategories) {
    const created = await handleNestedPost(body);
    return res.status(201).json({
      success: true,
      message: "Category, subcategories & videos saved",
      data: created,
    });
  }

  // ── Case C: Flat payload with type field ─────────────────────────────────
  const { type, ...fields } = body;

  if (!type) {
    return res.status(400).json({
      error:
        "Payload must be a nested category object, an array of categories, or include 'type': 'category' | 'subCategory' | 'video'",
    });
  }

  let savedDoc = null;

  if (type === "category") {
    const { name, imageUrl = "", order = 0 } = fields;
    if (!name) return res.status(400).json({ error: "'name' is required" });
    savedDoc = await Category.create({ name, imageUrl, order });
  } else if (type === "subCategory") {
    const { name, imageUrl = "", categories = [], order = 0 } = fields;
    if (!name) return res.status(400).json({ error: "'name' is required" });
    if (!Array.isArray(categories) || categories.length === 0) {
      return res.status(400).json({ error: "'categories' array is required (category names)" });
    }
    savedDoc = await SubCategory.create({ name, imageUrl, categories, order });
  } else if (type === "video") {
    const {
      label,
      imageUrl = "",
      videoUrls = [],
      clearKey1 = "",
      clearKey2 = "",
      subCategoryId,
      description = "",
      highlights = false,
      order = 0,
    } = fields;
    if (!label) return res.status(400).json({ error: "'label' is required" });
    if (!subCategoryId) return res.status(400).json({ error: "'subCategoryId' is required" });

    savedDoc = await Video.create({
      label,
      imageUrl,
      videoUrls: Array.isArray(videoUrls) ? videoUrls.filter(Boolean) : [],
      clearKey1: clearKey1 || "",
      clearKey2: clearKey2 || "",
      subCategoryId,
      description,
      highlights: Boolean(highlights),
      order,
    });
  } else {
    return res.status(400).json({ error: `Unknown type '${type}'` });
  }

  const serialized = serializeDoc(savedDoc);
  return res.status(201).json({
    success: true,
    message: `${type} saved`,
    id: serialized.id,
    data: serialized,
  });
}

// ── Main Handler ─────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  setCorsHeaders(res);

  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    const body = await parseRequestBody(req);
    req.body = body;

    const isDeviceRegistration =
      req.method === "POST" &&
      !Array.isArray(body) &&
      body.deviceId &&
      body.platform &&
      !body.category_name &&
      !body.subcategories &&
      !body.type;

    const isDataWrite =
      req.method === "POST" &&
      (Array.isArray(body) ||
        Array.isArray(body?.videos) ||
        Array.isArray(body?.categories) ||
        body.category_name ||
        body.subcategories ||
        body.type);

    if (req.method === "GET" || (!isDeviceRegistration && !isDataWrite && req.method === "POST")) {
      const token = extractBearerToken(req);
      if (!isValidSecretToken(token)) {
        return res.status(401).json({
          success: false,
          error:
            "Unauthorized: Missing or invalid Bearer token. Set header: Authorization: Bearer alee_sports_2026_secure",
        });
      }

      return await handleGet(req, res);
    }

    if (req.method === "POST") return await handlePost(req, res);
    return res.status(405).json({ error: "Method not allowed. Use GET or POST." });
  } catch (error) {
    console.error("API error:", error);
    return res.status(500).json({ error: error.message });
  }
}

// ── GET Handler ───────────────────────────────────────────────────────────────

async function handleGet(req, res) {
  // ── ?type=tokens → return real Android device tokens from Firestore ──────
  if (req.query?.type === "tokens") {
    const db = getFirestore(getFirebaseApp());
    const tokensSnap = await getDocs(collection(db, "deviceTokens"));
    const tokens = tokensSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          token: data.token,
          deviceId: data.deviceId,
          platform: data.platform,
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      })
      .filter((t) => String(t.platform || "").trim().toLowerCase() === "android");

    return res.status(200).json({
      success: true,
      data: tokens,
    });
  }

  // ── Default: return nested content from MongoDB (categories → subcategories → videos) ──
  await connectMongo();
  const [catDocs, subDocs, vidDocs] = await Promise.all([
    Category.find().lean(),
    SubCategory.find().lean(),
    Video.find().lean(),
  ]);

  const categories = catDocs.map(serializeDoc);
  const subCategories = subDocs.map(serializeDoc);
  const videos = vidDocs.map(serializeDoc);

  const nested = buildCleanNested({ categories, subCategories, videos });

  return res.status(200).json({
    app_name: "Alee Sport",
    videos: nested,
  });
}
