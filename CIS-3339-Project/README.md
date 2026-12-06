# Enterprise Data Management Platform

**CIS 3339 — Group 22 | December 2026**

## Overview

This full-stack application supports nonprofit organizations and their Community Health Workers (CHWs). It provides centralized client, event and service management, event attendance registration, and dashboard analytics for recent attendance and clients by ZIP code. Our project modernizes the existing application, improves security and maintainability, and makes setup and deployment reproducible.

Each application instance is configured for one organization through `ORG_ID`. Authenticated users receive organization-scoped access based on their JWT and assigned role.

## Architecture and technology stack

```text
Web browser
    ↕
Vue 3 frontend (Vite, Pinia, Vue Router, Tailwind CSS, Chart.js)
    ↕ Axios / HTTP / JSON
Node.js + Express REST API (JWT authentication and authorization)
    ↕ Mongoose ODM
MongoDB
```

The frontend sends requests through Axios. Express applies authentication, role and organization checks before accessing MongoDB through Mongoose. Responses update the frontend's reactive state.

## Prerequisites

- Node.js and npm. Node.js 22 LTS is the recommended setup target; the repository does not pin a Node version, so confirm compatibility with your installed version before grading.
- A running MongoDB instance (local or a dedicated course-project remote database).
- Git, a modern web browser, and optionally Postman or curl for API testing.
- Available local ports 3000 (backend) and 5173 (frontend).

## Repository structure

The application files are inside `CIS-3339-Project/` in the repository. Run the commands below from that directory unless otherwise indicated.

```text
CIS-3339-Project/
  README.md
  Project-README.md          Original assignment requirements
  backend/
    app.js                   Express setup and database connection
    auth/                    Authentication and role middleware
    models/                  Mongoose models
    routes/                  REST API endpoints
    utils/                   Shared organization filtering and utilities
    scripts/dbInit.js        Database initialization
    .env                     Course grading configuration
    .env.example             Configuration template
  frontend/
    src/api/api.js           Axios client and response interceptor
    src/composables/useApi.js Async request state
    src/components/          Reusable tables and charts
    src/router/              Routes and navigation guards
    src/store/               Pinia authentication state
    src/views/               Dashboard and management views
    .env                     Course grading configuration
    .env.example             Configuration template
```

## 1. Environment configuration

Both `.env` files are included in the grading snapshot. Use those files for the course demonstration. For a separate installation, copy each `.env.example` to `.env` and configure the values. Do not overwrite a working grading configuration unnecessarily.

### Backend (`backend/.env`)

| Variable | Purpose |
| --- | --- |
| `MONGO_URL` | MongoDB connection string; local grading uses `mongodb://127.0.0.1:27017/dataplatform`. |
| `PORT` | Backend listening port (3000). |
| `ORG_ID` | 24-character MongoDB ObjectId for the configured organization. |
| `JWT_SECRET` | Dedicated secret used to sign and verify JWTs. |
| `CORS_ORIGIN` | Allowed frontend origin (`http://localhost:5173` locally). |
| `SEED_VIEWER_USERNAME` | Demo viewer username (`user`). |
| `SEED_VIEWER_PASSWORD` | Demo viewer password (`user`). |
| `SEED_EDITOR_USERNAME` | Demo editor username (`admin`). |
| `SEED_EDITOR_PASSWORD` | Demo editor password (`admin`). |

Use `127.0.0.1` for the local MongoDB connection, particularly on Windows. Keep MongoDB running before initializing or starting the API.

### Frontend (`frontend/.env`)

```env
VITE_ROOT_API=http://localhost:3000
```

`VITE_ROOT_API` identifies the backend API base URL. Vite embeds this value at build time, so rebuild after changing it.

**Security note:** The committed environment files and demo passwords are for course grading only. Never commit personal or production secrets. Use a dedicated database and least-privilege credentials for remote MongoDB, and rotate or disable grading credentials after grading.

## 2. Install, initialize and start the backend

Open a terminal in the application directory:

```bash
cd backend
npm install
npm run db:init
npm start
```

The initialization script validates configuration and creates missing starter data, including the configured organization, two demo users, 15 sample clients, services and events each, three events with attendees, a second organization for isolation testing, and database indexes. Passwords are hashed using bcrypt.

Initialization is designed to be repeatable without duplicating seed records or deleting existing data. It resets the demo users' passwords and roles to their configured values on each run.

Open `http://localhost:3000/health`. With MongoDB connected, the expected response is:

```json
{"status":"ok","db":"connected"}
```

### Optional destructive reset

`npm run db:reset` deletes all organizations, users, clients, services and events in the configured database before reseeding. Use it only on a disposable course database when a complete reset is intended. It is not required for normal startup.

## 3. Start the frontend for development

Keep the backend running. Open a second terminal in the application directory:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Use the exact origin configured in `CORS_ORIGIN`.

## 4. Demo accounts and permissions

| Role | Username | Password |
| --- | --- | --- |
| Viewer | `user` | `user` |
| Editor | `admin` | `admin` |

| Functionality | Viewer | Editor |
| --- | --- | --- |
| View dashboard and search records | Yes | Yes |
| View client, event and service details | Yes | Yes |
| Create, update and delete records | No | Yes |
| Register and deregister event attendees | No | Yes |

Frontend route guards restrict editor-only forms. Backend middleware independently enforces authentication and authorization; frontend restrictions are not the security boundary.

## 5. Implemented project tasks

| Task | Implementation |
| --- | --- |
| F1 | Vue Composition API migration using `<script setup>`. |
| F2 | Reusable `useApi()` composable, loading/empty/error/retry interfaces and centralized Axios error handling. |
| F3 | Shared DataTable for client, event and service lists with client-side sorting and pagination. |
| F4 | JWT session restoration, Pinia authentication state, logout and editor-only route guards. |
| S1 | JWT authentication, editor authorization, shared `withOrg()` query filtering, configured CORS and generic login failures. |
| B1 | Event registration and deregistration, duplicate prevention and organization ownership checks. |
| B2 | Centralized API error middleware, standardized errors, update validation and public health endpoint. |
| D1 | Automated database initialization, demo users, sample records and explicit reset command. |
| D2 | Vite production build, local preview serving and configurable API URL. |

## 6. Production build and deployment

The documented hosting setup is local production-build serving using Vite preview. Keep the backend running and stop the frontend development server before proceeding.

From the application directory:

```bash
cd frontend
npm install
npm run build
npm run serve
```

The build produces `frontend/dist`. Open `http://localhost:5173` to access the production build. The serve script uses port 5173 with strict port selection to match the configured CORS origin.

### SPA fallback and external hosting

Vue Router uses HTML5 history mode. Vite preview provides an SPA fallback for nested routes such as `/clientdetails/:id`. For an external static host, publish `frontend/dist` and configure non-file frontend routes to fall back to `index.html`. Preserve the generated asset paths and use the site root unless the Vite base and router configuration are adapted for a subpath.

For external deployment, run the Express API on a Node.js host with access to the dedicated MongoDB database. Set `VITE_ROOT_API` to the deployed API URL before building and set `CORS_ORIGIN` to the exact deployed frontend origin. Use HTTPS for external hosting. Vite preview is for local verification, not a hardened public production server. No external hosting URL is established by this repository snapshot.

## 7. Integration testing

Run the following checks against the final production build and a disposable course database. Record actual results separately; this checklist describes expected behavior, not a claim that every test has passed.

| Test | Expected result |
| --- | --- |
| Health endpoint | Database reports connected. |
| Run `npm run db:init` twice | No duplicate seeded records. |
| Viewer and editor login | Correct role and dashboard data. |
| Invalid username or password | Same generic login failure message. |
| Viewer visits `/clientform`, `/eventform` or `/serviceform` | Redirect to Find Client. |
| Protected API request without valid JWT | HTTP 401. |
| Viewer attempts direct API mutation | HTTP 403. |
| Cross-organization record read/update/delete | No unauthorized access or modification. |
| Client, event and service CRUD as editor | Records persist and can be retrieved, updated and deleted. |
| Register and deregister event attendee | Attendance changes; duplicates prevented. |
| Sort and paginate each list with 15 seed rows | Correct sorting, page counts and results. |
| Search with no matches | Empty state displayed. |
| Backend unavailable, then restored | Error and retry interface; retry retrieves data. |
| Refresh, logout, expired/corrupted token | Valid session restored; invalid sessions cleared. |
| Invalid input or missing record | Appropriate standardized error response. |
| CORS from an unapproved browser origin | Browser cannot read the cross-origin response. |
| Production build and nested-route refresh | Build succeeds and application loads correctly. |
| Normal navigation | No unexpected Vue warnings or JavaScript errors. |

### Direct API checks (Postman or curl)

Base URL: `http://localhost:3000`. Log in using `POST /users/login` with a JSON body containing `username` and `password`. Copy the returned token into Postman's Bearer Token authorization field for protected requests. Do not expose tokens in screenshots or recordings.

- `GET /clients` without a token: expect 401.
- `POST /clients` with a viewer token and JSON body `{}`: expect 403 before record validation.
- `GET /clients/id/<other-org-client-id>` with a valid token for the configured organization: expect 404 for a valid ID belonging exclusively to the second organization. Repeat with event and service IDs and test mutations using an editor token on disposable records.
- `PUT /events/register?event=<event-id>&client=<client-id>` with an editor token and same-organization IDs: expect successful registration. Repeat to verify duplicate prevention; use `PUT /events/deregister` with the same query parameters to remove attendance.
- `GET /clients/id/<nonexistent-valid-object-id>` with a valid token: expect a standardized 404 JSON error.

The repository snapshot does not include an implemented automated test suite; the backend's `npm test` script is a placeholder. Use manual integration and API tests for the core project.

## 8. Troubleshooting and known limitations

- **Database disconnected:** Start MongoDB and check `MONGO_URL`, then restart the backend.
- **Login fails:** Verify `ORG_ID`, seed credentials and database initialization. Check that the frontend uses the correct API URL.
- **CORS or network error:** Confirm both servers are running and the frontend origin exactly matches `CORS_ORIGIN`. Rebuild after changing `VITE_ROOT_API`.
- **Port 5173 occupied:** Stop the development server before running the production preview.
- **Build fails on Linux:** Check case-sensitive import paths, including `eventDetails.vue`.
- Sorting and pagination operate on loaded rows rather than server-side pages.
- Each deployed instance is configured for one organization; organization switching is not provided through the login form.
- Local preview serving is documented; external hosting and final integration test results require separate verification.
- The health endpoint reports database connection state in the `db` field; an HTTP 200 alone does not prove database connectivity.

## Credits and further documentation

Developed and modernized by Group 22 for CIS 3339. The original project was developed over time by CIS 4339 students, including Jeremy Griffith and Edwin Charly (Spring 2023), and Elliot Farmer Garcia, Agatha Molski and Chris Blanco (Fall 2022).

- [Project requirements](Project-README.md)
- [Backend documentation](backend/README.md)
- [Frontend documentation](frontend/README.md)
- [Original Postman API documentation](https://documenter.getpostman.com/view/25012176/2s9Y5Zv1xz) — consult current source routes for updated behavior.