// Runs one time before all the tests. It makes sure the test database exists and has new, empty tables.
import fs from 'node:fs'
import pg from 'pg'

export default async function setup() {
  const testDb = process.env.PGDATABASE

  // Safety check: the tests empty the tables, so never run them on the real database
  if (!testDb || !testDb.endsWith('_test')) {
    throw new Error(`Refusing to run tests on "${testDb}": the test database name must end in _test`)
  }

  // 1. Create the test database if it is not there yet (connect to the main "postgres" database first)
  const admin = new pg.Client({ database: 'postgres' })
  await admin.connect()
  const found = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [testDb])
  if (found.rowCount === 0) {
    // CREATE DATABASE can't use $1, so the name is put in quotes safely instead
    await admin.query(`CREATE DATABASE ${pg.escapeIdentifier(testDb)}`)
  }
  await admin.end()

  // 2. Delete and create the tables again, using the same schema.sql as the app
  const schema = fs.readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8')
  const client = new pg.Client({ database: testDb })
  await client.connect()
  await client.query(schema)
  await client.end()
}
