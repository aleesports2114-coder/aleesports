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

    // Fetch without orderBy to avoid index errors — sort in JS instead
    const [catSnap, subSnap, vidSnap] = await Promise.all([
      getDocs(collection(db, "categories")),
      getDocs(collection(db, "subCategories")),
      getDocs(collection(db, "videos")),
    ]);

    // ── Map categories ─────────────────────────────────────────────────────
    const categories = catSnap.docs.map(d => ({
      category_id:   d.id,
      category_name: d.data().name ?? "",
      imageUrl:      d.data().imageUrl ?? "",
    }));

    // ── Map subCategories ──────────────────────────────────────────────────
    // selectedCategories field stores an array of category document IDs
    const subCategories = subSnap.docs.map(d => {
      const data = d.data();
      // Handle both array and object formats just in case
      let selectedCats = data.selectedCategories ?? [];
      if (!Array.isArray(selectedCats)) {
        selectedCats = Object.values(selectedCats);
      }
      return {
        subcategory_id:        d.id,
        subcategory_name:      data.name       ?? "",
        subcategory_thumbnail: data.imageUrl   ?? "",
        status:                data.status     ?? true,
        selectedCategories:    selectedCats,
      };
    });

    // ── Map videos ─────────────────────────────────────────────────────────
    // subCategoryId links video to subcategory
    // imageUrl → thumbnail, videoUrls → url
    const videos = vidSnap.docs.map(d => {
      const data = d.data();
      return {
        id:             d.id,
        subcategory_id: data.subCategoryId ?? null,
        label:          data.label         ?? "",
        thumbnail:      data.imageUrl      ?? "",
        url:            data.videoUrls     ?? "",
        description:    data.description   ?? "",
        highlights:     data.highlights    ?? false,
        status:         data.status        ?? true,
      };
    });

    // ── Build nested response ──────────────────────────────────────────────
    const result = categories.map(cat => {
      // Subcategories that belong to this category
      const subCatsForCategory = subCategories.filter(sub =>
        sub.selectedCategories.includes(cat.category_id)
      );

      const subcategoriesNested = subCatsForCategory.map(sub => {
        // Videos for this subcategory (only active ones)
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
