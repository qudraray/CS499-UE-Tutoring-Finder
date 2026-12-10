// API tests for /api/tutors, against the separate test database.
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import { insertTutor, pool, resetDb } from './helpers.js'

beforeEach(resetDb)
afterAll(() => pool.end())

describe('GET /api/tutors', () => {
  it('returns all tutors sorted by last name', async () => {
    await insertTutor({ id: 'zz1', first: 'Amy', last: 'Zane', email: 'zz1@evansville.edu' })
    await insertTutor({ id: 'aa1', first: 'Ben', last: 'Adams', email: 'aa1@evansville.edu' })

    const res = await request(app).get('/api/tutors')

    expect(res.status).toBe(200)
    expect(res.body.map((t) => t.last)).toEqual(['Adams', 'Zane'])
  })
})

describe('GET /api/tutors/:id', () => {
  it('returns 404 for a tutor that does not exist', async () => {
    const res = await request(app).get('/api/tutors/nobody1')

    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Tutor not found' })
  })
})
