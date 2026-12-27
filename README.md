# Chembros Pharma — Pharmaceutical Research & Custom Synthesis Platform

A full-stack MERN corporate website with a lightweight, simplified Express + Mongoose + MongoDB Atlas backend for product management and customer enquiry management, while preserving the complete multilingual frontend (`en`, `fr`, `zh`).

## Architecture Overview

- **Frontend (`client/`)**: React 18, Vite, Tailwind CSS, React Router DOM, Axios, Lucide React, `i18next` / `react-i18next`.
- **Backend (`server/`)**: Node.js, Express.js, MongoDB Atlas & Mongoose (`sanitizeFilter`), HttpOnly Cookie JWT Authentication (with `tokenVersion` revocation + CSRF protection), `bcrypt`, `multer` (local disk & private inquiry attachment storage), `express-validator`, Helmet, CORS, and Rate Limiting.

### Backend Responsibilities
1. **Product Management (`/api/products`, `/api/categories`, `/api/admin/products`, `/api/admin/categories`, `/api/admin/inventory`)**:
   - Fetch active products and categories from MongoDB for the public storefront (falls back to 4 read-only frontend demo items when the catalog is empty).
   - Admin CRUD for products (create, edit, update stock quantity, delete) and categories.
   - Automatic stock status calculation using configurable `LOW_STOCK_THRESHOLD` (and per-product `minStockLevel`):
     - **In Stock**: `quantity > threshold`
     - **Low Stock**: `0 < quantity <= threshold`
     - **Out of Stock**: `quantity === 0`
   - Real-time admin dashboard overview statistics dynamically computed from MongoDB (`totalProducts`, `inStockProducts`, `lowStockProducts`, `outOfStockProducts`, `totalInquiries`).
2. **Enquiry Management (`/api/inquiries`, `/api/admin/inquiries`)**:
   - Receive Contact Us and Request a Quote submissions from the website (with optional private file attachment).
   - Store enquiries in MongoDB.
   - Allow authenticated admins to list, view full details, download private attachments, and delete enquiries.

---

## MongoDB Atlas Setup Instructions

1. Create a free or dedicated cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with read/write permissions and save the username and password.
3. Under **Network Access**, add your server IP (or `0.0.0.0/0` for development/cloud hosting).
4. Click **Connect -> Drivers**, copy your connection string, and replace `<username>`, `<password>`, and the database name (e.g., `chembros_pharma`):
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/chembros_pharma?retryWrites=true&w=majority
   ```
5. Put this connection string in `server/.env` under `MONGO_URI`.

---

## Running the Project

### 1. Configure Backend Environment

```bash
cd server
cp .env.example .env
```

Edit `server/.env`:
- `MONGO_URI`: Your MongoDB Atlas connection string
- `PORT`: Backend port (default `5000`)
- `JWT_SECRET`: Strong random secret (at least 32 characters)
- `CLIENT_URL`: Allowed frontend origin(s), e.g., `http://localhost:5173`
- `LOW_STOCK_THRESHOLD`: Default low-stock threshold (default `5`)
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`: Initial admin credentials used by `npm run seed`

### 2. Install Dependencies & Seed Initial Admin + Categories

```bash
cd server
npm install
npm run seed

cd ../client
npm install
```

`npm run seed` creates only the initial admin user and default product categories (no demo products are inserted into MongoDB).

### 3. Run in Development

Start backend and frontend in two separate terminals:

```bash
# Terminal 1 (Backend)
cd server
npm run dev

# Terminal 2 (Frontend)
cd client
npm run dev
```

### 4. Production Build & Run

```bash
cd client
npm run build

cd ../server
SERVE_CLIENT_DIST=true npm start
```

### 5. Run Backend Tests

```bash
cd server
npm test
```
