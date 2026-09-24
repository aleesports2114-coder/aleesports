import contentHandler from "./content/index.js";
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
  // If ?raw=true is passed, return the raw flat Firestore documents for debugging
  const isRaw = req.query?.raw === "true" || req.url?.includes("raw=true");
  if (!isRaw) {
    return contentHandler(req, res);
  }

  res.setHeader("Access-Control-Allow-Origin", "*");

  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    const app = getFirebaseApp();
    const db  = getFirestore(app);

    const [catSnap, subSnap, vidSnap] = await Promise.all([
      getDocs(collection(db, "categories")),
      getDocs(collection(db, "subCategories")),
      getDocs(collection(db, "videos")),
    ]);

    return res.status(200).json({
      categories: catSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      subCategories: subSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      videos: vidSnap.docs.map(d => ({ id: d.id, ...d.data() })),
    });

  } catch (error) {
    return res.status(500).json({ error: error.message, stack: error.stack });
  }
}
