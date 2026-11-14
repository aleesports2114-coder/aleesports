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

  if (req.method === "OPTIONS") return res.status(200).end();

  const token =
    req.body?.token ||
    req.body?.secret_token ||
    req.headers?.["x-api-token"] ||
    req.headers?.["token"] ||
    req.query?.token;

  if (token !== "alee_sports_secret_token_2026" && token !== "alee-sports-secret-token-2026") {
    return res.status(401).json({ error: "Unauthorized: Invalid or missing token" });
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
