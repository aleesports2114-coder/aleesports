import {
  connectMongo,
  Category,
  SubCategory,
  Video,
} from "./api/_lib/mongo.js";

async function seedData() {
  await connectMongo();
  console.log("Connected to MongoDB.");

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
    let catDoc = await Category.findOne({ name: catName });
    if (catDoc) {
      console.log(`Category existing: "${catName}" (${catDoc._id})`);
    } else {
      catDoc = await Category.create({
        name: catName,
        imageUrl: catItem.category_thumbnail || catItem.imageUrl || "",
        order: catIdx + 1,
      });
      console.log(`Category created: "${catName}" (${catDoc._id})`);
    }
    totalCategoriesProcessed++;

    const subs = Array.isArray(catItem.subcategories) ? catItem.subcategories : [];

    for (let subIdx = 0; subIdx < subs.length; subIdx++) {
      const subItem = subs[subIdx];
      const subName = subItem.subcategory_name;
      if (!subName) continue;

      // 2. SubCategory Save or Find or Update
      let subDoc = await SubCategory.findOne({ name: subName });
      if (subDoc) {
        const existingCats = Array.isArray(subDoc.categories) ? subDoc.categories : [];
        if (!existingCats.includes(catName)) {
          subDoc.categories = [...existingCats, catName];
          await subDoc.save();
          console.log(`Updated subcategory "${subName}" to include category "${catName}"`);
        }
      } else {
        subDoc = await SubCategory.create({
          name: subName,
          imageUrl: subItem.subcategory_thumbnail || subItem.imageUrl || "",
          categories: [catName],
          order: subIdx + 1,
        });
        console.log(`SubCategory created: "${subName}" (${subDoc._id})`);
      }
      const subId = String(subDoc._id);
      totalSubcategoriesProcessed++;

      const vids = Array.isArray(subItem.videos) ? subItem.videos : [];

      for (let vidIdx = 0; vidIdx < vids.length; vidIdx++) {
        const vidItem = vids[vidIdx];
        const vidLabel = vidItem.label;
        if (!vidLabel) continue;

        const streamUrl = vidItem.url || (Array.isArray(vidItem.videoUrls) ? vidItem.videoUrls[0] : null);
        const videoUrls = streamUrl ? [streamUrl] : [];

        // 3. Video Save or Find
        const existingVid = await Video.findOne({ subCategoryId: subId, label: vidLabel });
        if (!existingVid) {
          const vidDoc = await Video.create({
            label: vidLabel,
            imageUrl: vidItem.thumbnail || vidItem.imageUrl || "",
            videoUrls,
            subCategoryId: subId,
            subCategoryName: subName,
            description: vidItem.description ?? "-",
            highlights: Boolean(vidItem.highlights),
            order: vidIdx + 1,
          });
          console.log(`Video created: "${vidLabel}" (${vidDoc._id})`);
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
  process.exit(0);
}

seedData().catch((err) => {
  console.error("Seeding error:", err);
  process.exit(1);
});
