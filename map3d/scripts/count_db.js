import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

const connectionString = process.env.CACHE_POSTGRES_DB || '';

async function main() {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    const roads = await client.query("SELECT COUNT(*) FROM roads");
    const buildings = await client.query("SELECT COUNT(*) FROM buildings");
    const vegetation = await client.query("SELECT COUNT(*) FROM vegetation");
    const elevation = await client.query("SELECT COUNT(*) FROM elevation_grid");
    
    console.log("Count in database:");
    console.log("Roads:", roads.rows[0].count);
    console.log("Buildings:", buildings.rows[0].count);
    console.log("Vegetation:", vegetation.rows[0].count);
    console.log("Elevation points:", elevation.rows[0].count);
  } catch (err) {
    console.error("Database query failed:", err);
  } finally {
    await client.end();
  }
}
main();
