# Production Checklist

Use this checklist for every production release. Tick each box on the deployed system before announcing the release.

---

# Release Information

| Item           | Value                                        |
| -------------- | -------------------------------------------- |
| Project        | Markwise                                     |
| Version        | 1.1.0                                        |
| Branch         | `markwise` (merged into `master` to deploy)  |
| Frontend       | Vercel                                       |
| Backend        | Render                                       |
| Database       | Neon PostgreSQL                              |
| Image storage  | Cloudinary                                   |

---

# Before Deploying

- [ ] `pytest -v` passes (TC-001 to TC-040 and the regression suites)
- [ ] `npm run lint` shows no errors
- [ ] `npm run build` succeeds
- [ ] CHANGELOG.md updated and release tagged
- [ ] Database backed up with `pg_dump` (required when the release has a migration)
- [ ] A template sheet printed before the release still grades correctly in a local run

# Infrastructure

- [ ] `APP_ENV=production` and a strong `SECRET_KEY` set (the backend refuses to start otherwise)
- [ ] `DATABASE_URL`, `CLOUDINARY_URL`, `BACKEND_CORS_ORIGINS` set
- [ ] `COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`, `TRUST_PROXY_HEADERS=true`
- [ ] Old SMTP variables removed
- [ ] `alembic upgrade head` ran (Render pre-deploy step)
- [ ] `VITE_API_URL` points to the production API
- [ ] HTTPS works on both domains
- [ ] At least one administrator account exists

---

# Functional Verification

## Authentication (F-01)

- [ ] Register with a university email
- [ ] Sign in; refresh the page and stay signed in
- [ ] Change password; another signed-in browser is signed out
- [ ] Sign out

## Administration (F-02)

- [ ] Administration page lists accounts and counts
- [ ] Deactivate a test account (it can't sign in); reactivate it
- [ ] Professors don't see the Administration link

## Classes and Roster (F-03, F-04)

- [ ] Create, rename and delete a class; a duplicate name is refused
- [ ] Import a CSV roster; duplicates are skipped and reported
- [ ] Add, edit and delete a student

## Templates (F-05)

- [ ] Build, save and print a template
- [ ] Save an answer key; changing it later offers to regrade

## Scanning and Grading (F-06)

- [ ] Photograph and upload sheets from a phone; scores are correct
- [ ] A photo with a corner cut off is refused with a retake message
- [ ] An unknown student ID is flagged for review

## Gradebook and Review (F-07)

- [ ] Assessment gradebook shows only that assessment's papers
- [ ] Assign a review paper to a student; override a score
- [ ] Export CSV and PDF

## Analytics (F-08)

- [ ] Overview, item analysis and semester gradebook load with correct figures

## Storage and Privacy (F-09)

- [ ] Storage usage shown in the sidebar; deleting a paper image lowers it
- [ ] Delete a test account; its images disappear from Cloudinary

---

# Security Verification

| Control                                               | Verified |
| ----------------------------------------------------- | :------: |
| Argon2 password hashing                               |   [ ]    |
| JWT access tokens + HttpOnly, Secure refresh cookie   |   [ ]    |
| Logout and password change revoke sessions            |   [ ]    |
| Deactivated accounts blocked                          |   [ ]    |
| Admin endpoints return 403 for professors             |   [ ]    |
| Other users' records return 404                       |   [ ]    |
| Rate limiting on register, login, delete account      |   [ ]    |
| Upload size limit and image-only uploads              |   [ ]    |
| Security headers present on API responses             |   [ ]    |
| CORS limited to the production frontend               |   [ ]    |
| No secrets in the repository or logs                  |   [ ]    |

---

# Known Limitations

- **Password recovery:** no reset flow; a forgotten password can't be recovered in the app.
- **Batch scanning:** papers are graded one request at a time from the browser; large batches take a while.
- **Template builder on phones:** the builder asks for a larger screen; everything else works on phones.
- **Rate limits** are stored in memory per backend instance.
- **Archived assessments** keep their images until the class or account is deleted.
- **Image backups:** Cloudinary images are not backed up (grades don't depend on them).
- **Monitoring:** no centralized logging or error tracking yet.

# Future Enhancements

- Admin-issued temporary passwords for account recovery
- Background job queue for large scanning batches
- Purging images of archived assessments
- Multi-factor authentication
- Shared rate-limit store (Redis) for multiple backend instances
- Centralized logging and error tracking

---

# Related Documentation

- **DEPLOYMENT.md**, **TESTING.md**, **SECURITY.md**
