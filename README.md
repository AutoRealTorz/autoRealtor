# autoRealtor

autoRealtor is a Halifax home-buying demo: a buyer books a showing, the app offers it to an available realtor, and the same file then carries the purchase from offer to closing. It is the real-estate version of requesting a ride. A buyer asks for a time. A nearby licensee who is free accepts and shows the home.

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
| Buyer | Avery Chen | avery@demo.autorealtor.test |
| Realtor | Milan Gonda | milan@demo.autorealtor.test |
| Realtor | Camille Boudreau | camille@demo.autorealtor.test |
| Realtor | Priya Sandhu | priya@demo.autorealtor.test |
| Realtor | Owen MacLeod | owen@demo.autorealtor.test |
| Admin | Riley Quinn | admin@demo.autorealtor.test |

Camille, Priya, Owen, Avery, and Riley are fictional. New visitors can register as buyers. Realtor profiles in this demo are the four sample licensees.

### A path through the product

1. Open **88 Fictional Harbourview** in the South End. Leave the suggested time, which is the next Tuesday–Saturday at 11:00 Atlantic.
2. Sign in as Avery and request the showing. Milan is offered it first: he covers the South End, he is free, and his sample rating is 4.9. Camille is next in line.
3. Sign in as Milan and accept. Decline instead if you want to see the visit move to Camille.
4. Sign back in as Avery. The purchase file has a checklist, short advice notes, and five service bookings (inspection, radon, lawyer, mortgage, insurance). Each service has a status.
5. Change the buy-side rate on the cashback estimate and save it.
6. Sign in as Riley. Admin sees every showing and every service booking.

Other neighbourhoods behave differently on purpose. A weekday in Bedford offers Priya before Owen. Sunday in Bedford offers Owen, because Priya does not work Sundays. The North End sample house matches nobody.

## What it does

- Buyers browse fictional Halifax-area listings or paste an address and a neighbourhood.
- A showing request is matched on service area, a free hour, and then rating, with open workload and review count as tie-breaks.
- The matched realtor accepts or declines. A decline offers the visit to the next person in line.
- After an accept, the buyer gets a checklist and timeline from the showing through offer, conditions, and closing, with an advice note on each step.
- The buyer can request a home inspection, a radon test, a lawyer, a mortgage broker, and an insurance quote, and move each one through requested, scheduled, complete, or cancelled.
- A cashback calculator does price × buy-side commission × 50%. The rate defaults to 2.5% and can be edited. The result is labeled as an estimate.
- Realtors edit the neighbourhoods they cover and their weekly hours.
- Admin can see all showings and service bookings.

## Screenshots

![Homepage with the forest and gold brand and a sample dispatch card](docs/screenshots/home.png)

![A fictional South End listing with the showing form and cashback estimate](docs/screenshots/listing.png)

![A showing matched to Milan Gonda, with Camille Boudreau next in line](docs/screenshots/match.png)

![The buyer checklist, service bookings, and cashback estimate](docs/screenshots/checklist.png)

![The admin view of showings and service bookings](docs/screenshots/admin.png)

## How a showing is matched

The rules live in `src/lib/matching.ts` and do not touch the database, which is why the tests can run without one.

1. The realtor is active and has a licence number on the profile.
2. One of their service areas is the listing neighbourhood. Matching ignores case and extra spaces.
3. Their weekly hours, in `America/Halifax`, cover the whole 60-minute visit. A visit that would run past the end of the window, or past midnight, does not count.
4. They do not already have an offered or accepted visit that overlaps that hour. A visit that starts when the previous one ends is allowed.
5. Sort whoever is left by highest rating, then fewest open assignments, then more reviews, then id, so the order is stable.

The first person is offered the showing. If they decline, the app walks the original queue and skips anyone who is no longer free.

## Cashback estimate

```text
cashback = price × (buy-side rate ÷ 100) × 0.5
```

The rate is a percent. `2.5` means 2.5%, not 2.5 times the price. The result is rounded to the nearest cent. On a $500,000 home at 2.5%, the buy-side commission is $12,500 and the estimated buyer share is $6,250.

This is an estimate. The amount depends on the brokerage agreement and on regulator rules. Rebates must be disclosed and approved by the brokerage and must comply with the Nova Scotia Real Estate Commission (NSREC). This is not legal advice.

The same function, `estimateCashback` in `src/lib/cashback.ts`, powers the public calculator, the listing cards, and the purchase file.

## Architecture

```text
browser
  → Next.js server components and server actions
    → auth cookie (signed JWT, httpOnly)
    → dispatch (rank, offer, accept, decline)
    → Prisma
      → SQLite (prisma/dev.db)
```

| Piece | Choice |
| --- | --- |
| App | Next.js 16, React 19, TypeScript, App Router |
| UI | Tailwind CSS 4. Forest green, gold, cream |
| Data | Prisma 6, SQLite for local development |
| Auth | Email and password. bcrypt hashes. A signed httpOnly cookie via `jose` |
| Tests | Vitest for matching, cashback, and Halifax time |

```text
src/app            pages and server actions
src/components     shared UI
src/lib/matching.ts    pure dispatch ranking
src/lib/cashback.ts    pure estimate
src/lib/dispatch.ts    offers, declines, and the purchase file
src/lib/sample-data.ts fictional listings and realtors
prisma/schema.prisma
prisma/seed.ts
scripts/setup.sh       the one setup command
```

Sessions last 14 days. Server actions check the role and the owner of the record before they change anything. A buyer cannot accept a showing. A realtor cannot open another buyer’s checklist. Admin can read every booking.

There is no payment, no e-sign, and no live listing feed. Service “bookings” update a status on the purchase file. The provider names are fictional.

## Tests and CI

```bash
npm test
npm run typecheck
npm run lint
```

GitHub Actions (`.github/workflows/ci.yml`) installs dependencies, migrates and seeds a throwaway SQLite file, then runs the tests, the typecheck, the linter, and a production build.

## Roadmap

- MLS / CREA DDF listing feed, so pasted addresses and fictional cards can be replaced with real active listings
- Payments
- E-sign
- A mobile app
- An inspection partner API, so a request becomes a real order instead of a status on this file

## Limits

- One SQLite file. Two people booking the same hour at the same moment are not locked against each other.
- Licence numbers are not checked with the Nova Scotia Real Estate Commission.
- Advice notes are general education for the demo. They are not legal, tax, lending, or insurance advice.
- Re-running the seed deletes showings, purchase files, and any buyer who registered after setup.

## License

[MIT](LICENSE). Copyright (c) 2026 Milan Gonda.
