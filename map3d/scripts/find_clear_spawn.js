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

const scale = 51000;
const refLat = 12.91465;
const refLng = 77.5564;

function project(lat, lng) {
  const x = (lng - refLng) * scale * Math.cos((refLat * Math.PI) / 180);
  const y = (lat - refLat) * scale;
  return { x, y };
}

async function main() {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    const roadsRes = await client.query("SELECT id, name, geometry FROM roads LIMIT 500");
    const buildingsRes = await client.query("SELECT id, bounds FROM buildings");

    console.log(`Loaded ${roadsRes.rows.length} roads and ${buildingsRes.rows.length} buildings.`);

    // Parse building bounds
    const parsedBuildings = buildingsRes.rows.map(b => {
      let bounds = b.bounds;
      if (typeof bounds === 'string') bounds = JSON.parse(bounds);
      if (!bounds) return null;
      const min = project(bounds.minLat, bounds.minLng);
      const max = project(bounds.maxLat, bounds.maxLng);
      return {
        minX: Math.min(min.x, max.x) - 4, // 4m safety margin
        maxX: Math.max(min.x, max.x) + 4,
        minY: Math.min(min.y, max.y) - 4,
        maxY: Math.max(min.y, max.y) + 4
      };
    }).filter(Boolean);

    let bestPoint = null;
    let maxMinDist = -1;

    for (const road of roadsRes.rows) {
      let geom = road.geometry;
      if (typeof geom === 'string') geom = JSON.parse(geom);
      if (!Array.isArray(geom)) continue;

      for (const pt of geom) {
        // Enforce bounding box
        if (pt.lat < 12.9038 || pt.lat > 12.9255 || pt.lng < 77.5458 || pt.lng > 77.5670) {
          continue;
        }

        const proj = project(pt.lat, pt.lng);
        
        // Find distance to closest building
        let minDist = Infinity;
        for (const bld of parsedBuildings) {
          let dx = 0;
          if (proj.x < bld.minX) dx = bld.minX - proj.x;
          else if (proj.x > bld.maxX) dx = proj.x - bld.maxX;

          let dy = 0;
          if (proj.y < bld.minY) dy = bld.minY - proj.y;
          else if (proj.y > bld.maxY) dy = proj.y - bld.maxY;

          const dist = Math.sqrt(dx*dx + dy*dy);
          if (dist < minDist) minDist = dist;
        }

        // We also want a point that is relatively close to the center
        const centerDist = Math.sqrt(proj.x*proj.x + proj.y*proj.y);
        
        // Pick a road point that is at least 15m away from any building, and closest to center
        if (minDist > 12 && minDist < 100) {
          // Score by combination of clearing distance and closeness to center
          const score = minDist - (centerDist * 0.05);
          if (score > maxMinDist) {
            maxMinDist = score;
            bestPoint = { lat: pt.lat, lng: pt.lng, dist: minDist, centerDist, proj };
          }
        }
      }
    }

    console.log("Best Spawn Point:", bestPoint);
  } catch (err) {
    console.error(err);
  } finally {
    await client.end();
  }
}
main();
