import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

const connectionString = process.env.CACHE_POSTGRES_DB || '';

async function main() {
  console.log("Connecting to:", connectionString);
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    const res = await client.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");
    console.log("Tables in Neon DB:", res.rows);
  } catch (err) {
    console.error("Failed to connect to Neon DB:", err);
  } finally {
    await client.end();
  }
}
main();
