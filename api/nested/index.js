import { initializeApp, getApps } from "firebase/app";
import {
  getFirestore,
  collection,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  setDoc,
  doc,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";

// ── Firebase Init ───────────────────────────────────────────────────────────────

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
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, Authorization, x-api-token, x-secret-token, token");
}

// ── Secret Token Authentication ─────────────────────────────────────────────

export const DEFAULT_SECRET_TOKEN = "alee_sports_secret_token_2026";
const VALID_SECRET_TOKENS = [
  process.env.API_SECRET_TOKEN,
  DEFAULT_SECRET_TOKEN,
  "alee-sports-secret-token-2026",
].filter(Boolean);

export function isValidSecretToken(token) {
  if (!token || typeof token !== "string") return false;
  return VALID_SECRET_TOKENS.includes(token.trim());
}

export async function parseRequestBody(req) {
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

export function extractSecretToken(req, body) {
  return (
    body?.token ||
    body?.secret_token ||
    body?.secretToken ||
    body?.auth_token ||
    body?.authToken ||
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

// ── Nested Builder ──────────────────────────────────────────────────────────────
// Returns ONLY { app_name, videos: [ Category -> SubCategories -> Videos ] }
//
// Matching rules:
//   SubCategory -> Category : subCategory.categories[].includes(category.name)
//   Video -> SubCategory    : video.subCategoryId === subCategory.id
//
// A SubCategory shared across multiple Categories appears under each one,
// along with its videos (with the correct category_id per parent).

function buildCleanNested({ categories, subCategories, videos }) {
  return categories
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((cat) => {
      // SubCategories linked to this Category
      const linkedSubs = subCategories
        .filter((sub) => {
          const catsArr = Array.isArray(sub.categories) ? sub.categories : [];
          return catsArr.includes(cat.name);
        })
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

      const subcategories = linkedSubs.map((sub) => {
        // Videos linked to this SubCategory
        const linkedVideos = videos
          .filter((vid) => vid.subCategoryId === sub.id)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .map((vid) => {
            // Resolve primary stream URL
            const rawUrls = vid.videoUrls;
            let streamUrl = null;
            if (Array.isArray(rawUrls) && rawUrls.length > 0 && rawUrls[0]) {
              streamUrl = rawUrls[0];
            } else if (typeof rawUrls === "string" && rawUrls.trim()) {
              streamUrl = rawUrls.trim();
            }

            // Required video fields
            const videoObj = {
              id:             vid.id,
              category_id:    cat.id,
              subcategory_id: sub.id,
              label:          vid.label       || "",
              thumbnail:      vid.imageUrl    || vid.thumbnail || "",
              url:            streamUrl       || vid.url       || null,
              description:    vid.description ?? "-",
              highlights:     Boolean(vid.highlights),
            };

            // Include videoUrls only when the field exists in Firestore
            if (Array.isArray(rawUrls)) {
              videoObj.videoUrls = rawUrls;
            } else if (typeof rawUrls === "string" && rawUrls.trim()) {
              videoObj.videoUrls = [rawUrls.trim()];
            }

            // Conditional ClearKey DRM functionality:
            // When Active Status = TRUE  -> Exclude clearKey1 & clearKey2 from API response
            // When Active Status = FALSE -> Include clearKey1 & clearKey2 with actual saved values
            const isActive = vid.status === 'Active' || vid.status === true || (vid.status === undefined && vid.active !== false);
            if (!isActive) {
              videoObj.clearKey1 = vid.clearKey1 ?? "";
              videoObj.clearKey2 = vid.clearKey2 ?? "";
            }

            return videoObj;
          });

        return {
          subcategory_id:        sub.id,
          subcategory_name:      sub.name     || "",
          subcategory_thumbnail: sub.imageUrl || sub.thumbnail || "",
          videos:                linkedVideos,
        };
      });

      return {
        category_id:   cat.id,
        category_name: cat.name || "",
        subcategories: subcategories,
      };
    });
}

// ── POST: Nested Category → SubCategories → Videos ──────────────────────────
// Saves/finds each level and links them correctly.

async function handleNestedPost(db, categoryObj) {
  const catName = categoryObj.category_name || categoryObj.name;
  if (!catName) throw new Error("category_name or name is required");

  // 1. Category — find existing or create new
  const catQuery = query(collection(db, "categories"), where("name", "==", catName));
  const catSnap  = await getDocs(catQuery);
  let catId = "";

  if (!catSnap.empty) {
    catId = catSnap.docs[0].id;
  } else {
    const catRef = await addDoc(collection(db, "categories"), {
      name:      catName,
      imageUrl:  categoryObj.category_thumbnail || categoryObj.imageUrl || "",
      order:     categoryObj.order ?? 0,
      createdAt: serverTimestamp(),
    });
    catId = catRef.id;
  }

  const createdSubs = [];
  const subs = Array.isArray(categoryObj.subcategories) ? categoryObj.subcategories : [];

  for (const sub of subs) {
    const subName = sub.subcategory_name || sub.name;
    if (!subName) continue;

    // 2. SubCategory — find existing or create; update categories[] if needed
    const subQuery = query(collection(db, "subCategories"), where("name", "==", subName));
    const subSnap  = await getDocs(subQuery);
    let subId = "";

    if (!subSnap.empty) {
      const subDoc = subSnap.docs[0];
      subId = subDoc.id;
      const existingCats = Array.isArray(subDoc.data().categories) ? subDoc.data().categories : [];
      if (!existingCats.includes(catName)) {
        await updateDoc(doc(db, "subCategories", subId), {
          categories: [...existingCats, catName],
        });
      }
    } else {
      const subRef = await addDoc(collection(db, "subCategories"), {
        name:      subName,
        imageUrl:  sub.subcategory_thumbnail || sub.imageUrl || "",
        categories: [catName],
        order:     sub.order ?? 0,
        createdAt: serverTimestamp(),
      });
      subId = subRef.id;
    }

    const createdVideos = [];
    const vids = Array.isArray(sub.videos) ? sub.videos : [];

    for (const vid of vids) {
      const vidLabel = vid.label;
      if (!vidLabel) continue;

      const rawUrls  = vid.videoUrls || (vid.url ? [vid.url] : []);
      const videoUrls = Array.isArray(rawUrls) ? rawUrls.filter(Boolean) : [rawUrls].filter(Boolean);

      // 3. Video — find existing or create
      const vidQuery = query(
        collection(db, "videos"),
        where("subCategoryId", "==", subId),
        where("label", "==", vidLabel)
      );
      const vidSnap = await getDocs(vidQuery);
      let vidId = "";

      if (!vidSnap.empty) {
        vidId = vidSnap.docs[0].id;
      } else {
        const vidRef = await addDoc(collection(db, "videos"), {
          label:         vidLabel,
          imageUrl:      vid.thumbnail || vid.imageUrl || "",
          videoUrls:     videoUrls,
          clearKey1:     vid.clearKey1 || "",
          clearKey2:     vid.clearKey2 || "",
          subCategoryId: subId,
          description:   vid.description ?? "-",
          highlights:    Boolean(vid.highlights),
          order:         vid.order ?? 0,
          createdAt:     serverTimestamp(),
        });
        vidId = vidRef.id;
      }

      const isVidActive = vid.status === 'Active' || vid.status === true || (vid.status === undefined && vid.active !== false);
      const createdVidObj = {
        id:             vidId,
        category_id:    catId,
        subcategory_id: subId,
        label:          vidLabel,
        thumbnail:      vid.thumbnail || vid.imageUrl || "",
        url:            vid.url || videoUrls[0] || null,
        videoUrls:      videoUrls,
        description:    vid.description ?? "-",
        highlights:     Boolean(vid.highlights),
      };
      if (!isVidActive) {
        createdVidObj.clearKey1 = vid.clearKey1 || "";
        createdVidObj.clearKey2 = vid.clearKey2 || "";
      }
      createdVideos.push(createdVidObj);
    }

    createdSubs.push({
      subcategory_id:        subId,
      subcategory_name:      subName,
      subcategory_thumbnail: sub.subcategory_thumbnail || sub.imageUrl || "",
      videos:                createdVideos,
    });
  }

  return {
    category_id:   catId,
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

  const app = getFirebaseApp();
  const db  = getFirestore(app);

  // ── Case 0: Flutter device-token registration { token, deviceId, platform } ─
  if (
    !Array.isArray(body) &&
    (body.token !== undefined || body.deviceId !== undefined || body.platform !== undefined) &&
    !body.category_name && !body.subcategories && !body.type
  ) {
    const { token, deviceId, platform } = body;

    // Validate required fields
    if (!token)    return res.status(400).json({ success: false, message: "token is required" });
    if (!deviceId) return res.status(400).json({ success: false, message: "deviceId is required" });
    if (!platform) return res.status(400).json({ success: false, message: "platform is required" });

    const docRef  = doc(db, "deviceTokens", deviceId);
    const docSnap = await getDoc(docRef);
    const isNew   = !docSnap.exists();

    // Build the write payload — always update token/platform/updatedAt;
    // only set createdAt when creating a new document.
    const writeData = {
      token,
      deviceId,
      platform,
      updatedAt: serverTimestamp(),
      ...(isNew ? { createdAt: serverTimestamp() } : {}),
    };

    // merge: true means existing fields not listed here won't be deleted
    await setDoc(docRef, writeData, { merge: true });

    return res.status(200).json({
      success: true,
      message: "Device token registered successfully",
      data: { token, deviceId, platform },
    });
  }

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
      results.push(await handleNestedPost(db, item));
    }
    return res.status(201).json({
      success: true,
      message: `${results.length} category/categories saved`,
      data:    results,
    });
  }

  // ── Case B: Single nested category object ────────────────────────────────
  if (body.category_name || body.subcategories) {
    const created = await handleNestedPost(db, body);
    return res.status(201).json({
      success: true,
      message: "Category, subcategories & videos saved",
      data:    created,
    });
  }

  // ── Case C: Flat payload with type field ─────────────────────────────────
  const { type, ...fields } = body;

  if (!type) {
    return res.status(400).json({
      error: "Payload must be a nested category object, an array of categories, or include 'type': 'category' | 'subCategory' | 'video'",
    });
  }

  let collectionName = "";
  let docData        = {};

  if (type === "category") {
    const { name, imageUrl = "", order = 0 } = fields;
    if (!name) return res.status(400).json({ error: "'name' is required" });
    collectionName = "categories";
    docData = { name, imageUrl, order, createdAt: serverTimestamp() };

  } else if (type === "subCategory") {
    const { name, imageUrl = "", categories = [], order = 0 } = fields;
    if (!name) return res.status(400).json({ error: "'name' is required" });
    if (!Array.isArray(categories) || categories.length === 0)
      return res.status(400).json({ error: "'categories' array is required (category names)" });
    collectionName = "subCategories";
    docData = { name, imageUrl, categories, order, createdAt: serverTimestamp() };

  } else if (type === "video") {
    const { label, imageUrl = "", videoUrls = [], clearKey1 = "", clearKey2 = "", subCategoryId, description = "", highlights = false, order = 0 } = fields;
    if (!label)         return res.status(400).json({ error: "'label' is required" });
    if (!subCategoryId) return res.status(400).json({ error: "'subCategoryId' is required" });
    collectionName = "videos";
    docData = {
      label, imageUrl,
      videoUrls:    Array.isArray(videoUrls) ? videoUrls.filter(Boolean) : [],
      clearKey1:    clearKey1 || "",
      clearKey2:    clearKey2 || "",
      subCategoryId, description,
      highlights:   Boolean(highlights),
      order,
      createdAt:    serverTimestamp(),
    };

  } else {
    return res.status(400).json({ error: `Unknown type '${type}'` });
  }

  const docRef = await addDoc(collection(db, collectionName), docData);
  return res.status(201).json({
    success: true,
    message: `${type} saved`,
    id:      docRef.id,
    data:    { id: docRef.id, ...docData, createdAt: new Date().toISOString() },
  });
}

// ── Main Handler ─────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  setCorsHeaders(res);

  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    const body = await parseRequestBody(req);
    req.body = body;

    // Detect if this is a Flutter device registration or Category/Video write payload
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

    // If client is requesting data (GET, or POST to retrieve data):
    if (req.method === "GET" || (!isDeviceRegistration && !isDataWrite && req.method === "POST")) {
      const token = extractSecretToken(req, body);
      if (!isValidSecretToken(token)) {
        return res.status(401).json({
          success: false,
          error: "Unauthorized: Invalid or missing secret token. Please provide the secret token in the request body.",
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
  const app = getFirebaseApp();
  const db  = getFirestore(app);

  // ── ?type=tokens → return real device tokens from Firestore ─────────────
  if (req.query?.type === "tokens") {
    const tokensSnap = await getDocs(collection(db, "deviceTokens"));
    const tokens = tokensSnap.docs.map((d) => {
      const data = d.data();
      return {
        token:     data.token,
        deviceId:  data.deviceId,
        platform:  data.platform,
        createdAt: data.createdAt ?? null,
        updatedAt: data.updatedAt ?? null,
      };
    });

    return res.status(200).json({
      success: true,
      data: tokens,
    });
  }

  // ── Default: return nested content (categories → subcategories → videos) ──
  const [catSnap, subSnap, vidSnap] = await Promise.all([
    getDocs(collection(db, "categories")),
    getDocs(collection(db, "subCategories")),
    getDocs(collection(db, "videos")),
  ]);

  const categories    = catSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const subCategories = subSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const videos        = vidSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

  const nested = buildCleanNested({ categories, subCategories, videos });

  return res.status(200).json({
    app_name: "Alee Sport",
    videos:   nested,
  });
}

