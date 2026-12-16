# VAUMYQUE central website

Static VAUMYQUE site + Vercel serverless APIs + separate Neon central database.

## Included
- Existing one-page product site, with product descriptions, individual product links, and a VAUMYQUE contact form.
- Private admin dashboard at `/admin.html`.
- Contact API only.
- Admin login with bcrypt password hash and signed, HttpOnly session cookie.
- Admin status updates and private notes, with activity logging.

## 1. Database
Use the separate VAUMYQUE central Neon project only. Do not point this site at any existing product database.

Run the SQL schema previously created for the central project. It must include:
`products`, `contacts`, `feedback`, `admin_activity_logs`. (The existing `feedback` table is not used by this VAUMYQUE site; it can remain in the database.)
The `products` table must contain slugs `prepareexamset`, `approveflow`, and `thek`.

## 2. Configure environment variables in Vercel
Set these for Production (and Preview if desired):
- `DATABASE_URL`: Neon pooled connection string for the VAUMYQUE central project.
- `ADMIN_EMAIL`: your admin email address.
- `ADMIN_PASSWORD_HASH`: bcrypt hash generated below.
- `SESSION_SECRET`: long random secret (at least 32 random bytes).

Never put these values in `index.html`, commit them to Git, or share them in chat.

## 3. Generate admin password hash
Requires Node.js:
```bash
npm install
node scripts/hash-password.mjs "use-a-long-unique-password"
```
Copy the printed hash into Vercel as `ADMIN_PASSWORD_HASH`.
Generate `SESSION_SECRET` with:
```bash
openssl rand -base64 48
```

## 4. Deploy
Push the project files to the GitHub repository connected to Vercel. Vercel should deploy automatically.
If the project is not configured for Vercel yet:
```bash
npm install
npx vercel
```

## 5. Test
- Submit a contact message from the home page.
- Submit a contact message from the home page.
- Open `/admin.html`, sign in, update contact status and private admin notes.

## Security notes
- Database credentials and admin credentials are server-side environment variables only.
- Public APIs validate inputs and use parameterized SQL.
- Admin endpoints require a signed, HttpOnly, Secure, SameSite=Strict cookie.
- Basic in-memory rate limiting and a honeypot are included. For stronger production abuse protection, add a persistent rate limiter / CAPTCHA after initial launch.
- Admin dashboard is not linked publicly and is marked noindex; obscurity is not authentication.
