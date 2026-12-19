-- Optional PostGIS setup after the Prisma schema is applied.
-- Bounding-box search already uses btree indexes on Listing(lat, lng).
-- This adds a geography column and GIST index for future ST_Intersects queries.

CREATE EXTENSION IF NOT EXISTS postgis;

ALTER TABLE "Listing" ADD COLUMN IF NOT EXISTS geom geography(Point, 4326);

UPDATE "Listing"
SET geom = ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography
WHERE geom IS NULL;

CREATE INDEX IF NOT EXISTS listing_geom_gix ON "Listing" USING GIST (geom);

CREATE OR REPLACE FUNCTION listing_sync_geom() RETURNS trigger AS $$
BEGIN
  NEW.geom := ST_SetSRID(ST_MakePoint(NEW.lng, NEW.lat), 4326)::geography;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS listing_geom_sync ON "Listing";
CREATE TRIGGER listing_geom_sync
BEFORE INSERT OR UPDATE OF lat, lng ON "Listing"
FOR EACH ROW EXECUTE PROCEDURE listing_sync_geom();
