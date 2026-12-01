// Rebuilds the database: runs schema.sql (drops + recreates tables),
// then inserts the tutors and sessions from the frontend's mock data.
// Run with: npm run db:setup
import fs from 'node:fs'
import pool from '../src/db.js'
import { tutors, sessions } from '../../src/data/sessions.js'

const schema = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')

// Use one connection for everything so it can all be one transaction
const client = await pool.connect()

try {
  await client.query('BEGIN')

  // 1. Drop and recreate the tables
  await client.query(schema)

  // 2. Tutors first (sessions point to them)
  for (const t of tutors) {
    await client.query(
      'INSERT INTO tutors (id, first_name, last_name, email) VALUES ($1, $2, $3, $4)',
      [t.id, t.first, t.last, t.email]
    )
  }

  // 3. Sessions (id is left out: SERIAL numbers them 1, 2, 3, ... in order)
  for (const s of sessions) {
    await client.query(
      `INSERT INTO sessions
         (subject, courses, type, day, start_time, end_time, location, tutor_id, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [s.subject, s.courses, s.type, s.day, s.start, s.end, s.location, s.tutorId, s.notes]
    )
  }

  await client.query('COMMIT')
  console.log(`Seeded ${tutors.length} tutors and ${sessions.length} sessions.`)
} catch (err) {
  await client.query('ROLLBACK')
  console.error('Seed failed, nothing was changed:', err.message)
  process.exitCode = 1
} finally {
  client.release()
  await pool.end()   // close connections so the script can exit
}