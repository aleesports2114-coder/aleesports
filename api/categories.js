import { Category, createCrudHandler } from "./_lib/mongo.js";

function parseCategoryPayload(body, isCreate = false) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (isCreate && !name) {
    return { error: "Category name is required" };
  }
  const payload = {};
  if (name) payload.name = name;
  if (body.imageUrl !== undefined) payload.imageUrl = String(body.imageUrl || "").trim();
  if (body.description !== undefined) payload.description = String(body.description || "").trim() || "—";
  if (body.status !== undefined) payload.status = body.status || "Active";
  if (body.order !== undefined) payload.order = Number(body.order) || 0;

  if (isCreate) {
    payload.imageUrl = payload.imageUrl ?? "";
    payload.description = payload.description ?? "—";
    payload.status = payload.status ?? "Active";
    payload.order = payload.order ?? 0;
  }
  return { payload };
}

export default createCrudHandler(Category, {
  label: "Category",
  buildCreatePayload: (body) => parseCategoryPayload(body, true),
  buildUpdatePayload: (body) => parseCategoryPayload(body, false),
});
