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

if (!connectionString) {
  console.error("Missing connection string!");
  process.exit(1);
}

// Padmanabhanagar bounding box
const south = 12.9038;
const west = 77.5458;
const north = 12.9255;
const east = 77.5670;

// Elevation grid resolution
const GRID_SIZE = 25;

async function main() {
  console.log("⛰️  Elevation Data Ingestion");
  console.log(`   Grid: ${GRID_SIZE}×${GRID_SIZE} = ${GRID_SIZE * GRID_SIZE} points`);
  console.log("");

  const client = new Client({ connectionString });
  await client.connect();

  try {
    // Generate grid points
    const latStep = (north - south) / (GRID_SIZE - 1);
    const lngStep = (east - west) / (GRID_SIZE - 1);
    const allPoints = [];

    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        allPoints.push({
          lat: south + row * latStep,
          lng: west + col * lngStep,
          gridX: col,
          gridY: row,
        });
      }
    }

    console.log(`   Generated ${allPoints.length} sample points`);

    // Batch into groups of 100
    const BATCH_SIZE = 100;
    let allElevations = [];
    let apiCalls = 0;

    for (let i = 0; i < allPoints.length; i += BATCH_SIZE) {
      const batch = allPoints.slice(i, i + BATCH_SIZE);
      const lats = batch.map(p => p.lat.toFixed(6)).join(',');
      const lngs = batch.map(p => p.lng.toFixed(6)).join(',');

      console.log(`  [Batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(allPoints.length / BATCH_SIZE)}] Fetching ${batch.length} elevations...`);

      const url = `https://api.open-meteo.com/v1/elevation?latitude=${lats}&longitude=${lngs}`;
      const response = await fetch(url);
      apiCalls++;

      if (!response.ok) {
        console.log(`   ⚠️  API error: ${response.status}`);
        continue;
      }

      const data = await response.json();
      if (!data || !Array.isArray(data.elevation)) {
        console.log(`   ⚠️  Status: Invalid response format`);
        continue;
      }

      for (let j = 0; j < data.elevation.length; j++) {
        allElevations.push({
          ...batch[j],
          elevation: data.elevation[j],
        });
      }

      // Small delay between batches
      await new Promise(r => setTimeout(r, 200));
    }

    console.log(`\n📊 Received ${allElevations.length} elevation data points`);

    // Find min/max for normalization
    let minElev = Infinity, maxElev = -Infinity;
    for (const pt of allElevations) {
      if (pt.elevation < minElev) minElev = pt.elevation;
      if (pt.elevation > maxElev) maxElev = pt.elevation;
    }

    console.log(`   Min elevation: ${minElev.toFixed(1)}m`);
    console.log(`   Max elevation: ${maxElev.toFixed(1)}m`);
    console.log(`   Elevation range: ${(maxElev - minElev).toFixed(1)}m`);

    // Insert into database
    console.log(`\n💾 Inserting elevation data...`);
    let insertCount = 0;

    for (const pt of allElevations) {
      const relativeHeight = pt.elevation - minElev;

      await client.query(`
        INSERT INTO elevation_grid (lat, lng, elevation_m, relative_height, grid_x, grid_y)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (grid_x, grid_y) DO UPDATE SET
          elevation_m = EXCLUDED.elevation_m,
          relative_height = EXCLUDED.relative_height
      `, [pt.lat, pt.lng, pt.elevation, relativeHeight, pt.gridX, pt.gridY]);

      insertCount++;
    }

    console.log(`\n✅ Elevation ingestion complete!`);
    console.log(`   • Points stored: ${insertCount}`);
    console.log(`   • API calls: ${apiCalls}`);
    console.log(`   • Grid size: ${GRID_SIZE}×${GRID_SIZE}`);
    console.log(`   • Elevation range: ${minElev.toFixed(1)}m - ${maxElev.toFixed(1)}m (${(maxElev - minElev).toFixed(1)}m range)`);

  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    await client.end();
  }
}

main();
