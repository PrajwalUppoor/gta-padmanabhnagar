import pg from 'pg';
const { Client } = pg;
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

const googleApiKey = process.env.GOOGLE_MAPS_API_KEY;
const rawConnUrl = process.env.SUPABSE_CONNECTION_URL || '';
const dbPass = process.env.SUPABASE_DB_PASS || '';
const connectionString = rawConnUrl.replace('[YOUR-PASSWORD]', dbPass);

if (!connectionString || !googleApiKey) {
  console.error("Missing connection string or Google API key!");
  process.exit(1);
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

// Padmanabhanagar bounding box
const south = 12.9038;
const west = 77.5458;
const north = 12.9255;
const east = 77.5670;

// Grid configuration for Nearby Search
const GRID_ROWS = 5;
const GRID_COLS = 5;
const SEARCH_RADIUS = 200; // meters

function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Generate grid points covering the bounding box
 */
function generateGridPoints() {
  const points = [];
  const latStep = (north - south) / (GRID_ROWS - 1);
  const lngStep = (east - west) / (GRID_COLS - 1);

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      points.push({
        lat: south + r * latStep,
        lng: west + c * lngStep,
      });
    }
  }
  return points;
}

/**
 * Fetch places near a point using Google Places API (New)
 */
async function fetchNearbyPlaces(lat, lng) {
  try {
    const response = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': googleApiKey,
        'X-Goog-FieldMask': [
          'places.id',
          'places.displayName',
          'places.types',
          'places.primaryType',
          'places.location',
          'places.rating',
          'places.regularOpeningHours',
          'places.formattedAddress',
          'places.photos',
        ].join(','),
      },
      body: JSON.stringify({
        maxResultCount: 20,
        locationRestriction: {
          circle: {
            center: { latitude: lat, longitude: lng },
            radius: SEARCH_RADIUS,
          },
        },
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      console.log(`   ⚠️  Places API error: ${response.status} - ${text.slice(0, 100)}`);
      return [];
    }

    const data = await response.json();
    return data.places || [];
  } catch (err) {
    console.log(`   ⚠️  Fetch error: ${err.message}`);
    return [];
  }
}

/**
 * Match a place to the nearest building in the database
 */
async function matchPlaceToBuilding(client, placeLat, placeLng) {
  // Find buildings within ~30m
  const latDelta = 0.0003; // ~33m
  const lngDelta = 0.0004;

  const result = await client.query(`
    SELECT id, geometry FROM buildings
    WHERE bounds IS NOT NULL
    AND (bounds->>'minLat')::numeric < $1 + $2
    AND (bounds->>'maxLat')::numeric > $1 - $2
    AND (bounds->>'minLng')::numeric < $3 + $4
    AND (bounds->>'maxLng')::numeric > $3 - $4
    LIMIT 5
  `, [placeLat, latDelta, placeLng, lngDelta]);

  if (result.rows.length === 0) return null;

  let bestId = null;
  let bestDist = Infinity;

  for (const row of result.rows) {
    const geom = typeof row.geometry === 'string' ? JSON.parse(row.geometry) : row.geometry;
    const centroid = {
      lat: geom.reduce((s, p) => s + p.lat, 0) / geom.length,
      lng: geom.reduce((s, p) => s + p.lng, 0) / geom.length,
    };
    const dist = haversineDistance(placeLat, placeLng, centroid.lat, centroid.lng);
    if (dist < 30 && dist < bestDist) {
      bestDist = dist;
      bestId = row.id;
    }
  }

  return bestId;
}

async function main() {
  console.log("🏪 Google Places Data Ingestion");
  console.log(`   Grid: ${GRID_ROWS}×${GRID_COLS} = ${GRID_ROWS * GRID_COLS} scan points`);
  console.log(`   Search radius: ${SEARCH_RADIUS}m`);
  console.log("");

  const client = new Client({ connectionString });
  await client.connect();

  try {
    const gridPoints = generateGridPoints();
    const allPlaces = new Map(); // Deduplicate by place ID
    let apiCalls = 0;

    for (let i = 0; i < gridPoints.length; i++) {
      const pt = gridPoints[i];
      console.log(`  [${i + 1}/${gridPoints.length}] Scanning (${pt.lat.toFixed(4)}, ${pt.lng.toFixed(4)})...`);

      const places = await fetchNearbyPlaces(pt.lat, pt.lng);
      apiCalls++;

      for (const place of places) {
        if (!allPlaces.has(place.id)) {
          allPlaces.set(place.id, place);
        }
      }

      console.log(`     Found ${places.length} places (total unique: ${allPlaces.size})`);
      await sleep(300); // Rate limit
    }

    console.log(`\n📊 Total unique places found: ${allPlaces.size}`);
    console.log(`   API calls used: ${apiCalls}`);

    // Insert places and match to buildings
    let matchedCount = 0;
    let insertedCount = 0;

    for (const [placeId, place] of allPlaces) {
      const displayName = place.displayName?.text || 'Unknown';
      const displayNameKn = place.displayName?.languageCode === 'kn' ? displayName : null;
      const primaryType = place.primaryType || (place.types?.[0]) || 'unknown';
      const lat = place.location?.latitude;
      const lng = place.location?.longitude;
      const rating = place.rating || null;
      const openingHours = place.regularOpeningHours ? JSON.stringify(place.regularOpeningHours) : null;
      const address = place.formattedAddress || null;
      const photoRefs = (place.photos || []).map(p => p.name).slice(0, 3);

      if (!lat || !lng) continue;

      // Match to nearest building
      const matchedBuildingId = await matchPlaceToBuilding(client, lat, lng);
      if (matchedBuildingId) matchedCount++;

      // Insert into places table
      await client.query(`
        INSERT INTO places (id, display_name, display_name_kn, primary_type, types, lat, lng, rating, opening_hours, formatted_address, photo_references, matched_building_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        ON CONFLICT (id) DO UPDATE SET
          display_name = EXCLUDED.display_name,
          primary_type = EXCLUDED.primary_type,
          types = EXCLUDED.types,
          rating = EXCLUDED.rating,
          matched_building_id = EXCLUDED.matched_building_id
      `, [
        placeId, displayName, displayNameKn, primaryType,
        place.types || [], lat, lng, rating,
        openingHours, address, photoRefs, matchedBuildingId
      ]);

      // Update matched building
      if (matchedBuildingId) {
        await client.query(`
          UPDATE buildings
          SET place_id = $1, place_type = $2, place_name = $3, place_rating = $4
          WHERE id = $5
        `, [placeId, primaryType, displayName, rating, matchedBuildingId]);
      }

      insertedCount++;
    }

    console.log(`\n✅ Places ingestion complete!`);
    console.log(`   • Inserted: ${insertedCount} places`);
    console.log(`   • Matched to buildings: ${matchedCount}`);
    console.log(`   • API calls: ${apiCalls}`);

    // Show summary of place types
    const typeSummary = await client.query(`
      SELECT primary_type, COUNT(*) as count
      FROM places
      GROUP BY primary_type
      ORDER BY count DESC
      LIMIT 20
    `);
    console.log("\n📋 Place types found:");
    for (const row of typeSummary.rows) {
      console.log(`   ${row.primary_type}: ${row.count}`);
    }

  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    await client.end();
  }
}

main();
