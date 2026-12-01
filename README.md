# UE Tutoring Finder (Milestone 3: Backend & Database Integration)

**Live Prototype URL:** https://qudraray.github.io/CS499-UE-Tutoring-Finder/

A React website for finding free peer tutoring at the University of Evansville. Students can search and filter tutoring sessions and view session details. Staff can add, edit, and delete sessions. Data is stored in a PostgreSQL database and served by a Node.js/Express REST API.

> **Note about the live site:** GitHub Pages only hosts the React frontend. The Express API and PostgreSQL database run locally, so the live site shows real data only when the API is running on the same computer (`http://localhost:3001`). Without it, the site shows a "Can't reach the server" message with a Retry button. Follow the setup steps below to run everything.

## Tech Stack

- **Frontend:** React 19, React Router (HashRouter), Vite
- **Backend:** Node.js, Express 5, `pg` (node-postgres), `cors`
- **Database:** PostgreSQL
- **Hosting:** GitHub Pages (frontend)

## Setup & Run Instructions

### Prerequisites
- [Node.js](https://nodejs.org/) (v20.6 or newer)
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
- **400 Bad Request:** invalid id, missing or invalid fields (for example, a drop-in session without a time, end time before start time, or a `tutorId` that doesn't exist)
- **404 Not Found:** the session, tutor, or route doesn't exist
- **500 Server Error:** unexpected problem, such as the database being unreachable

**Backend structure:**

    server/
    ├── db/
    │   ├── schema.sql      # table definitions
    │   └── seed.js         # npm run db:setup: creates tables + loads starting data
    └── src/
        ├── index.js        # Express app: middleware, routers, 404 + error handlers
        ├── db.js           # PostgreSQL connection pool
        └── routes/
            ├── sessions.js # /api/sessions CRUD routes + validation
            └── tutors.js   # /api/tutors routes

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

## Data Source

Starting data comes from the UE Fall 2026 Peer Tutoring Schedule PDF. It is stored in `src/data/sessions.js`, which `npm run db:setup` uses to seed the database.