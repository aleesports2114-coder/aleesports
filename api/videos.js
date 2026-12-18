import { Video, createCrudHandler } from "./_lib/mongo.js";

function normalizeUrls(raw) {
  if (Array.isArray(raw)) return raw.map((u) => String(u).trim()).filter(Boolean);
  if (typeof raw === "string" && raw.trim()) {
    return raw.split(/[\n,]+/).map((u) => u.trim()).filter(Boolean);
  }
  return [];
}

function parseVideoPayload(body, isCreate = false) {
  const label = typeof body.label === "string" ? body.label.trim() : "";
  if (isCreate && !label) {
    return { error: "Video label is required" };
  }

  const payload = {};
  if (label) payload.label = label;
  if (body.subCategoryId !== undefined) payload.subCategoryId = body.subCategoryId || null;
  if (body.subCategoryName !== undefined) payload.subCategoryName = body.subCategoryName || null;
  if (body.imageUrl !== undefined) payload.imageUrl = String(body.imageUrl || "").trim();
  if (body.videoUrls !== undefined) payload.videoUrls = normalizeUrls(body.videoUrls);
  if (body.clearKey1 !== undefined) payload.clearKey1 = String(body.clearKey1 || "").trim();
  if (body.clearKey2 !== undefined) payload.clearKey2 = String(body.clearKey2 || "").trim();
  if (body.description !== undefined) payload.description = String(body.description || "").trim() || "—";
  if (body.highlights !== undefined) payload.highlights = Boolean(body.highlights);
  if (body.status !== undefined) {
    payload.status =
      typeof body.status === "boolean"
        ? body.status ? "Active" : "Inactive"
        : body.status || "Active";
  }
  if (body.order !== undefined) payload.order = Number(body.order) || 0;

  if (isCreate) {
    payload.subCategoryId = payload.subCategoryId ?? null;
    payload.subCategoryName = payload.subCategoryName ?? null;
    payload.imageUrl = payload.imageUrl ?? "";
    payload.videoUrls = payload.videoUrls ?? [];
    payload.clearKey1 = payload.clearKey1 ?? "";
    payload.clearKey2 = payload.clearKey2 ?? "";
    payload.description = payload.description ?? "—";
    payload.highlights = payload.highlights ?? false;
    payload.status = payload.status ?? "Active";
    payload.order = payload.order ?? 0;
  }
  return { payload };
}

export default createCrudHandler(Video, {
  label: "Video",
  buildCreatePayload: (body) => parseVideoPayload(body, true),
  buildUpdatePayload: (body) => parseVideoPayload(body, false),
});
