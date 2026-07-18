import pg from 'pg';
const { Client } = pg;
import axios from 'axios';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

const googleApiKey = process.env.GOOGLE_MAPS_API_KEY;
const mapillaryToken = process.env.MAPILLARY_ACCESS_TOKEN;
const streetlensApiUrl = process.env.STREETLENS_API_URL;
const useMapillary = !googleApiKey && !!mapillaryToken;
const useStreetLens = !googleApiKey && !mapillaryToken && !!streetlensApiUrl;
const rawConnUrl = process.env.SUPABSE_CONNECTION_URL || '';
const dbPass = process.env.SUPABASE_DB_PASS || '';
const connectionString = rawConnUrl.replace('[YOUR-PASSWORD]', dbPass);

if (!connectionString) {
  console.error("Missing connection string!");
  process.exit(1);
}

if (!googleApiKey && !mapillaryToken && !streetlensApiUrl) {
  console.error("Missing Google API key, Mapillary Access Token, OR StreetLens API URL in .env!");
  process.exit(1);
}

// Budget guard — max API calls per run
const MAX_API_CALLS = 2000;
let apiCallCount = 0;

// Rate limit delay
const DELAY_MS = 250;
const sleep = ms => new Promise(r => setTimeout(r, ms));

/**
 * Check if Street View panorama exists at a location (Google Maps)
 */
async function checkStreetViewAvailability(lat, lng) {
  try {
    const url = `https://maps.googleapis.com/maps/api/streetview/metadata?location=${lat},${lng}&key=${googleApiKey}`;
    const res = await fetch(url);
    const data = await res.json();
    return data.status === 'OK' ? data.pano_id : null;
  } catch {
    return null;
  }
}

/**
 * Fetch a Street View image from Google Maps and return base64
 */
async function fetchStreetViewImage(lat, lng, heading, pitch = 10, fov = 90, size = '640x640') {
  if (apiCallCount >= MAX_API_CALLS) {
    console.log(`⚠️  Budget guard reached (${MAX_API_CALLS} calls). Stopping.`);
    return null;
  }
  try {
    const url = `https://maps.googleapis.com/maps/api/streetview?size=${size}&location=${lat},${lng}&heading=${heading}&pitch=${pitch}&fov=${fov}&source=outdoor&key=${googleApiKey}`;
    const response = await axios.get(url, { responseType: 'arraybuffer' });
    apiCallCount++;
    const base64 = Buffer.from(response.data, 'binary').toString('base64');
    return `data:image/jpeg;base64,${base64}`;
  } catch (err) {
    return null;
  }
}

/**
 * Fetch open-source street view image from Mapillary Graph API and return base64
 */
async function fetchMapillaryImage(lat, lng) {
  if (apiCallCount >= MAX_API_CALLS) {
    console.log(`⚠️  Budget guard reached (${MAX_API_CALLS} calls). Stopping.`);
    return null;
  }
  try {
    const size = 0.0003; // ~30m bounding search box
    const bbox = `${lng - size},${lat - size},${lng + size},${lat + size}`;
    const searchUrl = `https://graph.mapillary.com/images?fields=id&bbox=${bbox}&limit=1&access_token=${mapillaryToken}`;
    const searchRes = await axios.get(searchUrl);
    
    if (!searchRes.data || !searchRes.data.data || searchRes.data.data.length === 0) {
      return null;
    }
    
    const imageId = searchRes.data.data[0].id;
    const infoUrl = `https://graph.mapillary.com/${imageId}?fields=thumb_1024_url&access_token=${mapillaryToken}`;
    const infoRes = await axios.get(infoUrl);
    const thumbUrl = infoRes.data.thumb_1024_url;
    
    if (!thumbUrl) return null;
    
    const response = await axios.get(thumbUrl, { responseType: 'arraybuffer' });
    apiCallCount++;
    const base64 = Buffer.from(response.data, 'binary').toString('base64');
    return `data:image/jpeg;base64,${base64}`;
  } catch (err) {
    return null;
  }
}

/**
 * Fetch local street view image from StreetLens server and return base64
 */
async function fetchStreetLensImage(lat, lng) {
  if (apiCallCount >= MAX_API_CALLS) {
    console.log(`⚠️  Budget guard reached (${MAX_API_CALLS} calls). Stopping.`);
    return null;
  }
  try {
    const size = 0.0003; // ~30m bounding search box
    const bbox = `${lng - size},${lat - size},${lng + size},${lat + size}`;
    
    // 1. Search for intersecting tracks
    const tracksRes = await axios.get(`${streetlensApiUrl}/tracks?bbox=${bbox}`);
    if (!tracksRes.data || tracksRes.data.length === 0) {
      return null;
    }
    
    // 2. Fetch images for the first intersecting track
    const trackId = tracksRes.data[0].id;
    const imagesRes = await axios.get(`${streetlensApiUrl}/tracks/${trackId}/images`);
    if (!imagesRes.data || imagesRes.data.length === 0) {
      return null;
    }
    
    // 3. Find the closest image
    let closestImage = null;
    let minDist = Infinity;
    
    imagesRes.data.forEach(img => {
      let imgLat, imgLng;
      if (img.location && img.location.coordinates) {
        [imgLng, imgLat] = img.location.coordinates;
      } else if (img.location && img.location.lat) {
        imgLat = img.location.lat;
        imgLng = img.location.lng;
      }
      
      if (imgLat && imgLng) {
        const dy = lat - imgLat;
        const dx = lng - imgLng;
        const dist = dx * dx + dy * dy;
        if (dist < minDist) {
          minDist = dist;
          closestImage = img;
        }
      }
    });
    
    if (!closestImage) {
      closestImage = imagesRes.data[0];
    }
    
    // 4. Download and convert to base64
    const imageUrl = `${streetlensApiUrl}/images/${closestImage.id}.jpg`;
    const response = await axios.get(imageUrl, { responseType: 'arraybuffer' });
    apiCallCount++;
    const base64 = Buffer.from(response.data, 'binary').toString('base64');
    return `data:image/jpeg;base64,${base64}`;
  } catch (err) {
    return null;
  }
}

/**
 * Calculate the outward-facing heading for each wall segment of a building polygon
 */
function calculateWallHeadings(geometry) {
  if (!geometry || geometry.length < 3) return [];

  const centroid = {
    lat: geometry.reduce((s, p) => s + p.lat, 0) / geometry.length,
    lng: geometry.reduce((s, p) => s + p.lng, 0) / geometry.length,
  };

  // Find the 4 longest wall segments
  const walls = [];
  for (let i = 0; i < geometry.length - 1; i++) {
    const p1 = geometry[i];
    const p2 = geometry[i + 1];
    const dx = p2.lng - p1.lng;
    const dy = p2.lat - p1.lat;
    const length = Math.sqrt(dx * dx + dy * dy);
    const midLat = (p1.lat + p2.lat) / 2;
    const midLng = (p1.lng + p2.lng) / 2;

    // Heading from centroid toward wall midpoint = outward direction
    const dLng = midLng - centroid.lng;
    const dLat = midLat - centroid.lat;
    const heading = (Math.atan2(dLng, dLat) * 180 / Math.PI + 360) % 360;

    walls.push({ heading, length, midLat, midLng, index: i });
  }

  // Sort by length descending, take top 4
  walls.sort((a, b) => b.length - a.length);
  return walls.slice(0, 4);
}

async function main() {
  console.log("📸 Street View Facade Capture");
  console.log(`   Budget: ${MAX_API_CALLS} API calls`);
  if (useStreetLens) {
    console.log(`   API Source: Local StreetLens Server (${streetlensApiUrl})`);
  } else if (useMapillary) {
    console.log(`   API Source: Mapillary (${mapillaryToken.slice(0, 10)}...)`);
  } else {
    console.log(`   API Source: Google Street View (${googleApiKey ? googleApiKey.slice(0, 10) : 'none'}...)`);
  }
  console.log("");

  const client = new Client({ connectionString });
  await client.connect();

  try {
    // Get all buildings, prioritize named and commercial
    const result = await client.query(`
      SELECT id, name, geometry, building_type, height, has_streetview, streetview_coverage
      FROM buildings
      ORDER BY
        CASE WHEN name IS NOT NULL THEN 0 ELSE 1 END,
        CASE WHEN building_type IN ('commercial', 'retail', 'office', 'shop', 'supermarket') THEN 0
             WHEN building_type IN ('place_of_worship', 'school', 'hospital') THEN 1
             ELSE 2 END,
        height DESC
    `);

    const buildings = result.rows;
    console.log(`📦 Found ${buildings.length} buildings in database`);

    let processedCount = 0;
    let capturedCount = 0;
    let skippedCount = 0;

    for (const bld of buildings) {
      if (apiCallCount >= MAX_API_CALLS) {
        console.log(`\n⚠️  Budget limit reached. Stopping.`);
        break;
      }

      // Skip if already fully captured
      if (bld.streetview_coverage >= 4) {
        skippedCount++;
        continue;
      }

      const geometry = typeof bld.geometry === 'string' ? JSON.parse(bld.geometry) : bld.geometry;
      if (!geometry || geometry.length < 3) continue;

      const centroid = {
        lat: geometry.reduce((s, p) => s + p.lat, 0) / geometry.length,
        lng: geometry.reduce((s, p) => s + p.lng, 0) / geometry.length,
      };

      if (useStreetLens) {
        const svId = `sv_${bld.id}_wall0`;
        const existing = await client.query('SELECT id FROM streetview_cache WHERE id = $1', [svId]);
        if (existing.rows.length > 0) {
          skippedCount++;
          continue;
        }

        const imageData = await fetchStreetLensImage(centroid.lat, centroid.lng);
        if (imageData) {
          await client.query(`
            INSERT INTO streetview_cache (id, building_id, lat, lng, heading, pitch, fov, pano_id, base64_data, wall_index)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            ON CONFLICT (id) DO UPDATE SET base64_data = EXCLUDED.base64_data
          `, [svId, bld.id, centroid.lat, centroid.lng, 0, 10, 90, 'streetlens_pano', imageData, 0]);

          await client.query(`
            UPDATE buildings
            SET has_streetview = true,
                streetview_coverage = 1,
                facade_quality = 'streetlens'
            WHERE id = $1
          `, [bld.id]);

          capturedCount++;
          await sleep(DELAY_MS);
        }
        processedCount++;
        if (processedCount % 10 === 0) {
          console.log(`  [${processedCount}/${buildings.length}] ${capturedCount} StreetLens facades captured, ${apiCallCount} API calls used`);
        }
        continue;
      }

      if (useMapillary) {
        const svId = `sv_${bld.id}_wall0`;
        const existing = await client.query('SELECT id FROM streetview_cache WHERE id = $1', [svId]);
        if (existing.rows.length > 0) {
          skippedCount++;
          continue;
        }

        const imageData = await fetchMapillaryImage(centroid.lat, centroid.lng);
        if (imageData) {
          await client.query(`
            INSERT INTO streetview_cache (id, building_id, lat, lng, heading, pitch, fov, pano_id, base64_data, wall_index)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            ON CONFLICT (id) DO UPDATE SET base64_data = EXCLUDED.base64_data
          `, [svId, bld.id, centroid.lat, centroid.lng, 0, 10, 90, 'mapillary_pano', imageData, 0]);

          await client.query(`
            UPDATE buildings
            SET has_streetview = true,
                streetview_coverage = 1,
                facade_quality = 'mapillary'
            WHERE id = $1
          `, [bld.id]);

          capturedCount++;
          await sleep(DELAY_MS);
        }
        processedCount++;
        if (processedCount % 10 === 0) {
          console.log(`  [${processedCount}/${buildings.length}] ${capturedCount} Mapillary facades captured, ${apiCallCount} API calls used`);
        }
        continue;
      }

      // Check if Street View exists at this location
      const panoId = await checkStreetViewAvailability(centroid.lat, centroid.lng);
      if (!panoId) {
        processedCount++;
        continue;
      }

      // Calculate wall headings
      const walls = calculateWallHeadings(geometry);
      let wallsCaptured = 0;

      for (let wi = 0; wi < walls.length && wi < 4; wi++) {
        const wall = walls[wi];
        const svId = `sv_${bld.id}_wall${wi}`;

        // Check if already cached
        const existing = await client.query('SELECT id FROM streetview_cache WHERE id = $1', [svId]);
        if (existing.rows.length > 0) {
          wallsCaptured++;
          continue;
        }

        // Fetch the image
        const imageData = await fetchStreetViewImage(centroid.lat, centroid.lng, wall.heading);
        if (!imageData) continue;

        // Store in cache
        await client.query(`
          INSERT INTO streetview_cache (id, building_id, lat, lng, heading, pitch, fov, pano_id, base64_data, wall_index)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
          ON CONFLICT (id) DO UPDATE SET base64_data = EXCLUDED.base64_data
        `, [svId, bld.id, centroid.lat, centroid.lng, wall.heading, 10, 90, panoId, imageData, wi]);

        wallsCaptured++;
        capturedCount++;
        await sleep(DELAY_MS);
      }

      // Update building record
      if (wallsCaptured > 0) {
        await client.query(`
          UPDATE buildings
          SET has_streetview = true,
              streetview_coverage = $1,
              facade_quality = 'streetview'
          WHERE id = $2
        `, [wallsCaptured, bld.id]);
      }

      processedCount++;
      if (processedCount % 10 === 0) {
        console.log(`  [${processedCount}/${buildings.length}] ${capturedCount} facades captured, ${apiCallCount} API calls used`);
      }
    }

    // Also store the first wall image as the facade_texture for backward compatibility
    console.log("\n🔗 Linking facade textures to buildings...");
    const svRows = await client.query(`
      SELECT DISTINCT ON (building_id) building_id, base64_data, id as sv_id
      FROM streetview_cache
      WHERE wall_index = 0
      ORDER BY building_id, fetched_at DESC
    `);

    for (const sv of svRows.rows) {
      const texId = `streetview_${sv.building_id}`;
      await client.query(`
        INSERT INTO texture_library (id, texture_type, base64_data, width, height, file_size_bytes, source_api)
        VALUES ($1, 'facade', $2, 640, 640, $3, 'google_streetview')
        ON CONFLICT (id) DO UPDATE SET base64_data = EXCLUDED.base64_data
      `, [texId, sv.base64_data, sv.base64_data.length]);

      await client.query(`
        UPDATE buildings SET facade_texture_id = $1 WHERE id = $2
      `, [texId, sv.building_id]);
    }

    console.log("\n✅ Street View ingestion complete!");
    console.log(`   • Processed: ${processedCount} buildings`);
    console.log(`   • Captured: ${capturedCount} facade images`);
    console.log(`   • Skipped (already done): ${skippedCount}`);
    console.log(`   • API calls used: ${apiCallCount}/${MAX_API_CALLS}`);
    console.log(`   • Linked textures: ${svRows.rows.length}`);

  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    await client.end();
  }
}

main();
