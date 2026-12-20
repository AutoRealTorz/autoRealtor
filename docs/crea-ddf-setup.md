# CREA DDF listing sync

Gondova can ingest live Nova Scotia listing content from the CREA Data Distribution Facility (DDF®) Web API. Until brokerage credentials exist, the app keeps serving the seeded sample listings. The adapter writes into the existing Prisma `Listing` table, so search, maps, and showing requests keep working without a UI change.

This repository is a Keller Williams Select Realty portfolio demo. It is not an official CREA, NSAR, or Keller Williams product. Do not scrape ViewPoint, Property Online, or REALTOR.ca.

## What gets synced

The adapter talks to CREA’s RESO / OData v4 DDF Web API:

- Token: `POST https://identity.crea.ca/connect/token` with `grant_type=client_credentials` and `scope=DDFApi_Read`
- API: `https://ddfapi.realtor.ca/odata/v1`
- Replication: `Property/PropertyReplication()` (or `PropertyReplication(DestinationId=…)`)
- Hydration: `Property('{ListingKey}')`
- Brokerage name: `ListOfficeName` when present, otherwise `Office('{ListOfficeKey}')`

Each listing is upserted by `externalSource=crea-ddf` + `externalKey=ListingKey`. Sample `sample-idx` rows are never updated or deactivated. Removed, sold, expired, or withdrawn DDF rows are marked `SOLD` or `INACTIVE`. Showing history stays attached because listing rows are not deleted.

## 1. Get credentials

CREA issues DDF Web API credentials. There is no self-serve signup.

1. The brokerage (for this project, Keller Williams Select Realty) signs in to the CREA DDF dashboard at [https://ddf.realtor.ca](https://ddf.realtor.ca) with REALTOR.ca SSO.
2. Opt the brokerage into the correct feed:
   - **Member Website Feed** if Gondova will show that brokerage’s own listings.
   - **National Shared Pool** only if the site is approved as a national pool / member website that may show other participants’ listings.
3. Confirm NSAR / Nova Scotia board participation is in place. DDF content originates from the boards; CREA distributes the national feed.
4. If a technology provider operates the site, CREA’s rules still prohibit sharing the brokerage username and password. Use the destination / technology-provider credentials CREA issues for the feed.
5. Copy the issued client id and client secret. Treat them as production secrets.

Until those values exist, leave `DDF_SYNC_ENABLED` unset. Gondova continues to run in demo mode.

## 2. Configure environment

Add the optional variables from `.env.example`:

```bash
DDF_SYNC_ENABLED="true"
CREA_DDF_CLIENT_ID="…"
CREA_DDF_CLIENT_SECRET="…"
CREA_DDF_API_URL="https://ddfapi.realtor.ca/odata/v1"
CREA_DDF_TOKEN_URL="https://identity.crea.ca/connect/token"
CREA_DDF_PROVINCE="NS"
CRON_SECRET="a-long-random-secret"
```

Optional:

- `CREA_DDF_DESTINATION_ID` — use destination-scoped replication when CREA assigns a destination.
- `WORKER_SECRET` — already used by `/api/internal/jobs`; it can also authorize the sync routes.
- `DDF_PROVIDER=fixture` — force the local Nova Scotia fixture instead of the live API.

Apply the additive Prisma fields (`externalSource`, `externalKey`, `lastSyncedAt`, `listingBrokerage`, `SyncRun`) with the normal migrate / `db push` path. Existing demo listings keep `externalSource` null.

## 3. Dry-run before going live

Fixture dry-run (no CREA credentials required):

```bash
npm run ddf:sync -- --fixture --dry-run
```

Live dry-run after credentials are in `.env`:

```bash
DDF_SYNC_ENABLED=true npm run ddf:sync -- --dry-run
```

The command prints inserted / updated / deactivated / skipped / error counts and does not write `Listing` rows.

HTTP dry-run (admin session cookie, `WORKER_SECRET`, or `CRON_SECRET`):

```bash
curl -X POST "https://gondova.ca/api/admin/ddf/sync?dryRun=true" \
  -H "Authorization: Bearer $CRON_SECRET"
```

Review skipped rows. The mapper skips records that are outside Nova Scotia, missing a price or coordinates, or flagged `InternetEntireListingDisplayYN=false`.

## 4. First live sync

```bash
DDF_SYNC_ENABLED=true npm run ddf:sync
```

Or:

```bash
curl -X POST "https://gondova.ca/api/admin/ddf/sync" \
  -H "Authorization: Bearer $CRON_SECRET"
```

Vercel Cron can call `GET /api/cron/ddf-sync` with `Authorization: Bearer $CRON_SECRET`. CREA member and national-pool rules require a refresh at least once every 24 hours, and listing content that is no longer current must come off the site after that refresh. A daily cron is the minimum; more frequent incremental runs are better.

When `DDF_SYNC_ENABLED` is not `true`, the cron route returns a structured skipped result and leaves demo listings unchanged.

## 5. Attribution and display rules

Live DDF content is licensed listing content. Before Gondova shows real MLS® listings, the public site must meet CREA DDF® Policy and Rules and NSREC advertising rules. This backend adapter stores the fields the UI will need (`sellerBrokerage`, `listingBrokerage`, `listingUrl`, photo URLs). Display work is a separate frontend change.

Required display items for member / national-pool websites include:

- Listing brokerage name in readable text beside the listing, without requiring a click.
- “Powered by REALTOR.ca” logo, at least 90px wide, linking to that listing on REALTOR.ca.
- CREA photo watermarks left unaltered.
- MLS® and REALTOR® trademark statements on every page.
- The controlling brokerage name and logo, plus any Nova Scotia brokerage identification NSREC requires.
- Refresh at least every 24 hours, and remove listing content that is no longer current.

Do not alter listing remarks, prices, or photos except as the rules allow. Do not present sample demo listings as live DDF inventory.

Official references:

- [CREA DDF Web API docs](https://ddfapi-docs.realtor.ca/)
- [DDF Policy and Rules](https://support.crea.ca/DDF)
- [REALTOR.ca DDF dashboard](https://ddf.realtor.ca)

## 6. Local fixture

`src/lib/ddf/fixtures/ns-properties.json` is synthetic Nova Scotia RESO-shaped data for CI. It is not a live MLS® extract. Unit tests cover token caching, field mapping, `@odata.nextLink` pagination, idempotent upserts, deactivation, and dry-run.

## 7. Operations notes

- Tokens last about 3600 seconds and are not sliding. The client caches the token and renews before expiry, and retries once after HTTP 401.
- Replication is used instead of deep `$skip` pagination. `$top` is capped at 100. The client follows `@odata.nextLink`.
- HTTP 429 / 5xx responses retry with backoff and honour `Retry-After`.
- `SyncRun` stores each live run’s stats and `ModificationTimestamp` watermark for the next incremental pass.
- Demo seed (`prisma db push` / `prisma db seed`) remains valid: new columns are nullable, and sample listings keep `source=sample-idx`.
