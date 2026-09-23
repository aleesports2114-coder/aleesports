/**
 * GET /content
 *
 * Returns all data in the exact format the Flutter app expects:
 * {
 *   "app_name": "Task Pilot",
 *   "videos": [
 *     {
 *       "category_id": "...",
 *       "category_name": "...",
 *       "subcategories": [
 *         {
 *           "subcategory_id": "...",
 *           "subcategory_name": "...",
 *           "subcategory_thumbnail": "...",
 *           "videos": [
 *             {
 *               "id": "...",
 *               "category_id": "...",
 *               "subcategory_id": "...",
 *               "label": "...",
 *               "thumbnail": "...",
 *               "url": "...",
 *               "description": "...",
 *               "highlights": true
 *             }
 *           ]
 *         }
 *       ]
 *     }
 *   ]
 * }
 */

import { initializeApp, getApps } from "firebase/app";
import { getFirestore, collection, getDocs, query, orderBy } from "firebase/firestore";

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

export default async function handler(req, res) {
  // ── CORS ──────────────────────────────────────────────────────────────────
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  try {
    const app = getFirebaseApp();
    const db  = getFirestore(app);

    // ── 1. Fetch all three collections in parallel ─────────────────────────
    const [catSnap, subSnap, vidSnap] = await Promise.all([
      getDocs(query(collection(db, "categories"),    orderBy("createdAt", "asc"))),
      getDocs(query(collection(db, "subCategories"), orderBy("createdAt", "asc"))),
      getDocs(query(collection(db, "videos"),        orderBy("createdAt", "asc"))),
    ]);

    // ── 2. Map raw Firestore docs using exact field names from admin panel ──
    const categories = catSnap.docs.map(d => ({
      category_id:   d.id,
      category_name: d.data().name ?? "",
      imageUrl:      d.data().imageUrl ?? "",
    }));

    // subCategories: selectedCategories is array of category IDs
    const subCategories = subSnap.docs.map(d => ({
      subcategory_id:        d.id,
      subcategory_name:      d.data().name       ?? "",
      subcategory_thumbnail: d.data().imageUrl   ?? "",
      status:                d.data().status     ?? true,
      selectedCategories:    d.data().selectedCategories ?? [],
    }));

    // videos: subCategoryId links to subCategory
    // imageUrl → thumbnail, videoUrls → url
    const videos = vidSnap.docs.map(d => ({
      id:            d.id,
      subcategory_id: d.data().subCategoryId ?? null,
      label:         d.data().label          ?? "",
      thumbnail:     d.data().imageUrl       ?? "",
      url:           d.data().videoUrls      ?? "",
      description:   d.data().description    ?? "",
      highlights:    d.data().highlights     ?? false,
      status:        d.data().status         ?? true,
    }));

    // ── 3. Build the nested response ───────────────────────────────────────
    //
    // Logic:
    //   Category → SubCategories (via selectedCategories array in subCategory)
    //              → Videos (via subCategoryId in video)
    //
    // Each video instance under a category gets that category's ID injected.

    const result = categories.map(cat => {
      // Find all subCategories that belong to this category
      const subCatsForCategory = subCategories.filter(sub =>
        sub.selectedCategories.includes(cat.category_id)
      );

      const subcategoriesNested = subCatsForCategory.map(sub => {
        // Find all active videos for this subCategory
        const videosForSub = videos
          .filter(v => v.subcategory_id === sub.subcategory_id && v.status !== false)
          .map(v => ({
            id:             v.id,
            category_id:    cat.category_id,   // inject current category's ID
            subcategory_id: sub.subcategory_id,
            label:          v.label,
            thumbnail:      v.thumbnail,
            url:            v.url,
            description:    v.description,
            highlights:     v.highlights,
          }));

        return {
          subcategory_id:        sub.subcategory_id,
          subcategory_name:      sub.subcategory_name,
          subcategory_thumbnail: sub.subcategory_thumbnail,
          videos:                videosForSub,
        };
      });

      return {
        category_id:   cat.category_id,
        category_name: cat.category_name,
        subcategories: subcategoriesNested,
      };
    });

    // ── 4. Return in exact expected format ─────────────────────────────────
    return res.status(200).json({
      app_name: "Task Pilot",
      videos: result,
    });

  } catch (error) {
    console.error("Content API error:", error);
    return res.status(500).json({ error: error.message });
  }
}
