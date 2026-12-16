import { neon } from "@neondatabase/serverless";
import crypto from "node:crypto";

export function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  return neon(process.env.DATABASE_URL);
}

export function json(res, status, data) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.end(JSON.stringify(data));
}

export function method(req, res, allowed = "POST") {
  if (req.method !== allowed) {
    res.setHeader("Allow", allowed);
    json(res, 405, { error: "Method not allowed" });
    return false;
  }
  return true;
}

export function getIp(req) {
  return (req.headers["x-forwarded-for"] || "").toString().split(",")[0].trim() || "unknown";
}

const buckets = new Map();
export function rateLimit(req, res, key, limit = 8, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const id = `${key}:${getIp(req)}`;
  const current = buckets.get(id);
  if (!current || current.reset < now) {
    buckets.set(id, { count: 1, reset: now + windowMs });
    return true;
  }
  current.count += 1;
  if (current.count > limit) {
    res.setHeader("Retry-After", Math.ceil((current.reset - now) / 1000));
    json(res, 429, { error: "Too many requests. Please try again later." });
    return false;
  }
  return true;
}

export function cleanString(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function safeEqual(a, b) {
  const aa = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}

const COOKIE = "vaumyque_admin";
const MAX_AGE = 60 * 60 * 8;

function sign(value) {
  return crypto.createHmac("sha256", process.env.SESSION_SECRET || "").update(value).digest("base64url");
}

export function createSession(email) {
  const payload = Buffer.from(JSON.stringify({ email, exp: Math.floor(Date.now() / 1000) + MAX_AGE })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function setSessionCookie(res, token) {
  res.setHeader("Set-Cookie", `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${MAX_AGE}`);
}

export function clearSessionCookie(res) {
  res.setHeader("Set-Cookie", `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`);
}

export function getAdmin(req) {
  const raw = req.headers.cookie || "";
  const match = raw.split(";").map(x => x.trim()).find(x => x.startsWith(`${COOKIE}=`));
  if (!match || !process.env.SESSION_SECRET) return null;
  const token = match.slice(COOKIE.length + 1);
  const [payload, signature] = token.split(".");
  if (!payload || !signature || !safeEqual(signature, sign(payload))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.email || data.exp < Math.floor(Date.now() / 1000)) return null;
    if (data.email.toLowerCase() !== (process.env.ADMIN_EMAIL || "").toLowerCase()) return null;
    return data.email;
  } catch {
    return null;
  }
}

export function requireAdmin(req, res) {
  const email = getAdmin(req);
  if (!email) {
    json(res, 401, { error: "Please sign in again." });
    return null;
  }
  return email;
}

export function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  try { return new URL(origin).host === host; } catch { return false; }
}
