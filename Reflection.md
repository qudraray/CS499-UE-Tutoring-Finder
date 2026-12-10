# Reflection: UE Tutoring Finder

> **To do before submitting:** replace each note below with about one paragraph in your own words (around one page in total). Concrete examples from this project count most.

## 1. Project overview and outcome
*Notes: React + Express + PostgreSQL app for finding UE peer tutoring; search/filter, session details, Manage page with full CRUD on sessions; 17 tutors and 39 sessions seeded from the Fall 2026 schedule PDF. How does it compare with your Milestone 1 proposal, and what changed in scope and why?*

## 2. Technical growth
*Notes: what you learned about React state and routing (HashRouter for GitHub Pages), Express routes and status codes, PostgreSQL tables and the tutors → sessions foreign key, and connecting them with `fetch`. Which concept was hardest, and how did it finally make sense?*

## 3. A problem you solved
*Notes: pick one real bug. How you found it, what you tried, what fixed it.*

## 4. A design decision
*Notes: e.g. storing `courses` as a `TEXT[]` array instead of a separate table, or saving to the API first and only then updating React state. What were the trade-offs?*

## 5. Use of AI and other resources
*Notes: which tools/docs/classmates helped, which uses helped you learn and which didn't. Mention that Claude Code was used for the final security and testing pass. Which parts do you understand best and least?*

## 6. Testing, accessibility, and security
*Notes: 16 Vitest/Supertest API tests on a separate `ue_tutoring_test` database; breaking the code on purpose to confirm tests fail; manual test plan in the README. Parameterized queries, server-side validation, restricted CORS, generic error messages, `.env` never committed, `npm audit` clean. Labels on all form inputs and visible keyboard focus. What did you discover, and what would you improve?*

## 7. Time and process management
*Notes: how you spread the work over the eight weeks / four milestones, and what you'd do differently.*

## 8. Looking ahead
*Notes: with four more weeks, what would you add (e.g. staff login with bcrypt, deploying the API, editing notes and tutors)? What skill do you want to develop further?*
