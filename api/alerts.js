import { Alert, createCrudHandler } from "./_lib/mongo.js";

function parseAlertPayload(body, isCreate = false) {
  const label = typeof body.label === "string" ? body.label.trim() : "";
  if (isCreate && !label) {
    return { error: "Alert label is required" };
  }

  const payload = {};
  if (label) payload.label = label;
  if (body.url !== undefined) payload.url = String(body.url || "").trim();
  if (body.thumbnailUrl !== undefined) payload.thumbnailUrl = String(body.thumbnailUrl || "").trim();
  if (body.active !== undefined) payload.active = Boolean(body.active);

  if (isCreate) {
    payload.url = payload.url ?? "";
    payload.thumbnailUrl = payload.thumbnailUrl ?? "";
    payload.active = payload.active ?? false;
  }
  return { payload };
}

export default createCrudHandler(Alert, {
  label: "Alert",
  buildCreatePayload: (body) => parseAlertPayload(body, true),
  buildUpdatePayload: (body) => parseAlertPayload(body, false),
});
