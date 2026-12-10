import { defineConfig } from 'vitest/config'

// Load the database login from .env (if it exists), then point the tests at a
// SEPARATE test database so they never touch the real ue_tutoring data.
try {
  process.loadEnvFile('.env')
} catch {
  // no .env file: use the variables already set in the environment
}
// Set here (not in test.env) so globalSetup and the test files both see it
process.env.PGDATABASE = process.env.PGDATABASE_TEST || 'ue_tutoring_test'

export default defineConfig({
  test: {
    globalSetup: './tests/globalSetup.js',
    fileParallelism: false, // test files share one database, so run them one at a time
  },
})
