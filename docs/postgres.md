# PostgreSQL and PostGIS

Local development and CI keep SQLite (`DATABASE_URL=file:./dev.db`). Production should use PostgreSQL. The Prisma models stay portable: strings, integers, floats, booleans, and timestamps only.

## 1. Create the database

```bash
createdb autorealtor
psql autorealtor -c "CREATE EXTENSION IF NOT EXISTS postgis;"
```

PostGIS is optional for the current bounding-box search, which uses `Listing.lat` / `Listing.lng` btree indexes. Apply `prisma/postgres/postgis.sql` when you want a geography column and GIST index ready for later spatial predicates.

## 2. Point Prisma at Postgres

```bash
npm run db:postgres:schema
export DATABASE_URL="postgresql://autorealtor:change-me@127.0.0.1:5432/autorealtor?connection_limit=10&pool_timeout=20"
npx prisma generate --schema prisma/schema.postgresql.prisma
npx prisma db push --schema prisma/schema.postgresql.prisma
npx tsx prisma/seed.ts
psql "$DATABASE_URL" -f prisma/postgres/postgis.sql
```

`connection_limit` is Prisma's pool size per process. Put PgBouncer or the host pooler in front of Postgres when you run more than one Node instance. Use a direct URL for migrations if the pooler is transaction-mode.

SQLite migrations in `prisma/migrations` stay the local/CI path. Do not run those SQLite SQL files against Postgres.

## 3. Switch back to SQLite

```bash
export DATABASE_URL="file:./dev.db"
npx prisma generate
npx prisma migrate deploy
```

## 4. Runtime notes

- SQLite opens with WAL and `busy_timeout=5000` so local readers are not blocked by the rollback journal.
- Listing search, pins, dispatch ranking, alerts, and admin queues use the indexes added for status, price, coordinates, showing start times, and worker queues.
- Public listing pages are cacheable. Authenticated boards stay dynamic.
