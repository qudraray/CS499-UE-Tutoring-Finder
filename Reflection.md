# Reflection: UE Tutoring Finder

## 1. Project overview and outcome
I built UE Tutoring Finder. It is a website that takes the UE Fall 2026 peer tutoring PDF and makes it easy to search. Students can see today's sessions, search by course or subject, and filter by day, subject, and location. They can also open a session to see the room, the time, and the tutor's email. Staff can add, edit, and delete sessions on the Manage page. Every change is saved in a PostgreSQL database through my Express API.

The final app is very close to my Milestone 1 proposal. All five core features work: search, filters, today's sessions, session details, and manage. Only two things changed. First, in my proposal I said Math tutoring would not be included, because it is on a different department page. But I ended up adding it (Monday to Thursday, 5 to 9 PM, in KC 304), because Math is one of the most common subjects, and leaving it out would make the app a lot less useful. Second, I did not build the optional features, like an in-app request form, favorites, or printing the schedule. Instead, by-request sessions show the 72-hour notice and a link to UE's own request form. I decided that a small app that works well is better than a bigger app with half-finished features.

## 2. Technical growth
In React, I learned how to "lift state up". `App` loads the sessions and tutors one time and passes them down to the other components. So, the Find Tutoring, details, and Manage pages always show the same data. I also learned React Router. I had to use `HashRouter`, because GitHub Pages shows an error when you refresh a page with a normal link.

In Express, I learned how to split the code into routes and how to use the right status codes: 201 when something is added, 204 when something is deleted, 400 for bad input, and 404 when something is not found. In PostgreSQL, I made two tables that are connected. The `sessions` table has a `tutor_id` column that points to the `tutors` table.

The hardest part for me was understanding how all three parts connect. When the user clicks a button in React, it sends a `fetch` request. Then Express gets the request and runs a SQL query. Then the answer has to go all the way back to the screen. It finally made sense when I followed one "Add session" request through every file: from `SessionForm`, to `api.js`, to `routes/sessions.js`, to the `INSERT`, and back. This is also why the app saves to the API first, and only then updates the screen.

## 3. A problem you solved
When I connected the Manage form to the database, some bad sessions were stopped by the database. For example, a `tutorId` that did not exist, or a drop-in session where the end time was before the start time. The problem was that these came back to the browser as a 500 "server error" with a long database message. It looked like the server had crashed, but really the user just made a mistake.

To figure it out, I looked at the error that the `pg` library gives. I saw that each type of error has a `code`. For example, `23503` means the tutor does not exist, `23514` means a database rule was broken, and `22007` means the time is wrong. I fixed it in the Express error handler. Now these codes send back a 400 with a clear message, like "tutorId does not match an existing tutor". Every other error still sends back a simple 500 message. Later, I also added checks on the server, so most bad input is stopped before it even reaches the database. I wrote tests for both of these.

## 4. A design decision
One decision was how to save the courses for each session. In the PDF, one session often covers many courses. For example, one Biology session covers BIOL 100, 107, 119, 120, 320, and 331. The usual way would be to make a separate `courses` table and another table to connect courses and sessions. Instead, I used a PostgreSQL `TEXT[]` column, which is just a list of courses, with a rule that it needs at least one course.

The good side is that a list is much easier to add, change, and send to React as JSON. It also matches the form, where you type the courses with commas between them. The bad side is that I can't add more information to each course, and the database can't make sure every course code is spelled the same way. For an app that just shows and searches a schedule, I decided that keeping it simple was worth it. But for tutors, I did use a real separate table with a foreign key, because each tutor has a name and an email that should only be saved one time.

## 5. Use of AI and other resources
I used the course lectures and guides (mostly the Task Manager guides), the React, Express, and node-postgres documentation, and the official UE tutoring PDF for the data. I also used AI tools. Near the end of the project, I used Claude (Claude Code) to check my app against the Web Security & Testing lecture. It helped me add more checks on the server, limit CORS, hide error details from the user, set up Vitest and Supertest tests with a separate test database, fix the `npm audit` warnings, and take the screenshots for the README.

AI helped me the most when I used it to explain *why* something was a problem. For example, why the server still has to check the input even when the form already checks it. It got in the way when it gave me a lot of code at once, because then I had to slow down and read it line by line to really understand it. I understand the React part and the routes the best, because I built and changed them the most. I understand the test setup (the global setup and the test database settings) the least. I would like to build it again by myself to understand it as well as the rest.

## 6. Testing, accessibility, and security
**Testing:** I have 16 automated tests for the API, written with Vitest and Supertest. They use a separate database called `ue_tutoring_test`. Before each test, the tables are emptied and only the needed data is added. To make sure the tests actually work, the code was broken on purpose: the part that trims spaces and the end-time check were removed. The matching tests failed, which showed they can catch real bugs. I also wrote an 11-step manual test plan for things the automated tests can't see, like the loading and error messages, using the keyboard, and refreshing the page.

**Accessibility:** every form input has a label. The pages use proper HTML elements like `header`, `nav`, `main`, `table`, and headings. Error messages use `role="alert"`, and there is an orange outline that shows where you are when you use the keyboard.

**Security:** every SQL query uses placeholders. This is why a test that saves `x'); DELETE FROM sessions; --` just saves it as normal text. React shows all values as plain text, and the app never uses `dangerouslySetInnerHTML`. The database password is only in `.env`, which is in `.gitignore` and was never pushed to GitHub. CORS only lets my own frontend use the API, and error messages never show the inside details of the server.

One thing I found out is that `npm audit` showed a critical problem in one of the frontend tools, which I did not know about before. The biggest thing I would improve is that there is no login. Right now, anyone who opens the Manage page can change the schedule.

## 7. Time and process management
I worked in bursts around each milestone. I did the proposal in the middle of October, the React prototype at the start of November, some small layout fixes on November 12, the backend and database at the start of December, and security and testing at the end. Splitting the project into four milestones helped me, because each one had a clear goal, and I always had a working version to go back to.

However, my commit history shows long breaks and then big commits. The biggest one is the Milestone 3 commit, which added React Router, Express, and PostgreSQL all at once. Next time, I would work in smaller steps over more days and commit after each step. For example: "add tutors table", then "add GET /sessions", then "connect the Manage form". This would make bugs easier to find, and it would show my progress better.

## 8. Looking ahead
If I had four more weeks, I would first add a staff login with passwords hashed with bcrypt, so only coordinators could add, edit, or delete sessions. Then I would put the API and the database online, so the GitHub Pages site would work for everyone, not just on my computer. Moreover, I would let staff edit tutors and session notes in the app, and maybe add the "favorites" feature from my proposal. The skill I want to get better at the most is backend testing and design. I want to write tests while I build each route instead of at the end. I also want to get better at database design, like knowing when to use a separate table and when a simple list is enough.
