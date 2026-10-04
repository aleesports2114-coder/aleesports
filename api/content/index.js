import { initializeApp, getApps } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDQdVeHujhwpOA9Pda2GcAv3HBkRDUBGVY",
  authDomain: "live-cricket-tv-hd-591c1.firebaseapp.com",
  projectId: "live-cricket-tv-hd-591c1",
  storageBucket: "live-cricket-tv-hd-591c1.firebasestorage.app",
  messagingSenderId: "591190434639",
  appId: "1:591190434639:web:ba8dcb27e0279e1a599b3a",
};

function getFirebaseApp() {
  if (getApps().length === 0) return initializeApp(firebaseConfig);
  return getApps()[0];
}

// ── Flat Arrays ────────────────────────────────────────────────────────────────

function buildFlatCategories(categories) {
  return categories.map((cat) => ({
    id: cat.id,
    name: cat.name || "",
    imageUrl: cat.imageUrl || "",
    order: cat.order ?? null,
  }));
}

function buildFlatSubCategories(subCategories) {
  return subCategories.map((sub) => ({
    id: sub.id,
    name: sub.name || "",
    imageUrl: sub.imageUrl || "",
    categories: Array.isArray(sub.categories) ? sub.categories : [],
    order: sub.order ?? null,
  }));
}

function buildFlatVideos(videos) {
  return videos.map((vid) => {
    const rawUrls = vid.videoUrls;
    let streamUrl = null;
    if (Array.isArray(rawUrls) && rawUrls.length > 0 && rawUrls[0]) {
      streamUrl = rawUrls[0];
    } else if (typeof rawUrls === "string" && rawUrls.trim()) {
      streamUrl = rawUrls.trim();
    }

    return {
      id: vid.id,
      label: vid.label || "",
      thumbnail: vid.imageUrl || "",
      url: streamUrl,
      videoUrls: Array.isArray(rawUrls) ? rawUrls.filter(Boolean) : [],
      subCategoryId: vid.subCategoryId || null,
      description: vid.description ?? "",
      highlights: Boolean(vid.highlights),
      order: vid.order ?? null,
    };
  });
}

// ── Nested Format ──────────────────────────────────────────────────────────────

export function transformToNestedContent({ categories = [], subCategories = [], videos = [] }) {
  const nestedCategories = categories.map((cat) => {
    const linkedSubCategories = subCategories.filter((sub) => {
      const catsArray = Array.isArray(sub.categories) ? sub.categories : [];
      return catsArray.includes(cat.name);
    });

    const subcategoriesNested = linkedSubCategories.map((sub) => {
      const linkedVideos = videos
        .filter((vid) => vid.subCategoryId === sub.id)
        .map((vid) => {
          const rawUrls = vid.videoUrls;
          let streamUrl = null;
          if (Array.isArray(rawUrls) && rawUrls.length > 0 && rawUrls[0]) {
            streamUrl = rawUrls[0];
          } else if (typeof rawUrls === "string" && rawUrls.trim()) {
            streamUrl = rawUrls.trim();
          }

          return {
            id: vid.id,
            category_id: cat.id,
            subcategory_id: sub.id,
            label: vid.label || "",
            thumbnail: vid.imageUrl || "",
            url: streamUrl,
            videoUrls: Array.isArray(rawUrls) ? rawUrls.filter(Boolean) : [],
            description: vid.description ?? "",
            highlights: Boolean(vid.highlights),
          };
        });

      return {
        subcategory_id: sub.id,
        subcategory_name: sub.name || "",
        subcategory_thumbnail: sub.imageUrl || "",
        videos: linkedVideos,
      };
    });

    return {
      category_id: cat.id,
      category_name: cat.name || "",
      subcategories: subcategoriesNested,
    };
  });

  return nestedCategories;
}

// ── Handler ────────────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  try {
    const app = getFirebaseApp();
    const db  = getFirestore(app);

    // Fetch all three collections in parallel
    const [catSnap, subSnap, vidSnap] = await Promise.all([
      getDocs(collection(db, "categories")),
      getDocs(collection(db, "subCategories")),
      getDocs(collection(db, "videos")),
    ]);

    // Raw flat arrays
    const categories    = catSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const subCategories = subSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const videos        = vidSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    // Build response
    const response = {
      app_name: "Task Pilot",

      // ── Flat Arrays ──────────────────────────────────────────────────────
      categories:    buildFlatCategories(categories),
      subCategories: buildFlatSubCategories(subCategories),
      videos:        buildFlatVideos(videos),

      // ── Nested / Grouped Format ──────────────────────────────────────────
      nested: transformToNestedContent({ categories, subCategories, videos }),

      // ── Meta ─────────────────────────────────────────────────────────────
      meta: {
        totalCategories:    categories.length,
        totalSubCategories: subCategories.length,
        totalVideos:        videos.length,
        generatedAt:        new Date().toISOString(),
      },
    };

    return res.status(200).json(response);

  } catch (error) {
    console.error("Content API error:", error);
    return res.status(500).json({ error: error.message });
  }
}
