# Data Storage and Data Model

This document describes how Markwise stores data: the storage technologies, the data model, integrity rules, and backup and recovery.

---

# Storage Overview

Markwise is a hybrid system: structured records live in a relational database and scan photos live in cloud object storage. Only a reference to each image is kept in the database.

| Storage            | Type                 | Product                                          | Holds                                                    | Why it was chosen                                                       |
| ------------------ | -------------------- | ------------------------------------------------ | -------------------------------------------------------- | ----------------------------------------------------------------------- |
| Relational DB      | Relational (SQL)     | PostgreSQL on Neon (production); SQLite file (fallback for local runs and tests) | Accounts, classes, rosters, templates, answer keys, grades | Strong relationships with foreign keys, transactions, managed hosting with built-in point-in-time restore |
| Image storage      | Cloud object storage | Cloudinary, folder `markwise/scans`             | Aligned, cropped photo of each graded answer sheet       | Keeps large binary files off the app server and out of the database      |

Access goes through SQLAlchemy (ORM) and schema changes through Alembic migrations. Connection strings and keys come from environment variables and are never stored in the repository.

---

# Data Model Diagram

```mermaid
erDiagram
    USERS ||--o{ CLASSROOMS : owns
    CLASSROOMS ||--o{ MASTERLISTS : "has students"
    CLASSROOMS ||--o{ ANSWER_SHEET_TEMPLATES : "has assessments"
    ANSWER_SHEET_TEMPLATES ||--o{ SCAN_RESULTS : "has graded papers"
    SCAN_RESULTS }o..o| CLOUDINARY_IMAGE : "cloudinary_public_id"

    USERS {
        int id PK
        string email UK
        string password_hash
        string full_name
        string role
        bool is_active
        int token_version
        datetime last_login_at
    }
    CLASSROOMS {
        int id PK
        int owner_id FK
        string name
        string subject_name
        string academic_term
    }
    MASTERLISTS {
        int id PK
        int classroom_id FK
        string student_name
        string student_id
    }
    ANSWER_SHEET_TEMPLATES {
        int id PK
        int classroom_id FK
        string name
        int num_items
        int num_choices
        json answer_key_json
        json layout_data
        bool is_active
    }
    SCAN_RESULTS {
        int id PK
        int template_id FK
        string detected_student_id
        string matched_student_name
        int score
        int total_items
        json student_answers_json
        json item_results_json
        string cloudinary_public_id
        bool needs_review
    }
    CLOUDINARY_IMAGE {
        string public_id
        string secure_url
    }
```

`SCAN_RESULTS.detected_student_id` is matched to `MASTERLISTS.student_id` by value, not by a foreign key (see *Historical Data Preservation*).

---

# Tables

## users

Faculty and administrator accounts; the root of all ownership.

| Field         | Type          | Notes                                                                 |
| ------------- | ------------- | --------------------------------------------------------------------- |
| id            | integer, PK   |                                                                       |
| email         | varchar(255)  | Unique, stored lowercase; the login name                              |
| password_hash | varchar(255)  | Argon2 hash; the password itself is never stored                      |
| full_name     | varchar(255)  | Required                                                              |
| school_name   | varchar(255)  | Optional                                                              |
| department    | varchar(255)  | Optional                                                              |
| role          | varchar(20)   | `professor` (default) or `admin`                                      |
| is_active     | boolean       | False blocks sign-in and every existing session                       |
| is_verified   | boolean       | Always true; accounts are active as soon as they register             |
| token_version | integer       | Incremented to revoke every token issued so far                       |
| last_login_at | timestamp     | Set on each successful sign-in; shown to admins                       |
| created_at    | timestamp     |                                                                       |
| updated_at    | timestamp     |                                                                       |

## classrooms

| Field         | Type          | Notes                                              |
| ------------- | ------------- | -------------------------------------------------- |
| id            | integer, PK   |                                                    |
| owner_id      | FK → users.id | `ON DELETE CASCADE`                                |
| name          | varchar(255)  | Unique per owner (`uq_owner_classroom_name`)       |
| subject_name  | varchar(255)  | Required                                           |
| academic_term | varchar(100)  | Optional                                           |
| created_at    | timestamp     |                                                    |

## masterlists (class roster)

| Field        | Type               | Notes                                                    |
| ------------ | ------------------ | -------------------------------------------------------- |
| id           | integer, PK        |                                                          |
| classroom_id | FK → classrooms.id | `ON DELETE CASCADE`                                      |
| student_name | varchar(255)       | Required                                                 |
| student_id   | varchar(50)        | Optional; the number students bubble on the sheet        |
| created_at   | timestamp          |                                                          |

## answer_sheet_templates (assessments)

| Field           | Type               | Notes                                                              |
| --------------- | ------------------ | ------------------------------------------------------------------ |
| id              | integer, PK        |                                                                    |
| classroom_id    | FK → classrooms.id | `ON DELETE CASCADE`                                                |
| name            | varchar(255)       | Required                                                           |
| exam_type       | varchar(100)       | Quiz, Exam, etc.                                                   |
| test_directions | text               | Optional                                                           |
| num_items       | integer            | 1–500; locked once papers are graded                               |
| num_choices     | integer            | 2–10; locked once papers are graded                                |
| answer_key_json | JSON               | List of letters, one per item, e.g. `["A","C","B"]`                |
| layout_data     | JSON               | Template Builder layout; bubble positions are computed from it     |
| is_active       | boolean            | False = archived by an earlier version (hidden; removed with the class or account) |
| created_at      | timestamp          |                                                                    |

## scan_results (graded papers)

| Field                | Type                           | Notes                                                       |
| -------------------- | ------------------------------ | ----------------------------------------------------------- |
| id                   | integer, PK                    |                                                             |
| template_id          | FK → answer_sheet_templates.id | `ON DELETE CASCADE`                                         |
| detected_student_id  | varchar(50)                    | Roster ID when matched, otherwise the bubbled digits        |
| matched_student_name | varchar(255)                   | Snapshot of the student's name at grading time              |
| raw_ocr_name, raw_ocr_section | varchar             | Reserved; not populated (no OCR is performed)               |
| score                | integer                        | Correct answers, or a manual override                       |
| total_items          | integer                        | Items on the template at grading time                       |
| student_answers_json | JSON                           | Detected answer per item (`null` blank, `"Multiple Answers"`) |
| item_results_json    | JSON                           | Per item: detected, correct, is_correct                     |
| annotations_json     | JSON                           | Bubble positions used to draw correct/wrong marks           |
| original_image_url   | varchar                        | Cloudinary HTTPS URL; null after the image is deleted       |
| cloudinary_public_id | varchar                        | Cloudinary ID used to delete the image                      |
| needs_review         | boolean                        | Unknown/unreadable ID or a second paper for the same student |
| created_at           | timestamp                      |                                                             |

---

# Data Integrity, Validation and Relationships

**Keys and references.** Every table has an integer primary key. Foreign keys link each record to its parent with `ON DELETE CASCADE`, and the ORM relationships also cascade, so deleting a user, class or template removes its children.

**Unique values.**

| Rule                                   | Enforced by                                                    |
| -------------------------------------- | -------------------------------------------------------------- |
| One account per email                  | Database unique index; emails normalized to lowercase          |
| Class names unique per professor       | Database unique constraint; the API turns a violation into 409 |
| Student IDs unique within a class      | API check on add, edit and CSV import (IDs compared without non-digits and leading zeros) |

**Validation at the API.** Request bodies are validated by Pydantic before any database work: names are trimmed and must be 1–255 characters, terms up to 100, student IDs up to 50; passwords 8–128 characters; templates 1–500 items and 2–10 choices; answer keys must contain exactly one valid choice per item; CSV imports are capped at 1000 rows per request. Invalid input returns 422 or 400 and nothing is written.

**Consistency rules.**

- Item and choice counts can't change after papers are graded (409), so stored answers always line up with the template.
- Papers are graded against the stored answer key, never one sent by the browser.
- A paper whose student can't be identified, or a second paper for the same student, is saved with `needs_review = true` and left out of averages and analysis until a professor assigns it.
- A scan is saved in one transaction. If anything fails after the image upload, the transaction is rolled back and the uploaded image is deleted, so no orphan records or images remain.

---

# Historical Data Preservation

Graded papers store a snapshot (student name, ID, answers, score, item count) instead of a foreign key to the roster. Renaming or removing a student later does not alter past grades.

---

# Data Security, Backup and Recovery

**Access.** Every query for class data filters by the signed-in owner. Admins can see account details and counts only. Passwords are stored as Argon2 hashes. Database and Cloudinary credentials are environment variables. Database connections from the hosted backend to Neon use TLS.

**Retention and deletion.**

| Action                          | Effect                                                                      |
| ------------------------------- | --------------------------------------------------------------------------- |
| Delete paper image              | Image removed from Cloudinary; grade kept                                   |
| Delete record / clear assessment| Grade rows and their images removed                                         |
| Delete assessment               | Assessment, its grades and their images removed                             |
| Delete class                    | Class, roster, assessments, grades and images removed                      |
| Delete account                  | Everything owned by the account removed, including archived assessments and all images |

Storage quotas (`STORAGE_SCAN_IMAGE_LIMIT`, `STORAGE_GRADE_RECORD_LIMIT`) cap what one account can keep.

**Backup.**

- *Neon instant restore (point-in-time recovery).* Neon keeps a history window of changes on the root branch. On the Free plan the window is 6 hours (capped at 1 GB of change history); paid plans allow up to 7 or 30 days. The Free plan also includes one manual snapshot.
- *Logical backups.* Before every release that includes a migration, and at least weekly during the semester, take a dump:
  ```bash
  pg_dump "$DATABASE_URL" --format=custom --file=markwise-YYYYMMDD.dump
  ```
  Store dumps outside the repository in access-controlled storage.
- *Images.* Cloudinary images are not backed up by Markwise. Grades do not depend on the image, so losing an image only loses the visual record.

**Recovery.**

1. Recent mistake (inside the history window): in the Neon Console, restore the root branch to a time before the incident. Neon's Time Travel can be used first to confirm the right moment.
2. Older data: create an empty database and restore the latest dump with `pg_restore --no-owner --dbname "$DATABASE_URL" markwise-YYYYMMDD.dump`, then run `alembic upgrade head`.
3. Point the backend's `DATABASE_URL` at the restored database if it changed, and restart it.

---

# Migrations

Schema changes are made only through Alembic. Apply them with:

```bash
cd backend
alembic upgrade head
```

| Revision       | Change                                              |
| -------------- | --------------------------------------------------- |
| `19ce3c6edf1c` | Initial production schema                           |
| `0c128e7b04ac` | Cloudinary fields on `scan_results`                 |
| `058395293fca` | `layout_data` on templates                          |
| `c2935646406e` | `is_verified` on users                              |
| `a7c1e2d4b9f0` | `role`, `token_version`, `last_login_at` on users   |

Roll back one migration with `alembic downgrade -1`. Do not edit production tables by hand.

---

# Related Documentation

- **ARCHITECTURE.md**: system design
- **API.md**: endpoints
- **SECURITY.md**: security and data privacy
- **DEPLOYMENT.md**: hosting and releases
