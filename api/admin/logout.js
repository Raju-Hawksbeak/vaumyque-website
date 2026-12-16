import { json, method, clearSessionCookie, sameOrigin } from "../_lib.js";
export default async function handler(req, res) {
  if (!method(req, res)) return;
  if (!sameOrigin(req)) return json(res, 403, { error: "Invalid request origin." });
  clearSessionCookie(res);
  return json(res, 200, { ok: true });
}
