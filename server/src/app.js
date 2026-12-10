// Builds the Express app (middleware, routes, error handlers) without starting it.
// index.js starts the server; the tests import this file and use Supertest instead.
import express from 'express'
import cors from 'cors'
import pool from './db.js'
import sessionsRouter from './routes/sessions.js'
import tutorsRouter from './routes/tutors.js'

const app = express()

// CORS: only the React app's own origins may call the API from a browser.
// Set CORS_ORIGIN in .env (comma-separated) to change the list.
const allowedOrigins = (
  process.env.CORS_ORIGIN || 'http://localhost:5173,https://qudraray.github.io'
)
  .split(',')
  .map((o) => o.trim())

// Middleware
app.use(cors({ origin: allowedOrigins }))
app.use(express.json({ limit: '10kb' })) // reject unexpectedly large request bodies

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

// PostgreSQL error codes that mean "the client sent bad data" -> 400 instead of 500
const BAD_DATA_ERRORS = {
  '23503': 'tutorId does not match an existing tutor', // foreign key violation
  '23514': 'Session data breaks a database rule', // CHECK constraint violation
  '22001': 'A value is too long', // string longer than the column allows
  '22007': 'Invalid time format, use HH:MM', // invalid time
  '22008': 'Invalid time, use HH:MM between 00:00 and 23:59', // time out of range
  '22003': 'Number is out of range', // e.g. id too large
}

// Error handler (4 args = Express knows it's for errors).
// Details are logged on the server only; the client gets a short, safe message,
// never a stack trace or a raw database error.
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
