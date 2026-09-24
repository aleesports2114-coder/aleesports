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

/**
 * Transformation Function: Flat Firestore Data -> Nested API Response
 * 
 * Rules:
 * 1. SubCategory -> Category via subCategory.categories (matching category.name).
 * 2. Video -> SubCategory via video.subCategoryId === subCategory.id.
 * 3. Empty videoUrls -> url: null (otherwise first element).
 * 4. Empty subcategories or videos -> [] empty array.
 * 5. Timestamps and status are excluded from output.
 */
export function transformToNestedContent({ categories = [], subCategories = [], videos = [] }) {
  const nestedCategories = categories.map((cat) => {
    // 1. Link SubCategory to Category using "categories" array (matching category.name)
    const linkedSubCategories = subCategories.filter((sub) => {
      const catsArray = Array.isArray(sub.categories) ? sub.categories : [];
      return catsArray.includes(cat.name);
    });

    const subcategoriesNested = linkedSubCategories.map((sub) => {
      // 2. Link Video to SubCategory using video.subCategoryId === sub.id
      const linkedVideos = videos
        .filter((vid) => vid.subCategoryId === sub.id)
        .map((vid) => {
          // Extract first URL if present, otherwise null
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

  return {
    app_name: "Task Pilot",
    videos: nestedCategories,
  };
}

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

    // Fetch collections from Firestore
    const [catSnap, subSnap, vidSnap] = await Promise.all([
      getDocs(collection(db, "categories")),
      getDocs(collection(db, "subCategories")),
      getDocs(collection(db, "videos")),
    ]);

    // Flat data arrays
    const categories = catSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const subCategories = subSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const videos = vidSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    // Transform flat data to nested format
    const nestedData = transformToNestedContent({
      categories,
      subCategories,
      videos,
    });

    return res.status(200).json(nestedData);

  } catch (error) {
    console.error("Content API error:", error);
    return res.status(500).json({ error: error.message });
  }
}
