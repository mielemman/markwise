# Development Setup Guide

This guide explains how to install and run Markwise on your own computer. For hosting, see **DEPLOYMENT.md**.

---

# Requirements

| Software | Version                         |
| -------- | ------------------------------- |
| Python   | 3.13 or later                   |
| Node.js  | 20 or later (npm included)      |
| Git      | Any recent version              |

| Account    | Needed for                                                    |
| ---------- | ------------------------------------------------------------- |
| Cloudinary | Storing graded sheet images (a free account works)            |
| Neon       | Optional; without `DATABASE_URL` the backend uses a local SQLite file |

No email account is needed; Markwise sends no email.

Hardware: any machine that runs a modern browser; 4 GB RAM and 1 GB free disk are enough for development. A phone camera (or any camera) is needed to photograph answer sheets.

---

# 1. Get the Source Code

```bash
git clone <repository-url> Markwise
cd Markwise
git checkout markwise
```

Or copy the project folder. Development happens on the `markwise` branch.

---

# 2. Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # Windows
# source .venv/bin/activate       # Linux / macOS
pip install -r requirements.txt -r requirements-dev.txt
```

Copy `backend/.env.example` to `backend/.env` and fill it in.

| Variable                   | Required | Example / default                                   | Purpose                                     |
| -------------------------- | :------: | --------------------------------------------------- | ------------------------------------------- |
| APP_ENV                    |    No    | `development`                                       | `production` enforces a strong SECRET_KEY   |
| DATABASE_URL               |    No    | `sqlite:///./markwise.db`                       | PostgreSQL connection string for Neon       |
| SECRET_KEY                 |   Yes    | `<random string, 32+ characters>`                   | Signs login tokens                          |
| CLOUDINARY_URL             |   Yes    | `cloudinary://<key>:<secret>@<cloud-name>`          | Image storage                               |
| BACKEND_CORS_ORIGINS       |    No    | `http://localhost:5173,http://127.0.0.1:5173`       | Frontend addresses allowed to call the API  |
| COOKIE_SECURE              |    No    | `false`                                             | `true` in production (HTTPS)                |
| COOKIE_SAMESITE            |    No    | `lax`                                               | `none` in production                        |
| TRUST_PROXY_HEADERS        |    No    | `false`                                             | `true` behind Render's proxy                |
| STORAGE_SCAN_IMAGE_LIMIT   |    No    | `250`                                               | Images per account                          |
| STORAGE_GRADE_RECORD_LIMIT |    No    | `1000`                                              | Graded papers per account                   |
| MAX_UPLOAD_BYTES           |    No    | `10485760`                                          | Largest photo accepted (10 MB)              |

Generate a secret key with:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Create or update the database schema:

```bash
alembic upgrade head
```

Start the API:

```bash
uvicorn app.main:app --reload
```

- API: <http://localhost:8000>
- Swagger UI: <http://localhost:8000/docs>

---

# 3. Frontend

In a second terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:8000/api
```

Start the app:

```bash
npm run dev
```

Open <http://localhost:5173>.

To try it from a phone on the same Wi-Fi, run `npm run dev -- --host`, open the printed network address on the phone, and add that address to `BACKEND_CORS_ORIGINS` and `VITE_API_URL` (using the computer's IP instead of `localhost`).

---

# 4. Create an Administrator

Register an account in the app, then on the backend:

```bash
python -m app.cli make-admin you@school.edu.ph
```

Sign in again; the **Administration** link appears in the sidebar. `remove-admin` reverses it.

---

# 5. Verify the Installation

```bash
cd backend && pytest -v           # all tests pass
cd ../frontend && npm run lint    # no errors
```

Then in the browser: register, sign in, create a class, add a student, build and print a template, save its answer key, photograph a filled sheet and upload it. The paper should be graded and appear in the assessment's gradebook. The full checklist is in **TESTING.md**.

---

# Project Structure

```text
Markwise/
├── backend/                FastAPI application
│   ├── app/
│   │   ├── auth/           Register, login, sessions, account deletion
│   │   ├── models/         SQLAlchemy models and Pydantic schemas
│   │   ├── routes/         Classrooms, roster, templates, scans, storage, admin
│   │   ├── security/       JWT, password hashing, auth dependencies, rate limiter
│   │   ├── services/       OMR, grading, matching, gradebooks, analytics, Cloudinary
│   │   ├── cli.py          make-admin / remove-admin
│   │   ├── config.py       Settings from environment variables
│   │   └── main.py         App setup
│   ├── alembic/            Database migrations
│   ├── tests/              pytest suites
│   ├── requirements.txt
│   └── requirements-dev.txt
├── frontend/               React application
│   ├── src/
│   │   ├── api/            HTTP client and API services
│   │   ├── components/     Shared UI, layout, auth forms
│   │   ├── features/       classroom, template-builder, scanner, gradebook, assessment
│   │   ├── pages/          Dashboard, Login, Settings, Help, Admin
│   │   ├── store/          Zustand stores
│   │   └── utils/          PDF and CSV export, helpers
│   └── package.json
├── docs/                   Technical documentation
├── CHANGELOG.md
└── README.md
```

---

# Common Problems

| Problem                                   | Cause                                        | Fix                                                                         |
| ----------------------------------------- | -------------------------------------------- | --------------------------------------------------------------------------- |
| Browser shows CORS errors                 | Frontend address not allowed                 | Add it to `BACKEND_CORS_ORIGINS` and restart the backend                    |
| Signed out after every page refresh       | Cookie settings don't match the setup        | Locally use `COOKIE_SECURE=false`, `COOKIE_SAMESITE=lax`                    |
| "Image storage is unavailable"            | Wrong or missing `CLOUDINARY_URL`            | Copy the API environment variable from the Cloudinary dashboard             |
| "Couldn't find the four corner markers"   | Photo cuts off a corner or is too dark/blurry | Retake the photo flat, in good light, with the whole sheet visible        |
| Every paper needs review                  | Bubbled IDs don't match roster IDs           | Check the roster's student IDs and the ID grid on the sheet                 |
| `no such column` / migration errors       | Schema older than the code                   | Run `alembic upgrade head`                                                  |
| Backend exits with a SECRET_KEY error     | `APP_ENV=production` with a weak key         | Set a random key of 32+ characters, or use `APP_ENV=development` locally   |
| `npm run dev` fails                       | Dependencies missing                         | Run `npm install` in `frontend/`                                            |

---

# Related Documentation

- **ARCHITECTURE.md**, **API.md**, **DATABASE.md**, **SECURITY.md**, **TESTING.md**, **DEPLOYMENT.md**
