import * as dotenv from 'dotenv'
import { existsSync } from 'node:fs'
import postgres from 'postgres'

const ENV_FILES = ['.env.local', '.env.docker']
const RETRY_DELAY_MS = 2_000
const MAX_ATTEMPTS = 30

for (const path of ENV_FILES) {
  if (existsSync(path)) {
    dotenv.config({ path })
  }
}

const connectionString =
  process.env.DATABASE_URL ?? process.env.DATABASE_RESTRICTED_URL

if (!connectionString) {
  throw new Error('DATABASE_URL or DATABASE_RESTRICTED_URL is required')
}

const sql = postgres(connectionString, {
  ssl:
    process.env.DATABASE_SSL_DISABLED === 'true'
      ? false
      : { rejectUnauthorized: true },
  prepare: false,
  max: 1
})

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function waitForAuthTables() {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const [result] = await sql<
      {
        authUsersExists: boolean
        publicUsersExists: boolean
      }[]
    >`
      SELECT
        to_regclass('auth.users') IS NOT NULL AS "authUsersExists",
        to_regclass('public.users') IS NOT NULL AS "publicUsersExists"
    `

    if (result?.authUsersExists && result.publicUsersExists) {
      return
    }

    console.log(
      `[auth-bootstrap] Waiting for auth.users/public.users (attempt ${attempt}/${MAX_ATTEMPTS})...`
    )
    await sleep(RETRY_DELAY_MS)
  }

  throw new Error(
    'Timed out waiting for auth.users and public.users to become available'
  )
}

async function ensureAuthUserSync() {
  await waitForAuthTables()

  await sql.begin(async tx => {
    await tx`
      CREATE OR REPLACE FUNCTION public.handle_new_user()
      RETURNS trigger AS $$
      BEGIN
        INSERT INTO public.users (id, email, role, created_at, updated_at)
        VALUES (NEW.id::varchar, lower(NEW.email), 'user', NOW(), NOW())
        ON CONFLICT (id) DO NOTHING;

        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
    `

    await tx`DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users`

    await tx`
      CREATE TRIGGER on_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW
      EXECUTE PROCEDURE public.handle_new_user()
    `

    const backfilledUsers = await tx<{ id: string }[]>`
      INSERT INTO public.users (id, email, role, created_at, updated_at)
      SELECT
        au.id::varchar,
        lower(au.email),
        'user',
        COALESCE(au.created_at, NOW()),
        NOW()
      FROM auth.users au
      LEFT JOIN public.users pu
        ON pu.id = au.id::varchar
      WHERE pu.id IS NULL
        AND au.email IS NOT NULL
      RETURNING id
    `

    console.log(
      `[auth-bootstrap] Trigger ensured and ${backfilledUsers.length} missing public.users row(s) backfilled.`
    )
  })
}

ensureAuthUserSync()
  .catch(error => {
    console.error('[auth-bootstrap] Failed to bootstrap local auth:', error)
    process.exit(1)
  })
  .finally(async () => {
    await sql.end({ timeout: 5 })
  })
