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
    const sv = await client.query("SELECT COUNT(*) FROM streetview_cache");
    const tex = await client.query("SELECT COUNT(*) FROM texture_library");
    const places = await client.query("SELECT COUNT(*) FROM places WHERE matched_building_id IS NOT NULL");
    
    console.log("Streetview cached rows:", sv.rows[0].count);
    console.log("Texture library rows:", tex.rows[0].count);
    console.log("Matched places rows:", places.rows[0].count);
  } catch (err) {
    console.error("Database query failed:", err);
  } finally {
    await client.end();
  }
}
main();
