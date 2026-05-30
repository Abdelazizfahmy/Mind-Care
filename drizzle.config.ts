import * as dotenv from 'dotenv'
import { defineConfig } from 'drizzle-kit'

import 'dotenv/config'

// Prefer host-side local env for developer commands, then fall back to Docker env defaults.
if (!process.env.DATABASE_URL) {
  dotenv.config({ path: '.env.local' })
}

if (!process.env.DATABASE_URL) {
  dotenv.config({ path: '.env.docker' })
}

export default defineConfig({
  schema: './lib/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!
  }
})
