# Documentation

Technical documentation for Markwise. Each document covers one topic. Start with the repository's main **README.md** for an overview.

| Document                    | Covers                                                                              | Mainly for                    |
| --------------------------- | ----------------------------------------------------------------------------------- | ----------------------------- |
| **DEVELOPMENT_SETUP.md**    | Installing and running Markwise locally, environment variables, first admin          | Developers                    |
| **ARCHITECTURE.md**         | Layers, components, reused vs custom-built parts, request flow                       | Developers                    |
| **DATABASE.md**             | Storage, data model, integrity rules, backup and recovery, migrations                | Backend developers            |
| **API.md**                  | Every endpoint, authentication, roles, error codes, rate limits                      | Frontend and backend developers |
| **SECURITY.md**             | Authentication, access control, input handling, secrets, Data Privacy Act            | Developers, administrators    |
| **TESTING.md**              | Test strategy, environment, test cases TC-001 to TC-041, acceptance criteria         | Developers, reviewers         |
| **DEPLOYMENT.md**           | Hosting, production configuration, release and rollback                              | Administrators, maintainers   |
| **PRODUCTION_CHECKLIST.md** | Checks to run for every release                                                      | Maintainers                   |

The project history is in **CHANGELOG.md** at the repository root.

---

## Reading Order

**New developer:** README.md → DEVELOPMENT_SETUP.md → ARCHITECTURE.md → DATABASE.md → API.md → TESTING.md

**System administrator:** README.md → DEPLOYMENT.md → SECURITY.md → PRODUCTION_CHECKLIST.md

---

## Feature IDs

The same IDs are used in the API reference, the tests and the traceability between them.

| ID   | Feature                         |
| ---- | ------------------------------- |
| F-01 | Authentication and sessions     |
| F-02 | User management (administrator) |
| F-03 | Classroom management            |
| F-04 | Student roster                  |
| F-05 | Templates and answer keys       |
| F-06 | Scanning and OMR grading        |
| F-07 | Assessment gradebook and review |
| F-08 | Analytics                       |
| F-09 | Storage and data privacy        |

---

## Keeping These Documents Current

Update the relevant document in the same commit as any change to endpoints, the schema, environment variables, deployment steps or tests.
