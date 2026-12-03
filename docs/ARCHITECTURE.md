# System Architecture

This document describes the architecture of Markwise: its layers and components, which parts are reused and which are custom-built, and how a request flows through the system.

---

# Architectural Overview

**Pattern:** client-server with a layered backend (routes → services → data access). The frontend is a single-page application that talks to the backend only through a REST API.

```mermaid
flowchart TD
    User["Professor / Administrator<br/>(browser or phone)"]

    subgraph Client["Client"]
        SPA["React SPA<br/>(Custom-Built)"]
    end

    subgraph Hosting["Hosting"]
        Vercel["Vercel static hosting<br/>(Reused)"]
        Render["Render web service<br/>(Reused)"]
    end

    subgraph Backend["FastAPI application"]
        Routes["Routes + auth dependencies<br/>(Custom-Built on FastAPI)"]
        Services["Services: OMR, grading, matching,<br/>gradebook, analytics (Custom-Built)"]
        ORM["SQLAlchemy models<br/>(Reused library, custom schema)"]
    end

    DB[("Neon PostgreSQL<br/>(Reused)")]
    Cloud["Cloudinary<br/>(Reused)"]

    User --> Vercel --> SPA
    SPA -->|"HTTPS / JSON + JWT"| Render --> Routes
    Routes --> Services --> ORM --> DB
    Services --> Cloud
```

The frontend handles presentation and client-side checks. The backend owns authentication, authorization, validation, grading and every database or storage operation.

---

# Architectural Components

| Component      | Technology                                         | Responsibility                                                       |
| -------------- | -------------------------------------------------- | -------------------------------------------------------------------- |
| Frontend       | React 19, Vite, Tailwind CSS v4, Zustand, React Router, Axios | Screens, navigation, template builder, scanner UI, exports  |
| Backend        | Python, FastAPI, Pydantic, SQLAlchemy, Alembic     | REST API, authentication, business rules, OMR grading                |
| Image analysis | OpenCV (headless), NumPy                           | Sheet alignment and bubble detection                                 |
| Database       | PostgreSQL (Neon)                                  | Persistent data                                                      |
| Image storage  | Cloudinary                                         | Stores graded sheet images                                           |
| Hosting        | Vercel (frontend), Render (backend)                | Serving the application                                              |

---

# Architecture Layers

## Frontend (`frontend/src`)

Organized by feature.

| Folder             | Contents                                                                                     |
| ------------------ | -------------------------------------------------------------------------------------------- |
| `api/`             | Axios client (attaches the token, refreshes it on 401, shows error toasts) and one service file per API module |
| `pages/`           | Dashboard, Login, Settings (password, delete account), Help, Admin                           |
| `features/`        | `classroom`, `template-builder`, `scanner`, `gradebook`, `assessment`                         |
| `components/`      | Shared UI (`common/`), app shell (`layout/`: Sidebar, Header, Workspace), auth forms          |
| `store/`           | Zustand stores for auth (user, access token) and app state (classes, template draft)          |
| `utils/`, `lib/`   | PDF and CSV export, class colors, class-name helpers, media queries                           |

**Routing.** Signed-out users see the login screen. Signed-in routes: `/` dashboard, `/classrooms/new`, `/classrooms/:id/*` (overview, roster, semester gradebook, templates, builder, and `templates/:templateId/*` with overview, scanner, gradebook, item analysis), `/settings`, `/help`, and `/admin` (admins only).

**Client-side validation.** Forms check required fields and matching passwords, the answer key screen requires every item, CSV import skips rows without a name, and the scanner accepts only image files. The server repeats every check.

**Layout.** Responsive: an off-canvas navigation drawer and card lists replace the sidebar and wide tables on phones, so papers can be photographed and uploaded from a phone. The template builder asks for a larger screen.

## Backend (`backend/app`)

| Layer       | Folder        | Responsibility                                                                              |
| ----------- | ------------- | ------------------------------------------------------------------------------------------- |
| Routes      | `routes/`, `auth/router.py` | HTTP endpoints, request validation (Pydantic), ownership checks, HTTP status codes |
| Security    | `security/`   | JWT creation and checks, Argon2 hashing, `get_current_user`, `require_admin`, rate limiter  |
| Services    | `services/`, `auth/service.py` | Business logic with no HTTP code: OMR, grading, matching, gradebooks, analytics, storage quotas, Cloudinary |
| Data        | `models/`, `database.py` | SQLAlchemy models and sessions; Pydantic schemas and shared input limits         |
| Config      | `config.py`, `main.py`, `cli.py` | Environment settings, app setup (CORS, security headers, routers), admin CLI |

**Database access.** Each request gets a SQLAlchemy session through the `get_db` dependency; it is closed when the request ends. All queries go through the ORM (parameterized SQL), and every query for class data is filtered by the signed-in user's ID.

---

# Reused Components

| Component                 | Reuse type                       | Interface (in → out)                                     | License / attribution          | Why reuse                                                    | Custom work                                              |
| ------------------------- | -------------------------------- | -------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------ | -------------------------------------------------------- |
| FastAPI + Starlette       | Architectural (framework)        | Python handlers ↔ HTTP/JSON                              | MIT                            | Validation, routing and OpenAPI docs out of the box          | All routes, dependencies, error contract                 |
| Pydantic                  | Black-box library                | dict/JSON → typed objects or 422                         | MIT                            | Declarative validation                                       | Schemas and shared limits                                |
| SQLAlchemy + Alembic      | Black-box library                | Python models ↔ SQL; migration scripts → schema          | MIT                            | Safe parameterized queries, portable across Postgres/SQLite  | Schema, relationships, migrations                        |
| OpenCV + NumPy            | Black-box library                | image bytes → arrays, contours, perspective transforms   | Apache 2.0 / BSD               | Proven image processing                                      | The whole OMR pipeline built on top                       |
| PyJWT                     | Black-box library                | claims ↔ signed token                                    | MIT                            | Standard JWT implementation                                  | Token types, versioning, revocation                      |
| pwdlib (Argon2)           | Black-box library                | password ↔ hash                                          | MIT                            | Recommended password hashing                                 | None                                                     |
| SlowAPI                   | Component                        | request → allowed / 429                                  | MIT                            | Rate limiting for FastAPI                                    | Proxy-aware client IP key                                |
| Cloudinary SDK + service  | Black-box service                | file → `{secure_url, public_id}`; public_id → deleted    | MIT SDK; commercial service    | Image hosting and CDN without running storage                | Upload/delete wrapper, cleanup on failure, quotas        |
| Neon PostgreSQL           | Black-box service                | SQL over TLS                                             | Commercial service             | Managed Postgres with point-in-time restore                  | None                                                     |
| React, React Router, Zustand, Axios | Architectural / component | components, routes, stores, HTTP client                  | MIT                            | Standard SPA stack                                           | All screens and state                                    |
| Tailwind CSS              | Component                        | utility classes → CSS                                    | MIT                            | Consistent styling                                           | Theme tokens and components                              |
| dnd-kit                   | Component                        | pointer events → drag state                              | MIT                            | Drag and drop for the template builder                       | Builder canvas logic                                     |
| jsPDF, html2canvas-pro, qrcode | Black-box library           | DOM / data → PDF, image, QR                              | MIT                            | Printing sheets and exporting PDFs                           | Sheet rendering and export layout                        |
| PapaParse                 | Black-box library                | CSV text → rows                                          | MIT                            | Robust CSV parsing                                           | Header mapping and ID clean-up                           |
| Vercel, Render            | Black-box service                | Git branch → deployed app                                | Commercial service             | Managed hosting with automatic deploys                       | Configuration only                                       |

# Custom-Built Components

| Component                         | Location                                               | Purpose                                                                  | Reason not reused                                                     |
| --------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| OMR vision engine                 | `services/vision.py`                                   | Finds the four corner markers, flattens the photo, reads bubble darkness | Must match Markwise's own sheet design and marker layout              |
| Coordinate generator              | `services/coordinate_generator.py`                     | Converts a template layout into bubble positions                         | Mirrors Markwise's own template builder rendering                     |
| Template builder                  | `features/template-builder/`                           | Drag-and-drop answer sheet designer, printable output                    | No existing tool produces sheets that match the OMR coordinates       |
| Grading and student matching      | `services/grading_service.py`, `student_matching_service.py` | Scores answers; matches bubbled IDs to the roster                  | Domain rules (review flags, ID normalization)                         |
| Gradebooks and analytics          | `services/*gradebook*`, `overview_service.py`, `item_analysis_service.py` | Per-assessment and semester gradebooks, item analysis | Domain-specific                                                     |
| Auth, sessions and admin          | `auth/`, `security/`, `routes/admin.py`                | Registration rules, token versioning, roles, account deletion            | Built on reused libraries; rules are project-specific                 |
| Scan pipeline and error contract  | `routes/scans.py`                                      | Orchestrates validation, quota, OMR, upload, grading and rollback        | Project workflow                                                     |

---

# External Systems and Integrations

| System     | Integration point                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------------------- |
| Neon       | The backend connects with `DATABASE_URL` through SQLAlchemy; Alembic applies schema changes.          |
| Cloudinary | `services/cloudinary_service.py` uploads each graded sheet and deletes images on request, on class or account deletion, and after a failed scan. |
| Vercel     | Builds `frontend/` and serves the static files; the app reads the API address from `VITE_API_URL`.  |
| Render     | Runs the FastAPI app with Uvicorn; configuration comes from environment variables.                   |

There is no email, payment or third-party identity provider.

---

# Request and Response Flow

A typical authenticated request (for example, opening a gradebook):

1. The browser calls `GET /api/scans/template/{id}/gradebook` with `Authorization: Bearer <access token>`.
2. FastAPI runs `get_current_user`: verifies the signature and expiry, checks the token type and version, loads the user and confirms the account is active (401 otherwise).
3. The route checks that the template belongs to the user (404 otherwise), loads the roster and that template's scans through SQLAlchemy.
4. `GradebookService` builds the summary and records; FastAPI serializes them to JSON.
5. If the access token had expired, the Axios client calls `/api/auth/refresh` with the cookie and retries once.

Grading a paper:

```mermaid
sequenceDiagram
    participant UI as Scanner (React)
    participant API as POST /api/scans/
    participant DB as PostgreSQL
    participant OMR as Vision engine (OpenCV)
    participant CDN as Cloudinary

    UI->>API: photo + template id (multipart, JWT)
    API->>DB: load owned template, stored answer key, quota usage
    API->>OMR: decode, find 4 corner markers, flatten
    OMR-->>API: aligned image (or 422 SHEET_NOT_ALIGNED)
    API->>CDN: upload aligned image
    CDN-->>API: secure_url, public_id
    API->>OMR: read ID grid and answer bubbles
    API->>DB: match student, grade, save result (one transaction)
    API-->>UI: score, item results, annotations
    Note over API,CDN: on any failure after upload: roll back and delete the image
```

---

# Architectural Decisions

- **Feature-based frontend.** Related screens, hooks and helpers live together.
- **Thin routes, testable services.** Grading, matching and analytics have no FastAPI or database code, so they are unit-tested directly.
- **Server is the source of truth.** Answer keys, item counts, quotas and ownership are always checked on the server.
- **Images outside the database.** Only Cloudinary references are stored; images can be deleted without losing grades.
- **Revocable stateless sessions.** JWTs keep requests stateless; a per-user `token_version` makes logout, password changes and deactivation take effect immediately.
- **Configuration by environment.** The same code runs locally and in production.

---

# Scalability and Future Work

Batch scanning currently runs one paper per request in sequence from the browser. Moving OMR to a background job queue, adding horizontal API instances behind the proxy (with a shared rate-limit store such as Redis), and moving images to another object store are possible without changing the layer boundaries.

---

# Related Documentation

- **API.md**, **DATABASE.md**, **SECURITY.md**, **TESTING.md**, **DEPLOYMENT.md**
