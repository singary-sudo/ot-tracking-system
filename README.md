# OT Tracking System

A complete overtime (OT) and time-off-in-lieu (TOIL) tracking system for a small office.

- **Frontend**: Angular 22 + Ionic 9 PWA (installable, offline app shell)
- **Backend**: PHP 8 REST API (no Composer dependencies)
- **Database**: MySQL 5.7+ / MariaDB 10.4+
- **Reports**: five A4 print layouts, including OT application and TOIL forms

This is a complete full-stack system: Angular/Ionic PWA frontend, PHP 8 REST API and MySQL.
The data in this repository is **fictional sample data**; no real client data is included.

---

## Features

| Feature | Notes |
|---|---|
| Login, 4 role tiers | Clerk → Officer → Senior Officer → Mgr |
| OT earned / time-off used | Running balance = opening + earned − used |
| Opening balance | Protected by a separate administrative password |
| Monthly OT cap | 60 hours per employee per month; manager cannot override |
| Half-hour entry | 0.5–60.0 hours, selected in 30-minute steps |
| TOIL print date | Applicant date auto-filled with the print date |
| Monthly statement | A4, signature blocks for staff / reviewer / manager |
| Yearly statement | 12 months, closing balance per month |
| Balance list | All staff, totals, manager approval block |
| OT application | Section A–C, print & sign |
| TOIL application | Revised Dec 2026 layout |
| User management | Add/edit/deactivate/reset password; last-manager guard |
| Audit log | Read-only, filterable, CSV export |
| Settings | Organisation name, report title, password policy |
| PWA | Install on desktop/mobile; service worker caches the app shell |

---

## Architecture

```
web/        Angular 22 + Ionic 9 PWA
  src/app/  pages, print layouts, core services
api/        PHP 8 front controller + controllers + core classes
  src/Core/ Db, Auth (JWT), Calc, ReportBuilder, Settings
db/         schema.sql + fictional seed.sql
install/    one-time web installer
```

Requests:

```
Browser --HTTPS + Bearer JWT--> api/index.php
          Router -> Auth -> Controller -> PDO -> MySQL
```

---

## Quick start (local)

> First time running this project? Follow the beginner-friendly
> [INSTALL.md](INSTALL.md): Windows + XAMPP steps, macOS/Linux commands,
> database import, API config, two terminals and troubleshooting.

### 1. Requirements

- PHP 8.0+ with `pdo_mysql`, `mbstring`, `openssl`
- MySQL 5.7+ / MariaDB 10.4+
- Node.js 22.22+ or 24.15+ (only for the frontend; Angular 22 requirement)

### 2. Database

```bash
mysql -u root -p -e "CREATE DATABASE ot_tracking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p ot_tracking < db/schema.sql
mysql -u root -p ot_tracking < db/seed.sql
```

### 3. API config

```bash
cp api/config.sample.php api/config.php
```

Edit `api/config.php` with your database credentials and a long random `jwt_secret`
(32+ characters). Then start the API:

```bash
cd api
php -S 127.0.0.1:8080 router.php
```

Health check: <http://127.0.0.1:8080/health>

### 4. Frontend

```bash
cd web
npm install
npm start
```

Open <http://localhost:4200>. The dev server proxies `/api` to `127.0.0.1:8080`.

### Sample accounts

| Username | Password | Role |
|---|---|---|
| `mgr` | `Admin@123` | Manager |
| `senior` | `Senior@123` | Senior Officer |
| `officer` | `Officer@123` | Officer |
| `clerk` | `Clerk@123` | Clerk |

Opening-balance administrative password: `admin123`

> Change these before using the system for real data.

---

## Build & deploy

```bash
powershell -ExecutionPolicy Bypass -File build.ps1
```

This builds the PWA, assembles `dist/ot-tracking/` and creates
`dist/ot-tracking-pwa.zip`. Upload that folder to any PHP 8 + MySQL host,
open `/install/`, and delete `install/` afterwards.

See [DEPLOY.md](DEPLOY.md) for Apache/Nginx configuration, HTTPS and troubleshooting.

---

## Testing

The PHP API was tested with 83 baseline integration checks plus the v1.2 rules:

- login, JWT, rate limiting
- role isolation (Clerk/Officer/Mgr)
- balances and monthly/yearly reports
- OT application and TOIL data
- opening balance gate
- user management, audit CSV, settings
- monthly 60-hour cap (including manager), half-hour validation, TOIL print date

Frontend flows were checked with Chrome headless: no console/page errors,
five A4 PDFs render as one page each, and the PWA service worker registers.

---

## Security

See [SECURITY.md](SECURITY.md) for the implemented controls and the
production-hardening checklist. Highlights:

- bcrypt password hashing (legacy SHA-256 hashes upgrade on first login)
- HS256 JWT with a random secret, 12-hour expiry
- server-side RBAC on every request
- PDO prepared statements
- login and administrative-password throttling
- audit trail with IP/user-agent
- HTTPS, HSTS, security headers
- `api/config.php` and SQL dumps blocked by `.htaccess`

**Change the sample passwords before using the system with real data.**
Use HTTPS and add backups before storing real staff data.

---

## Sample data

`db/seed.sql` contains 4 fictional staff accounts and 34 transactions.
Names, phone numbers, remarks and document references are invented.
Sample balances: Manager 29.50, Senior 18.00, Officer 43.00, Clerk 13.00
(total 103.50 hours).

---

## License

No open-source license is included yet. Add one (for example MIT) before
redistributing or reusing the code commercially.
