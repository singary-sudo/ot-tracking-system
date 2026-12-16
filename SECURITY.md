# Security Notes

This is a small internal system. The default deployment is intended for a
trusted office network or a demonstration, not as a hardened internet-facing service.

## Implemented

- **Passwords**: `password_hash()` (bcrypt) for new passwords. Legacy SHA-256
  + salt hashes are verified and upgraded on first login.
- **JWT**: HS256, random secret, 12-hour expiry, signature checked with
  `hash_equals`; the user and role are re-read from the database on every request.
- **Authorisation**: server-side role checks (`Clerk`, `Officer`,
  `Senior Officer`, `Mgr`); lower tiers are forced to their own records.
- **SQL injection**: PDO prepared statements and strict input validation.
- **XSS**: Angular interpolation; no `innerHTML` in the application.
- **CSRF**: bearer token, no cookie session; CORS is same-origin only.
- **Login throttling**: 5 failures per username and 30 per IP in 15 minutes.
- **Administrative password**: separate password for opening-balance access,
  rate-limited and audited.
- **Audit log**: login, transactions, opening balance, users and settings;
  read-only API for managers.
- **Transport**: HTTPS + HSTS; `X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy` and `Permissions-Policy` headers.
- **File protection**: `api/config.php`, SQL dumps, Markdown docs and install
  locks are blocked by `.htaccess`; delete `install/` after setup.
- **Error handling**: `debug => false` in production; generic error responses.

## Not included

- CSP (Content-Security-Policy)
- JWT revocation / token versioning
- 2FA
- Email-based password reset
- Automatic backups
- Field-level encryption at rest
- A WAF or full-API rate limiting

## Before production

1. Change every sample password and the opening-balance password.
2. Use a strong, unique `jwt_secret` and keep `api/config.php` out of Git.
3. Replace the sample staff data with real data only on a private deployment.
4. Add HTTPS and a backup routine (database dump + file backup).
5. Consider CSP, shorter JWT lifetime, token revocation and 2FA.
6. Keep PHP and MySQL patched; on shared hosting this is the provider's job.

## Public deployment warning

If this repository is deployed publicly with the sample accounts, anyone can
sign in as the manager and modify data. For a public deployment, create a restricted
account or make the instance read-only.
