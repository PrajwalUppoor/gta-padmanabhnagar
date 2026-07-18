import pg from 'pg';
const { Client } = pg;
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

const rawConnUrl = process.env.SUPABSE_CONNECTION_URL || '';
const dbPass = process.env.SUPABASE_DB_PASS || '';
const connectionString = rawConnUrl.replace('[YOUR-PASSWORD]', dbPass);

if (!connectionString) {
  console.error("Connection string is missing! Please check .env file.");
  process.exit(1);
}

const sqlSchema = `
-- ============================================
-- NEW TABLES (additive — keeps existing data)
-- ============================================

-- Street View multi-angle cache
CREATE TABLE IF NOT EXISTS streetview_cache (
    id TEXT PRIMARY KEY,
    building_id TEXT,
    lat NUMERIC NOT NULL,
    lng NUMERIC NOT NULL,
    heading NUMERIC NOT NULL,
    pitch NUMERIC DEFAULT 10,
    fov NUMERIC DEFAULT 90,
    pano_id TEXT,
    base64_data TEXT NOT NULL,
    image_width INTEGER DEFAULT 640,
    image_height INTEGER DEFAULT 640,
    wall_index INTEGER DEFAULT 0,
    fetched_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sv_building ON streetview_cache(building_id);

-- Google Places data
CREATE TABLE IF NOT EXISTS places (
    id TEXT PRIMARY KEY,
    display_name TEXT,
    display_name_kn TEXT,
    primary_type TEXT,
    types TEXT[],
    lat NUMERIC NOT NULL,
    lng NUMERIC NOT NULL,
    rating NUMERIC,
    opening_hours JSONB,
    formatted_address TEXT,
    photo_references TEXT[],
    matched_building_id TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_places_location ON places(lat, lng);
CREATE INDEX IF NOT EXISTS idx_places_type ON places(primary_type);
CREATE INDEX IF NOT EXISTS idx_places_building ON places(matched_building_id);

-- Place photos cache
CREATE TABLE IF NOT EXISTS place_photos (
    id TEXT PRIMARY KEY,
    place_id TEXT,
    photo_reference TEXT NOT NULL,
    base64_data TEXT,
    width INTEGER,
    height INTEGER,
    attribution TEXT,
    fetched_at TIMESTAMP DEFAULT NOW()
);

-- Elevation grid for terrain heightmap
CREATE TABLE IF NOT EXISTS elevation_grid (
    id SERIAL PRIMARY KEY,
    lat NUMERIC NOT NULL,
    lng NUMERIC NOT NULL,
    elevation_m NUMERIC NOT NULL,
    relative_height NUMERIC DEFAULT 0,
    grid_x INTEGER,
    grid_y INTEGER,
    UNIQUE(grid_x, grid_y)
);

CREATE INDEX IF NOT EXISTS idx_elevation_location ON elevation_grid(lat, lng);

-- Traffic infrastructure (signals, bus stops, lamps, speed bumps)
CREATE TABLE IF NOT EXISTS traffic_infrastructure (
    id TEXT PRIMARY KEY,
    infra_type TEXT NOT NULL,
    lat NUMERIC NOT NULL,
    lng NUMERIC NOT NULL,
    properties JSONB DEFAULT '{}',
    nearest_road_id TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_infra_type ON traffic_infrastructure(infra_type);
CREATE INDEX IF NOT EXISTS idx_infra_location ON traffic_infrastructure(lat, lng);

-- Land use zones
CREATE TABLE IF NOT EXISTS land_use (
    id TEXT PRIMARY KEY,
    use_type TEXT NOT NULL,
    geometry JSONB NOT NULL,
    name TEXT,
    properties JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Map tiles for minimap radar
CREATE TABLE IF NOT EXISTS map_tiles (
    id SERIAL PRIMARY KEY,
    zoom INTEGER NOT NULL,
    tile_x INTEGER NOT NULL,
    tile_y INTEGER NOT NULL,
    base64_data TEXT NOT NULL,
    source TEXT DEFAULT 'openstreetmap',
    UNIQUE(zoom, tile_x, tile_y)
);

-- ============================================
-- ADD COLUMNS TO EXISTING buildings TABLE
-- ============================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='buildings' AND column_name='name_kn') THEN
    ALTER TABLE buildings ADD COLUMN name_kn TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='buildings' AND column_name='roof_shape') THEN
    ALTER TABLE buildings ADD COLUMN roof_shape TEXT DEFAULT 'flat';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='buildings' AND column_name='material') THEN
    ALTER TABLE buildings ADD COLUMN material TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='buildings' AND column_name='color_source') THEN
    ALTER TABLE buildings ADD COLUMN color_source TEXT DEFAULT 'procedural';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='buildings' AND column_name='place_id') THEN
    ALTER TABLE buildings ADD COLUMN place_id TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='buildings' AND column_name='place_type') THEN
    ALTER TABLE buildings ADD COLUMN place_type TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='buildings' AND column_name='place_name') THEN
    ALTER TABLE buildings ADD COLUMN place_name TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='buildings' AND column_name='place_rating') THEN
    ALTER TABLE buildings ADD COLUMN place_rating NUMERIC;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='buildings' AND column_name='has_streetview') THEN
    ALTER TABLE buildings ADD COLUMN has_streetview BOOLEAN DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='buildings' AND column_name='streetview_coverage') THEN
    ALTER TABLE buildings ADD COLUMN streetview_coverage INTEGER DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='buildings' AND column_name='facade_quality') THEN
    ALTER TABLE buildings ADD COLUMN facade_quality TEXT DEFAULT 'procedural';
  END IF;
END$$;

-- ============================================
-- ADD COLUMNS TO EXISTING roads TABLE
-- ============================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='roads' AND column_name='surface') THEN
    ALTER TABLE roads ADD COLUMN surface TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='roads' AND column_name='lit') THEN
    ALTER TABLE roads ADD COLUMN lit BOOLEAN DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='roads' AND column_name='sidewalk') THEN
    ALTER TABLE roads ADD COLUMN sidewalk TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='roads' AND column_name='name_kn') THEN
    ALTER TABLE roads ADD COLUMN name_kn TEXT;
  END IF;
END$$;
`;

async function main() {
  console.log("🔧 Connecting to database for schema v2 upgrade...");
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query(sqlSchema);
    console.log("✅ Database schema v2 applied successfully!");
    console.log("   • streetview_cache table created");
    console.log("   • places table created");
    console.log("   • place_photos table created");
    console.log("   • elevation_grid table created");
    console.log("   • traffic_infrastructure table created");
    console.log("   • land_use table created");
    console.log("   • map_tiles table created");
    console.log("   • buildings table enhanced with new columns");
    console.log("   • roads table enhanced with new columns");
  } catch (err) {
    console.error("❌ Database setup failed:", err);
  } finally {
    await client.end();
  }
}

main();
