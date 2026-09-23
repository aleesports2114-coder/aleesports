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

    const [catSnap, subSnap, vidSnap] = await Promise.all([
      getDocs(collection(db, "categories")),
      getDocs(collection(db, "subCategories")),
      getDocs(collection(db, "videos")),
    ]);

    // ── Categories ────────────────────────────────────────────────────────
    const categories = catSnap.docs.map(d => ({
      category_id:   d.id,
      category_name: d.data().name ?? "",
    }));

    // ── SubCategories ─────────────────────────────────────────────────────
    // FIX: field is "categories" (array of category NAMES, not IDs)
    const subCategories = subSnap.docs.map(d => {
      const data = d.data();
      let cats = data.categories ?? data.selectedCategories ?? [];
      if (!Array.isArray(cats)) cats = Object.values(cats);
      return {
        subcategory_id:        d.id,
        subcategory_name:      data.name     ?? "",
        subcategory_thumbnail: data.imageUrl ?? "",
        status:                data.status   ?? true,
        linkedCategoryNames:   cats,  // e.g. ["IND", "Pakistan"]
      };
    });

    // ── Videos ────────────────────────────────────────────────────────────
    // FIX: videoUrls is an ARRAY — take first element as the stream url
    const videos = vidSnap.docs.map(d => {
      const data = d.data();
      const rawUrls = data.videoUrls ?? [];
      const url = Array.isArray(rawUrls)
        ? (rawUrls[0] ?? "")
        : (rawUrls ?? "");

      return {
        id:             d.id,
        subcategory_id: data.subCategoryId ?? null,
        label:          data.label         ?? "",
        thumbnail:      data.imageUrl      ?? "",
        url,
        description:    data.description   ?? "",
        highlights:     data.highlights    ?? false,
        status:         data.status        ?? true,
      };
    });

    // ── Build nested response ─────────────────────────────────────────────
    // SubCategories link to categories by NAME (not ID)
    const result = categories.map(cat => {
      const subCatsForCategory = subCategories.filter(sub =>
        sub.linkedCategoryNames.includes(cat.category_name)
      );

      const subcategoriesNested = subCatsForCategory.map(sub => {
        const videosForSub = videos
          .filter(v => v.subcategory_id === sub.subcategory_id && v.status !== false)
          .map(v => ({
            id:             v.id,
            category_id:    cat.category_id,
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

    return res.status(200).json({
      app_name: "Task Pilot",
      videos: result,
    });

  } catch (error) {
    console.error("Content API error:", error);
    return res.status(500).json({ error: error.message });
  }
}
