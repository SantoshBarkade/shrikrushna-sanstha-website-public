# ShriKrushna Sanstha Website & Admin CMS

Rural development and social welfare NGO web platform for Shrikrushna Sanskrutik va Gramin Vikas Sanstha, Nadarpur. Bilingual (Marathi-first, English) with a React 19 frontend and PHP/MySQL REST API CMS.

## System Requirements

- **Node.js**: 18+ (tested on Node 22/24)
- **PHP**: PHP 8.0 or newer (tested on 8.5), extensions: `pdo_mysql`, `fileinfo`, `gd`, `mbstring`, `json`, `curl`
- **Database**: MySQL 8.0+ or MariaDB 10.4+ (UTF8MB4 charset)

## Local Setup

1. **Automated Launch**: Run `START_LOCAL_SITE.bat` to verify dependencies and start both frontend and backend.
2. **PHP Backend**: Copy `backend-php-mysql/.env.example` to `backend-php-mysql/.env`. Note: local work needs `APP_ENV=development` to allow localhost CORS origins. Start server with `php -S 127.0.0.1:8088` from project root.
3. **Frontend**: Run `npm install` then `npm run dev`. Opens `http://localhost:5173/` (Admin at `#/admin`).
4. **Tests & Build**: `npm test` runs the native Node test suite (`node --test src/**/*.test.ts`); `npm run build` generates the production bundle in `dist/`.

## Test Like Production with XAMPP

1. **Build Frontend**: Run `npm run build` to generate `dist/`.
2. **Deploy to XAMPP**: Copy contents of `dist/` directly into `C:\xampp\htdocs\sanstha\`.
3. **Copy Backend**: Copy `backend-php-mysql/` into `C:\xampp\htdocs\sanstha\backend-php-mysql\`.
4. **Configure Environment**: Create `backend-php-mysql/.env` matching `backend-php-mysql/.env.example` with your local MySQL credentials (`DB_HOST=127.0.0.1`, `DB_NAME=<your_db_name>`, `DB_USER=root`, `DB_PASS=`). Note that local work needs `APP_ENV=development`.
5. **Database**: Import `backend-php-mysql/database/schema.sql` via phpMyAdmin (production uses `schema.sql` only).
6. **Open in Browser**:
   - Website: `http://localhost/sanstha/`
   - Admin CMS: `http://localhost/sanstha/#/admin`
   - Diagnostics: `http://localhost/sanstha/backend-php-mysql/api/upload.php?action=limits` (requires admin Bearer token)

## Troubleshooting

- **CORS Rejected on Localhost**: Ensure `APP_ENV=development` in `backend-php-mysql/.env` or process environment. Missing/empty defaults to `production`.
- **Database Connection Error**: Verify MySQL service is running and credentials in `.env` are accurate.
- **Port In Use**: Check if ports `5173` (Vite) or `8088` (PHP) are already allocated.

## Shared Hosting Deployment (cPanel / Apache / PHP / MySQL)

> [!WARNING]
> **CRITICAL DEPLOYMENT GUARD**:
> Never overwrite `backend-php-mysql/.env` or the files inside `backend-php-mysql/uploads/` when updating the live site.
> Upload only: the contents of `dist/`, and the `backend-php-mysql` folder WITHOUT `.env` and WITHOUT `uploads` content.

### Production Release Packaging & Deployment

> [!CAUTION]
> **NEVER import `backend-php-mysql/database/backups/*.sql`, `demo_seed.sql`, or a clone/dump of the local development database into production.** Local dumps contain development `admins` records, `admin_tokens`, and `login_attempts`. Always initialize production from `schema.sql` (+ required `upgrade_*.sql`) and generate unique per-admin credentials offline with `php tools/set_admin_password.php --print-sql`.

1. Run `npm run release` on your development workstation.
2. The release packaging script compiles the frontend (`dist/`), packages backend assets with strict exclusion of secrets and uploaded media, performs an automated safety check, and creates a timestamped folder: `release/<YYYY-MM-DD_HHmm>/`.
3. Schema changes after launch ship as `database/upgrade_YYYYMMDD.sql`; run the new files in phpMyAdmin before uploading the site.
4. Open and follow the step-by-step instructions in `DEPLOY_CHECKLIST.txt` located inside the newest release folder for both first-time installations and safe updates.

## Backup Routine

- **Database**: Export MySQL database using `mysqldump` or cPanel phpMyAdmin export weekly.
- **Uploaded Media**: Archive `public_html/backend-php-mysql/uploads/` directory on every content release.

## Split Deployment (Vercel Frontend + cPanel PHP/MySQL Backend)

When hosting the React/Vite frontend on Vercel while keeping the PHP REST API, MySQL database, and `uploads/` on cPanel Apache:

1. **Vercel Header & Dotfile Configuration**: Root `vercel.json` builds `dist/` via `npm run build`, mirrors the Apache security headers and cache policies from `public/.htaccess`, and prevents direct static serving of `/.htaccess`.
2. **Vercel Build Environment Variables** (Project Settings -> Environment Variables; public build-time URLs only — never place DB secrets here):
   - `VITE_API_BASE_URL`: Required. Full HTTPS URL to the cPanel PHP API endpoint directory, e.g. `https://cms.example.org/backend-php-mysql/api` (no trailing slash).
   - `VITE_MEDIA_BASE_URL`: Optional. Explicit HTTPS origin for uploaded media (`https://cms.example.org`), only needed if media is served from a different host than `VITE_API_BASE_URL` (otherwise derived automatically from `VITE_API_BASE_URL`).
3. **cPanel Backend CORS Configuration (`backend-php-mysql/.env`)**:
   - Set `APP_ENV=production`.
   - Set `FRONTEND_URL` to a comma-separated list of the exact allowed frontend origins (scheme + host + optional port, no trailing slash), e.g. `https://shrikrushnasanstha.org,https://your-app.vercel.app`.
   - **Important**: Backend CORS validation in `backend-php-mysql/config/database.php` rejects wildcard origins such as `*` or `https://*.vercel.app`. Any preview or custom Vercel origin must be explicitly listed in `FRONTEND_URL` while testing and removed afterward if temporary.
