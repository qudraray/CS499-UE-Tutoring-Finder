# UE Tutoring Finder

**Live Prototype URL:** https://qudraray.github.io/CS499-UE-Tutoring-Finder/

A React website for finding free peer tutoring at the University of Evansville. Students can search and filter tutoring sessions and view session details. Staff can add, edit, and delete sessions. Data is stored in a PostgreSQL database and served by a Node.js/Express REST API.

> **Note about the live site:** GitHub Pages only hosts the React frontend. The Express API and PostgreSQL database run locally, so the live site shows real data only when the API is running on the same computer (`http://localhost:3001`). Without it, the site shows a "Can't reach the server" message with a Retry button. Follow the setup steps below to run everything.

## Tech Stack

- **Frontend:** React 19, React Router (HashRouter), Vite
- **Backend:** Node.js, Express 5, `pg` (node-postgres), `cors`
- **Database:** PostgreSQL
- **Testing:** Vitest (test runner), Supertest (API requests without starting a server)
- **Hosting:** GitHub Pages (frontend)

## Setup & Run Instructions

### Prerequisites
- [Node.js](https://nodejs.org/) (v20.12 or newer)
- [PostgreSQL](https://www.postgresql.org/download/) (with pgAdmin, or `psql`)

### 1. Clone and install

    git clone https://github.com/qudraray/CS499-UE-Tutoring-Finder.git
    cd CS499-UE-Tutoring-Finder
    npm install
    cd server
    npm install

### 2. Create the database
In pgAdmin, right-click **Databases** → **Create** → **Database**, and name it `ue_tutoring`.
(Or with psql: `CREATE DATABASE ue_tutoring;`)

### 3. Configure the API
In the `server` folder, copy `.env.example` to `.env` and set `PGPASSWORD` to your PostgreSQL password:

    PGHOST=localhost
    PGPORT=5432
    PGUSER=postgres
    PGPASSWORD=your_password
    PGDATABASE=ue_tutoring
    PORT=3001
    PGDATABASE_TEST=ue_tutoring_test
    CORS_ORIGIN=http://localhost:5173,https://qudraray.github.io

`.env` is listed in `.gitignore` and is never committed. `PGDATABASE_TEST` and `CORS_ORIGIN` are optional (the values above are the defaults).

### 4. Create the tables and load the data
From the `server` folder:

    npm run db:setup

This runs `server/db/schema.sql` (creates the tables) and inserts 17 tutors and 39 sessions from the Fall 2026 tutoring schedule. Running it again resets the database to this starting data.

### 5. Start the API (terminal 1, in `server/`)

    npm run dev

The API runs at http://localhost:3001. Check http://localhost:3001/api/health; it should return `{"status":"ok","database":"connected"}`.

### 6. Start the React app (terminal 2, in the project root)

    npm run dev

Open the link shown in the terminal (http://localhost:5173/CS499-UE-Tutoring-Finder/).

### Other commands
| Command (folder) | Does |
|---|---|
| `npm run build` (root) | Builds the React app into `dist/` |
| `npm run deploy` (root) | Builds and publishes the React app to GitHub Pages |
| `npm run lint` (root) | Checks frontend and backend code with ESLint |
| `npm start` (server) | Runs the API without auto-restart |
| `npm test` (server) | Runs the automated API tests (see [Testing](#testing)) |

## API Overview

Base URL: `http://localhost:3001/api`. All requests and responses use JSON.

| Method | Endpoint | Description | Success |
|---|---|---|---|
| GET | `/health` | Checks the API and database connection | 200 |
| GET | `/sessions` | List all tutoring sessions | 200 |
| GET | `/sessions/:id` | Get one session | 200 |
| POST | `/sessions` | Create a session | 201 + created session |
| PUT | `/sessions/:id` | Update (replace) a session | 200 + updated session |
| DELETE | `/sessions/:id` | Delete a session | 204 (no body) |
| GET | `/tutors` | List all tutors (sorted by last name) | 200 |
| GET | `/tutors/:id` | Get one tutor | 200 |

**Session JSON example:**

    {
      "id": 7,
      "subject": "Chemistry",
      "courses": ["CHEM 118"],
      "type": "drop-in",
      "day": "Monday",
      "start": "14:00",
      "end": "16:00",
      "location": "KC 102",
      "tutorId": "cw416",
      "notes": ""
    }

`type` is `drop-in`, `request` (needs 72 hours' notice), or `tbd`. Only drop-in sessions have a day, times, location, and tutor; the others have `null` for those fields.

**Errors** always return JSON in the form `{ "error": "message" }`:
- **400 Bad Request:** invalid id, malformed JSON, missing or invalid fields (for example, a drop-in session without a time, an unknown day, a time not in `HH:MM` format, end time before start time, text longer than the column allows, or a `tutorId` that doesn't exist)
- **404 Not Found:** the session, tutor, or route doesn't exist
- **413 Payload Too Large:** request body over 10 KB
- **500 Server Error:** unexpected problem, such as the database being unreachable. The client only gets a generic message; details are logged on the server.

**Backend structure:**

    server/
    ├── db/
    │   ├── schema.sql      # table definitions
    │   └── seed.js         # npm run db:setup: creates tables + loads starting data
    ├── src/
    │   ├── app.js          # Express app: CORS, middleware, routers, 404 + error handlers
    │   ├── index.js        # starts the server (app.listen)
    │   ├── db.js           # PostgreSQL connection pool
    │   └── routes/
    │       ├── sessions.js # /api/sessions CRUD routes + validation
    │       └── tutors.js   # /api/tutors routes
    ├── tests/
    │   ├── globalSetup.js  # creates the test database and its tables
    │   ├── helpers.js      # reset tables, insert test rows
    │   ├── sessions.test.js
    │   └── tutors.test.js
    └── vitest.config.js    # points tests at the separate test database

## Database Overview

PostgreSQL database `ue_tutoring` with two related tables (see `server/db/schema.sql`).

### `tutors`
| Column | Type | Notes |
|---|---|---|
| `id` | VARCHAR(20) | Primary key, UE username (e.g. `cw416`) |
| `first_name` | VARCHAR(50) | Required |
| `last_name` | VARCHAR(50) | Required |
| `email` | VARCHAR(100) | Required, unique |

### `sessions`
| Column | Type | Notes |
|---|---|---|
| `id` | SERIAL | Primary key, auto-generated |
| `subject` | VARCHAR(50) | Required (e.g. Chemistry) |
| `courses` | TEXT[] | Required, at least one course (e.g. `{CHEM 118, CHEM 341}`) |
| `type` | VARCHAR(10) | `drop-in`, `request`, or `tbd` |
| `day` | VARCHAR(10) | Day of the week (drop-in only) |
| `start_time`, `end_time` | TIME | Session times (drop-in only) |
| `location` | VARCHAR(50) | Room, e.g. `KC 102` (drop-in only) |
| `tutor_id` | VARCHAR(20) | Foreign key → `tutors.id`; `NULL` if no specific tutor. Set to `NULL` if the tutor is deleted. |
| `notes` | TEXT | Optional, defaults to empty |

**Relationship:** each session can have one tutor, and a tutor can lead many sessions (one-to-many through `sessions.tutor_id`).

**Rules enforced by the database:** `type` must be one of the three values, a session must list at least one course, `tutor_id` must match a real tutor, and drop-in sessions must have a day, start and end times, and a location, with the end time after the start time.

### How the API and database support the features
| Feature (page) | API calls | Database |
|---|---|---|
| Find Tutoring: today's sessions, search, filters | `GET /sessions` | `SELECT` from `sessions` |
| Session details: tutor name and email | `GET /sessions`, `GET /tutors` | `sessions.tutor_id` → `tutors` |
| Manage: add a session | `POST /sessions` | `INSERT INTO sessions` |
| Manage: edit a session | `PUT /sessions/:id` | `UPDATE sessions` |
| Manage: delete a session | `DELETE /sessions/:id` | `DELETE FROM sessions` |
| Session form: tutor dropdown | `GET /tutors` | `SELECT` from `tutors` |

## Frontend Overview

### Pages (React Router)
| URL | Page |
|---|---|
| `#/` | Find Tutoring: today's sessions, search, and filters |
| `#/sessions/:id` | Session details |
| `#/manage` | Manage sessions: add, edit, delete |
| anything else | Not found page |

HashRouter (`#/...` URLs) is used so links and page refreshes work on GitHub Pages.

### Components
- **App:** loads sessions and tutors from the API, handles loading/error states, defines routes, and saves changes through the API.
- **Navbar:** links to switch pages, highlighting the current one.
- **FindTutoring:** home page with today's sessions, search, filters, and results.
- **SearchFilters:** search box and Day, Subject, and Location filters.
- **SessionCard:** one session shown as a card, linking to its details page.
- **SessionDetails:** full information about one session.
- **ManageSessions:** table for adding, editing, and deleting sessions, with success and error messages.
- **SessionForm:** form for adding and editing a session, with validation and a "Saving..." state.
- **NotFound:** shown for unknown pages or session ids.

`src/api.js` contains all `fetch` calls to the API. The API address can be changed with the `VITE_API_URL` environment variable.

### User feedback
- **Loading:** "Loading tutoring sessions..." while data loads.
- **Errors:** a red message with a **Retry** button if the API can't be reached. Save errors appear inside the form, which stays open.
- **Success:** a green message after adding, editing, or deleting a session. Buttons show "Saving..." or "Deleting..." while a request runs.

## Testing

### Automated tests
The API has 16 automated tests written with **Vitest** and **Supertest**. They run against a **separate test database** (`ue_tutoring_test`), never the real `ue_tutoring` data. The test database is created automatically the first time, and the tests refuse to run on any database whose name doesn't end in `_test`. Before each test, the tables are emptied and only the rows that test needs are inserted, so tests don't depend on each other.

Run them from the `server` folder (PostgreSQL must be running and `server/.env` must exist):

    npm test

| Route | Question | Test |
|---|---|---|
| GET `/sessions` | Works | A session inserted into the table is returned by the API |
| GET `/sessions/:id` | Not found | Returns 404 for an unknown id |
| GET `/sessions/:id` | Bad input | Returns 400 when the id is not a number |
| POST `/sessions` | Works | Returns 201, and the row is saved with trimmed text |
| POST `/sessions` | Bad input | Returns 400 and saves nothing when `courses` is empty |
| POST `/sessions` | Bad input | Returns 400 and saves nothing when end time is before start time |
| POST `/sessions` | Bad input | Returns 400 and saves nothing when `tutorId` doesn't exist |
| POST `/sessions` | Safe | `x'); DELETE FROM sessions; --` is saved as plain text and nothing is deleted |
| POST `/sessions` | Safe | Malformed JSON gets a generic 400, with no internal error details |
| PUT `/sessions/:id` | Works | Returns 200, and the row is updated in the table |
| PUT `/sessions/:id` | Not found | Returns 404 for an unknown id |
| DELETE `/sessions/:id` | Works | Returns 204, and the row is gone |
| DELETE `/sessions/:id` | Not found | Returns 404 for an unknown id |
| any | Safe | CORS allows the React app's origin but not other websites |
| GET `/tutors` | Works | Returns all tutors sorted by last name |
| GET `/tutors/:id` | Not found | Returns 404 for an unknown tutor |

To make sure the tests can fail, the code was broken on purpose (removing the trim, and removing the end-after-start check); the matching tests failed, then passed again once the code was restored.

### Manual test plan
These check what the automated API tests can't: what the user actually sees and does in the browser. Run with both the API and the React app started.

| # | Workflow | Steps | Expected result | Result |
|---|---|---|---|---|
| 1 | Load sessions | Open the app | "Loading tutoring sessions..." briefly, then today's sessions from the database | |
| 2 | Server down | Stop the API, reload the app | Red "Can't reach the server" message with a Retry button; Retry works after restarting the API | |
| 3 | Search and filter | On Find Tutoring, type `CHEM`, then pick a Day and Location | Only matching sessions are shown; a message appears when nothing matches | |
| 4 | View details | Click a session card | Details page shows courses, time, room, and tutor name and email | |
| 5 | Unknown page | Go to `#/sessions/9999` and `#/nope` | "Not found" page with a link back | |
| 6 | Add session | Manage → + Add session, fill in a valid drop-in session, Save | Green success message, new row in the table, still there after refreshing | |
| 7 | Form validation | Add session with no courses, or end time before start time | Red error in the form, nothing is saved, form stays open | |
| 8 | Edit session | Manage → Edit a row, change the room, Save | Green message, row shows the new room after refreshing | |
| 9 | Delete session | Manage → Del, confirm | Button shows "Deleting...", green message, row is gone after refreshing | |
| 10 | XSS | Add a session with location `<img src=x onerror=alert(1)>`, then open Find Tutoring and its details page | The text is shown as plain text; no alert pops up | |
| 11 | Keyboard | Use only Tab / Shift+Tab / Enter to navigate and submit the form | Every link, button, and field can be reached and shows an orange focus outline | |

## Security

| Practice | How it's done in this project |
|---|---|
| SQL injection | Every query uses parameterized placeholders (`$1`, `$2`, ...) with a values array; user input is never concatenated into SQL. Tested in `sessions.test.js`. |
| XSS | React escapes all values rendered in JSX. The app never uses `dangerouslySetInnerHTML`. |
| Server-side validation | `server/src/routes/sessions.js` checks types, required fields, allowed values (type, day), `HH:MM` time format, end-after-start, and length limits matching the database columns, and returns 400 with a helpful message. The database also enforces CHECK and foreign-key constraints. The React form validates too, but only for user experience. |
| Secrets | The database password lives only in `server/.env`, which is in `.gitignore` and has never been committed. `server/.env.example` lists the variable names without real values. |
| CORS | Only the React app's origins (`http://localhost:5173` and `https://qudraray.github.io`) may call the API from a browser; set `CORS_ORIGIN` to change this. |
| Error messages | Unexpected errors return a generic 500 message; stack traces and raw database errors are only logged on the server. Request bodies are limited to 10 KB. |
| Passwords | The app has no user accounts, so there are no passwords to hash. |
| Dependencies | `npm audit` reports 0 vulnerabilities in both the frontend and `server/` (after running `npm audit fix`, which updated `cross-spawn` and `minimatch` in the frontend dev tools). Nothing was left unfixed. |
| HTTPS | GitHub Pages serves the frontend over HTTPS. The API currently runs only on `localhost`; a real deployment would put it behind HTTPS. |

## Known Issues and Future Improvements
- The Express API and database only run locally, so the GitHub Pages site only shows data on a computer where the API is running.
- There are no user accounts: anyone who can open the Manage page can add, edit, or delete sessions. A staff login (with bcrypt-hashed passwords) would be the next step.
- Session notes can be stored by the API but can't be edited in the form yet.
- Tutors can only be added through the seed data, not through the app.

## AI Use Statement
*(Update this section in your own words before submitting.)*
- **Claude (Claude Code)** was used near the end of the project to review the app against the Web Security & Testing lecture: it helped add stricter server-side validation, restrict CORS, hide internal error details, set up Vitest/Supertest tests with a separate test database, run `npm audit`, and update this README.

## Data Source

Starting data comes from the UE Fall 2026 Peer Tutoring Schedule PDF. It is stored in `src/data/sessions.js`, which `npm run db:setup` uses to seed the database.