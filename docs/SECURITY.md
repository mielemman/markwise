# Security and Data Privacy

This document describes how Markwise protects accounts and data: authentication, authorization, input handling, secrets, and compliance with the Data Privacy Act of 2012 (Republic Act No. 10173).

---

# Authentication

| Topic             | Implementation                                                                                                   |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- |
| Registration      | Email must end in `.edu` or `.edu.ph`, or be a Gmail, Yahoo, Outlook or Hotmail address. One account per email (case-insensitive). Password 8–128 characters. |
| Password storage  | Argon2 hashing through `pwdlib`. Plain passwords are never stored or logged.                                      |
| Sign-in           | Email and password. Wrong credentials return a generic "Invalid email or password." Deactivated accounts get 403. Each success records `last_login_at`. |
| Access token      | JWT signed with HS256 and `SECRET_KEY`, valid 15 minutes, sent in the `Authorization` header and kept only in memory by the frontend. |
| Refresh token     | JWT valid 30 days in an HttpOnly cookie (`Secure` and `SameSite=None` in production), so page scripts can't read it. |
| Session revocation| Every token carries the account's `token_version`. Logout, password change, deactivation and role change increment it, ending every session on every device. |
| Password change   | Requires the current password; the new one must differ. The current session receives new tokens; all others end. |
| Account recovery  | Not available in the app. There is no email-based reset, so a professor who forgets their password can't recover the account (see Known Gaps). |
| Brute force       | Register, login and account deletion are limited to 5 requests per minute per client IP.                          |

---

# Authorization and Access Control

| Role        | Can do                                                                                           | Cannot do                                                     |
| ----------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| Professor   | Manage their own classes, rosters, templates, papers and grades; change password; delete account | See or change any other account's data; use admin endpoints  |
| Admin       | Everything a professor can with their own data; list accounts with usage counts; activate, deactivate, grant or remove admin | See other accounts' classes, students or grades; change their own role or status |

Enforcement is server-side:

- `get_current_user` runs on every protected endpoint and rejects missing, invalid, expired, revoked or deactivated sessions with 401.
- `require_admin` guards every `/api/admin` endpoint and returns 403 for non-admins.
- Every query for class data is filtered by the signed-in user's ID. Requests for someone else's record return 404, so record IDs can't be probed.
- The frontend hides the Administration page from non-admins, but that is convenience only; the API enforces the rule.
- The first admin is created on the server with `python -m app.cli make-admin EMAIL`; admins cannot demote or deactivate themselves, so the system keeps at least one admin.

---

# Input Validation and Output Encoding

| Threat                         | Protection                                                                                                  |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Invalid or oversized input     | Pydantic models with length and range limits on every body; 422 on failure. CSV import capped at 1000 rows. |
| SQL injection                  | All queries through the SQLAlchemy ORM (parameterized); no string-built SQL.                                |
| Tampered grading requests      | Answer key, item count and choice count are read from the stored template, not from the request.            |
| Malicious or huge uploads      | Files over `MAX_UPLOAD_BYTES` (10 MB default) get 413; files OpenCV can't decode as an image get 400; only the re-encoded, aligned JPEG is stored. |
| Cross-site scripting (XSS)     | React escapes all rendered text; the app does not inject HTML from user data.                               |
| Clickjacking and MIME sniffing | Every response sends `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`. |
| Cross-origin requests          | CORS allows only the origins in `BACKEND_CORS_ORIGINS`, with credentials.                                   |
| CSRF                           | State-changing endpoints require the bearer token, which a cross-site page can't read. The cookie is only accepted by refresh and logout. |
| Information leakage            | Unexpected scan errors are logged server-side and return a generic message with a stable code.             |

---

# Secrets and Credential Management

- Secrets live only in environment variables: `SECRET_KEY`, `DATABASE_URL`, `CLOUDINARY_URL`. Locally they are in `backend/.env`, which is git-ignored; `backend/.env.example` lists the names with placeholder values.
- In production they are set in the Render dashboard and never committed.
- With `APP_ENV=production` the backend refuses to start if `SECRET_KEY` is missing, left at the default, or shorter than 32 characters. Generate one with `python -c "import secrets; print(secrets.token_urlsafe(48))"`.
- Rotating `SECRET_KEY` signs everyone out (all existing tokens become invalid).
- Tests use their own throwaway values (`tests/conftest.py`) and never read the real `.env`.

---

# Data Privacy (Data Privacy Act of 2012)

## Personal data collected

| Data subject | Data                                                     | Purpose                          |
| ------------ | -------------------------------------------------------- | -------------------------------- |
| Faculty      | Name, email, optional school and department, password hash, last sign-in time | Account and access control |
| Students     | Name, student ID number (entered by the professor)       | Matching papers to the roster    |
| Students     | Answers, scores, and a photo of the graded answer sheet  | Grading and review               |

Markwise collects no student contact details, photos of faces, or sensitive personal information as defined by the Act.

## How the Act's principles are applied

| Principle / right                     | How Markwise supports it                                                                                         |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Legitimate purpose, proportionality   | Only the fields needed to grade papers are stored. Admins see counts, not student data.                         |
| Security of personal information      | Argon2 hashes, HTTPS, owner-only access, revocable sessions, secrets outside the code, rate limits.             |
| Right to erasure                      | Professors can delete a paper image, a record, an assessment, a class, or their whole account (including archived assessments and every stored image) from the app. |
| Right to access / data portability    | Gradebooks can be exported to CSV and PDF at any time.                                                           |
| Retention                             | Data is kept until the professor deletes it; storage quotas limit accumulation. Professors should delete paper images once grades are final and delete classes after the retention period their institution sets. |

## Responsibilities

The institution deploying Markwise acts as the personal information controller and should register its processing with the National Privacy Commission when required, appoint a Data Protection Officer, and inform students that their answer sheets are photographed and graded by the system. Professors act on the institution's behalf and should only add students they teach.

---

# Known Gaps

- No password reset of any kind. An admin-issued temporary password is the recommended next step.
- No multi-factor authentication.
- Rate limits are kept in memory per backend instance; a multi-instance deployment needs a shared store.
- Archived assessments keep their images until the class or account is deleted.

---

# Related Documentation

- **API.md**: endpoints and error codes
- **DATABASE.md**: storage, retention and backups
- **DEPLOYMENT.md**: production configuration
