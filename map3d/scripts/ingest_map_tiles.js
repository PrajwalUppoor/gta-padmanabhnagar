import pg from 'pg';
const { Client } = pg;
import axios from 'axios';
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

// Padmanabhanagar bounding box
const south = 12.9038;
const west = 77.5458;
const north = 12.9255;
const east = 77.5670;

/**
 * Convert lat/lng to tile coordinates for OSM Slippy Map tiles
 */
function latLngToTile(lat, lng, zoom) {
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2 * n);
  return { x, y };
}

async function main() {
  console.log("🗺️  Minimap Radar Tile Ingestion");
  console.log("");

  const client = new Client({ connectionString });
  await client.connect();

  try {
    // Use zoom level 16 for good street-level detail
    const zoom = 16;
    const centerLat = (south + north) / 2;
    const centerLng = (west + east) / 2;

    // Calculate center tile
    const centerTile = latLngToTile(centerLat, centerLng, zoom);
    console.log(`   Center tile: z=${zoom}, x=${centerTile.x}, y=${centerTile.y}`);

    // Download 5×5 grid of tiles for good coverage
    const GRID = 2; // -2 to +2 = 5 tiles per axis
    let downloadedCount = 0;

    for (let dx = -GRID; dx <= GRID; dx++) {
      for (let dy = -GRID; dy <= GRID; dy++) {
        const tx = centerTile.x + dx;
        const ty = centerTile.y + dy;

        // Check if already cached
        const existing = await client.query(
          'SELECT id FROM map_tiles WHERE zoom = $1 AND tile_x = $2 AND tile_y = $3',
          [zoom, tx, ty]
        );
        if (existing.rows.length > 0) {
          console.log(`   [${tx},${ty}] Already cached, skipping`);
          continue;
        }

        const url = `https://tile.openstreetmap.org/${zoom}/${tx}/${ty}.png`;
        console.log(`   Downloading tile [${tx},${ty}]...`);

        try {
          const response = await axios.get(url, {
            responseType: 'arraybuffer',
            headers: {
              'User-Agent': 'GTAPadmanabhanagar/2.0 (contact@cartesiancs.com)',
            }
          });

          const base64 = `data:image/png;base64,${Buffer.from(response.data, 'binary').toString('base64')}`;

          await client.query(`
            INSERT INTO map_tiles (zoom, tile_x, tile_y, base64_data, source)
            VALUES ($1, $2, $3, $4, 'openstreetmap')
            ON CONFLICT (zoom, tile_x, tile_y) DO UPDATE SET base64_data = EXCLUDED.base64_data
          `, [zoom, tx, ty, base64]);

          downloadedCount++;

          // Be polite to OSM tile servers
          await new Promise(r => setTimeout(r, 500));
        } catch (err) {
          console.log(`   ⚠️  Failed to download [${tx},${ty}]: ${err.message}`);
        }
      }
    }

    console.log(`\n✅ Map tile ingestion complete!`);
    console.log(`   • Downloaded: ${downloadedCount} tiles`);
    console.log(`   • Zoom level: ${zoom}`);
    console.log(`   • Grid: ${2 * GRID + 1}×${2 * GRID + 1} = ${(2 * GRID + 1) ** 2} tiles`);

  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    await client.end();
  }
}

main();
