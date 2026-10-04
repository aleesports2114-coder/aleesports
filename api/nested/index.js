import { initializeApp, getApps } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

// ── Firebase Init ───────────────────────────────────────────────────────────────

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

// ── CORS Headers ────────────────────────────────────────────────────────────────

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");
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

// ── Handler ─────────────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  setCorsHeaders(res);

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed. Use GET." });
  }

  try {
    const app = getFirebaseApp();
    const db  = getFirestore(app);

    // Fetch all three collections in parallel
    const [catSnap, subSnap, vidSnap] = await Promise.all([
      getDocs(collection(db, "categories")),
      getDocs(collection(db, "subCategories")),
      getDocs(collection(db, "videos")),
    ]);

    const categories    = catSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const subCategories = subSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const videos        = vidSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

    const nested = buildCleanNested({ categories, subCategories, videos });

    // Return ONLY: { app_name, videos: [...nested...] }
    return res.status(200).json({
      app_name: "Task Pilot",
      videos:   nested,
    });
  } catch (error) {
    console.error("Nested API error:", error);
    return res.status(500).json({ error: error.message });
  }
}
