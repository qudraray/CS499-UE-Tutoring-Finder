import { Router } from 'express'
import pool from '../db.js'

const router = Router()

const TYPES = ['drop-in', 'request', 'tbd']

// The columns to send back, renamed to match what React expects:
//   start_time -> start ("14:00"), end_time -> end, tutor_id -> tutorId
const COLUMNS = `
  id, subject, courses, type, day,
  to_char(start_time, 'HH24:MI') AS start,
  to_char(end_time, 'HH24:MI')   AS "end",
  location,
  tutor_id AS "tutorId",
  notes
`

// Turns the :id from the URL into a number. Returns null if it isn't a whole number.
function parseId(param) {
  const id = Number(param)
  return Number.isInteger(id) ? id : null
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/ // 24-hour "HH:MM"

// The longest each field can be (same as the column sizes in db/schema.sql)
const MAX = { subject: 50, course: 30, courses: 10, location: 50, tutorId: 20, notes: 500 }

// True if the value is text, is not empty, and is not longer than max
function isText(value, max) {
  return typeof value === 'string' && value.trim() !== '' && value.trim().length <= max
}

// Checks a session sent by the user. The React form checks most of this too,
// but the server can't trust the form, because people can also send requests with curl or Postman.
// Gives back an error message if something is wrong, or null if everything is fine.
function validateSession(body) {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return 'Request body must be a JSON object'
  }
  const { subject, courses, type, day, start, end, location, tutorId, notes } = body

  if (!Array.isArray(courses) || courses.length === 0 || courses.length > MAX.courses) {
    return `courses must be an array of 1 to ${MAX.courses} courses, e.g. ["CHEM 118"]`
  }
  if (!courses.every((c) => isText(c, MAX.course))) {
    return `each course must be text of at most ${MAX.course} characters`
  }
  if (!isText(subject, MAX.subject)) {
    return `subject is required (max ${MAX.subject} characters)`
  }
  if (!TYPES.includes(type)) {
    return `type must be one of: ${TYPES.join(', ')}`
  }
  if (notes !== undefined && notes !== null && (typeof notes !== 'string' || notes.length > MAX.notes)) {
    return `notes must be text of at most ${MAX.notes} characters`
  }
  if (type === 'drop-in') {
    if (!day || !start || !end || !location) {
      return 'drop-in sessions need day, start, end, and location'
    }
    if (!DAYS.includes(day)) {
      return `day must be one of: ${DAYS.join(', ')}`
    }
    if (!TIME.test(start) || !TIME.test(end)) {
      return 'start and end must be times in HH:MM format, e.g. "14:00"'
    }
    if (end <= start) {
      return 'end time must be after start time'
    }
    if (!isText(location, MAX.location)) {
      return `location must be text of at most ${MAX.location} characters`
    }
    if (tutorId !== undefined && tutorId !== null && tutorId !== '' && !isText(tutorId, MAX.tutorId)) {
      return 'tutorId must be a tutor id such as "cw416"'
    }
  }
  return null
}

// Turns a correct session into the 9 values for INSERT and UPDATE, in column order.
// Extra spaces are removed. Only drop-in sessions have a day, time, location, and tutor. The others get null.
function toValues(body) {
  const dropIn = body.type === 'drop-in'
  return [
    body.subject.trim(),
    body.courses.map((c) => c.trim()),
    body.type,
    dropIn ? body.day : null,
    dropIn ? body.start : null,
    dropIn ? body.end : null,
    dropIn ? body.location.trim() : null,
    dropIn ? body.tutorId || null : null,
    body.notes || '',
  ]
}

// GET /api/sessions -> all sessions
router.get('/', async (req, res) => {
  const result = await pool.query(`SELECT ${COLUMNS} FROM sessions ORDER BY id`)
  res.json(result.rows)
})

// GET /api/sessions/:id -> one session
router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) {
    return res.status(400).json({ error: 'Session id must be a number' })
  }

  const result = await pool.query(`SELECT ${COLUMNS} FROM sessions WHERE id = $1`, [id])
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Session not found' })
  }

  res.json(result.rows[0])
})

// POST /api/sessions -> create a session
router.post('/', async (req, res) => {
  const error = validateSession(req.body)
  if (error) {
    return res.status(400).json({ error })
  }

  const result = await pool.query(
    `INSERT INTO sessions
       (subject, courses, type, day, start_time, end_time, location, tutor_id, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING ${COLUMNS}`,
    toValues(req.body)
  )

  res.status(201).json(result.rows[0])
})

// PUT /api/sessions/:id -> update a session
router.put('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) {
    return res.status(400).json({ error: 'Session id must be a number' })
  }

  const error = validateSession(req.body)
  if (error) {
    return res.status(400).json({ error })
  }

  const result = await pool.query(
    `UPDATE sessions
     SET subject = $1, courses = $2, type = $3, day = $4, start_time = $5,
         end_time = $6, location = $7, tutor_id = $8, notes = $9
     WHERE id = $10
     RETURNING ${COLUMNS}`,
    [...toValues(req.body), id]
  )
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Session not found' })
  }

  res.json(result.rows[0])
})

// DELETE /api/sessions/:id -> delete a session
router.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) {
    return res.status(400).json({ error: 'Session id must be a number' })
  }

  const result = await pool.query('DELETE FROM sessions WHERE id = $1', [id])
  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'Session not found' })
  }

  res.status(204).end()
})

export default router