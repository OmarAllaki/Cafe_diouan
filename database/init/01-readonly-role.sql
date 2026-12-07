-- Executed automatically on first PostgreSQL container initialization.
-- Creates a read-only role for the Python AI service (ai-service).
-- Note: tables created later by Prisma migrations must also grant SELECT to diouan_ai
-- via ALTER DEFAULT PRIVILEGES (for tables created by the primary user `diouan`).

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'diouan_ai') THEN
    CREATE ROLE diouan_ai WITH LOGIN PASSWORD 'diouan_ai_dev_password';
  END IF;
END
$$;

GRANT CONNECT ON DATABASE cafe_diouan TO diouan_ai;
GRANT USAGE ON SCHEMA public TO diouan_ai;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO diouan_ai;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO diouan_ai;
