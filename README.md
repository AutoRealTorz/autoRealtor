# Gondova

Gondova is a Nova Scotia home-buying demo at [gondova.ca](https://gondova.ca) and [gondova.com](https://gondova.com): a buyer searches a map and list of sample homes, requests a showing, and a nearby licensee accepts it Uber-style. The same file then carries the purchase from offer to closing and cashback.

This repository is a portfolio piece for **Milan Gonda** of **Keller Williams Select Realty** in Halifax, Nova Scotia. It is not an official Keller Williams product. Every listing is invented. Ratings, review counts, and licence numbers are sample data, including Milan’s.

## Run it

Node.js 22 or newer.

```bash
bash scripts/setup.sh
```

That one command installs dependencies, writes `.env` from `.env.example` when needed, creates the SQLite database, loads the sample Halifax data, and starts the app at <http://localhost:3000>.

To set up without starting the server, then start it yourself:

```bash
npm install
npm run setup
npm run dev
```

`npm run setup` resets the database. Stop the dev server before running it again, or SQLite may be locked.

On Windows, from PowerShell, the same two steps work if you already have Node 22: `npm install`, then `npm run setup`, then `npm run dev`.

## Demo accounts

Every seeded account uses the password `demo1234`.

| Role | Name | Email |
| --- | --- | --- |
| Buyer | Avery Chen | avery@demo.gondova.ca |
| Agent | Milan Gonda | milan@demo.gondova.ca |
| Agent | Camille Boudreau | camille@demo.gondova.ca |
| Agent | Priya Sandhu | priya@demo.gondova.ca |
| Agent | Owen MacLeod | owen@demo.gondova.ca |
| Admin | Riley Quinn | admin@demo.gondova.ca |

Camille, Priya, Owen, Avery, and Riley are fictional. New visitors can register as buyers. Agent profiles in this demo are the four sample licensees.

### A path through the product

1. Open **Search** and use the map, list, and filters across Halifax, Dartmouth, Bedford, Sackville, Waverley, and nearby communities.
2. Open **88 Fictional Harbourview**. Review photos, sample assessment and tax history, the payment and deed-transfer estimator, and the cashback terms.
3. Request a showing as a visitor: enter name, email, and mobile. The app records a buyer account, writes a claim link to the demo message log, and does not sign you in until you set a password.
4. Sign in as Milan and accept from Dispatch. Confirm the time. Decline instead if you want to see the visit move to Camille.
5. Sign back in as the buyer. Save a search from the map, open Saved searches, opt in on the Consent centre, then Preview or Run alerts. Use the unsubscribe link to stop commercial messages.
6. On a claimed showing, the agent copies ShowingTime details, downloads an `.ics` file, and marks the visit booked in ShowingTime. Use **Simulate timeout / escalate** on an open offer to move it to the next agent or the broker fallback queue.
7. From the purchase file, open the transaction file: demo-sign WWREI, the BBA, and the written rebate schedule; track conditions; attach a vault document; and request a consented partner referral.
8. Sign in as Riley. Admin sees every showing, the fallback queue, the compliance review queue, and the append-only audit log.

Other neighbourhoods behave differently on purpose. A weekday in Bedford offers Priya before Owen. Sunday in Bedford offers Owen, because Priya does not work Sundays. The North End sample house matches nobody.

## What it does

- Buyers search fictional HRM-area listings on a split map and list, with server-side viewport filters, clustered pins, hover sync, and saved homes.
- Listing pages show sample photos, specs, assessment and tax history, price history, monthly payment and Nova Scotia closing-cost estimates, cashback with NSREC terms, comparables, and a showing request.
- A visitor can request a showing without an account. Submitting records a buyer account, sends a claim link to set a password, and writes a demo email/SMS/in-app confirmation through a messaging adapter. The visitor is not signed in until the claim is complete.
- New buyer registrations stay unverified until the email link is confirmed. When `RESEND_API_KEY` is set, that mail goes out through Resend; otherwise the demo message log keeps local signup usable.
- Showing requests can require a Twilio SMS code when Twilio or `REQUIRE_PHONE_VERIFICATION=true` is configured. Demo mode without Twilio still accepts requests and shows that SMS verification is ready to connect.
- Login, registration, password reset, verification resend, and showing requests can use Cloudflare Turnstile when the site and secret keys are set.
- A showing request is matched on service area, a free hour, and then rating, with open workload and review count as tie-breaks.
- The matched agent accepts or declines. A decline offers the visit to the next person in line.
- After an accept, the buyer gets a checklist and timeline from the showing through offer, conditions, and closing, with an advice note on each step.
- The buyer can request a home inspection, a radon test, a lawyer, a mortgage broker, and an insurance quote, and move each one through requested, scheduled, complete, or cancelled.
- A cashback calculator does price × buy-side commission × 25%. The rate defaults to 2% and can be edited. The result is labeled as an estimate. Buyers are told to verify the actual buy-side commission and rebate amount with a licensed real estate agent.
- Agents edit the neighbourhoods they cover and their weekly hours.
- Buyers can save map/filter searches and run instant, daily, or weekly alerts after express CASL consent. Showing inquiries record six-month implied consent. Commercial messages carry sender identification and a one-click unsubscribe. Quiet hours in America/Halifax hold commercial SMS.
- Agent offers expire after a configurable window (15 minutes by default). Unclaimed offers escalate, then land in the broker fallback queue.
- A claimed agent gets a ShowingTime booking helper: copy structured details, download an `.ics` invite, and move the showing through claimed → booked in ShowingTime → confirmed → completed.
- Once a buyer moves forward, the transaction file holds WWREI and BBA demo e-sign with the written rebate schedule, an offer and condition tracker, a document vault, consented partner referrals, and FINTRAC status with a vendor reference only.
- Brokers review a compliance queue and an append-only audit log.
- Admin can see all showings and service bookings.

## Screenshots

![Homepage with the forest and gold brand and a sample dispatch card](docs/screenshots/home.png)

![A fictional South End listing with the showing form and cashback estimate](docs/screenshots/listing.png)

![A showing matched to Milan Gonda, with Camille Boudreau next in line](docs/screenshots/match.png)

![The buyer checklist, service bookings, and cashback estimate](docs/screenshots/checklist.png)

![The admin view of showings and service bookings](docs/screenshots/admin.png)

## How a showing is matched

The rules live in `src/lib/matching.ts` and do not touch the database, which is why the tests can run without one.

1. The agent is active and has a licence number on the profile.
2. One of their service areas is the listing neighbourhood. Matching ignores case and extra spaces.
3. Their weekly hours, in `America/Halifax`, cover the whole 60-minute visit. A visit that would run past the end of the window, or past midnight, does not count.
4. They do not already have an offered or accepted visit that overlaps that hour. A visit that starts when the previous one ends is allowed.
5. Sort whoever is left by highest rating, then fewest open assignments, then more reviews, then id, so the order is stable.

The first person is offered the showing. If they decline, the app walks the original queue and skips anyone who is no longer free.

## Cashback estimate

```text
cashback = price × (buy-side rate ÷ 100) × 0.25
```

The rate is a percent. `2` means 2%, not 2 times the price. The result is rounded to the nearest cent. On a $500,000 home at 2%, the buy-side commission is $10,000 and the estimated buyer share is $2,500.

This is an estimate. Verify the actual buy-side commission and rebate amount with a licensed real estate agent. The amount depends on the brokerage agreement and on regulator rules. Rebates must be disclosed and approved by the brokerage and must comply with the Nova Scotia Real Estate Commission (NSREC). This is not legal advice.

The same function, `estimateCashback` in `src/lib/cashback.ts`, powers the public calculator, the listing cards, and the purchase file.

## Architecture

```text
browser
  → Next.js server components and server actions
    → auth cookie (signed JWT, httpOnly)
    → dispatch (rank, offer, accept, decline)
    → Prisma
      → SQLite locally (WAL) or PostgreSQL in production
```

| Piece | Choice |
| --- | --- |
| App | Next.js 16, React 19, TypeScript, App Router |
| UI | Tailwind CSS 4. Forest green, gold, cream |
| Data | Prisma 6, SQLite + WAL locally, PostgreSQL/PostGIS-ready in production |
| Auth | Email and password. bcrypt hashes. A signed httpOnly cookie via `jose`. Optional Resend verification, Twilio SMS OTP, and Turnstile |
| Tests | Vitest for matching, cashback, and Halifax time |

```text
src/app            pages and server actions
src/components     shared UI
src/lib/matching.ts    pure dispatch ranking
src/lib/cashback.ts    pure estimate
src/lib/dispatch.ts    offers, declines, and the purchase file
src/lib/sample-data.ts fictional listings and agents
prisma/schema.prisma
prisma/seed.ts
scripts/setup.sh       the one setup command
```

Sessions last 14 days. Server actions check the role and the owner of the record before they change anything. A buyer cannot accept a showing. An agent cannot open another buyer’s checklist. Admin can read every booking.

There is no live payment rail, no vendor e-sign envelope, and no live listing feed. Demo e-sign records a typed name and timestamp. Document storage uses Neon/S3-compatible object storage when `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `AWS_ENDPOINT_URL_S3` are set, optional Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set, and a local filesystem vault otherwise. Email and SMS enqueue through a database outbox. Production drains that outbox through `GET /api/cron/outbox` with `Authorization: Bearer $CRON_SECRET`. The Vercel Hobby plan allows one cron run per day; `vercel.json` schedules that drain at 11:00 UTC. Service bookings and partner referrals are generic request forms, not named fictional firms. SQLite remains the local and CI database. Production Postgres setup is in `docs/postgres.md`.

## Tests and CI

```bash
npm test
npm run typecheck
npm run lint
npm run test:e2e
```

`npm run test:e2e` seeds a throwaway SQLite file (`prisma/e2e.db`), starts the app on port 3001, and runs the Playwright journeys for search, showing claim, auth, dispatch, CASL, and API health. The suite stays in demo mode and does not need Resend, Twilio, or Turnstile keys.

GitHub Actions (`.github/workflows/ci.yml`) installs dependencies, migrates and seeds a throwaway SQLite file, then runs the tests, the typecheck, the linter, and a production build. A separate job builds the app again and runs the Playwright suite against `next start`.

## Roadmap

- Live NSAR IDX feed behind the listing data-source adapter, after brokerage approval. Do not scrape ViewPoint or Property Online.
- Payments
- E-sign
- A mobile app
- An inspection partner API, so a request becomes a real order instead of a status on this file

## Limits

- Local development still uses one SQLite file, now in WAL mode. Production should use PostgreSQL. Slot locks from the P0 work still serialize the same agent hour.
- Licence numbers are not checked with the Nova Scotia Real Estate Commission.
- Advice notes are general education for the demo. They are not legal, tax, lending, or insurance advice.
- Re-running the seed deletes showings, purchase files, and any buyer who registered after setup.

## License

[MIT](LICENSE). Copyright (c) 2026 Milan Gonda.
