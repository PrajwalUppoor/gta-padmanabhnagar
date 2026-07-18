import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

const rawConnUrl = process.env.SUPABSE_CONNECTION_URL || '';
const dbPass = process.env.SUPABASE_DB_PASS || '';
const connectionString = rawConnUrl.replace('[YOUR-PASSWORD]', dbPass);

const refLat = 12.91465;
const refLng = 77.5564;

async function main() {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    const res = await client.query("SELECT id, name, road_type, geometry FROM roads LIMIT 50");
    
    let closestRoad = null;
    let minDistance = Infinity;
    let closestCoord = null;

    for (const road of res.rows) {
      let geom = road.geometry;
      if (typeof geom === 'string') {
        geom = JSON.parse(geom);
      }
      if (Array.isArray(geom)) {
        for (const pt of geom) {
          const dx = pt.lng - refLng;
          const dy = pt.lat - refLat;
          const dist = Math.sqrt(dx*dx + dy*dy);
          if (dist < minDistance) {
            minDistance = dist;
            closestRoad = road;
            closestCoord = pt;
          }
        }
      }
    }

    console.log("Closest Road:", closestRoad?.name, closestRoad?.id, closestRoad?.road_type);
    console.log("Closest Coord:", closestCoord);
    console.log("Distance (deg):", minDistance);
  } catch (err) {
    console.error(err);
  } finally {
    await client.end();
  }
}
main();
