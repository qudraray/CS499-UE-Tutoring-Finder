import { Router } from 'express'
import pool from '../db.js'

const router = Router()

// first_name -> first, last_name -> last (same shape React already uses)
const COLUMNS = `id, first_name AS "first", last_name AS "last", email`

// GET /api/tutors -> all tutors
router.get('/', async (req, res) => {
  const result = await pool.query(`SELECT ${COLUMNS} FROM tutors ORDER BY last_name, first_name`)
  res.json(result.rows)
})

// GET /api/tutors/:id -> one tutor
router.get('/:id', async (req, res) => {
  const result = await pool.query(`SELECT ${COLUMNS} FROM tutors WHERE id = $1`, [req.params.id])
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Tutor not found' })
  }
  res.json(result.rows[0])
})

export default router