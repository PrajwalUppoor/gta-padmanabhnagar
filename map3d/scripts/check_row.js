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

async function main() {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    const roadRes = await client.query("SELECT * FROM roads LIMIT 1");
    console.log("Road Row:", JSON.stringify(roadRes.rows[0], null, 2));
    
    const bldRes = await client.query("SELECT * FROM buildings LIMIT 1");
    console.log("Building Row:", JSON.stringify(bldRes.rows[0], null, 2));
  } catch (err) {
    console.error(err);
  } finally {
    await client.end();
  }
}
main();
