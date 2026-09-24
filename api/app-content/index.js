import contentHandler from "../content/index.js";

export default async function handler(req, res) {
  return contentHandler(req, res);
}
