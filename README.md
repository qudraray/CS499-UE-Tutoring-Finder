# UE Tutoring Finder

**Live URL:** https://qudraray.github.io/CS499-UE-Tutoring-Finder/

A website for finding free peer tutoring at the University of Evansville. Students can search for tutoring sessions, filter them, and see the details of each session. Staff can add, edit, and delete sessions. The data is saved in a PostgreSQL database, and a Node.js/Express API sends it to the React app.

> **Note about the live site:** GitHub Pages only hosts the React part of the app. The API and the database run on my own computer. So, the live site only shows data when the API is running on the same computer (`http://localhost:3001`). If the API is not running, the site shows a "Can't reach the server" message with a Retry button. Follow the setup steps below to run everything.

## Screenshots

**Find Tutoring:** today's sessions, search, and filters
![Find Tutoring page](docs/screenshots/find-tutoring.png)

**Session details**
![Session details page](docs/screenshots/session-details.png)

**Manage sessions:** add, edit, and delete
![Manage sessions page](docs/screenshots/manage-sessions.png)

## Tech Stack

- **Frontend:** React 19, React Router (HashRouter), Vite
- **Backend:** Node.js, Express 5, `pg` (node-postgres), `cors`
- **Database:** PostgreSQL
- **Testing:** Vitest (runs the tests), Supertest (sends requests to the API in tests)
- **Hosting:** GitHub Pages (frontend only)

## Features

1. **Search sessions:** search by course or subject, for example "CHEM 118" or "Biology".
2. **Filter sessions:** filter by day, subject, and location. You can also hide sessions marked TBD.
3. **Today's sessions:** the home page shows the sessions happening today.
4. **Session details:** shows the courses, day and time, room, type, and the tutor's name and email. By-request sessions show the 72-hour notice and a link to UE's request form.
5. **Manage sessions:** staff can add, edit, and delete sessions. Every change is saved in the database.

## Setup & Run Instructions

### What you need
- [Node.js](https://nodejs.org/) (version 20.12 or newer)
- [PostgreSQL](https://www.postgresql.org/download/) (with pgAdmin or `psql`)

### 1. Download the project and install packages

    git clone https://github.com/qudraray/CS499-UE-Tutoring-Finder.git
    cd CS499-UE-Tutoring-Finder
    npm install
    cd server
    npm install

### 2. Create the database
In pgAdmin, right-click **Databases** → **Create** → **Database**, and name it `ue_tutoring`.
(Or in psql: `CREATE DATABASE ue_tutoring;`)

### 3. Set up the .env file
In the `server` folder, make a copy of `.env.example` and name it `.env`. Then change `PGPASSWORD` to your own PostgreSQL password:

    PGHOST=localhost
    PGPORT=5432
    PGUSER=postgres
    PGPASSWORD=your_password
    PGDATABASE=ue_tutoring
    PORT=3001
    PGDATABASE_TEST=ue_tutoring_test
    CORS_ORIGIN=http://localhost:5173,https://qudraray.github.io

`.env` is in `.gitignore`, so it never goes to GitHub. The last two lines are optional. If you leave them out, the app uses the same values shown above.

### 4. Create the tables and add the data
In the `server` folder, run:

    npm run db:setup

This creates the tables from `server/db/schema.sql`. Then it adds 17 tutors and 39 sessions from the Fall 2026 tutoring schedule. If you run it again, the database goes back to this starting data.

### 5. Start the API (terminal 1, in the `server` folder)

    npm run dev

The API runs at http://localhost:3001. To check it, open http://localhost:3001/api/health. It should show `{"status":"ok","database":"connected"}`.

### 6. Start the React app (terminal 2, in the main project folder)

    npm run dev

Open the link shown in the terminal (http://localhost:5173/CS499-UE-Tutoring-Finder/).

### Other commands
| Command (folder) | What it does |
|---|---|
| `npm run build` (main folder) | Builds the React app into `dist/` |
| `npm run deploy` (main folder) | Builds the React app and puts it on GitHub Pages |
| `npm run lint` (main folder) | Checks the frontend and backend code with ESLint |
| `npm start` (server) | Runs the API without restarting when files change |
| `npm test` (server) | Runs the automated tests (see [Testing](#testing)) |

## API Overview

Base URL: `http://localhost:3001/api`. All requests and responses use JSON.

| Method | Endpoint | What it does | Success |
|---|---|---|---|
| GET | `/health` | Checks that the API and database are working | 200 |
| GET | `/sessions` | Gets all tutoring sessions | 200 |
| GET | `/sessions/:id` | Gets one session | 200 |
| POST | `/sessions` | Adds a new session | 201 + the new session |
| PUT | `/sessions/:id` | Changes a session | 200 + the changed session |
| DELETE | `/sessions/:id` | Deletes a session | 204 (no body) |
| GET | `/tutors` | Gets all tutors (sorted by last name) | 200 |
| GET | `/tutors/:id` | Gets one tutor | 200 |

**Example request:** `POST /api/sessions` with this body. The response is the same session with its new `id`.

    {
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

`type` can be `drop-in`, `request` (needs 72 hours' notice), or `tbd`. Only drop-in sessions have a day, times, location, and tutor. For the other types, these are `null`.

**Errors** always come back as JSON like this: `{ "error": "message" }`
- **400 Bad Request:** something in the request is wrong. For example, the id is not a number, the JSON is broken, a field is missing, the day is not a real day, the time is not in `HH:MM` format, the end time is before the start time, the text is too long, or the `tutorId` does not exist.
- **404 Not Found:** the session, tutor, or route does not exist.
- **413 Payload Too Large:** the request is bigger than 10 KB.
- **500 Server Error:** something went wrong on the server, for example the database is down. The user only sees a simple message. The full error is only printed on the server.

**Backend folders:**

    server/
    ├── db/
    │   ├── schema.sql      # creates the tables
    │   └── seed.js         # npm run db:setup: creates the tables and adds the starting data
    ├── src/
    │   ├── app.js          # the Express app: CORS, routes, and error handling
    │   ├── index.js        # starts the server
    │   ├── db.js           # connects to PostgreSQL
    │   └── routes/
    │       ├── sessions.js # /api/sessions routes and input checks
    │       └── tutors.js   # /api/tutors routes
    ├── tests/
    │   ├── globalSetup.js  # creates the test database and its tables
    │   ├── helpers.js      # empties the tables and adds test data
    │   ├── sessions.test.js
    │   └── tutors.test.js
    └── vitest.config.js    # tells the tests to use the test database

## Database Overview

The database is called `ue_tutoring` and has two tables (see `server/db/schema.sql`).

    tutors                      sessions
    +-------------+             +-------------+
    | id (PK)     |<----+       | id (PK)     |
    | first_name  |     |       | subject     |
    | last_name   |     |       | courses     |
    | email       |     |       | type        |
    +-------------+     |       | day         |
                        |       | start_time  |
                        |       | end_time    |
                        |       | location    |
                        +-------| tutor_id (FK)|
                                | notes       |
                                +-------------+

### `tutors`
| Column | Type | Notes |
|---|---|---|
| `id` | VARCHAR(20) | Primary key, the tutor's UE username (e.g. `cw416`) |
| `first_name` | VARCHAR(50) | Required |
| `last_name` | VARCHAR(50) | Required |
| `email` | VARCHAR(100) | Required, no two tutors can have the same email |

### `sessions`
| Column | Type | Notes |
|---|---|---|
| `id` | SERIAL | Primary key, numbered automatically |
| `subject` | VARCHAR(50) | Required (e.g. Chemistry) |
| `courses` | TEXT[] | A list of courses, needs at least one (e.g. `{CHEM 118, CHEM 341}`) |
| `type` | VARCHAR(10) | `drop-in`, `request`, or `tbd` |
| `day` | VARCHAR(10) | Day of the week (drop-in only) |
| `start_time`, `end_time` | TIME | Start and end time (drop-in only) |
| `location` | VARCHAR(50) | Room, e.g. `KC 102` (drop-in only) |
| `tutor_id` | VARCHAR(20) | Foreign key to `tutors.id`. `NULL` if there is no tutor. If the tutor is deleted, it becomes `NULL`. |
| `notes` | TEXT | Optional, empty by default |

**Relationship:** each session can have one tutor, and one tutor can have many sessions (one-to-many, through `sessions.tutor_id`).

**Rules the database checks:** `type` must be one of the three values. A session must have at least one course. `tutor_id` must be a real tutor. Drop-in sessions must have a day, a start time, an end time, and a location, and the end time must be after the start time.

### How the pages use the API and database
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

I used HashRouter (`#/...` links) because without it, refreshing a page on GitHub Pages shows an error.

### Components
- **App:** gets the sessions and tutors from the API, shows the loading and error messages, sets up the pages, and saves changes through the API.
- **Navbar:** links at the top to switch pages. The current page is highlighted.
- **FindTutoring:** home page with today's sessions, search, filters, and results.
- **SearchFilters:** search box and the Day, Subject, and Location filters.
- **SessionCard:** one session shown as a card, with a link to its details page.
- **SessionDetails:** all the information about one session.
- **ManageSessions:** table for adding, editing, and deleting sessions, with success and error messages.
- **SessionForm:** form for adding and editing a session. It checks the input and shows "Saving..." while saving.
- **NotFound:** shown when a page or session does not exist.

All the `fetch` calls to the API are in `src/api.js`. The API address can be changed with the `VITE_API_URL` environment variable.

### Messages for the user
- **Loading:** "Loading tutoring sessions..." while the data loads.
- **Errors:** a red message with a **Retry** button if the API can't be reached. If saving fails, the error shows inside the form, and the form stays open.
- **Success:** a green message after adding, editing, or deleting a session. Buttons show "Saving..." or "Deleting..." while they work.

## Testing

### Automated tests
There are 16 automated tests for the API. I used **Vitest** and **Supertest** to write them. The tests use a **separate test database** called `ue_tutoring_test`, so they never touch the real data. The test database is created automatically the first time. Also, the tests will not run on a database whose name does not end in `_test`, just to be safe. Before each test, the tables are emptied and only the data that test needs is added. So, the tests do not depend on each other.

To run them, go to the `server` folder and run this (PostgreSQL must be running, and `server/.env` must exist):

    npm test

| Route | Question | Test |
|---|---|---|
| GET `/sessions` | Does it work? | A session added to the table comes back from the API |
| GET `/sessions/:id` | Not found | Gives 404 for an id that does not exist |
| GET `/sessions/:id` | Bad input | Gives 400 when the id is not a number |
| POST `/sessions` | Does it work? | Gives 201, and the session is saved without extra spaces |
| POST `/sessions` | Bad input | Gives 400 and saves nothing when there are no courses |
| POST `/sessions` | Bad input | Gives 400 and saves nothing when the end time is before the start time |
| POST `/sessions` | Bad input | Gives 400 and saves nothing when the `tutorId` does not exist |
| POST `/sessions` | Is it safe? | `x'); DELETE FROM sessions; --` is saved as normal text, and nothing is deleted |
| POST `/sessions` | Is it safe? | Broken JSON gives a simple 400 message with no inside details |
| PUT `/sessions/:id` | Does it work? | Gives 200, and the session is changed in the table |
| PUT `/sessions/:id` | Not found | Gives 404 for an id that does not exist |
| DELETE `/sessions/:id` | Does it work? | Gives 204, and the session is gone |
| DELETE `/sessions/:id` | Not found | Gives 404 for an id that does not exist |
| any | Is it safe? | CORS lets my React app call the API, but not other websites |
| GET `/tutors` | Does it work? | Gives all tutors sorted by last name |
| GET `/tutors/:id` | Not found | Gives 404 for a tutor that does not exist |

To make sure the tests can actually fail, I broke the code on purpose. I removed the part that trims spaces and the end-time check. The matching tests failed. Then I put the code back, and they passed again.

### Manual test plan
These tests check things the automated tests can't, like what the user sees in the browser. Start both the API and the React app before doing them.

| # | Workflow | Steps | Expected result | Result (Dec 10, 2026) |
|---|---|---|---|---|
| 1 | Load sessions | Open the app | "Loading tutoring sessions..." shows for a moment, then today's sessions show up | Pass |
| 2 | Server down | Stop the API and reload the app | A red "Can't reach the server" message with a Retry button. Retry works after the API is started again | Pass |
| 3 | Search and filter | On Find Tutoring, type `CHEM`, then pick a Day and Location | Only matching sessions show. If nothing matches, a message says so | Pass |
| 4 | View details | Click a session card | The details page shows the courses, time, room, and the tutor's name and email | Pass |
| 5 | Unknown page | Go to `#/sessions/9999` and `#/nope` | A "Not found" page with a link back | Pass |
| 6 | Add session | Manage → + Add session, fill in a drop-in session, Save | A green message, the new row is in the table, and it is still there after a refresh | Pass |
| 7 | Form checks | Try to add a session with no courses, or with the end time before the start time | A red error in the form, nothing is saved, and the form stays open | Pass |
| 8 | Edit session | Manage → Edit a row, change the room, Save | A green message, and the new room is still there after a refresh | Pass |
| 9 | Delete session | Manage → Del, then confirm | The button shows "Deleting...", then a green message, and the row is gone after a refresh | Pass |
| 10 | XSS | Add a session with the location `<img src=x onerror=alert(1)>`, then look at it on Find Tutoring and its details page | It shows as normal text, and no alert pops up | Pass |
| 11 | Keyboard | Use only Tab, Shift+Tab, and Enter to move around and send the form | You can reach every link, button, and field, and each one shows an orange outline | Pass |

Notes from the test run:
- On my own computer the API answers very fast, so the "Loading..." (test 1) and "Deleting..." (test 9) messages only show for a split second. The data loading and the delete both worked.
- After testing, the sessions that were added for tests 6 and 10 were deleted again, so the database is back to its normal data.

## Security

| Practice | What I did |
|---|---|
| SQL injection | Every query uses placeholders (`$1`, `$2`, ...) and sends the values separately. User input is never put straight into the SQL. There is a test for this in `sessions.test.js`. |
| XSS | React shows all values as plain text. The app never uses `dangerouslySetInnerHTML`. |
| Server-side checks | `server/src/routes/sessions.js` checks every field: the type, if it is required, the allowed values (type and day), the time format (`HH:MM`), that the end time is after the start time, and the length. If something is wrong, it sends back 400 with a clear message. The database also has its own rules. The React form checks the input too, but that is only to help the user. |
| Secrets | The database password is only in `server/.env`. This file is in `.gitignore` and was never pushed to GitHub. `server/.env.example` shows the variable names without the real values. |
| CORS | Only my React app (`http://localhost:5173` and `https://qudraray.github.io`) can call the API from a browser. You can change this with `CORS_ORIGIN`. |
| Error messages | If something goes wrong on the server, the user only gets a simple message. The full error is only printed on the server. Also, requests bigger than 10 KB are rejected. |
| Passwords | The app has no user accounts, so there are no passwords to hash. |
| Packages | `npm audit` shows 0 problems in both the frontend and `server/`. I ran `npm audit fix`, which updated `cross-spawn` and `minimatch` in the frontend tools. Nothing was left unfixed. |
| HTTPS | GitHub Pages uses HTTPS for the frontend. The API only runs on my computer right now. If I put it online, it would need HTTPS too. |

## Known Issues and Future Improvements
- The API and the database only run on my computer. So, the GitHub Pages site only shows data on a computer where the API is running.
- There is no login. Anyone who opens the Manage page can add, edit, or delete sessions. The next step would be a staff login with passwords hashed with bcrypt.
- The API can save notes for a session, but the form can't edit them yet.
- Tutors can only be added through the starting data, not in the app.
- The Add session form is under the table. So, someone using only the keyboard has to press Tab more than 80 times to get past all the Edit and Del buttons before they reach the form. Moving the form above the table would fix this.

## AI Use Statement
- **What I used:** Claude (Claude Code).
- **What I used it for:** In Milestone 3, it helped me build the Express API, the PostgreSQL tables and seed script, React Router, and the connection between React and the API. In Milestone 4, it helped me add more server-side checks, limit CORS, hide error details, set up the Vitest and Supertest tests with a separate test database, fix the `npm audit` warnings, run the manual test plan, take the screenshots, and write this README and my reflection in simpler words.
- **What I learned:** I learned why the server has to check the input even when the form already does, why tests should use a separate database, and why a test is only useful if it can fail. I also learned that I have to read and understand the code AI gives me, because I need to be able to explain every part of my project myself.

## Data Source

The starting data comes from the UE Fall 2026 Peer Tutoring Schedule PDF. It is in `src/data/sessions.js`, and `npm run db:setup` uses it to fill the database.
