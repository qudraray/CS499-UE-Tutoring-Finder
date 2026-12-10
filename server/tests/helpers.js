// Helper functions for the tests. They use the database directly (not the API),
// so each test can add only the data it needs and check what was really saved.
import pool from '../src/db.js'

// Empty both tables and start the ids from 1 again, so every test starts the same way
export async function resetDb() {
  await pool.query('TRUNCATE sessions, tutors RESTART IDENTITY CASCADE')
}

export async function insertTutor({ id = 'cw416', first = 'Chris', last = 'Webb', email = 'cw416@evansville.edu' } = {}) {
  await pool.query(
    'INSERT INTO tutors (id, first_name, last_name, email) VALUES ($1, $2, $3, $4)',
    [id, first, last, email]
  )
}

// Adds one drop-in session and gives back its new id
export async function insertSession({
  subject = 'Chemistry',
  courses = ['CHEM 118'],
  day = 'Monday',
  start = '14:00',
  end = '16:00',
  location = 'KC 102',
  tutorId = null,
} = {}) {
  const result = await pool.query(
    `INSERT INTO sessions (subject, courses, type, day, start_time, end_time, location, tutor_id)
     VALUES ($1, $2, 'drop-in', $3, $4, $5, $6, $7) RETURNING id`,
    [subject, courses, day, start, end, location, tutorId]
  )
  return result.rows[0].id
}

export async function countSessions() {
  const result = await pool.query('SELECT COUNT(*)::int AS n FROM sessions')
  return result.rows[0].n
}

export async function findSession(id) {
  const result = await pool.query('SELECT * FROM sessions WHERE id = $1', [id])
  return result.rows[0]
}

// A correct session for POST and PUT. Pass in fields to change some of them
export function validSession(overrides = {}) {
  return {
    subject: 'Chemistry',
    courses: ['CHEM 118'],
    type: 'drop-in',
    day: 'Tuesday',
    start: '10:00',
    end: '11:30',
    location: 'KC 101',
    tutorId: null,
    notes: '',
    ...overrides,
  }
}

export { pool }
