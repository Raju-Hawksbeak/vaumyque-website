import bcrypt from "bcryptjs";
import { json, method, rateLimit, cleanString, createSession, setSessionCookie, sameOrigin } from "../_lib.js";

export default async function handler(req, res) {
  if (!method(req, res)) return;
  if (!sameOrigin(req)) return json(res, 403, { error: "Invalid request origin." });
  if (!rateLimit(req, res, "admin-login", 6)) return;
  try {
    const email = cleanString(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD_HASH || !process.env.SESSION_SECRET) {
      return json(res, 503, { error: "Admin login is not configured yet." });
    }
    const emailOk = email === process.env.ADMIN_EMAIL.toLowerCase();
    const passwordOk = await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH);
    if (!emailOk || !passwordOk) return json(res, 401, { error: "Incorrect email or password." });
    setSessionCookie(res, createSession(email));
    return json(res, 200, { ok: true });
  } catch (error) {
    console.error("admin login failed", error);
    return json(res, 500, { error: "Login failed. Please try again." });
  }
}
