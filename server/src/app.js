// Sets up the Express app, but does not start it.
// index.js starts the server. The tests use this file with Supertest instead.
import express from 'express'
import cors from 'cors'
import pool from './db.js'
import sessionsRouter from './routes/sessions.js'
import tutorsRouter from './routes/tutors.js'

const app = express()

// CORS: only my React app can call the API from a browser.
// To change the list, set CORS_ORIGIN in .env (separate each one with a comma).
const allowedOrigins = (
  process.env.CORS_ORIGIN || 'http://localhost:5173,https://qudraray.github.io'
)
  .split(',')
  .map((o) => o.trim())

// Middleware
app.use(cors({ origin: allowedOrigins }))
app.use(express.json({ limit: '10kb' })) // block requests that are too big

// Routes
app.get('/api/health', async (req, res) => {
  await pool.query('SELECT 1') // throws if the database can't be reached
  res.json({ status: 'ok', database: 'connected' })
})
app.use('/api/sessions', sessionsRouter)
app.use('/api/tutors', tutorsRouter)

// 404 for any route not matched above
app.use((req, res) => {
  res.status(404).json({ error: `No route for ${req.method} ${req.path}` })
})

// PostgreSQL error codes that mean the user sent bad data, so we send 400 instead of 500
const BAD_DATA_ERRORS = {
  '23503': 'tutorId does not match an existing tutor', // the tutor does not exist
  '23514': 'Session data breaks a database rule', // a database rule was broken
  '22001': 'A value is too long', // text is too long for the column
  '22007': 'Invalid time format, use HH:MM', // time is written wrong
  '22008': 'Invalid time, use HH:MM between 00:00 and 23:59', // time is not between 00:00 and 23:59
  '22003': 'Number is out of range', // for example, the id is too big
}

// Error handler (it has 4 arguments, so Express knows it is for errors).
// The full error is only printed on the server. The user only gets a short, simple message.
app.use((err, req, res, next) => {
  if (BAD_DATA_ERRORS[err.code]) {
    return res.status(400).json({ error: BAD_DATA_ERRORS[err.code] })
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON' })
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large' })
  }
  console.error(err)
  res.status(500).json({ error: 'Something went wrong on the server. Please try again.' })
})

export default app
