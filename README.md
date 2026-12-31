# Chembros Pharma — Pharmaceutical Research & Custom Synthesis Platform

A full-stack platform separated into three independent, individually deployable applications backed by Supabase PostgreSQL:

- **`client/`** — Public corporate website & product catalog (`www.yourdomain.com`), built with React 18, Vite, Tailwind CSS, React Router, Axios, and `i18next` (`en`, `fr`, `zh`). Does **not** expose or bundle any `/admin` routes.
- **`admin/`** — Independent Admin Portal (`admin.yourdomain.com`), built with React 18, Vite, Tailwind CSS, React Router, and Axios. Preserves 2-step OTP login, Forgot/Reset Password, Dashboard, Product Management, Category Management, Inventory Management, and Inquiry Management.
- **`server/`** — Independent Node.js & Express API server (`api.yourdomain.com`) using Supabase PostgreSQL, HttpOnly Cookie JWT authentication (`tokenVersion` revocation), double-submit + Origin/Referer CSRF protection, Resend transactional emails, Multer uploads, PDF datasheet generation, Helmet, CORS, and Rate Limiting.

---

## Project Structure

```text
Chembros/
├── client/                  # Public website (www.yourdomain.com)
│   ├── public/
│   │   ├── images/          # Optimized WebP website assets + SVG brand logos
│   │   ├── favicon.svg
│   │   ├── robots.txt
│   │   └── sitemap.xml
│   ├── src/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── admin/                   # Admin portal (admin.yourdomain.com)
│   ├── public/
│   │   ├── images/          # SVG brand logos
│   │   ├── favicon.svg
│   │   └── robots.txt       # Disallow: /
│   ├── src/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── server/                  # Express API server (api.yourdomain.com)
│   ├── assets/              # Self-contained SVG logo for PDF generation
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── repositories/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   ├── supabase/
│   ├── templates/
│   ├── tests/
│   ├── utils/
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
│
├── render.yaml              # Render Blueprint for 3 independent services
└── README.md
```

---

## Environment Configuration

Copy the respective `.env.example` to `.env` in each directory and populate real values locally or in your Render service dashboard. **Never commit real `.env` files.**

### 1. Server (`server/.env`)

- `PORT` — API port (default `5000`)
- `NODE_ENV` — `development` | `production` | `test`
- `SUPABASE_URL` — Supabase project URL
- `SUPABASE_SECRET_KEY` — Supabase service role secret key
- `JWT_SECRET` — Strong random secret (minimum 32 characters; 64+ recommended in production)
- `JWT_EXPIRES_IN` — JWT expiration duration (default `1d`)
- `CLIENT_URL` — Public website origin (dev: `http://localhost:5173`, prod: `https://www.yourdomain.com`)
- `ADMIN_URL` — Admin portal origin (dev: `http://localhost:5174`, prod: `https://admin.yourdomain.com`)
- `PUBLIC_SITE_URL` — Canonical public URL for `/sitemap.xml` (prod: `https://www.yourdomain.com`)
- `COOKIE_DOMAIN` — Optional cookie domain (e.g., `.yourdomain.com` for shared custom subdomains; omit on `*.onrender.com`)
- `COOKIE_SECURE` — Optional (`true` in HTTPS production; auto-detected via `X-Forwarded-Proto`)
- `LOW_STOCK_THRESHOLD` — Default low-stock threshold in mg (default `5`)
- `ADMIN_EMAIL` — Destination email for admin OTP & security alerts
- `RESEND_API_KEY` — Resend API key
- `EMAIL_FROM` — Verified Resend sender address
- `SEED_ADMIN_NAME` / `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` — Initial admin credentials for `npm run seed`

### 2. Client (`client/.env`)

- `VITE_API_BASE_URL` — Backend API base URL (dev: `http://localhost:5000/api`, prod: `https://api.yourdomain.com/api`)
- `VITE_PUBLIC_SITE_URL` — Canonical public site URL (dev: `http://localhost:5173`, prod: `https://www.yourdomain.com`)
- `VITE_WHATSAPP_NUMBER` — Optional WhatsApp support number (digits with country code)

### 3. Admin (`admin/.env`)

- `VITE_API_BASE_URL` — Backend API base URL (dev: `http://localhost:5000/api`, prod: `https://api.yourdomain.com/api`)
- `VITE_PUBLIC_SITE_URL` — Public client website URL for "View Site" links (dev: `http://localhost:5173`, prod: `https://www.yourdomain.com`)

---

## Local Development

Install dependencies in all three applications:

```bash
cd server && npm install
cd ../client && npm install
cd ../admin && npm install
```

Seed initial admin user & default categories (first-time setup):

```bash
cd server && npm run seed
```

Run the three services in separate terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd server && npm run dev

# Terminal 2 — Public Client (http://localhost:5173)
cd client && npm run dev

# Terminal 3 — Admin Portal (http://localhost:5174)
cd admin && npm run dev
```

---

## Production Build & Tests

```bash
# Backend automated test suite
cd server && npm test

# Client production build
cd client && npm run build

# Admin production build
cd admin && npm run build
```

---

## Render Deployment (3 Independent Services)

Use the included [`render.yaml`](render.yaml) Blueprint or create three separate Render services pointing to this repository:

1. **Web Service (`server/`)** -> `api.yourdomain.com`
   - Root Directory: `server`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`
   - Configure `CLIENT_URL=https://www.yourdomain.com`, `ADMIN_URL=https://admin.yourdomain.com`, `COOKIE_DOMAIN=.yourdomain.com` (when custom domains are attached), and secrets.
2. **Static Site (`client/`)** -> `www.yourdomain.com`
   - Root Directory: `client`
   - Build Command: `npm install && npm run build`
   - Publish Directory: `dist`
   - Rewrite rule: `/*` -> `/index.html`
   - Set `VITE_API_BASE_URL=https://api.yourdomain.com/api` and `VITE_PUBLIC_SITE_URL=https://www.yourdomain.com`.
3. **Static Site (`admin/`)** -> `admin.yourdomain.com`
   - Root Directory: `admin`
   - Build Command: `npm install && npm run build`
   - Publish Directory: `dist`
   - Rewrite rule: `/*` -> `/index.html`
   - Add header `X-Robots-Tag: noindex, nofollow`
   - Set `VITE_API_BASE_URL=https://api.yourdomain.com/api` and `VITE_PUBLIC_SITE_URL=https://www.yourdomain.com`.

## News and events

Apply [`server/supabase/migrations/20261231_publications.sql`](server/supabase/migrations/20261231_publications.sql) in Supabase before enabling News and Events publishing, and persist `server/private_uploads/` across deployments so uploaded publication covers and enquiry attachments are retained.
