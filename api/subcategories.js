import { SubCategory, createCrudHandler } from "./_lib/mongo.js";

function parseSubCategoryPayload(body, isCreate = false) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (isCreate && !name) {
    return { error: "SubCategory name is required" };
  }

  const imageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
  if (isCreate && !imageUrl) {
    return { error: "Image URL is required" };
  }
  if (!isCreate && body.imageUrl !== undefined && !imageUrl) {
    return { error: "Image URL is required" };
  }

  const payload = {};
  if (name) payload.name = name;
  if (body.imageUrl !== undefined) payload.imageUrl = imageUrl;
  if (body.description !== undefined) payload.description = String(body.description || "").trim() || "—";
  if (body.categories !== undefined) {
    payload.categories = Array.isArray(body.categories)
      ? body.categories.filter(Boolean)
      : [body.categories].filter(Boolean);
  }
  if (body.status !== undefined) {
    payload.status =
      typeof body.status === "boolean"
        ? body.status ? "Active" : "Inactive"
        : body.status || "Active";
  }
  if (body.order !== undefined) payload.order = Number(body.order) || 0;

  if (isCreate) {
    payload.imageUrl = payload.imageUrl ?? "";
    payload.description = payload.description ?? "—";
    payload.categories = payload.categories ?? [];
    payload.status = payload.status ?? "Active";
    payload.order = payload.order ?? 0;
  }
  return { payload };
}

export default createCrudHandler(SubCategory, {
  label: "SubCategory",
  buildCreatePayload: (body) => parseSubCategoryPayload(body, true),
  buildUpdatePayload: (body) => parseSubCategoryPayload(body, false),
});
