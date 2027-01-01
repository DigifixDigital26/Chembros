# Chembros Pharma production audit

**Release decision — hold the public launch until hosting is configured.** This review covers the local repository and read-only checks of public URLs on 1 January 2027. The source changes have not been deployed. No live database rows, DNS records, Render settings or user environment files were changed.

## Findings and actions

| Severity | Finding | Outcome |
| --- | --- | --- |
| CRITICAL | No confirmed critical finding in the checks performed. | The review cannot establish the current live Supabase grants or rule out undiscovered issues. |
| HIGH | Both domain variants served a Hostinger parking page. The running API returned HTTP 403 to a public catalog request with the selected www Origin. | The Blueprint now uses https://www.chembrospharma.com and the verified API. Apply the origins, deploy and connect DNS before launch. |
| HIGH | The SQL bootstrap used legacy table and column names. Its grants permitted direct catalog reads and enquiry inserts outside Express controls. | Corrected the fresh-install script, added a permissions-only migration and tested the SQL locally. Verify the target schema and permissions before applying it. |
| HIGH | The public response included hidden prices, inventory and internal identifiers. A static document URL could outlive its public approval. | Filtered public responses and added an active-product and document-approval check for local PDFs, with no-store caching. Purge any previously cached sensitive files separately. |
| HIGH | The public origin could access credentialed admin routes. Cookie security depended on forwarded protocol. OTP and reset consumption could race. | Restricted browser access to admin origins, forced Secure in production and conditioned token consumption on unused, unexpired records. Isolated the Supabase sign-in client from the service client. Preserved OTP, signed JWTs, role checks, token revocation and CSRF. |
| HIGH | Uploads depended on local service storage. Some edits deleted old files before database writes succeeded. | Both upload directories can use a single persistent disk. Reordered file removal, validated public image decoding, re-encoded images to WebP and limited multipart fields. Storage and backups still require configuration. |
| HIGH | A separate integration test loaded the regular server environment, created a known test administrator and deleted records. | The suite now requires dedicated test credentials, refuses an existing fixture account, verifies OTP and scopes cleanup to created IDs. It was not run against the live database. |
| MEDIUM | The public static sitemap shadowed live data. The generator could silently publish an incomplete list. | Replaced the static file with a Render rewrite to the API. It includes canonical pages, active products, populated active categories and published news or events whose publication date has arrived. Database errors return 503. Successful responses can cache for five minutes. |
| MEDIUM | Duplicate brand titles, stale social tags, ambiguous aliases and competing publication metadata affected discovery. | Added static HTML for 19 canonical routes and seven aliases, canonical and language links, Open Graph, Twitter cards, organization and product JSON-LD. Kept search variants, private screens and missing entries out of the index. Fixed heading order on the services page. |
| MEDIUM | Superseded requests, a redundant dashboard fetch, incomplete error handling and verbose logs affected reliability. | Cancelled stale searches and requests, returned the stock threshold with admin categories, added error boundaries, made failed logout visible and reduced production error detail. Added explicit enquiry consent checks and sanitized published HTML on read. |
| MEDIUM | npm flagged minimatch and nodemon in server development dependencies. | Applied the compatible lockfile fix. No forced upgrades or new runtime packages. |
| LOW | Missing example environments, inconsistent caching, redundant font loading and missing image dimensions. | Restored three example files and expanded Git exclusions. Added deployment checks, asset caching, local Inter loading, explicit image sizing and selective lazy loading. Existing code splitting and visual design were retained. |

## Verification

- All three clean `npm ci` installs and `npm ls --omit=dev --depth=0` checks passed using Node 24.16.0. Both Vite production builds passed. The largest emitted JS chunk was about 183 kB before gzip. No unresolved imports were reported.
- `npm test` passed 24 tests. Coverage includes HTTP guards, cookie flags, CSRF, login rate limiting, reset and OTP flows, catalog operations, stock, enquiries, PDF generation, publication visibility, file validation, SQL initialization and access checks. PostgreSQL tests used PGlite. Supabase SDK and mail tests used isolated fixtures. Backend JavaScript syntax checks passed.
- Public Render reads returned a healthy API, seven products, four categories and empty news and events feeds. A local sitemap built from those public responses parsed as XML with 30 unique URLs. The XML checks covered the selected www origin and product inclusion. Local tests also exercised publication entries and the failure path. The production rewrite was not exercised on Render.
- Checked both robots files and parsed the Render YAML. Headless Chrome loaded the local bundles with the configured CSP and replayed public data. Checks covered canonical pages, localized examples, a category, product details, back navigation, schema removal, missing routes, noindex and the admin login screen. No broken internal links or assets were found in the 19 canonical HTML pages. No live form submissions or admin logins were made.
- `npm audit` returned zero known vulnerabilities for each lockfile after the fix. A pattern scan and comparison against five current local backend values found no matching credentials in checked source, build output or inspected Git history. A historical client environment file contained public settings. No credential rotation was indicated by these checks. Rotate any separately confirmed exposed key. Vendor libraries contain internal localhost fallbacks. The application bundles use the configured HTTPS API.
- The optional database-writing suite requires an empty isolated Supabase project. Live email delivery, actual cookie behavior across deployed domains, file persistence, database grants, CDN rules and DNS remain unverified.

## Before launch

Follow the [deployment checklist](README.md#deploying-on-render) and [backup guide](server/docs/BACKUP_AND_RECOVERY.md). Keep the admin and API on same-site HTTPS origins where possible. Retain any needed existing public frontend origins in `CLIENT_URL` while switching domains. Recheck the browser console, API response headers and rendered HTML on the deployed sites.

Product and publication details, category parameters and localized routes still depend on JavaScript for their final metadata. Social crawlers without JavaScript may see the generic shell. Unknown SPA routes show a noindex error page but can return HTTP 200 from static hosting. The single sitemap and in-memory rate limits suit the present catalog and single API instance. Review sitemap splitting and a shared limiter before scaling. File validation does not replace malware scanning for private attachments. Confirm the PDF contact email and address with the business because they differ from the public site. They were left unchanged.

## File inventory

### Created

- [PRODUCTION_AUDIT.md](PRODUCTION_AUDIT.md)
- [admin/.env.example](admin/.env.example)
- [client/.env.example](client/.env.example)
- [client/prerender.js](client/prerender.js)
- [client/src/prerender.jsx](client/src/prerender.jsx)
- [server/.env.example](server/.env.example)
- [server/services/sitemapService.js](server/services/sitemapService.js)
- [server/supabase/migrations/20270101_api_permissions.sql](server/supabase/migrations/20270101_api_permissions.sql)
- [server/tests/production.test.js](server/tests/production.test.js)

### Modified

- [.gitignore](.gitignore)
- [README.md](README.md)
- [admin/src/components/admin/AdminSidebar.jsx](admin/src/components/admin/AdminSidebar.jsx)
- [admin/src/context/AuthContext.jsx](admin/src/context/AuthContext.jsx)
- [admin/src/main.jsx](admin/src/main.jsx)
- [admin/src/pages/admin/AdminProductFormPage.jsx](admin/src/pages/admin/AdminProductFormPage.jsx)
- [admin/src/services/api.js](admin/src/services/api.js)
- [admin/src/utils/formatters.js](admin/src/utils/formatters.js)
- [admin/vite.config.js](admin/vite.config.js)
- [client/index.html](client/index.html)
- [client/package.json](client/package.json)
- [client/public/robots.txt](client/public/robots.txt)
- [client/src/App.jsx](client/src/App.jsx)
- [client/src/components/common/SeoHead.jsx](client/src/components/common/SeoHead.jsx)
- [client/src/components/common/WhatsappButton.jsx](client/src/components/common/WhatsappButton.jsx)
- [client/src/components/public/CompanyPages.css](client/src/components/public/CompanyPages.css)
- [client/src/components/public/CompanySections.jsx](client/src/components/public/CompanySections.jsx)
- [client/src/components/public/Compound.jsx](client/src/components/public/Compound.jsx)
- [client/src/components/public/Overview.jsx](client/src/components/public/Overview.jsx)
- [client/src/components/public/ProductCard.jsx](client/src/components/public/ProductCard.jsx)
- [client/src/components/public/ProductRow.jsx](client/src/components/public/ProductRow.jsx)
- [client/src/components/public/PublicFooter.jsx](client/src/components/public/PublicFooter.jsx)
- [client/src/components/public/PublicHeader.jsx](client/src/components/public/PublicHeader.jsx)
- [client/src/components/public/Publications.jsx](client/src/components/public/Publications.jsx)
- [client/src/hooks/useLocalizedPath.js](client/src/hooks/useLocalizedPath.js)
- [client/src/hooks/usePublicInfo.js](client/src/hooks/usePublicInfo.js)
- [client/src/index.css](client/src/index.css)
- [client/src/layouts/PublicLayout.jsx](client/src/layouts/PublicLayout.jsx)
- [client/src/main.jsx](client/src/main.jsx)
- [client/src/pages/public/AboutPage.jsx](client/src/pages/public/AboutPage.jsx)
- [client/src/pages/public/HomePage.jsx](client/src/pages/public/HomePage.jsx)
- [client/src/pages/public/ProductDetailsPage.jsx](client/src/pages/public/ProductDetailsPage.jsx)
- [client/src/pages/public/ProductsPage.jsx](client/src/pages/public/ProductsPage.jsx)
- [client/src/pages/public/QualityPage.jsx](client/src/pages/public/QualityPage.jsx)
- [client/src/pages/public/ResearchDevelopmentPage.jsx](client/src/pages/public/ResearchDevelopmentPage.jsx)
- [client/src/pages/public/ServicesPage.jsx](client/src/pages/public/ServicesPage.jsx)
- [client/src/services/api.js](client/src/services/api.js)
- [client/src/utils/formatters.js](client/src/utils/formatters.js)
- [client/src/utils/i18n.js](client/src/utils/i18n.js)
- [client/vite.config.js](client/vite.config.js)
- [render.yaml](render.yaml)
- [server/app.js](server/app.js)
- [server/config/db.js](server/config/db.js)
- [server/config/env.js](server/config/env.js)
- [server/controllers/authController.js](server/controllers/authController.js)
- [server/controllers/categoryController.js](server/controllers/categoryController.js)
- [server/controllers/inquiryController.js](server/controllers/inquiryController.js)
- [server/controllers/productController.js](server/controllers/productController.js)
- [server/docs/BACKUP_AND_RECOVERY.md](server/docs/BACKUP_AND_RECOVERY.md)
- [server/middleware/errorMiddleware.js](server/middleware/errorMiddleware.js)
- [server/middleware/rateLimitMiddleware.js](server/middleware/rateLimitMiddleware.js)
- [server/middleware/securityMiddleware.js](server/middleware/securityMiddleware.js)
- [server/middleware/uploadMiddleware.js](server/middleware/uploadMiddleware.js)
- [server/package-lock.json](server/package-lock.json)
- [server/package.json](server/package.json)
- [server/repositories/adminRepository.js](server/repositories/adminRepository.js)
- [server/repositories/authSecurityRepository.js](server/repositories/authSecurityRepository.js)
- [server/repositories/productRepository.js](server/repositories/productRepository.js)
- [server/routes/authRoutes.js](server/routes/authRoutes.js)
- [server/routes/inquiryRoutes.js](server/routes/inquiryRoutes.js)
- [server/routes/publicationRoutes.js](server/routes/publicationRoutes.js)
- [server/scripts/resetAdminPassword.js](server/scripts/resetAdminPassword.js)
- [server/server.js](server/server.js)
- [server/services/emailService.js](server/services/emailService.js)
- [server/services/publicationService.js](server/services/publicationService.js)
- [server/services/storageService.js](server/services/storageService.js)
- [server/supabase/schema.sql](server/supabase/schema.sql)
- [server/tests/api.test.js](server/tests/api.test.js)
- [server/tests/controllers.test.js](server/tests/controllers.test.js)
- [server/tests/enhancements.test.js](server/tests/enhancements.test.js)
- [server/tests/unit.test.js](server/tests/unit.test.js)
- [server/utils/validators.js](server/utils/validators.js)

### Replaced

- client/public/sitemap.xml was replaced by the dynamic API route and Render rewrite. [Render documents how existing files take precedence over rewrites](https://render.com/docs/redirects-rewrites).
