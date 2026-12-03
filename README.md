# Markwise

**Smarter Assessment, Simpler Grading.**

Markwise is a web application for grading multiple-choice exams. Professors design and print reusable bubble answer sheets, photograph the filled-in sheets with a phone, and Markwise grades them automatically using optical mark recognition (OMR). It keeps class rosters, gradebooks and item analysis in one place.

---

## Live Deployment

| Service           | URL                                                                         |
| ----------------- | --------------------------------------------------------------------------- |
| Frontend          | https://markwise.vercel.app (to be updated after rehosting)             |
| Backend API       | https://markwise-api.onrender.com (to be updated after rehosting)        |
| API docs (Swagger)| https://markwise-api.onrender.com/docs (to be updated after rehosting)   |

---

## Objectives

- Cut the time professors spend checking multiple-choice papers by hand.
- Keep rosters, answer keys and grades organized per class in one system.
- Give quick feedback on how a class did and which items were hardest.
- Protect students' grades and personal data.

---

## Features

| ID   | Feature                    | Highlights                                                                                       |
| ---- | -------------------------- | ------------------------------------------------------------------------------------------------ |
| F-01 | Authentication             | Registration with university or major email providers, JWT sign-in, persistent sessions, change password, sign-out that ends all sessions, rate limiting |
| F-02 | User management            | Administrator role: list accounts, activate/deactivate, grant/remove admin                      |
| F-03 | Classroom management       | Create, rename and delete classes; class dashboard                                               |
| F-04 | Student roster             | Add/edit/delete students, CSV import with duplicate detection                                    |
| F-05 | Templates and answer keys  | Drag-and-drop answer sheet builder, printable sheets, answer keys with regrading                 |
| F-06 | Scanning and OMR grading   | Batch photo upload from phone or computer, sheet alignment, bubble reading, automatic scoring    |
| F-07 | Gradebook and review       | Per-assessment gradebook, review queue for unidentified papers, score override, CSV/PDF export  |
| F-08 | Analytics                  | Assessment overview, item analysis, semester gradebook                                           |
| F-09 | Storage and privacy        | Storage quotas, delete paper images while keeping grades, delete account and all data            |

Works on phones as well as desktops (the template builder needs a larger screen).

---

## Technology Stack

| Layer          | Technologies                                                          |
| -------------- | --------------------------------------------------------------------- |
| Frontend       | React 19, Vite, Tailwind CSS v4, Zustand, React Router, Axios         |
| Backend        | Python 3.13, FastAPI, Pydantic, SQLAlchemy, Alembic                   |
| OMR            | OpenCV, NumPy                                                         |
| Database       | PostgreSQL (Neon)                                                     |
| Image storage  | Cloudinary                                                            |
| Authentication | JWT access tokens, HttpOnly refresh cookies, Argon2 password hashing  |
| Testing        | pytest, FastAPI TestClient, ESLint                                    |
| Hosting        | Vercel (frontend), Render (backend)                                   |

---

## System Overview

```mermaid
flowchart TD
    User["Professor / Administrator"]
    Frontend["React frontend<br/>(Vercel)"]
    Backend["FastAPI backend + OMR<br/>(Render)"]
    DB[("Neon PostgreSQL")]
    Cloud["Cloudinary"]

    User --> Frontend
    Frontend -->|"HTTPS REST API"| Backend
    Backend --> DB
    Backend --> Cloud
```

The frontend talks only to the backend's REST API. The backend handles authentication, grading and every database and storage operation. Records live in PostgreSQL; graded sheet images live in Cloudinary.

---

## Quick Start

```bash
# Backend
cd backend
python -m venv .venv
.venv\Scripts\activate                      # Windows; source .venv/bin/activate elsewhere
pip install -r requirements.txt -r requirements-dev.txt
copy .env.example .env                      # then fill in SECRET_KEY and CLOUDINARY_URL
alembic upgrade head
uvicorn app.main:app --reload

# Frontend (second terminal)
cd frontend
npm install
echo VITE_API_URL=http://localhost:8000/api > .env
npm run dev
```

Open <http://localhost:5173>, register, then make yourself an administrator with `python -m app.cli make-admin you@school.edu.ph`. Full instructions: **docs/DEVELOPMENT_SETUP.md**.

Run the tests with `pytest -v` in `backend/` and `npm run lint` in `frontend/`.

---

## Repository Structure

```text
Markwise/
├── backend/        FastAPI app, OMR services, Alembic migrations, tests
├── frontend/       React app
├── docs/           Technical documentation
├── CHANGELOG.md    Release history
└── README.md
```

---

## Documentation

| Document                         | Description                                       |
| -------------------------------- | ------------------------------------------------- |
| **docs/README.md**               | Documentation index and feature IDs               |
| **docs/DEVELOPMENT_SETUP.md**    | Local installation and configuration              |
| **docs/ARCHITECTURE.md**         | Architecture, reused and custom-built components   |
| **docs/DATABASE.md**             | Data model, integrity, backup and recovery        |
| **docs/API.md**                  | REST API reference                                |
| **docs/SECURITY.md**             | Security controls and Data Privacy Act compliance |
| **docs/TESTING.md**              | Test strategy and test cases                      |
| **docs/DEPLOYMENT.md**           | Hosting, release and rollback                     |
| **docs/PRODUCTION_CHECKLIST.md** | Release verification checklist                    |

---

## License

Developed for educational and institutional use. Licensing, distribution and maintenance follow the policies of the project owner or deploying institution. Third-party libraries keep their own licenses (see docs/ARCHITECTURE.md).
