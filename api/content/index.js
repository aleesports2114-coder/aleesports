/**
 * GET /content (or /api/content)
 *
 * Returns all categories with their nested subCategories and videos:
 *
 * [
 *   {
 *     "id": "catId",
 *     "name": "Cricket",
 *     "imageUrl": "...",
 *     "description": "...",
 *     "status": "Active",
 *     "subCategories": [
 *       {
 *         "id": "subId",
 *         "name": "IPL",
 *         "imageUrl": "...",
 *         "status": true,
 *         "videos": [
 *           {
 *             "id": "vidId",
 *             "label": "Match 1",
 *             "imageUrl": "...",
 *             "videoUrls": "...",
 *             "highlights": false,
 *             "status": true
 *           }
 *         ]
 *       }
 *     ]
 *   }
 * ]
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

function toDate(ts) {
  if (!ts) return null;
  if (ts.toDate) return ts.toDate().toISOString();
  return ts;
}

export default async function handler(req, res) {
  // ── CORS ──────────────────────────────────────────────────────────────────
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET")     return res.status(405).json({ error: "Method not allowed" });

  try {
    const app = getFirebaseApp();
    const db  = getFirestore(app);

    // ── 1. Fetch all three collections in parallel ─────────────────────────
    const [catSnap, subSnap, vidSnap] = await Promise.all([
      getDocs(query(collection(db, "categories"),    orderBy("createdAt", "asc"))),
      getDocs(query(collection(db, "subCategories"), orderBy("createdAt", "asc"))),
      getDocs(query(collection(db, "videos"),        orderBy("createdAt", "asc"))),
    ]);

    // ── 2. Map raw Firestore docs ──────────────────────────────────────────
    const categories = catSnap.docs.map(d => ({
      id:          d.id,
      name:        d.data().name        ?? "",
      imageUrl:    d.data().imageUrl    ?? "",
      description: d.data().description ?? "",
      status:      d.data().status      ?? "Active",
      createdAt:   toDate(d.data().createdAt),
    }));

    const subCategories = subSnap.docs.map(d => ({
      id:                 d.id,
      name:               d.data().name               ?? "",
      imageUrl:           d.data().imageUrl            ?? "",
      description:        d.data().description         ?? "",
      status:             d.data().status              ?? true,
      selectedCategories: d.data().selectedCategories  ?? [], // array of category IDs
      createdAt:          toDate(d.data().createdAt),
    }));

    const videos = vidSnap.docs.map(d => ({
      id:            d.id,
      label:         d.data().label         ?? "",
      imageUrl:      d.data().imageUrl       ?? "",
      videoUrls:     d.data().videoUrls      ?? "",
      description:   d.data().description    ?? "",
      highlights:    d.data().highlights     ?? false,
      status:        d.data().status         ?? true,
      subCategoryId: d.data().subCategoryId  ?? null,
      createdAt:     toDate(d.data().createdAt),
    }));

    // ── 3. Nest videos inside subCategories ───────────────────────────────
    const subCategoriesWithVideos = subCategories.map(sub => ({
      ...sub,
      videos: videos.filter(v => v.subCategoryId === sub.id),
    }));

    // ── 4. Nest subCategories inside categories ────────────────────────────
    const nested = categories.map(cat => ({
      ...cat,
      subCategories: subCategoriesWithVideos.filter(sub =>
        sub.selectedCategories.includes(cat.id)
      ),
    }));

    // ── 5. Summary counts ─────────────────────────────────────────────────
    return res.status(200).json({
      success: true,
      total: {
        categories:    categories.length,
        subCategories: subCategories.length,
        videos:        videos.length,
      },
      data: nested,
    });
  } catch (error) {
    console.error("Content API error:", error);
    return res.status(500).json({ error: error.message });
  }
}
