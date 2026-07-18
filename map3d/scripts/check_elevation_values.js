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
    const res = await client.query("SELECT elevation_m, relative_height, grid_x, grid_y FROM elevation_grid LIMIT 10");
    console.log("Elevation values:", res.rows);
  } catch (err) {
    console.error("Database query failed:", err);
  } finally {
    await client.end();
  }
}
main();
