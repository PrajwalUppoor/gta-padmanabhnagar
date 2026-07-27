/**
 * ingest_places_osm.js
 * 
 * Free alternative to Google Places API.
 * Uses OpenStreetMap Overpass API to fetch all named POIs (shops, temples,
 * restaurants, schools, hospitals, banks, etc.) in the Padmanabhanagar
 * bounding box and inserts them into the `places` table.
 */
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
  console.error("Missing connection string!");
  process.exit(1);
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

// Padmanabhanagar bounding box
const south = 12.9038;
const west = 77.5458;
const north = 12.9255;
const east = 77.5670;

function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Map OSM tags to Google Places-compatible primary_type values
 */
function osmTagsToPrimaryType(tags) {
  if (tags.amenity) {
    const map = {
      'restaurant': 'restaurant',
      'fast_food': 'restaurant',
      'cafe': 'cafe',
      'bar': 'bar',
      'place_of_worship': 'hindu_temple',
      'school': 'school',
      'college': 'school',
      'university': 'school',
      'hospital': 'hospital',
      'clinic': 'doctor',
      'pharmacy': 'pharmacy',
      'bank': 'bank',
      'atm': 'atm',
      'fuel': 'gas_station',
      'parking': 'parking',
      'police': 'police',
      'post_office': 'post_office',
      'library': 'library',
      'cinema': 'movie_theater',
      'theatre': 'movie_theater',
      'gym': 'gym',
      'dentist': 'dentist',
      'veterinary': 'veterinary_care',
    };
    return map[tags.amenity] || tags.amenity;
  }
  if (tags.shop) {
    const map = {
      'supermarket': 'supermarket',
      'convenience': 'store',
      'clothes': 'clothing_store',
      'electronics': 'electronics_store',
      'mobile_phone': 'electronics_store',
      'jewelry': 'jewelry_store',
      'bakery': 'bakery',
      'butcher': 'store',
      'hardware': 'hardware_store',
      'furniture': 'furniture_store',
      'beauty': 'beauty_salon',
      'hairdresser': 'beauty_salon',
      'books': 'book_store',
      'florist': 'florist',
      'car_repair': 'car_repair',
      'car': 'car_dealer',
      'optician': 'store',
      'stationery': 'store',
      'department_store': 'department_store',
      'mall': 'shopping_mall',
    };
    return map[tags.shop] || 'store';
  }
  if (tags.tourism) {
    const map = {
      'hotel': 'hotel',
      'guest_house': 'hotel',
      'hostel': 'hotel',
      'museum': 'museum',
    };
    return map[tags.tourism] || 'tourist_attraction';
  }
  if (tags.office) return 'office';
  if (tags.leisure) {
    if (tags.leisure === 'park' || tags.leisure === 'garden') return 'park';
    if (tags.leisure === 'fitness_centre') return 'gym';
    return tags.leisure;
  }
  return 'point_of_interest';
}

async function main() {
  console.log("🏪 OSM Places Data Ingestion (Free — No API Key Required)");
  console.log(`   Bounding box: ${south},${west} → ${north},${east}`);
  console.log("");

  // Build Overpass query for all named amenities, shops, tourism POIs
  const overpassQuery = `
    [out:json][timeout:120];
    (
      node["name"]["amenity"](${south},${west},${north},${east});
      way["name"]["amenity"](${south},${west},${north},${east});
      node["name"]["shop"](${south},${west},${north},${east});
      way["name"]["shop"](${south},${west},${north},${east});
      node["name"]["tourism"](${south},${west},${north},${east});
      way["name"]["tourism"](${south},${west},${north},${east});
      node["name"]["office"](${south},${west},${north},${east});
      way["name"]["office"](${south},${west},${north},${east});
      node["name"]["leisure"](${south},${west},${north},${east});
      way["name"]["leisure"](${south},${west},${north},${east});
    );
    out body center;
  `;

  console.log("  Fetching from Overpass API...");
  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    body: overpassQuery.trim(),
    headers: {
      'Content-Type': 'text/plain',
      'User-Agent': 'GTAPadmanabhnagarPlaces/1.0',
    },
  });

  if (!response.ok) {
    console.error(`❌ Overpass API error: ${response.status}`);
    process.exit(1);
  }

  const data = await response.json();
  const elements = data.elements || [];
  console.log(`  Found ${elements.length} named POIs from OpenStreetMap`);

  // Process elements
  const places = [];
  for (const el of elements) {
    const lat = el.lat || el.center?.lat;
    const lng = el.lon || el.center?.lon;
    if (!lat || !lng) continue;

    const tags = el.tags || {};
    const name = tags.name || '';
    const nameKn = tags['name:kn'] || null;
    if (!name) continue;

    const primaryType = osmTagsToPrimaryType(tags);
    const types = [];
    if (tags.amenity) types.push(tags.amenity);
    if (tags.shop) types.push('shop', tags.shop);
    if (tags.tourism) types.push(tags.tourism);
    if (tags.cuisine) types.push(tags.cuisine);
    if (tags.religion) types.push(tags.religion);

    places.push({
      id: `osm_${el.type}_${el.id}`,
      displayName: name,
      displayNameKn: nameKn,
      primaryType,
      types,
      lat,
      lng,
      address: tags['addr:street'] ? `${tags['addr:housenumber'] || ''} ${tags['addr:street']}`.trim() : null,
    });
  }

  console.log(`  Parsed ${places.length} valid places`);

  // Connect to database and insert
  const client = new Client({ connectionString });
  await client.connect();

  try {
    // Load buildings for matching
    console.log("  Loading buildings for proximity matching...");
    const bldRes = await client.query('SELECT id, geometry FROM buildings');
    const buildings = bldRes.rows.map(b => {
      let geom = b.geometry;
      if (typeof geom === 'string') {
        try { geom = JSON.parse(geom); } catch(e) { return null; }
      }
      if (!geom || geom.length === 0) return null;
      const centroid = {
        lat: geom.reduce((s, p) => s + p.lat, 0) / geom.length,
        lng: geom.reduce((s, p) => s + p.lng, 0) / geom.length,
      };
      return { id: b.id, lat: centroid.lat, lng: centroid.lng };
    }).filter(Boolean);

    console.log(`  Loaded ${buildings.length} buildings for matching`);

    let insertedCount = 0;
    let matchedCount = 0;

    for (const place of places) {
      // Find nearest building within 30m
      let matchedBuildingId = null;
      let bestDist = Infinity;
      for (const bld of buildings) {
        const dist = haversineDistance(place.lat, place.lng, bld.lat, bld.lng);
        if (dist < 30 && dist < bestDist) {
          bestDist = dist;
          matchedBuildingId = bld.id;
        }
      }
      if (matchedBuildingId) matchedCount++;

      await client.query(`
        INSERT INTO places (id, display_name, display_name_kn, primary_type, types, lat, lng, rating, opening_hours, formatted_address, photo_references, matched_building_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        ON CONFLICT (id) DO UPDATE SET
          display_name = EXCLUDED.display_name,
          display_name_kn = EXCLUDED.display_name_kn,
          primary_type = EXCLUDED.primary_type,
          types = EXCLUDED.types,
          matched_building_id = EXCLUDED.matched_building_id
      `, [
        place.id, place.displayName, place.displayNameKn, place.primaryType,
        place.types, place.lat, place.lng, null,
        null, place.address, [], matchedBuildingId
      ]);

      // Update matched building
      if (matchedBuildingId) {
        await client.query(`
          UPDATE buildings
          SET place_id = $1, place_type = $2, place_name = $3
          WHERE id = $4
        `, [place.id, place.primaryType, place.displayName, matchedBuildingId]);
      }

      insertedCount++;
    }

    console.log(`\n✅ OSM Places ingestion complete!`);
    console.log(`   • Inserted: ${insertedCount} places`);
    console.log(`   • Matched to buildings: ${matchedCount}`);
    console.log(`   • Cost: ₹0 (free OSM data)`);

    // Show summary of place types
    const typeSummary = await client.query(`
      SELECT primary_type, COUNT(*) as count
      FROM places
      GROUP BY primary_type
      ORDER BY count DESC
      LIMIT 25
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
