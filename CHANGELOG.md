# Changelog

All notable changes to Markwise, by release.

## [1.1.0] - 2026-12-03

Correctness, security and data-privacy release.

### Added
- **Administrator role** (`users.role`): Administration page and `/api/admin` endpoints to list accounts with usage counts, activate or deactivate accounts, and grant or remove admin. First admin is created with `python -m app.cli make-admin EMAIL`.
- **Delete account** in Settings (`DELETE /api/auth/account`): removes the account, its classes, rosters, assessments (archived ones too), grades and every stored image.
- **Revocable sessions** (`users.token_version`): logout, password change, deactivation and role change end every existing session.
- `GET /api/scans/template/{id}/gradebook`: gradebook for a single assessment.
- Input limits on every request body (names, IDs, passwords, item and choice counts, CSV size).
- Upload size limit (`MAX_UPLOAD_BYTES`, 10 MB) and storage quotas enforced by the API.
- `APP_ENV=production` refuses to start with a weak `SECRET_KEY`; `TRUST_PROXY_HEADERS` for per-user rate limits behind Render.
- Security headers on every API response.
- `users.last_login_at`, shown to admins.
- 41 traceable test cases (TC-001 to TC-041) covering every feature.
- Documentation: SECURITY.md, TESTING.md and this changelog; all docs updated to the current system.

### Fixed
- The assessment gradebook showed papers from other assessments in the same class.
- Photos where the four corner markers weren't found were graded unaligned (wrong scores); they are now refused with a retake message.
- Grading used the answer key sent by the browser; it now always uses the stored key.
- Deleting an assessment only hid it, although the confirmation said its results were deleted; its papers and images stayed stored and counted toward the quota. It is now deleted with its papers and images (TC-041).
- Photo uploads failed with "Must supply api_key" when CLOUDINARY_URL came only from backend/.env: the SDK ignores `config(cloudinary_url=...)`. The URL is now split into cloud name, key and secret, with a regression test.
- Student IDs with leading zeros (e.g. `0123`) never matched the bubbled ID.
- The "lenient" sensitivity setting crashed.
- Correct/wrong marks were drawn only for choices A–F.
- Duplicate class names returned a server error (now 409); duplicate student IDs were accepted (now refused, and skipped in CSV import).
- An assessment's item or choice count could change after papers were graded.
- Answer keys with missing or invalid answers were accepted.
- Deactivated accounts could still sign in; deleted users' refresh tokens kept working.
- Assessment tabs lost their state when the page re-rendered.
- All 45 frontend lint errors.

### Removed
- Unused or duplicate endpoints: `/api/roster/template/{id}` (GET, PUT), `/api/templates/{id}/missing`, `/api/classrooms/{id}/gradebook`, `/api/scans/classroom/{id}`.

### Database
- Migration `a7c1e2d4b9f0`: adds `role`, `token_version`, `last_login_at` to `users`. Run `alembic upgrade head`.

## [1.0.1] - 2026-11-22

### Fixed
- `POST /api/scans/` returns a JSON error with a stable `code` for every failure, removes the uploaded image when a later step fails, and reports misaligned sheets as 422 instead of crashing.
- The scanner shows the server's error message for failed papers.

## [1.0.0] - 2026-11-20

First release.

### Added
- Professor accounts with sign-in, sessions that refresh automatically, and account settings.
- Classes, with student rosters typed in or imported from CSV.
- Answer sheet builder: drag-and-drop student info header, custom text, student ID grid and question blocks on A4, Letter or Legal pages; answer key editor; printable sheets with corner markers and a QR code.
- Grading from phone photos with optical mark recognition, one photo or a whole batch, matched to the roster by the bubbled student ID; a review queue for papers that could not be matched.
- Gradebook per assessment, semester gradebook per class, item analysis and CSV export.
- Photo storage in Cloudinary, with storage usage per account.
- Mobile layout: off-canvas navigation, camera upload for grading, card lists instead of wide tables, 40px touch targets; the template builder asks for a larger screen.
- Styled confirmation dialogs.
