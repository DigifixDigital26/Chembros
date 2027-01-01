# Chembros Pharma — Pharmaceutical Research & Custom Synthesis Platform

A full-stack platform separated into three independent, individually deployable applications backed by Supabase PostgreSQL:

- **`client/`** — Public corporate website & product catalog (`www.chembrospharma.com`), built with React 18, Vite, Tailwind CSS, React Router, Axios, and `i18next` (`en`, `fr`, `zh`). Does **not** expose or bundle any `/admin` routes.
- **`admin/`** — Independent Admin Portal (the configured admin origin), built with React 18, Vite, Tailwind CSS, React Router, and Axios. Preserves 2-step OTP login, Forgot/Reset Password, Dashboard, Product Management, Category Management, Inventory Management, and Inquiry Management.
- **`server/`** — Independent Node.js & Express API server (`backend-s946.onrender.com`) using Supabase PostgreSQL, HttpOnly Cookie JWT authentication (`tokenVersion` revocation), double-submit + Origin/Referer CSRF protection, Resend transactional emails, Multer uploads, PDF datasheet generation, Helmet, CORS, and Rate Limiting.

---

## Project Structure

```text
Chembros/
├── client/                  # Public website (www.chembrospharma.com)
│   ├── public/
│   │   ├── images/          # Optimized WebP website assets + SVG brand logos
│   │   ├── favicon.svg
│   │   └── robots.txt
│   ├── prerender.js          # Public route HTML. Render proxies /sitemap.xml to the API.
│   ├── src/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── admin/                   # Admin portal (ADMIN_URL)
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
├── server/                  # Express API server (backend-s946.onrender.com)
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
- `CLIENT_URL` — Public website origin (dev: `http://localhost:5173`, prod: `https://www.chembrospharma.com`)
- `ADMIN_URL` — Admin portal origin (dev `http://localhost:5174`). Set the actual HTTPS origin in production. Only these origins can access privileged browser endpoints. Reset links point to the first origin.
- `PUBLIC_SITE_URL` — Canonical public URL for `/sitemap.xml` (prod: `https://www.chembrospharma.com`)
- `COOKIE_DOMAIN` — Leave unset for host-only cookies. Never use a shared Render domain.
- `COOKIE_SECURE` — Automatically true in production. Leave false on HTTP in development.
- `STORAGE_ROOT` — Absolute persistent disk mount containing `uploads/` and `private_uploads/`. Defaults to the server directory locally.
- `LOW_STOCK_THRESHOLD` — Default low-stock threshold in mg (default `5`)
- `ADMIN_EMAIL` — Destination email for admin OTP & security alerts
- `RESEND_API_KEY` — Resend API key
- `EMAIL_FROM` — Verified Resend sender address
- `SEED_ADMIN_NAME` / `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` — Initial admin credentials for `npm run seed`

### 2. Client (`client/.env`)

- `VITE_API_BASE_URL` — Backend API base URL (dev: `http://localhost:5000/api`, prod: `https://backend-s946.onrender.com/api`)
- `VITE_PUBLIC_SITE_URL` — Canonical public site URL (dev: `http://localhost:5173`, prod: `https://www.chembrospharma.com`)
- `VITE_WHATSAPP_NUMBER` — Optional WhatsApp support number (digits with country code)

### 3. Admin (`admin/.env`)

- `VITE_API_BASE_URL` — Backend API base URL (dev: `http://localhost:5000/api`, prod: `https://backend-s946.onrender.com/api`)
- `VITE_PUBLIC_SITE_URL` — Public client website URL for "View Site" links (dev: `http://localhost:5173`, prod: `https://www.chembrospharma.com`)

---

## Local Development

Use Node.js 24 and copy each example environment file to the corresponding local .env. Set the two development API URLs to /api to use the local Vite proxies. Production builds require an HTTPS API origin or base URL ending in /api. Install dependencies in all three applications.

```bash
cd server && npm ci
cd ../client && npm ci
cd ../admin && npm ci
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
# Backend automated test suite (install client dependencies first)
cd server && npm test

# Client production build
cd client && npm run build

# Admin production build
cd admin && npm run build
```

---

## Deploying on Render

Use the existing [Blueprint](render.yaml). If the services were created manually, mirror its build commands, environment, headers and ordered rewrites on those services.

1. **Back up the database and both upload directories before deploying.** Follow the [recovery guide](server/docs/BACKUP_AND_RECOVERY.md). For a new database, run `server/supabase/schema.sql` then all SQL migrations in filename order. For a current installation, check for `enquiries`, the snake_case columns on `Category` and `Product`, the auth tables and `Publication`. Apply missing migrations, including [the API permissions migration](server/supabase/migrations/20270101_api_permissions.sql). This revokes direct browser roles on Chembros tables. Check for other consumers first. If the database only has the legacy `Inquiry` table or camelCase catalog columns, reconcile it on a copy before upgrading. The bootstrap script does not migrate legacy rows.
2. **Persist uploads.** Attach a disk to the API service and set `STORAGE_ROOT` to its mount path. Copy both directories, preserving their relative paths and private permissions. Verify an uploaded asset survives a restart. The Blueprint does not provision paid storage.
3. **Configure the API.** Use `server/`, `npm ci --omit=dev`, `npm start` and `/api/health`. Set `CLIENT_URL` and `PUBLIC_SITE_URL` to `https://www.chembrospharma.com`. To keep another public frontend working, include its exact HTTPS origin in the comma-separated `CLIENT_URL`. Use the real admin site origin for `ADMIN_URL`. Configure `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `JWT_SECRET`, `ADMIN_EMAIL`, `RESEND_API_KEY` and a verified `EMAIL_FROM`. Keep the existing JWT secret across deploys unless rotating it. OTP and reset emails go to `ADMIN_EMAIL`. The health endpoint checks process liveness. Also verify `/api/categories` and `/api/products` for database access.
4. **Build both static sites.** Use `client/` and `admin/`, each with `npm ci && npm run build` and `dist` as the publish directory. Set `VITE_API_BASE_URL=https://backend-s946.onrender.com/api` and `VITE_PUBLIC_SITE_URL=https://www.chembrospharma.com` on each. If the API moves, change both API settings, both CSP connect-src values and the sitemap rewrite together. Never put secrets in Vite variables.
5. **Check routing.** On the public site, put the `/sitemap.xml` rewrite to `https://backend-s946.onrender.com/sitemap.xml` before `/*` to `/spa.html`. Keep the public root and generated route directories intact. A static sitemap would shadow the rewrite. See [Render rule matching](https://render.com/docs/redirects-rewrites). The admin site keeps `/*` to `/index.html` and a site-wide noindex header.
6. **Connect the domain and verify HTTPS.** Attach `www.chembrospharma.com` to the public static service, point DNS at the target shown by Render, and redirect the apex to www. Check `/robots.txt`, `/sitemap.xml`, a category, a product, a missing product, a publication and an enquiry. Submit the sitemap to Search Console after those checks. Verify the admin OTP flow, reset link, session refresh, a protected write, logout and a private download in a real browser. If third-party cookie restrictions prevent the session from persisting, use same-site custom domains for the admin and API and update the origins above.

The public build prerenders static routes and their metadata. Product and publication detail pages and localized URLs use the SPA. Their metadata requires JavaScript. The sitemap queries active products, populated active categories and visible publications, with a five-minute HTTP cache lifetime. Add new canonical routes to `server/services/sitemapService.js` when adding them to the public router.

The default server tests use locally isolated fixtures. The separate `node --test tests/api.test.js` suite writes to a database. Supply `TEST_SUPABASE_URL` and `TEST_SUPABASE_SECRET_KEY` as process variables only for an empty, disposable test project.
