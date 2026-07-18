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
-- Enable PostGIS for geographical queries
CREATE EXTENSION IF NOT EXISTS postgis;

-- Drop existing tables if they exist
DROP TABLE IF EXISTS edit_history CASCADE;
DROP TABLE IF EXISTS game_objects CASCADE;
DROP TABLE IF EXISTS vegetation CASCADE;
DROP TABLE IF EXISTS roads CASCADE;
DROP TABLE IF EXISTS buildings CASCADE;
DROP TABLE IF EXISTS terrain_tiles CASCADE;
DROP TABLE IF EXISTS texture_library CASCADE;
DROP TABLE IF EXISTS asset_metadata CASCADE;

-- ============================================
-- TEXTURE LIBRARY
-- ============================================
CREATE TABLE texture_library (
    id TEXT PRIMARY KEY,
    texture_type TEXT NOT NULL, -- 'facade', 'satellite', 'road', 'procedural'
    base64_data TEXT NOT NULL,
    mime_type TEXT DEFAULT 'image/webp',
    width INTEGER,
    height INTEGER,
    file_size_bytes INTEGER,
    source_api TEXT,
    source_location JSONB,
    usage_count INTEGER DEFAULT 0,
    last_used_at TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_texture_type ON texture_library(texture_type);

-- ============================================
-- BUILDINGS (User-editable)
-- ============================================
CREATE TABLE buildings (
    id TEXT PRIMARY KEY,
    name TEXT,
    geometry JSONB NOT NULL,
    height NUMERIC DEFAULT 10,
    levels INTEGER DEFAULT 3,
    building_type TEXT DEFAULT 'residential',
    facade_texture_id TEXT REFERENCES texture_library(id),
    roof_texture_id TEXT REFERENCES texture_library(id),
    color TEXT DEFAULT '#CCCCCC',
    custom_model_url TEXT,
    material_config JSONB,
    lod_level INTEGER DEFAULT 0,
    bounds JSONB,
    is_enterable BOOLEAN DEFAULT false,
    interior_scene TEXT,
    collision_enabled BOOLEAN DEFAULT true,
    osm_tags JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    last_edited_by TEXT,
    version INTEGER DEFAULT 1,
    parent_version INTEGER
);

CREATE INDEX idx_buildings_type ON buildings(building_type);
CREATE INDEX idx_buildings_bounds ON buildings USING GIN (bounds);

-- ============================================
-- ROADS (User-editable)
-- ============================================
CREATE TABLE roads (
    id TEXT PRIMARY KEY,
    name TEXT,
    geometry JSONB NOT NULL,
    road_type TEXT DEFAULT 'residential',
    lanes INTEGER DEFAULT 2,
    width NUMERIC DEFAULT 8,
    max_speed INTEGER DEFAULT 50,
    texture_id TEXT REFERENCES texture_library(id),
    texture_config JSONB,
    lane_markings JSONB,
    sidewalk_width NUMERIC DEFAULT 1.5,
    traffic_enabled BOOLEAN DEFAULT true,
    traffic_density REAL DEFAULT 0.5,
    spawn_vehicles BOOLEAN DEFAULT true,
    one_way BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    last_edited_by TEXT,
    version INTEGER DEFAULT 1
);

CREATE INDEX idx_roads_type ON roads(road_type);

-- ============================================
-- VEGETATION (User-placeable)
-- ============================================
CREATE TABLE vegetation (
    id TEXT PRIMARY KEY,
    lat NUMERIC NOT NULL,
    lng NUMERIC NOT NULL,
    tree_type TEXT DEFAULT 'generic',
    height NUMERIC DEFAULT 8,
    radius NUMERIC DEFAULT 2,
    billboard_texture_id TEXT REFERENCES texture_library(id),
    model_url TEXT,
    color TEXT DEFAULT '#2d5016',
    user_placed BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    placed_by TEXT
);

CREATE INDEX idx_vegetation_location ON vegetation(lat, lng);
CREATE INDEX idx_vegetation_user_placed ON vegetation(user_placed);

-- ============================================
-- TERRAIN TILES
-- ============================================
CREATE TABLE terrain_tiles (
    id SERIAL PRIMARY KEY,
    tile_x INTEGER NOT NULL,
    tile_y INTEGER NOT NULL,
    zoom_level INTEGER NOT NULL,
    texture_id TEXT REFERENCES texture_library(id),
    bounds JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(tile_x, tile_y, zoom_level)
);

-- ============================================
-- GAME OBJECTS (User-spawnable)
-- ============================================
CREATE TABLE game_objects (
    id TEXT PRIMARY KEY,
    object_type TEXT NOT NULL,
    lat NUMERIC NOT NULL,
    lng NUMERIC NOT NULL,
    altitude NUMERIC DEFAULT 0,
    rotation NUMERIC DEFAULT 0,
    model_name TEXT,
    properties JSONB,
    respawn_time INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    user_placed BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    placed_by TEXT
);

CREATE INDEX idx_game_objects_type ON game_objects(object_type);
CREATE INDEX idx_game_objects_location ON game_objects(lat, lng);

-- ============================================
-- EDIT HISTORY (Audit trail)
-- ============================================
CREATE TABLE edit_history (
    id SERIAL PRIMARY KEY,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    action TEXT NOT NULL,
    changes JSONB,
    edited_by TEXT,
    edited_at TIMESTAMP DEFAULT NOW(),
    previous_state JSONB
);

-- ============================================
-- ASSET METADATA
-- ============================================
CREATE TABLE asset_metadata (
    id SERIAL PRIMARY KEY,
    area_name TEXT DEFAULT 'Padmanabhanagar',
    bounds JSONB,
    total_buildings INTEGER DEFAULT 0,
    total_roads INTEGER DEFAULT 0,
    total_vegetation INTEGER DEFAULT 0,
    total_terrain_tiles INTEGER DEFAULT 0,
    total_textures INTEGER DEFAULT 0,
    total_game_objects INTEGER DEFAULT 0,
    total_storage_bytes BIGINT DEFAULT 0,
    google_api_calls_made INTEGER DEFAULT 0,
    google_api_last_used TIMESTAMP,
    ingestion_started_at TIMESTAMP,
    ingestion_completed_at TIMESTAMP,
    status TEXT DEFAULT 'pending',
    schema_version INTEGER DEFAULT 1,
    last_updated TIMESTAMP DEFAULT NOW()
);

INSERT INTO asset_metadata (area_name, bounds, status) 
VALUES (
    'Padmanabhanagar',
    '{"south": 12.9038, "north": 12.9255, "west": 77.5458, "east": 77.5670}',
    'pending'
) ON CONFLICT DO NOTHING;

-- ============================================
-- HELPER FUNCTIONS & TRIGGERS
-- ============================================

CREATE OR REPLACE FUNCTION get_map_statistics()
RETURNS TABLE(
    category TEXT,
    count BIGINT,
    user_created BIGINT,
    storage_mb NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        'Buildings'::TEXT,
        COUNT(*)::BIGINT,
        0::BIGINT,
        0::NUMERIC
    FROM buildings
    UNION ALL
    SELECT 
        'Roads'::TEXT,
        COUNT(*)::BIGINT,
        0::BIGINT,
        0::NUMERIC
    FROM roads
    UNION ALL
    SELECT 
        'Vegetation'::TEXT,
        COUNT(*)::BIGINT,
        COUNT(*) FILTER (WHERE user_placed = true)::BIGINT,
        0::NUMERIC
    FROM vegetation
    UNION ALL
    SELECT 
        'Game Objects'::TEXT,
        COUNT(*)::BIGINT,
        COUNT(*) FILTER (WHERE user_placed = true)::BIGINT,
        0::NUMERIC
    FROM game_objects
    UNION ALL
    SELECT 
        'Textures'::TEXT,
        COUNT(*)::BIGINT,
        COUNT(*) FILTER (WHERE source_api = 'user_upload')::BIGINT,
        ROUND(COALESCE(SUM(file_size_bytes), 0)::NUMERIC / 1024 / 1024, 2)
    FROM texture_library;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION track_building_update()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO edit_history (entity_type, entity_id, action, changes, previous_state)
    VALUES (
        'building',
        NEW.id,
        'update',
        jsonb_build_object(
            'height', jsonb_build_object('old', OLD.height, 'new', NEW.height),
            'color', jsonb_build_object('old', OLD.color, 'new', NEW.color),
            'building_type', jsonb_build_object('old', OLD.building_type, 'new', NEW.building_type)
        ),
        row_to_json(OLD)::JSONB
    );
    
    NEW.updated_at = NOW();
    NEW.version = OLD.version + 1;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER building_update_trigger
BEFORE UPDATE ON buildings
FOR EACH ROW
EXECUTE FUNCTION track_building_update();

CREATE OR REPLACE FUNCTION track_game_object_changes()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        INSERT INTO edit_history (entity_type, entity_id, action, previous_state)
        VALUES ('game_object', OLD.id, 'delete', row_to_json(OLD)::JSONB);
        RETURN OLD;
    ELSIF TG_OP = 'INSERT' THEN
        INSERT INTO edit_history (entity_type, entity_id, action)
        VALUES ('game_object', NEW.id, 'create');
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO edit_history (entity_type, entity_id, action, changes, previous_state)
        VALUES (
            'game_object',
            NEW.id,
            'update',
            jsonb_build_object(
                'lat', jsonb_build_object('old', OLD.lat, 'new', NEW.lat),
                'lng', jsonb_build_object('old', OLD.lng, 'new', NEW.lng),
                'properties', jsonb_build_object('old', OLD.properties, 'new', NEW.properties)
            ),
            row_to_json(OLD)::JSONB
        );
        NEW.updated_at = NOW();
        RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER game_object_changes_trigger
BEFORE INSERT OR UPDATE OR DELETE ON game_objects
FOR EACH ROW
EXECUTE FUNCTION track_game_object_changes();
`;

async function main() {
  console.log("Connecting to Database to execute schema upgrades...");
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query(sqlSchema);
    console.log("Database schema initialized and triggers registered successfully!");
  } catch (err) {
    console.error("Database setup failed:", err);
  } finally {
    await client.end();
  }
}

main();
