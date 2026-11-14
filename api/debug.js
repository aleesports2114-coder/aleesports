import { initializeApp, getApps } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyA5ia6m2CldgcXtxbfGRKZMLIfn6I4HgvA",
  authDomain: "alee-sports.firebaseapp.com",
  projectId: "alee-sports",
  storageBucket: "alee-sports.firebasestorage.app",
  messagingSenderId: "136223180338",
  appId: "1:136223180338:web:ac7f098ca6a81b24d2de2b",
  measurementId: "G-F9Y2QX6EG5"
};

function getFirebaseApp() {
  if (getApps().length === 0) return initializeApp(firebaseConfig);
  return getApps()[0];
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") return res.status(200).end();

  // ── Bearer Token Auth ─────────────────────────────────────────────────────
  const BEARER_TOKEN = "alee_sports_2026_secure";
  const authHeader = req.headers?.["authorization"] || "";
  const token = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : null;

  if (token !== BEARER_TOKEN) {
    return res.status(401).json({ error: "Unauthorized: Missing or invalid Bearer token. Set header: Authorization: Bearer alee_sports_2026_secure" });
  }

  try {
    const app = getFirebaseApp();
    const db = getFirestore(app);

    const [catSnap, subSnap, vidSnap, devSnap] = await Promise.all([
      getDocs(collection(db, "categories")),
      getDocs(collection(db, "subCategories")),
      getDocs(collection(db, "videos")),
      getDocs(collection(db, "deviceTokens")),
    ]);

    return res.status(200).json({
      categories: catSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      subCategories: subSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      videos: vidSnap.docs.map(d => ({ id: d.id, ...d.data() })),
      devices: devSnap.docs.map(d => ({ id: d.id, ...d.data() })),
    });

  } catch (error) {
    return res.status(500).json({ error: error.message, stack: error.stack });
  }
}
