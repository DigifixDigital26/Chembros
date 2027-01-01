# Chembros Pharma — Supabase Database Backup & Recovery Procedure

## 1. Overview
The Chembros Pharma application uses **Supabase PostgreSQL** (`profiles`, `Category`, `Product`, `enquiries`, `Publication`, `admin_otps`, `admin_password_resets`) and local/private server storage (`server/uploads`, `server/private_uploads`) for product assets, scientific documentation, and confidential enquiry attachments.

> **Security Rule**: Never expose `SUPABASE_SECRET_KEY` in frontend code, client bundles, or version control. Backups must be stored in encrypted, access-restricted storage.

## 2. Automated Database Backups (Supabase)
- **Supabase Pro / Team / Enterprise Plans**:
  - Enable **Daily Automated Backups** and **Point-in-Time Recovery (PITR)** in the Supabase Dashboard (`Project Settings -> Database -> Backups`).
  - Recommended retention: minimum **7–30 days** for daily snapshots (and PITR where supported by the subscription tier).
- **Supabase Free Tier**:
  - Automated daily backups are not included on the Free tier. If running on the Free tier, schedule an external `pg_dump` cron job (using the direct PostgreSQL connection string from a secure server/CI runner) and upload encrypted `.sql.gz` dumps to private object storage.

## 3. Manual / Scheduled Logical Backup (`pg_dump`)
Run from a secure administrative host (never from a public client):

```bash
pg_dump "$SUPABASE_DB_URL" --format=custom --no-owner --no-acl --file="chembros-$(date +%Y%m%d-%H%M%S).dump"
```

Back up both directories under `STORAGE_ROOT` on the persistent disk. Local development defaults to these paths.
- `server/uploads/` (public product images & approved documents)
- `server/private_uploads/` (confidential enquiry attachments and publication covers)

## 4. Recovery Procedure
1. **Verify target environment** and ensure no active writes are occurring during restoration.
2. **Database Restore**:
   - Via Supabase Dashboard: Select the desired snapshot or PITR timestamp and restore.
   - Via `pg_restore` (into a clean target database):
     ```bash
     pg_restore --clean --if-exists --no-owner --no-acl --dbname="$SUPABASE_DB_URL" chembros-YYYYMMDD-HHMMSS.dump
     ```
3. **File Storage Restore**:
   - Restore `uploads/` and `private_uploads/` under the configured storage root from the matching backup archive so all product document URLs and enquiry `storageKey` references resolve.
4. **Post-Restore Verification**:
   - Check the API permission migration after any restore that omitted grants. Test `GET /api/health` and `GET /api/categories`.
   - Verify published products appear in `/products` and `/sitemap.xml`.
   - Verify admin login and enquiry attachment download on the separate admin site.

## 5. Periodic Recovery Testing
- Test restoration into a staging Supabase project or isolated PostgreSQL instance **at least once per quarter** to verify backup integrity and retention.
