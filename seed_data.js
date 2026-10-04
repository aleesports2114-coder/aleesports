import { initializeApp } from "firebase/app";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  updateDoc,
  doc,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDQdVeHujhwpOA9Pda2GcAv3HBkRDUBGVY",
  authDomain: "live-cricket-tv-hd-591c1.firebaseapp.com",
  projectId: "live-cricket-tv-hd-591c1",
  storageBucket: "live-cricket-tv-hd-591c1.firebasestorage.app",
  messagingSenderId: "591190434639",
  appId: "1:591190434639:web:ba8dcb27e0279e1a599b3a",
};

const app = initializeApp(firebaseConfig);
const db  = getFirestore(app);

async function seedData() {
  console.log("Fetching reference data from https://nest-rest-api-blush.vercel.app/app-content ...");
  const response = await fetch("https://nest-rest-api-blush.vercel.app/app-content");
  if (!response.ok) {
    throw new Error(`Failed to fetch reference content: ${response.status} ${response.statusText}`);
  }
  const data = await response.json();
  const categoriesList = data.videos || [];

  console.log(`Found ${categoriesList.length} top-level categories in reference data.`);

  let totalCategoriesProcessed = 0;
  let totalSubcategoriesProcessed = 0;
  let totalVideosProcessed = 0;

  for (let catIdx = 0; catIdx < categoriesList.length; catIdx++) {
    const catItem = categoriesList[catIdx];
    const catName = catItem.category_name;
    if (!catName) continue;

    // 1. Category Save or Find
    const catQuery = query(collection(db, "categories"), where("name", "==", catName));
    const catSnap = await getDocs(catQuery);
    let catId = "";

    if (!catSnap.empty) {
      catId = catSnap.docs[0].id;
      console.log(`Category existing: "${catName}" (${catId})`);
    } else {
      const catRef = await addDoc(collection(db, "categories"), {
        name: catName,
        imageUrl: catItem.category_thumbnail || catItem.imageUrl || "",
        order: catIdx + 1,
        createdAt: serverTimestamp(),
      });
      catId = catRef.id;
      console.log(`Category created: "${catName}" (${catId})`);
    }
    totalCategoriesProcessed++;

    const subs = Array.isArray(catItem.subcategories) ? catItem.subcategories : [];

    for (let subIdx = 0; subIdx < subs.length; subIdx++) {
      const subItem = subs[subIdx];
      const subName = subItem.subcategory_name;
      if (!subName) continue;

      // 2. SubCategory Save or Find or Update
      const subQuery = query(collection(db, "subCategories"), where("name", "==", subName));
      const subSnap = await getDocs(subQuery);
      let subId = "";

      if (!subSnap.empty) {
        const subDoc = subSnap.docs[0];
        subId = subDoc.id;
        const existingCats = Array.isArray(subDoc.data().categories) ? subDoc.data().categories : [];
        if (!existingCats.includes(catName)) {
          await updateDoc(doc(db, "subCategories", subId), {
            categories: [...existingCats, catName],
          });
          console.log(`Updated subcategory "${subName}" to include category "${catName}"`);
        }
      } else {
        const subRef = await addDoc(collection(db, "subCategories"), {
          name: subName,
          imageUrl: subItem.subcategory_thumbnail || subItem.imageUrl || "",
          categories: [catName],
          order: subIdx + 1,
          createdAt: serverTimestamp(),
        });
        subId = subRef.id;
        console.log(`SubCategory created: "${subName}" (${subId})`);
      }
      totalSubcategoriesProcessed++;

      const vids = Array.isArray(subItem.videos) ? subItem.videos : [];

      for (let vidIdx = 0; vidIdx < vids.length; vidIdx++) {
        const vidItem = vids[vidIdx];
        const vidLabel = vidItem.label;
        if (!vidLabel) continue;

        const streamUrl = vidItem.url || (Array.isArray(vidItem.videoUrls) ? vidItem.videoUrls[0] : null);
        const videoUrls = streamUrl ? [streamUrl] : [];

        // 3. Video Save or Find
        const vidQuery = query(
          collection(db, "videos"),
          where("subCategoryId", "==", subId),
          where("label", "==", vidLabel)
        );
        const vidSnap = await getDocs(vidQuery);

        if (vidSnap.empty) {
          const vidRef = await addDoc(collection(db, "videos"), {
            label: vidLabel,
            imageUrl: vidItem.thumbnail || vidItem.imageUrl || "",
            videoUrls: videoUrls,
            subCategoryId: subId,
            description: vidItem.description ?? "-",
            highlights: Boolean(vidItem.highlights),
            order: vidIdx + 1,
            createdAt: serverTimestamp(),
          });
          console.log(`Video created: "${vidLabel}" (${vidRef.id})`);
        }
        totalVideosProcessed++;
      }
    }
  }

  console.log("\n=== Seeding Summary ===");
  console.log(`Categories: ${totalCategoriesProcessed}`);
  console.log(`SubCategories: ${totalSubcategoriesProcessed}`);
  console.log(`Videos: ${totalVideosProcessed}`);
  console.log("Database successfully seeded!");
}

seedData().catch((err) => {
  console.error("Seeding error:", err);
  process.exit(1);
});
