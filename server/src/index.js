import express from 'express'
import cors from 'cors'
import pool from './db.js'
import sessionsRouter from './routes/sessions.js'
import tutorsRouter from './routes/tutors.js'

const app = express()

// Middleware
app.use(cors())
app.use(express.json())

// Routes
app.get('/api/health', async (req, res) => {
  await pool.query('SELECT 1')   // throws if the database can't be reached
  res.json({ status: 'ok', database: 'connected' })
})
app.use('/api/sessions', sessionsRouter)
app.use('/api/tutors', tutorsRouter)

// 404 for any route not matched above
app.use((req, res) => {
  res.status(404).json({ error: `No route for ${req.method} ${req.originalUrl}` })
})

// PostgreSQL error codes that mean "the client sent bad data" -> 400 instead of 500
const BAD_DATA_ERRORS = {
  '23503': 'tutorId does not match an existing tutor',      // foreign key violation
  '23514': 'Session data breaks a database rule',            // CHECK constraint violation
  '22007': 'Invalid time format, use HH:MM',                 // invalid time
  '22008': 'Invalid time, use HH:MM between 00:00 and 23:59', // time out of range
  '22003': 'Number is out of range',                         // e.g. id too large
}

// Error handler (4 args = Express knows it's for errors)
app.use((err, req, res, next) => {
  if (BAD_DATA_ERRORS[err.code]) {
    return res.status(400).json({ error: BAD_DATA_ERRORS[err.code] })
  }
  console.error(err)
  res.status(err.status || 500).json({ error: err.message || 'Server error' })
})

// Start the server
const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`))