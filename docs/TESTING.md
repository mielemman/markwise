# Testing and Quality Assurance

This document describes how Markwise is tested: the strategy, the test environment, every automated test case with its feature ID, the manual end-to-end checks, and the acceptance criteria.

---

# Testing Strategy

| Level                 | What is tested                                                                 | How                                                    |
| --------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------ |
| Unit                  | Grading, bubble detection, student ID matching, item analysis, coordinate mapping | `pytest`, called directly, synthetic images         |
| Integration (API)     | Every API module through HTTP with real registration, login and JWTs           | `pytest` + FastAPI `TestClient` against a throwaway SQLite database |
| Contract              | `POST /api/scans/` status codes and JSON error shape                            | `pytest`, OMR and Cloudinary mocked at their boundaries |
| Security              | Auth failures, session revocation, role checks, ownership isolation, rate limits, headers | Included in the API suite                    |
| Static analysis       | Frontend code quality                                                           | ESLint (`npm run lint`)                                |
| System / end-to-end   | Full workflow in a browser with a printed sheet and a phone photo               | Manual checklist below                                 |

External services are never called by automated tests: Cloudinary is replaced with a mock, and the database is a temporary SQLite file created in `tests/conftest.py`. Real credentials are never read.

---

# Test Environment

| Item       | Version / value                                            |
| ---------- | ---------------------------------------------------------- |
| Python     | 3.13                                                       |
| Test tools | pytest 9.2, httpx 0.28 (`backend/requirements-dev.txt`)    |
| Backend    | FastAPI 0.139, SQLAlchemy 2.0, OpenCV 5.0 (`requirements.txt`) |
| Database   | SQLite file in a temporary folder, recreated for each test |
| Frontend   | Node.js 20+, ESLint 10                                     |
| Test data  | Generated inside each test (accounts, classes, rosters, synthetic sheet images) |

## Running the tests

```bash
cd backend
.venv\Scripts\activate            # Windows (source .venv/bin/activate on Linux/macOS)
pip install -r requirements.txt -r requirements-dev.txt
pytest -v
```

```bash
cd frontend
npm run lint
npm run build
```

---

# Feature IDs

| ID   | Feature                        |
| ---- | ------------------------------ |
| F-01 | Authentication and sessions    |
| F-02 | User management (administrator)|
| F-03 | Classroom management           |
| F-04 | Student roster                 |
| F-05 | Templates and answer keys      |
| F-06 | Scanning and OMR grading       |
| F-07 | Assessment gradebook and review|
| F-08 | Analytics                      |
| F-09 | Storage and data privacy       |

---

# Test Cases

Each automated test names its test case ID in its docstring (`TC-0xx / F-0x`). Fill in *Actual Result* and *Status* from the latest `pytest -v` run.

| Test ID | Feature | Test description                                         | Expected result                                                              | File                 |
| ------- | ------- | -------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------- |
| TC-001  | F-01    | Register with a university email                         | 201; role `professor`; no password in response                               | test_api.py          |
| TC-002  | F-01    | Register with an unlisted domain                         | 400                                                                          | test_api.py          |
| TC-003  | F-01    | Short password; duplicate email (any case)               | 422; then 201; then 400                                                      | test_api.py          |
| TC-004  | F-01    | Valid login                                              | 200 with access token and HttpOnly refresh cookie                            | test_api.py          |
| TC-005  | F-01    | Login with wrong password                                | 401                                                                          | test_api.py          |
| TC-006  | F-01    | Protected route without / with forged token              | 401 or 403; 401                                                              | test_api.py          |
| TC-007  | F-01    | Logout revokes tokens                                    | Old refresh cookie and old access token both 401                             | test_api.py          |
| TC-008  | F-01    | Change password                                          | 200 with new token; old token 401; old password 401; new password 200        | test_api.py          |
| TC-009  | F-01    | Change password with wrong current password              | 400; session still valid                                                     | test_api.py          |
| TC-010  | F-02    | Professor calls admin endpoints                          | 403 on list, stats and update                                                | test_api.py          |
| TC-011  | F-02    | Admin lists users and stats                              | 200; counts correct; no password hash                                        | test_api.py          |
| TC-012  | F-02    | Admin deactivates, then reactivates a user               | User's token 401 and login 403; after activation login 200                   | test_api.py          |
| TC-013  | F-02    | Admin changes own account; unknown user                  | 400; 404                                                                     | test_api.py          |
| TC-014  | F-03    | Create, rename, delete class; duplicate name             | 409 on duplicate; rename 200; after delete 404                               | test_api.py          |
| TC-015  | F-03    | Another professor accesses class, roster, gradebook      | 404 everywhere; their class list is empty                                    | test_api.py          |
| TC-016  | F-03    | Blank or 256-character class name                        | 422                                                                          | test_api.py          |
| TC-017  | F-04    | Add student "0123", then "123"                           | 200; then 409; roster has one student                                        | test_api.py          |
| TC-018  | F-04    | CSV import with existing and repeated IDs                | `added` 2, `skipped_duplicates` 2; 3 students total                          | test_api.py          |
| TC-019  | F-04    | Edit and delete a student                                | Name updated; roster empty after delete                                      | test_api.py          |
| TC-020  | F-05    | Answer key too short; invalid letter; valid              | 400; 400; 200                                                                | test_api.py          |
| TC-021  | F-05    | Change item count after grading; rename                  | 409; rename 200                                                              | test_api.py          |
| TC-022  | F-05    | Items 0 or 501; choices 1 or 11                          | 422 for each                                                                 | test_api.py          |
| TC-023  | F-07    | Override score above total, negative, valid              | 400; 400; 200                                                                | test_api.py          |
| TC-024  | F-07    | Assign a review paper to a student                       | Unknown ID 404; valid 200; paper shows as Scanned, review count 0            | test_api.py          |
| TC-025  | F-08    | Overview and semester gradebook                          | 1 scanned, 1 missing, 100% average; overall 100.0 and None                   | test_api.py          |
| TC-026  | F-09    | Delete a paper image                                     | Cloudinary delete called; image count 0; grade kept                          | test_api.py          |
| TC-027  | F-09    | Delete account (wrong, then right password)              | 400; then 200, both images deleted, every table empty, token 401             | test_api.py          |
| TC-028  | F-01    | Six logins in a minute                                   | First five 401, sixth 429                                                    | test_api.py          |
| TC-029  | F-01    | Security headers                                         | nosniff, DENY, no-referrer present                                           | test_api.py          |
| TC-030  | F-06    | Grading service                                          | 1 of 4 correct; blank and double answers wrong                               | test_omr_units.py    |
| TC-031  | F-06    | Bubble detection (pencil, ink, lenient)                  | Filled bubble read; blank row None; two fills "Multiple Answers"             | test_omr_units.py    |
| TC-032  | F-06    | Student ID matching                                      | "000123" matches "0123"; unknown flagged; unreadable flagged                 | test_omr_units.py    |
| TC-033  | F-08    | Item analysis skips review papers                        | 2 valid papers; 100% and 50%                                                 | test_omr_units.py    |
| TC-034  | F-05    | Bubble coordinates from the layout                       | Expected pixel centers; missing item is empty                                | test_omr_units.py    |
| TC-035  | F-06    | Scan with a tampered answer key                          | Score uses the stored key (2, not 1)                                         | test_scan_rules.py   |
| TC-036  | F-06    | Scan before the answer key is set                        | 409 `ANSWER_KEY_MISSING`; nothing uploaded                                   | test_scan_rules.py   |
| TC-037  | F-09    | Scan at the storage limit                                | 403 `STORAGE_QUOTA_EXCEEDED`; nothing saved                                  | test_scan_rules.py   |
| TC-038  | F-06    | Photo without corner markers (real OMR)                  | 422 `SHEET_NOT_ALIGNED`; nothing uploaded                                    | test_scan_rules.py   |
| TC-039  | F-06    | File larger than the limit                               | 413 `FILE_TOO_LARGE`; image not processed                                    | test_scan_rules.py   |
| TC-040  | F-07    | Gradebook with two assessments                           | Each assessment shows only its own score                                     | test_scan_rules.py   |
| TC-041  | F-05    | Delete an assessment with graded papers                  | Another user gets 404; assessment, its 2 papers and 1 image removed; others kept | test_api.py          |

## Regression suites

| File                        | Cases | Covers (F-06)                                                                                       |
| --------------------------- | ----- | --------------------------------------------------------------------------------------------------- |
| test_scan_contract.py       | 15    | Success response shape, Cloudinary outage (502), rollback and image cleanup on failure (500), bad image (400), unknown template (404), misaligned sheet (422), five malformed payloads (400), missing auth, missing form field |
| test_vision_alignment.py    | 2     | Misaligned markers raise `SheetAlignmentError`; the fallback still returns a page-sized image when markers aren't required |

---

# System (End-to-End) Checklist

Run on the deployed or local app before a release, with a printed sheet.

1. Register, sign in, refresh the page (still signed in), sign out.
2. Create a class; import a CSV roster; add, edit and delete a student.
3. Build a template, print it, and save an answer key.
4. Fill in two sheets by hand (one with a roster ID, one with an unknown ID); photograph them with a phone and upload them in one batch.
5. Check the scores, the review flag on the unknown paper, then assign it to a student.
6. Open Overview, Gradebook, Item analysis and Semester gradebook; export the gradebook to CSV.
7. Delete one paper image; confirm the grade stays and storage usage drops.
8. Change the password; confirm another signed-in browser is signed out.
9. As an admin, deactivate a test account and confirm it can't sign in; reactivate it.
10. Delete the test account; confirm its images are gone from Cloudinary.

---

# Acceptance Criteria

- All automated tests pass (`pytest`), including TC-001 to TC-041.
- `npm run lint` reports no errors and `npm run build` succeeds.
- Every item of the end-to-end checklist works on the target deployment, including on a phone.
- A printed sheet still grades correctly after the release (the OMR coordinate contract is unchanged).
- No secrets appear in the repository, logs or API responses.

---

# Related Documentation

- **API.md**: endpoints and error codes
- **SECURITY.md**: security controls
- **DEVELOPMENT_SETUP.md**: installing test dependencies
