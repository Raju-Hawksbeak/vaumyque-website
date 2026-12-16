import { db, json, requireAdmin, cleanString, sameOrigin } from "../_lib.js";

export default async function handler(req, res) {
  const admin = requireAdmin(req, res);
  if (!admin) return;
  const sql = db();

  if (req.method === "GET") {
    try {
      const rows = await sql`SELECT id, name, email, company, subject, message, status, admin_notes, created_at FROM contacts ORDER BY created_at DESC LIMIT 200`;
      return json(res, 200, { rows });
    } catch (error) {
      console.error("admin contacts fetch failed", error);
      return json(res, 500, { error: "Could not load contact messages." });
    }
  }

  if (req.method === "PATCH") {
    if (!sameOrigin(req)) return json(res, 403, { error: "Invalid request origin." });
    try {
      const { id } = req.body || {};
      const status = cleanString(req.body?.status, 30);
      const notes = cleanString(req.body?.admin_notes, 3000);
      if (!/^[0-9a-f-]{36}$/i.test(id || "") || !["new", "reviewing", "replied", "closed"].includes(status)) {
        return json(res, 400, { error: "Invalid update." });
      }
      await sql`UPDATE contacts SET status = ${status}, admin_notes = ${notes || null}, updated_at = NOW() WHERE id = ${id}`;
      await sql`INSERT INTO admin_activity_logs (admin_email, action, entity_type, entity_id) VALUES (${admin}, ${"updated"}, ${"contacts"}, ${id})`;
      return json(res, 200, { ok: true });
    } catch (error) {
      console.error("admin contact update failed", error);
      return json(res, 500, { error: "Could not save changes." });
    }
  }

  res.setHeader("Allow", "GET, PATCH");
  return json(res, 405, { error: "Method not allowed." });
}
