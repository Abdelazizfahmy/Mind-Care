DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'supabase_admin') THEN
    CREATE USER supabase_admin WITH PASSWORD 'SupabaseLocalDev2025!' SUPERUSER CREATEDB CREATEROLE REPLICATION;
  END IF;

  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'supabase_auth_admin') THEN
    CREATE USER supabase_auth_admin WITH PASSWORD 'SupabaseLocalDev2025!' NOINHERIT CREATEDB CREATEROLE LOGIN;
  END IF;

  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'supabase_storage_admin') THEN
    CREATE USER supabase_storage_admin WITH PASSWORD 'SupabaseLocalDev2025!' NOINHERIT CREATEDB CREATEROLE LOGIN;
  END IF;

  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'authenticator') THEN
    CREATE USER authenticator WITH NOINHERIT CREATEDB CREATEROLE LOGIN PASSWORD 'SupabaseLocalDev2025!';
  END IF;

  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN;
  END IF;

  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'service_role') THEN
    CREATE ROLE service_role NOLOGIN;
  END IF;
END
$$;

GRANT anon TO authenticator;
GRANT service_role TO authenticator;
GRANT supabase_admin TO postgres;

GRANT ALL PRIVILEGES ON DATABASE postgres TO supabase_admin;
GRANT ALL PRIVILEGES ON DATABASE postgres TO supabase_auth_admin;
GRANT ALL PRIVILEGES ON DATABASE postgres TO supabase_storage_admin;

DO $$
BEGIN
  ALTER USER supabase_admin WITH PASSWORD 'SupabaseLocalDev2025!';
  ALTER USER supabase_auth_admin WITH PASSWORD 'SupabaseLocalDev2025!';
  ALTER USER supabase_storage_admin WITH PASSWORD 'SupabaseLocalDev2025!';
  ALTER USER authenticator WITH PASSWORD 'SupabaseLocalDev2025!';
END $$;
