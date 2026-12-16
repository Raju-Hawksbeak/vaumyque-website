import { json, method, requireAdmin } from "../_lib.js";
export default async function handler(req, res) {
  if (!method(req, res, "GET")) return;
  const email = requireAdmin(req, res);
  if (!email) return;
  return json(res, 200, { ok: true, email });
}
