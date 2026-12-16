import { db, json, method, rateLimit, cleanString, sameOrigin } from "./_lib.js";

export default async function handler(req, res) {
  if (!method(req, res)) return;
  if (!sameOrigin(req)) return json(res, 403, { error: "Invalid request origin." });
  if (!rateLimit(req, res, "contact", 5)) return;
  try {
    const body = req.body || {};
    // Honeypot field: bots often fill hidden fields.
    if (cleanString(body.website, 200)) return json(res, 200, { ok: true });
    const name = cleanString(body.name, 100);
    const email = cleanString(body.email, 254).toLowerCase();
    const company = cleanString(body.company, 120);
    const subject = cleanString(body.subject, 160);
    const message = cleanString(body.message, 5000);
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !subject || message.length < 10) {
      return json(res, 400, { error: "Please complete all required fields with a valid email and a message of at least 10 characters." });
    }
    const sql = db();
    await sql`
      INSERT INTO contacts (name, email, company, subject, message)
      VALUES (${name}, ${email}, ${company || null}, ${subject}, ${message})
    `;
    return json(res, 201, { ok: true, message: "Thanks. Your message has been received." });
  } catch (error) {
    console.error("contact submission failed", error);
    return json(res, 500, { error: "We couldn't send your message. Please try again later." });
  }
}
