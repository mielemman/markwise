# Deployment Guide

This document describes how Markwise is hosted, how it is configured in production, and how to release a new version or roll one back.

---

# Deployment Environment

| Part          | Platform        | Notes                                                    |
| ------------- | --------------- | -------------------------------------------------------- |
| Frontend      | Vercel          | Static build of the React app, served over HTTPS         |
| Backend       | Render          | Python web service running Uvicorn, served over HTTPS    |
| Database      | Neon PostgreSQL | Managed Postgres                                         |
| Image storage | Cloudinary      | Graded sheet images                                      |

Current addresses (to be updated after rehosting under the Markwise name):

| Service          | URL                                          |
| ---------------- | -------------------------------------------- |
| Frontend         | https://markwise.vercel.app              |
| Backend API      | https://markwise-api.onrender.com         |
| API docs         | https://markwise-api.onrender.com/docs    |

For local or demo use without hosting, follow **DEVELOPMENT_SETUP.md**.

---

# Deployment Diagram

```mermaid
flowchart LR
    subgraph Users["Users (public internet)"]
        Browser["Browser / phone"]
    end

    subgraph VercelNet["Vercel"]
        Static["React build<br/>(HTML, JS, CSS)"]
    end

    subgraph RenderNet["Render"]
        Proxy["Render proxy<br/>(TLS termination)"]
        App["Uvicorn + FastAPI<br/>Markwise API"]
    end

    subgraph Data["Managed data services"]
        Neon[("Neon PostgreSQL")]
        Cloud["Cloudinary<br/>markwise/scans"]
    end

    Browser -->|"HTTPS"| Static
    Browser -->|"HTTPS REST + JWT,<br/>refresh cookie"| Proxy --> App
    App -->|"TLS, DATABASE_URL"| Neon
    App -->|"HTTPS API, CLOUDINARY_URL"| Cloud
```

Only the frontend and the API are reachable by users. The database and Cloudinary credentials exist only in the backend's environment.

---

# Backend on Render

Recommended service settings:

| Setting            | Value                                                                   |
| ------------------ | ----------------------------------------------------------------------- |
| Root directory     | `backend`                                                               |
| Runtime            | Python 3.13                                                             |
| Build command      | `pip install -r requirements.txt`                                       |
| Pre-deploy command | `alembic upgrade head`                                                  |
| Start command      | `uvicorn app.main:app --host 0.0.0.0 --port $PORT`                      |
| Health check path  | `/`                                                                     |

## Backend environment variables

Set these in the Render dashboard. Never commit real values.

| Variable                   | Required | Production value                                  |
| -------------------------- | :------: | ------------------------------------------------- |
| APP_ENV                    |   Yes    | `production`                                      |
| SECRET_KEY                 |   Yes    | Random, at least 32 characters                    |
| DATABASE_URL               |   Yes    | Neon connection string                            |
| CLOUDINARY_URL             |   Yes    | Cloudinary API environment variable               |
| BACKEND_CORS_ORIGINS       |   Yes    | The frontend URL(s), comma-separated              |
| COOKIE_SECURE              |   Yes    | `true`                                            |
| COOKIE_SAMESITE            |   Yes    | `none` (frontend and API are on different domains)|
| TRUST_PROXY_HEADERS        |   Yes    | `true` (so rate limits apply per user, not per proxy) |
| STORAGE_SCAN_IMAGE_LIMIT   |    No    | `250`                                             |
| STORAGE_GRADE_RECORD_LIMIT |    No    | `1000`                                            |
| MAX_UPLOAD_BYTES           |    No    | `10485760`                                        |

---

# Frontend on Vercel

| Setting          | Value            |
| ---------------- | ---------------- |
| Root directory   | `frontend`       |
| Build command    | `npm run build`  |
| Output directory | `dist`           |

| Variable     | Value                          |
| ------------ | ------------------------------ |
| VITE_API_URL | `https://<backend-host>/api`   |

`VITE_API_URL` is baked in at build time; redeploy the frontend after changing it.

---

# First-Time Setup

1. Create the Neon project and copy its connection string.
2. Create the Cloudinary account and copy its API environment variable.
3. Create the Render service with the settings and variables above; the pre-deploy step creates the schema.
4. Create the Vercel project with `VITE_API_URL` pointing to the Render service, then add the Vercel URL to `BACKEND_CORS_ORIGINS`.
5. Register the first account in the app, then promote it from a Render shell:
   ```bash
   python -m app.cli make-admin you@school.edu.ph
   ```

---

# Release Procedure

1. On the `markwise` branch, run `pytest`, `npm run lint` and `npm run build`; all must pass.
2. If the release adds a migration, back up the database first:
   `pg_dump "$DATABASE_URL" --format=custom --file=markwise-YYYYMMDD.dump`.
3. Update **CHANGELOG.md** and tag the release, e.g. `git tag v1.1.0`.
4. Merge into the production branch (`master`) and push. Render and Vercel deploy automatically; Render runs `alembic upgrade head` before starting the new version.
5. Run the verification checks below.

# Installation Verification

- `GET https://<backend-host>/` returns `{"status": "online"}` and `/docs` loads.
- The frontend loads and you can register, sign in, refresh the page and stay signed in.
- Creating a class works (database connected).
- Grading a photographed sheet works and the image appears in the gradebook (Cloudinary connected).
- The Administration page loads for the admin account.

The full release checklist is in **PRODUCTION_CHECKLIST.md**.

# Rollback Procedure

1. **Application only (no schema change):** in Render and Vercel, redeploy the previous successful deploy from the dashboard (or revert the merge commit and push).
2. **Release included a migration:** first roll the schema back from a Render shell with `alembic downgrade -1` (once per migration added), then redeploy the previous version.
3. **Data was damaged:** restore the Neon branch to a time before the release with instant restore (6-hour window on the Free plan), or restore the pre-release `pg_dump` (see **DATABASE.md**).
4. Re-run the verification checks.

---

# Common Deployment Issues

| Problem                                   | Cause                                        | Resolution                                                         |
| ----------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------ |
| Backend won't start: SECRET_KEY error     | Weak or missing key with `APP_ENV=production`| Set a random key of 32+ characters                                 |
| Signed out on every refresh               | Development cookie settings                  | `COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`                       |
| CORS errors in the browser                | Frontend URL missing                         | Add it to `BACKEND_CORS_ORIGINS`                                   |
| Everyone hits "too many requests" at once | Rate limit keyed on the proxy address        | `TRUST_PROXY_HEADERS=true`                                         |
| 500 errors after a deploy                 | Migration not applied                        | Run `alembic upgrade head`                                         |
| Image uploads fail (502)                  | Cloudinary credentials or outage             | Check `CLOUDINARY_URL` and Cloudinary status                       |
| First request is slow                     | Free-tier services sleep when idle           | Expected; the first request wakes them                             |

---

# Related Documentation

- **DEVELOPMENT_SETUP.md**, **PRODUCTION_CHECKLIST.md**, **DATABASE.md**, **SECURITY.md**
