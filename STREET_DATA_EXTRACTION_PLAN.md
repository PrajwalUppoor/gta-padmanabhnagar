# 🏗️ Detailed Plan: Padmanabhanagar Street-Level Data Extraction & 3D Reconstruction

> **Goal**: Make the in-game Padmanabhanagar look as close to Google Street View as possible by extracting maximum data from Google Maps APIs + OpenStreetMap, storing everything in Supabase, and rendering it in Three.js.

---

## 📊 Current State vs Target

```
CURRENT (what we have):
├── OSM building outlines (polygons) ✅
├── OSM road network (lines) ✅
├── OSM trees (points) ✅
├── Street View images for 10 buildings (1 angle only) ✅
├── Procedural textures (generic) ✅
├── Flat terrain (no elevation) ❌
├── No business names/types from Google ❌
├── No place photos ❌
├── No road surface details ❌
├── No elevation/terrain height ❌
├── No street signs or landmarks ❌
└── No satellite ground texture ❌

TARGET (what Google Street View shows):
├── Building facades with real textures (4 angles) 🎯
├── Business names on storefronts (Kannada + English) 🎯
├── Correct building colors from photos 🎯
├── Street-level details (signs, poles, dividers) 🎯
├── Terrain elevation (slopes, hills) 🎯
├── Satellite ground texture (for terrain realism) 🎯
├── Place types (temple, shop, restaurant, school) 🎯
├── Place photos (building frontage) 🎯
├── Road width, lanes, surface type 🎯
└── Named landmarks positioned correctly 🎯
```

---

## 🗺️ Data Sources & What We Extract From Each

### Source 1: OpenStreetMap Overpass API (FREE — No API Key)

**Already using** ✅ but we can extract MORE data:

| Data Point | Current | Enhanced |
|-----------|---------|----------|
| Building outline (polygon) | ✅ | ✅ |
| Building height | ✅ (from `building:levels`) | ✅ + `height`, `min_height`, `roof:shape` |
| Building name | ✅ (basic) | ✅ + `name:kn` (Kannada name) |
| Building type | ✅ (basic) | ✅ + `amenity`, `shop`, `tourism`, `office`, `craft` |
| Building color | ❌ Random | ✅ `building:colour`, `building:material` |
| Roof type | ❌ | ✅ `roof:shape` (flat/gabled/hipped/dome) |
| Road name | ✅ (basic) | ✅ + `name:kn`, `ref` (road number) |
| Road type | ✅ | ✅ + `surface`, `lanes`, `maxspeed`, `lit`, `sidewalk` |
| Road width | ❌ | ✅ `width`, `lanes` |
| One-way | ❌ | ✅ `oneway` |
| Traffic signals | ❌ | ✅ `highway=traffic_signals` nodes |
| Bus stops | ❌ | ✅ `highway=bus_stop` nodes |
| Speed bumps | ❌ | ✅ `traffic_calming=bump` nodes |
| Temples | ❌ | ✅ `amenity=place_of_worship` |
| Schools | ❌ | ✅ `amenity=school` |
| Hospitals | ❌ | ✅ `amenity=hospital` / `clinic` |
| ATMs | ❌ | ✅ `amenity=atm` |
| Fuel stations | ❌ | ✅ `amenity=fuel` |
| Parks | ❌ | ✅ `leisure=park` / `garden` |
| Water bodies | ❌ | ✅ `natural=water` |
| Parking areas | ❌ | ✅ `amenity=parking` |
| Walls/fences | ❌ | ✅ `barrier=wall` / `fence` |
| Street lights | ❌ | ✅ `highway=street_lamp` nodes |
| Power lines | ✅ (procedural) | ✅ `power=line` ways |
| Footpaths | ❌ | ✅ `highway=footway` / `path` |

**Enhanced Overpass Query:**

```
[out:json][timeout:120];
(
  // Buildings
  way["building"](12.9038,77.5458,12.9255,77.5670);
  relation["building"](12.9038,77.5458,12.9255,77.5670);
  
  // Roads (all types)
  way["highway"](12.9038,77.5458,12.9255,77.5670);
  
  // Trees
  node["natural"="tree"](12.9038,77.5458,12.9255,77.5670);
  
  // Points of Interest
  node["amenity"](12.9038,77.5458,12.9255,77.5670);
  way["amenity"](12.9038,77.5458,12.9255,77.5670);
  node["shop"](12.9038,77.5458,12.9255,77.5670);
  way["shop"](12.9038,77.5458,12.9255,77.5670);
  
  // Leisure & Parks
  way["leisure"](12.9038,77.5458,12.9255,77.5670);
  
  // Traffic infrastructure
  node["highway"="traffic_signals"](12.9038,77.5458,12.9255,77.5670);
  node["highway"="bus_stop"](12.9038,77.5458,12.9255,77.5670);
  node["traffic_calming"](12.9038,77.5458,12.9255,77.5670);
  node["highway"="street_lamp"](12.9038,77.5458,12.9255,77.5670);
  
  // Barriers (compound walls, fences)
  way["barrier"](12.9038,77.5458,12.9255,77.5670);
  
  // Power infrastructure
  way["power"="line"](12.9038,77.5458,12.9255,77.5670);
  node["power"="tower"](12.9038,77.5458,12.9255,77.5670);
  
  // Water bodies
  way["natural"="water"](12.9038,77.5458,12.9255,77.5670);
  
  // Land use
  way["landuse"](12.9038,77.5458,12.9255,77.5670);
);
out body geom;
```

---

### Source 2: Google Street View Static API ($7/1000 requests, 10K free/month)

**Current**: Fetches 1 image per building (10 buildings only, heading=0°)

**Enhanced**: Fetch 4 angles per building + road-level panoramas

#### Building Facade Textures (4-Angle Capture)

For each building, fetch images from **4 compass headings** aimed at each side:

```
Per Building (4 API calls):
├── Front:  heading = facing_angle + 0°
├── Right:  heading = facing_angle + 90°
├── Back:   heading = facing_angle + 180°
└── Left:   heading = facing_angle + 270°

Parameters:
├── size=640x640 (max free resolution)
├── fov=90 (field of view)
├── pitch=10 (slight upward tilt to capture full height)
├── source=outdoor (prefer outdoor imagery)
└── location=<building centroid lat,lng>
```

**Smart Facade Direction Calculation:**
Instead of fixed N/S/E/W headings, calculate the actual facing direction of each building wall based on its polygon geometry. This ensures the texture aligns with the correct wall.

```javascript
// Calculate heading from building centroid toward the midpoint of each wall segment
function getWallFacingHeading(wallStart, wallEnd, centroid) {
  const wallMid = { 
    lat: (wallStart.lat + wallEnd.lat) / 2, 
    lng: (wallStart.lng + wallEnd.lng) / 2 
  };
  // Heading from centroid toward wall midpoint = outward-facing direction
  const dLng = wallMid.lng - centroid.lng;
  const dLat = wallMid.lat - centroid.lat;
  const heading = Math.atan2(dLng, dLat) * (180 / Math.PI);
  return (heading + 360) % 360;
}
```

#### Road Corridor Panoramas

Capture images every **50 meters along each major road** to get:
- Street-level ground color
- Nearby building appearances
- Road surface condition
- Signage visibility

```
Road Panorama Sampling:
├── Walk along road geometry
├── Every 50m, capture heading=road_forward_direction
├── size=640x320 (wider format for street context)
├── fov=120 (wide angle)
├── pitch=0 (straight ahead)
└── Store as road segment contextual texture
```

#### API Budget Estimation

```
Budget Calculation:
├── ~500 buildings × 4 angles = 2,000 Street View requests
├── ~150 roads × avg 5 samples = 750 road requests
├── Total: ~2,750 requests
│
├── Free tier: 10,000/month ← We stay within free tier! ✅
├── Cost if over: $7/1000 = ~$19.25 total
│
├── But we can PRIORITIZE:
│   ├── Named buildings (have name tag): ~80 × 4 = 320 requests
│   ├── Commercial buildings: ~120 × 4 = 480 requests
│   ├── Named roads only: ~30 × 5 = 150 requests
│   └── Total priority batch: ~950 requests ← well within free tier
└── Run remaining buildings in second batch next month
```

#### Pre-Check with Metadata API (Free)

Before fetching the actual image, use the Street View Metadata API to check if coverage exists at that location. This avoids wasting quota on locations with no Street View.

```
GET https://maps.googleapis.com/maps/api/streetview/metadata
    ?location=12.9150,77.5560
    &key=YOUR_API_KEY

Response: { "status": "OK", "pano_id": "...", ... }
// Only fetch image if status === "OK"
```

---

### Source 3: Google Places API — Nearby Search (New) (Free tier available)

Get real business names, types, ratings, and photos for shops and landmarks.

#### What We Extract

| Field | Use In Game |
|-------|------------|
| `displayName` | Building signboard text |
| `displayName.languageCode` | Detect Kannada vs English name |
| `types` | Building type classification (shop, restaurant, temple...) |
| `photos` | Alternative facade texture |
| `rating` | NPC dialogue reference ("Great chai shop, 4.5 stars!") |
| `regularOpeningHours` | Shop open/closed state based on game time |
| `primaryType` | Single best type for the building |
| `formattedAddress` | Street name context |

#### Scanning Strategy

Divide Padmanabhanagar into a **grid of circles** and do Nearby Search at each:

```
Grid Scanning Pattern:
┌─────────────────────────────────────┐
│  ○ ─ ─ ○ ─ ─ ○ ─ ─ ○ ─ ─ ○       │  ← Row 1 (5 points)
│                                     │
│  ○ ─ ─ ○ ─ ─ ○ ─ ─ ○ ─ ─ ○       │  ← Row 2
│                                     │
│  ○ ─ ─ ○ ─ ─ ○ ─ ─ ○ ─ ─ ○       │  ← Row 3
│                                     │
│  ○ ─ ─ ○ ─ ─ ○ ─ ─ ○ ─ ─ ○       │  ← Row 4
│                                     │
│  ○ ─ ─ ○ ─ ─ ○ ─ ─ ○ ─ ─ ○       │  ← Row 5
└─────────────────────────────────────┘

Each ○ = Nearby Search call with radius=200m
Grid spacing: ~400m apart (slight overlap ensures full coverage)
Grid size: 5×5 = 25 API calls
Types searched per point: "restaurant", "store", "temple", "school", "hospital", "bank", "atm"
```

#### API Request

```bash
POST https://places.googleapis.com/v1/places:searchNearby

Headers:
  X-Goog-Api-Key: YOUR_KEY
  X-Goog-FieldMask: places.displayName,places.types,places.primaryType,
                     places.location,places.photos,places.rating,
                     places.regularOpeningHours,places.formattedAddress

Body:
{
  "maxResultCount": 20,
  "locationRestriction": {
    "circle": {
      "center": { "latitude": 12.9150, "longitude": 77.5560 },
      "radius": 200.0
    }
  }
}
```

#### Matching Places to Buildings

After fetching places, match each place to the nearest OSM building polygon by comparing the place's lat/lng to building centroids:

```javascript
function matchPlaceToBuilding(place, buildings) {
  let bestMatch = null;
  let bestDist = Infinity;
  
  for (const bld of buildings) {
    const centroid = getCentroid(bld.geometry);
    const dist = haversineDistance(
      place.location.latitude, place.location.longitude,
      centroid.lat, centroid.lng
    );
    // Match if within 30 meters
    if (dist < 30 && dist < bestDist) {
      bestDist = dist;
      bestMatch = bld;
    }
  }
  return bestMatch;
}
```

---

### Source 4: Google Elevation API (Free tier available)

Get terrain height data to create a 3D heightmap instead of a flat plane.

#### Terrain Grid Sampling

```
Elevation Grid:
├── Sample area: 12.9038-12.9255 lat × 77.5458-77.5670 lng
├── Grid resolution: 50×50 = 2,500 elevation points
├── Can batch up to 512 locations per request
├── Total requests: 5 API calls
├── Creates a heightmap texture for terrain displacement
│
├── Request format:
│   GET https://maps.googleapis.com/maps/api/elevation/json
│       ?locations=12.9038,77.5458|12.9042,77.5458|...
│       &key=YOUR_API_KEY
│
└── Response gives elevation in meters above sea level
    (Padmanabhanagar is ~900m above sea level)
    We normalize to relative heights (0 = lowest point)
```

#### Usage in Three.js

```javascript
// Create terrain mesh from elevation grid
const geometry = new THREE.PlaneGeometry(mapWidth, mapHeight, 49, 49);
const vertices = geometry.attributes.position.array;
for (let i = 0; i < elevationGrid.length; i++) {
  vertices[i * 3 + 2] = elevationGrid[i].relativeHeight; // Z = height
}
geometry.computeVertexNormals();
```

---

### Source 5: OpenStreetMap Tile Server (FREE — for minimap/radar)

For the radar minimap, use actual Padmanabhanagar map tiles:

```
Tile URL: https://tile.openstreetmap.org/{z}/{x}/{y}.png
Zoom 16-17 gives excellent street-level detail
Pre-download 4-9 tiles covering the area
Store as base64 in Supabase or as static files
```

---

## 🗄️ Enhanced Supabase Database Schema

### New Tables Needed

```sql
-- ============================================
-- PLACES (from Google Places API)
-- ============================================
CREATE TABLE places (
    id TEXT PRIMARY KEY,                    -- Google place_id
    display_name TEXT,                      -- English name
    display_name_kn TEXT,                   -- Kannada name (if available)
    primary_type TEXT,                      -- e.g., "restaurant", "temple"
    types TEXT[],                           -- All types array
    lat NUMERIC NOT NULL,
    lng NUMERIC NOT NULL,
    rating NUMERIC,                         -- Google rating (1-5)
    opening_hours JSONB,                    -- Operating hours
    formatted_address TEXT,
    photo_references TEXT[],                -- Google photo references
    matched_building_id TEXT REFERENCES buildings(id), -- Linked OSM building
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_places_location ON places(lat, lng);
CREATE INDEX idx_places_type ON places(primary_type);
CREATE INDEX idx_places_building ON places(matched_building_id);

-- ============================================
-- PLACE PHOTOS (from Google Places Photos API)
-- ============================================
CREATE TABLE place_photos (
    id TEXT PRIMARY KEY,
    place_id TEXT REFERENCES places(id),
    photo_reference TEXT NOT NULL,
    base64_data TEXT,                       -- Cached photo as base64
    width INTEGER,
    height INTEGER,
    attribution TEXT,
    fetched_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- ELEVATION GRID (from Google Elevation API)
-- ============================================
CREATE TABLE elevation_grid (
    id SERIAL PRIMARY KEY,
    lat NUMERIC NOT NULL,
    lng NUMERIC NOT NULL,
    elevation_m NUMERIC NOT NULL,           -- Meters above sea level
    relative_height NUMERIC DEFAULT 0,      -- Relative to lowest point
    grid_x INTEGER,                         -- Grid column index
    grid_y INTEGER,                         -- Grid row index
    UNIQUE(grid_x, grid_y)
);

CREATE INDEX idx_elevation_location ON elevation_grid(lat, lng);

-- ============================================
-- STREET VIEW CACHE (enhanced from texture_library)
-- ============================================
CREATE TABLE streetview_cache (
    id TEXT PRIMARY KEY,
    building_id TEXT REFERENCES buildings(id),
    lat NUMERIC NOT NULL,
    lng NUMERIC NOT NULL,
    heading NUMERIC NOT NULL,               -- 0-360 compass heading
    pitch NUMERIC DEFAULT 10,
    fov NUMERIC DEFAULT 90,
    pano_id TEXT,                            -- Google panorama ID
    base64_data TEXT NOT NULL,               -- Cached image
    image_width INTEGER DEFAULT 640,
    image_height INTEGER DEFAULT 640,
    wall_index INTEGER,                     -- Which wall of the building (0-3)
    fetched_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_sv_building ON streetview_cache(building_id);
CREATE INDEX idx_sv_heading ON streetview_cache(heading);

-- ============================================
-- TRAFFIC INFRASTRUCTURE (from OSM)
-- ============================================
CREATE TABLE traffic_infrastructure (
    id TEXT PRIMARY KEY,
    infra_type TEXT NOT NULL,               -- 'traffic_signal', 'bus_stop', 'speed_bump', 'street_lamp'
    lat NUMERIC NOT NULL,
    lng NUMERIC NOT NULL,
    properties JSONB,                       -- e.g., bus route names, lamp type
    nearest_road_id TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_infra_type ON traffic_infrastructure(infra_type);
CREATE INDEX idx_infra_location ON traffic_infrastructure(lat, lng);

-- ============================================
-- LAND USE ZONES (from OSM)
-- ============================================
CREATE TABLE land_use (
    id TEXT PRIMARY KEY,
    use_type TEXT NOT NULL,                 -- 'residential', 'commercial', 'park', 'industrial'
    geometry JSONB NOT NULL,
    name TEXT,
    properties JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- MAP TILES (for minimap radar)
-- ============================================
CREATE TABLE map_tiles (
    id SERIAL PRIMARY KEY,
    zoom INTEGER NOT NULL,
    tile_x INTEGER NOT NULL,
    tile_y INTEGER NOT NULL,
    base64_data TEXT NOT NULL,
    source TEXT DEFAULT 'openstreetmap',
    UNIQUE(zoom, tile_x, tile_y)
);
```

### Enhanced `buildings` Table Columns

```sql
ALTER TABLE buildings ADD COLUMN IF NOT EXISTS 
    name_kn TEXT,                    -- Kannada name
    roof_shape TEXT DEFAULT 'flat',  -- flat, gabled, hipped, dome
    material TEXT,                   -- concrete, brick, stone
    color_source TEXT,               -- 'osm_tag', 'streetview_extracted', 'procedural'
    place_id TEXT,                   -- Linked Google Place ID
    place_type TEXT,                 -- From Google Places
    place_name TEXT,                 -- Business name from Google
    place_rating NUMERIC,           -- Google rating
    has_streetview BOOLEAN DEFAULT false,
    streetview_coverage INTEGER DEFAULT 0,  -- Number of angles captured (0-4)
    facade_quality TEXT DEFAULT 'procedural'; -- 'streetview', 'place_photo', 'procedural'
```

---

## 🔧 Enhanced Ingestion Pipeline

### Script 1: `ingest_osm_enhanced.js` (Replaces current `ingest_map_data.js`)

```
Step-by-step flow:
┌─────────────────────────────────────────────┐
│ 1. Fetch enhanced OSM data (bigger query)   │
│    • Buildings + roof shape + material       │
│    • Roads + width + lanes + surface         │
│    • All POIs (amenity, shop, tourism)       │
│    • Traffic signals, bus stops, lamps       │
│    • Land use zones                          │
│    • Barriers (walls, fences)                │
│    • Water bodies                            │
├─────────────────────────────────────────────┤
│ 2. Parse and categorize all elements         │
│    • Buildings → buildings table             │
│    • Roads → roads table (enhanced)          │
│    • Trees → vegetation table                │
│    • POIs → traffic_infrastructure table     │
│    • Land use → land_use table               │
├─────────────────────────────────────────────┤
│ 3. Calculate building metadata               │
│    • Centroid coordinates                    │
│    • Bounding box                            │
│    • Wall segments + facing headings         │
│    • Roof type from tags                     │
│    • Color from building:colour tag          │
├─────────────────────────────────────────────┤
│ 4. Batch insert all data to Supabase         │
│    • 100 records per batch                   │
│    • Upsert (ON CONFLICT DO UPDATE)          │
└─────────────────────────────────────────────┘
```

---

### Script 2: `ingest_streetview.js` (NEW — Street View facade capture)

```
Step-by-step flow:
┌─────────────────────────────────────────────┐
│ 1. Query all buildings from Supabase         │
│    • Prioritize: named buildings first       │
│    • Then: commercial/shop buildings         │
│    • Then: all remaining buildings           │
├─────────────────────────────────────────────┤
│ 2. For each building:                        │
│    a. Check metadata API (is SV available?)  │
│    b. If yes, calculate wall-facing headings │
│    c. Fetch 4 images (one per wall side)     │
│    d. Store each in streetview_cache table   │
│    e. Update building.has_streetview = true  │
│    f. Rate limit: 200ms delay between calls  │
├─────────────────────────────────────────────┤
│ 3. Progress tracking                         │
│    • Log: [45/500] Building "SBI Bank" ✓     │
│    • Skip if already in cache                │
│    • Resume-friendly (checks existing data)  │
├─────────────────────────────────────────────┤
│ 4. Budget guard                              │
│    • Track API calls made this run           │
│    • Stop at configurable limit (default 2000)│
│    • Can run in multiple sessions            │
└─────────────────────────────────────────────┘
```

---

### Script 3: `ingest_places.js` (NEW — Google Places business data)

```
Step-by-step flow:
┌─────────────────────────────────────────────┐
│ 1. Create 5×5 grid over Padmanabhanagar     │
│    • 25 center points, radius 200m each     │
├─────────────────────────────────────────────┤
│ 2. For each grid point:                      │
│    a. POST /v1/places:searchNearby           │
│    b. Request: displayName, types, location  │
│       photos, rating, openingHours           │
│    c. Parse all places in response           │
├─────────────────────────────────────────────┤
│ 3. Deduplicate places (same place_id)        │
├─────────────────────────────────────────────┤
│ 4. Match each place to nearest building      │
│    • Use haversine distance < 30m            │
│    • Update building record with:            │
│      - place_name                            │
│      - place_type                            │
│      - place_rating                          │
├─────────────────────────────────────────────┤
│ 5. Fetch place photos for top 50 places      │
│    • Store in place_photos table as base64   │
│    • Use as alternative facade texture       │
├─────────────────────────────────────────────┤
│ 6. Insert all places into places table       │
└─────────────────────────────────────────────┘
```

---

### Script 4: `ingest_elevation.js` (NEW — Terrain heightmap)

```
Step-by-step flow:
┌─────────────────────────────────────────────┐
│ 1. Create 50×50 grid over bounding box      │
│    • 2,500 sample points                    │
├─────────────────────────────────────────────┤
│ 2. Batch into groups of 512                  │
│    • 5 API requests total                   │
├─────────────────────────────────────────────┤
│ 3. For each batch:                           │
│    GET /maps/api/elevation/json              │
│    ?locations=lat1,lng1|lat2,lng2|...        │
├─────────────────────────────────────────────┤
│ 4. Normalize elevations                      │
│    • Find min elevation in dataset           │
│    • relative_height = elevation - min       │
│    • Scale factor for Three.js world units   │
├─────────────────────────────────────────────┤
│ 5. Store in elevation_grid table             │
│    • Each row: lat, lng, elevation, relative │
├─────────────────────────────────────────────┤
│ 6. Generate heightmap image (optional)       │
│    • 50×50 grayscale PNG                    │
│    • White = highest, Black = lowest         │
│    • Store as texture in texture_library     │
└─────────────────────────────────────────────┘
```

---

### Script 5: `ingest_map_tiles.js` (NEW — Minimap radar tiles)

```
Step-by-step flow:
┌─────────────────────────────────────────────┐
│ 1. Calculate tile coordinates for zoom 16    │
│    • lat/lng → tile x,y using Slippy Map    │
├─────────────────────────────────────────────┤
│ 2. Download 3×3 grid of tiles (9 tiles)     │
│    GET https://tile.openstreetmap.org/       │
│        {zoom}/{x}/{y}.png                   │
├─────────────────────────────────────────────┤
│ 3. Convert each PNG to base64               │
├─────────────────────────────────────────────┤
│ 4. Store in map_tiles table                  │
│    • zoom, tile_x, tile_y, base64_data      │
├─────────────────────────────────────────────┤
│ 5. On client: stitch tiles into radar image  │
│    • Draw on canvas, clip to circular shape  │
│    • Center on player position               │
└─────────────────────────────────────────────┘
```

---

## 🎨 Enhanced 3D Rendering Pipeline

### How Street View Images Map to Building Walls

```
Building Polygon (4 walls):
         Wall 0 (North-facing)
    ┌───────────────────────┐
    │                       │
    │  Wall 3     Wall 1    │
    │  (West)     (East)    │
    │                       │
    └───────────────────────┘
         Wall 2 (South-facing)

Each wall gets its own Street View image:
├── Wall 0 → streetview_cache WHERE wall_index=0
├── Wall 1 → streetview_cache WHERE wall_index=1
├── Wall 2 → streetview_cache WHERE wall_index=2
└── Wall 3 → streetview_cache WHERE wall_index=3

Three.js Implementation:
├── ExtrudeGeometry for building shape
├── ShaderMaterial with 4 texture uniforms
├── UV mapping: detect which face → which texture
└── Fallback: procedural texture if no Street View
```

### Building Rendering Priority

```
Texture Selection (in priority order):
1. Street View image (if has_streetview = true)
2. Place photo (if matched place has photo)
3. Color-matched procedural texture:
   a. Use building:colour from OSM tag
   b. Use dominant color extracted from nearby Street View
   c. Use type-based color (temple=yellow, shop=varied, residential=cream)
4. Default procedural texture (last resort)
```

### Shop Signboard Rendering

For buildings with matched Google Places data:

```
Signboard Generation:
├── Create 2D canvas texture dynamically
├── Draw colored rectangle (red/blue/green background)
├── Render place_name in bold text
│   ├── English name: "Sri Lakshmi Medicals"
│   └── Kannada name: "ಶ್ರೀ ಲಕ್ಷ್ಮಿ ಮೆಡಿಕಲ್ಸ್" (if available)
├── Add type icon (🏪 shop, 🍛 restaurant, 🛕 temple)
├── Apply as texture to a plane above shop front
└── Position at building front face, height = ground + 3m
```

### Terrain with Elevation

```
Three.js Heightmap Terrain:
├── PlaneGeometry(mapWidth, mapHeight, gridX-1, gridY-1)
├── Displace vertices using elevation_grid data
├── Color by height:
│   ├── Low areas: Dark soil (#8B4513)
│   ├── Medium: Red laterite (#c4713b)
│   └── High areas: Lighter earth (#d4a76a)
├── Add satellite texture overlay (if available)
└── Terrain geometry serves as ground collision mesh
```

---

## 📊 API Cost Summary

| API | Requests Needed | Free Tier/Month | Estimated Cost |
|-----|----------------|----------------|---------------|
| **OSM Overpass** | 1 | Unlimited (free) | **₹0** |
| **Street View Metadata** | ~500 | Free (metadata only) | **₹0** |
| **Street View Static** | ~2,000 (initial) | 10,000 | **₹0** (within free tier) |
| **Places Nearby Search** | 25 | Free tier included | **₹0** |
| **Places Photos** | ~50 | Free tier included | **₹0** |
| **Elevation API** | 5 | Free tier included | **₹0** |
| **OSM Tiles** | 9 | Unlimited (free) | **₹0** |
| **Total** | **~2,590** | — | **₹0** |

> ✅ **Everything fits within free tiers!** We can run the full pipeline at zero cost for the initial data load.

---

## 🔄 Execution Order

```
Run scripts in this order:

Step 1: Database Schema Update
$ node scripts/setup_database_v2.js
→ Creates new tables (places, elevation_grid, streetview_cache, etc.)

Step 2: Enhanced OSM Ingestion
$ node scripts/ingest_osm_enhanced.js
→ Fetches ALL OSM data (buildings, roads, POIs, traffic infra, land use)
→ ~2-3 minutes runtime

Step 3: Google Places Data
$ node scripts/ingest_places.js
→ Scans 25 grid points, fetches business data
→ Matches places to buildings
→ ~2-5 minutes runtime

Step 4: Street View Facades
$ node scripts/ingest_streetview.js
→ Captures building facades (prioritized order)
→ ~15-30 minutes runtime (rate limited)
→ Can be interrupted and resumed

Step 5: Elevation Data
$ node scripts/ingest_elevation.js
→ 5 API calls for 2,500 elevation points
→ ~30 seconds runtime

Step 6: Minimap Tiles
$ node scripts/ingest_map_tiles.js
→ Downloads 9 OSM tiles for radar minimap
→ ~10 seconds runtime

Step 7: Restart Dev Server
$ npm run dev
→ Enhanced data flows through existing /api/map endpoint
→ Buildings now have Street View textures, place names, elevation
```

---

## 🖥️ Enhanced Vite API Endpoint

Update `/api/map` to return all the new data:

```javascript
// Enhanced /api/map response
{
  buildings: [...],           // With streetview, place data
  roads: [...],               // With width, lanes, surface
  vegetation: [...],          // Trees
  places: [...],              // Google Places business data
  elevation: [...],           // 50×50 heightmap grid
  trafficInfra: [...],        // Signals, bus stops, lamps
  landUse: [...],             // Zones (park, commercial...)
  mapTiles: [...],            // Radar minimap tiles
  gameObjects: [...]          // Spawns
}
```

---

## 📁 Files Created / Modified

| Action | File | Description |
|--------|------|-------------|
| **[NEW]** | `scripts/setup_database_v2.js` | Enhanced schema with all new tables |
| **[NEW]** | `scripts/ingest_osm_enhanced.js` | Replaces `ingest_map_data.js` — full OSM extraction |
| **[NEW]** | `scripts/ingest_streetview.js` | 4-angle Street View facade capture |
| **[NEW]** | `scripts/ingest_places.js` | Google Places business data |
| **[NEW]** | `scripts/ingest_elevation.js` | Terrain heightmap data |
| **[NEW]** | `scripts/ingest_map_tiles.js` | Minimap radar tiles |
| **[MODIFY]** | `vite.config.ts` | Enhanced `/api/map` with new data |
| **[MODIFY]** | `src/three/Space.tsx` | Render heightmap terrain, place signboards, traffic props |
| **[MODIFY]** | `src/ui/App.tsx` | Enhanced minimap with real tiles |

---

## 🎯 Expected Visual Result

```
BEFORE (current):
├── Flat terrain, beige color
├── Generic procedural building textures
├── No business names
├── No traffic signals or bus stops
├── Minimap shows only vector lines
└── All buildings look the same

AFTER (with enhanced data):
├── Terrain with actual elevation (gentle slopes)
├── Buildings with real Street View facade photos
├── Business names on signboards (English + Kannada)
├── Traffic signals at intersections
├── Bus stop shelters at BMTC stops
├── Street lamps along roads
├── Parks with green terrain patches
├── Temple buildings with yellow/orange colors
├── Minimap shows actual OpenStreetMap tiles
├── Road widths match reality (4-lane vs 2-lane)
└── Speed bumps, zebra crossings visible
```

> **The end result will make players feel like they're actually walking/driving through Padmanabhanagar!** 🏘️🇮🇳
