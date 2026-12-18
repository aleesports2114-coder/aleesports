import {
  connectMongo,
  Category,
  SubCategory,
  Video,
  Alert,
  serializeDoc,
  setCorsHeaders,
} from "./_lib/mongo.js";

export default async function handler(req, res) {
  setCorsHeaders(res, "GET, OPTIONS");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  try {
    await connectMongo();

    const [
      categoriesCount,
      subCategoriesCount,
      videosCount,
      alertsCount,
      latestCats,
      latestVids,
    ] = await Promise.all([
      Category.countDocuments(),
      SubCategory.countDocuments(),
      Video.countDocuments(),
      Alert.countDocuments(),
      Category.find().sort({ createdAt: -1 }).limit(5).lean(),
      Video.find().sort({ createdAt: -1 }).limit(5).lean(),
    ]);

    return res.status(200).json({
      success: true,
      counts: {
        categories: categoriesCount,
        subCategories: subCategoriesCount,
        videos: videosCount,
        alerts: alertsCount,
      },
      latestCategories: latestCats.map(serializeDoc),
      latestVideos: latestVids.map(serializeDoc),
    });
  } catch (err) {
    console.error("Dashboard API error:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
}
