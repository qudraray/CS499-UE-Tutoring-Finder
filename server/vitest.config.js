import { defineConfig } from 'vitest/config'

// Get the database login from .env, then use a SEPARATE test database,
// so the tests never touch the real ue_tutoring data.
try {
  process.loadEnvFile('.env')
} catch {
  // there is no .env file, so use the variables that are already set
}
// Set it here, so globalSetup and the test files both use it
process.env.PGDATABASE = process.env.PGDATABASE_TEST || 'ue_tutoring_test'

export default defineConfig({
  test: {
    globalSetup: './tests/globalSetup.js',
    fileParallelism: false, // the test files use the same database, so run them one at a time
  },
})
