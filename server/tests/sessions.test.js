// API tests for /api/sessions. Each test follows Arrange -> Act -> Assert and
// runs against the separate test database (see vitest.config.js).
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import {
  countSessions, findSession, insertSession, insertTutor, pool, resetDb, validSession,
} from './helpers.js'

beforeEach(resetDb)
afterAll(() => pool.end())

describe('GET /api/sessions', () => {
  it('returns sessions that are in the database', async () => {
    await insertSession({ courses: ['MATH 221'], subject: 'Mathematics' })

    const res = await request(app).get('/api/sessions')

    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0]).toMatchObject({
      courses: ['MATH 221'], subject: 'Mathematics', start: '14:00', end: '16:00',
    })
  })
})

describe('GET /api/sessions/:id', () => {
  it('returns 404 for an id that does not exist', async () => {
    const res = await request(app).get('/api/sessions/9999')

    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Session not found' })
  })

  it('returns 400 when the id is not a number', async () => {
    const res = await request(app).get('/api/sessions/abc')

    expect(res.status).toBe(400)
  })
})

describe('POST /api/sessions', () => {
  it('returns 201 and saves the session with trimmed text', async () => {
    const res = await request(app)
      .post('/api/sessions')
      .send(validSession({ subject: '  Physics  ', courses: ['  PHYS 210 '], location: ' KC 105 ' }))

    expect(res.status).toBe(201)
    const saved = await findSession(res.body.id)
    expect(saved.subject).toBe('Physics')
    expect(saved.courses).toEqual(['PHYS 210'])
    expect(saved.location).toBe('KC 105')
  })

  it('returns 400 and saves nothing when courses is empty', async () => {
    const res = await request(app).post('/api/sessions').send(validSession({ courses: [] }))

    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/courses/)
    expect(await countSessions()).toBe(0)
  })

  it('returns 400 and saves nothing when the end time is before the start time', async () => {
    const res = await request(app)
      .post('/api/sessions')
      .send(validSession({ start: '15:00', end: '13:00' }))

    expect(res.status).toBe(400)
    expect(res.body.error).toBe('end time must be after start time')
    expect(await countSessions()).toBe(0)
  })

  it('returns 400 and saves nothing when tutorId does not match a tutor', async () => {
    const res = await request(app).post('/api/sessions').send(validSession({ tutorId: 'nobody1' }))

    expect(res.status).toBe(400)
    expect(res.body.error).toBe('tutorId does not match an existing tutor')
    expect(await countSessions()).toBe(0)
  })

  it('saves SQL injection text as plain text and deletes nothing', async () => {
    await insertSession()
    const attack = "x'); DELETE FROM sessions; --"

    const res = await request(app).post('/api/sessions').send(validSession({ subject: attack }))

    expect(res.status).toBe(201)
    expect((await findSession(res.body.id)).subject).toBe(attack)
    expect(await countSessions()).toBe(2) // the earlier session is still there
  })

  it('returns a generic 400 for malformed JSON without leaking error details', async () => {
    const res = await request(app)
      .post('/api/sessions')
      .set('Content-Type', 'application/json')
      .send('{"subject": ')

    expect(res.status).toBe(400)
    expect(res.body).toEqual({ error: 'Request body must be valid JSON' })
  })
})

describe('PUT /api/sessions/:id', () => {
  it('returns 200 and updates the row in the database', async () => {
    await insertTutor()
    const id = await insertSession()

    const res = await request(app)
      .put(`/api/sessions/${id}`)
      .send(validSession({ courses: ['CHEM 341'], tutorId: 'cw416' }))

    expect(res.status).toBe(200)
    const saved = await findSession(id)
    expect(saved.courses).toEqual(['CHEM 341'])
    expect(saved.tutor_id).toBe('cw416')
  })

  it('returns 404 for an id that does not exist', async () => {
    const res = await request(app).put('/api/sessions/9999').send(validSession())

    expect(res.status).toBe(404)
  })
})

describe('DELETE /api/sessions/:id', () => {
  it('returns 204 and removes the row', async () => {
    const id = await insertSession()

    const res = await request(app).delete(`/api/sessions/${id}`)

    expect(res.status).toBe(204)
    expect(await findSession(id)).toBeUndefined()
  })

  it('returns 404 for an id that does not exist', async () => {
    const res = await request(app).delete('/api/sessions/9999')

    expect(res.status).toBe(404)
  })
})

describe('CORS', () => {
  it('allows the React app origin but not other websites', async () => {
    const allowed = await request(app).get('/api/sessions').set('Origin', 'http://localhost:5173')
    const blocked = await request(app).get('/api/sessions').set('Origin', 'https://evil.example')

    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173')
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined()
  })
})
