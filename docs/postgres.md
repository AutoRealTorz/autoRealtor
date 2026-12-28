# PostgreSQL and PostGIS

Local development and CI keep SQLite (`DATABASE_URL=file:./dev.db`). Production should use PostgreSQL. The Prisma models stay portable: strings, integers, floats, booleans, and timestamps only.

## 1. Create the database

```bash
createdb gondova
psql gondova -c "CREATE EXTENSION IF NOT EXISTS postgis;"
```

PostGIS is optional for the current bounding-box search, which uses `Listing.lat` / `Listing.lng` btree indexes. Apply `prisma/postgres/postgis.sql` when you want a geography column and GIST index ready for later spatial predicates.

## 2. Point Prisma at Postgres

```bash
npm run db:postgres:schema
export DATABASE_URL="postgresql://gondova:change-me@127.0.0.1:5432/gondova?connection_limit=10&pool_timeout=20"
npx prisma generate --schema prisma/schema.postgresql.prisma
npm run db:push:pg
npm run db:seed:pg
psql "$DATABASE_URL" -f prisma/postgres/postgis.sql
```

`db:push:pg` applies `prisma/schema.postgresql.prisma`. `db:seed:pg` generates the Postgres Prisma client and runs `prisma/seed.ts`. Both read `DATABASE_URL`.

`connection_limit` is Prisma's pool size per process. Put PgBouncer or the host pooler in front of Postgres when you run more than one Node instance. Use a direct URL for migrations if the pooler is transaction-mode.

SQLite migrations in `prisma/migrations` stay the local/CI path. Do not run those SQLite SQL files against Postgres.

## 3. Deploy on Vercel with Neon

Keep `prisma/schema.prisma` on SQLite for local development and CI. Vercel runs the `vercel-build` script, which generates the Prisma client from `prisma/schema.postgresql.prisma`, initializes the database, and then runs `next build`.

1. Create a Neon Postgres database and copy its connection strings.
2. In the Vercel project, set `DATABASE_URL` to Neon’s pooled URL (`postgresql://…` with `sslmode=require`) and `DATABASE_URL_UNPOOLED` to Neon’s direct URL. Also set `AUTH_SECRET` and the other production values from `.env.example`. For launch, set `NEXT_PUBLIC_DEMO_MODE=false` and leave `GONDOVA_SEED_FICTIONAL_AGENTS` unset.
3. Deploy. `vercel-build` pushes `prisma/schema.postgresql.prisma` (using `DATABASE_URL_UNPOOLED` when it is set) and, only when `Listing` is empty and demo mode is on, runs `prisma/seed.ts` once. Later deploys skip seeding whenever listings already exist, so real data is kept. The Vercel schema push passes `--accept-data-loss` so Prisma can apply additive changes such as a new nullable unique column (`emailVerifyTokenHash`) without blocking the build on a data-loss warning.

You can still push and seed by hand from a machine that can reach Neon:

```bash
npm run db:push:pg
npm run db:seed:pg
```

Neon’s pooled URL is fine for the app runtime. Schema push prefers the unpooled URL because transaction-mode poolers can reject Prisma DDL.

## 4. Switch back to SQLite

```bash
export DATABASE_URL="file:./dev.db"
npx prisma generate
npx prisma migrate deploy
```

## 5. Runtime notes

- SQLite opens with WAL and `busy_timeout=5000` so local readers are not blocked by the rollback journal.
- Listing search, pins, dispatch ranking, alerts, and admin queues use the indexes added for status, price, coordinates, showing start times, and worker queues.
- Public listing pages are cacheable. Authenticated boards stay dynamic.
