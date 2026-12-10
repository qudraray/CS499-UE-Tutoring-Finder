// Runs once before all tests: makes sure the test database exists and has fresh tables.
import fs from 'node:fs'
import pg from 'pg'

export default async function setup() {
  const testDb = process.env.PGDATABASE

  // Safety check: never run the tests (which empty tables) against a real database
  if (!testDb || !testDb.endsWith('_test')) {
    throw new Error(`Refusing to run tests on "${testDb}": the test database name must end in _test`)
  }

  // 1. Create the test database if it doesn't exist yet (connect to the default "postgres" db)
  const admin = new pg.Client({ database: 'postgres' })
  await admin.connect()
  const found = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [testDb])
  if (found.rowCount === 0) {
    // CREATE DATABASE can't take a $1 parameter, so quote the name as an identifier
    await admin.query(`CREATE DATABASE ${pg.escapeIdentifier(testDb)}`)
  }
  await admin.end()

  // 2. Drop and recreate the tables from the same schema.sql the app uses
  const schema = fs.readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8')
  const client = new pg.Client({ database: testDb })
  await client.connect()
  await client.query(schema)
  await client.end()
}
