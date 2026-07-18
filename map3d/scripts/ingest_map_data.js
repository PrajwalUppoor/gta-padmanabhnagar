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
const rawConnUrl = process.env.SUPABSE_CONNECTION_URL || '';
const dbPass = process.env.SUPABASE_DB_PASS || '';
const connectionString = rawConnUrl.replace('[YOUR-PASSWORD]', dbPass);

if (!connectionString) {
  console.error("Connection string is missing! Please check .env file.");
  process.exit(1);
}

// Bounding box covering Padmanabhanagar, Bengaluru
const south = 12.9038;
const west = 77.5458;
const north = 12.9255;
const east = 77.5670;

const colorPalette = [
  '#FFE5B4', // Peach
  '#FFFDD0', // Cream
  '#FFF5EE', // Sea shell
  '#F5F5DC', // Beige
  '#FFE4E1', // Rose
  '#FFF8DC', // Cornsilk
  '#E0F7FA', // Soft Cyan
  '#E8F5E9', // Soft Green
];

function getRandomColor() {
  return colorPalette[Math.floor(Math.random() * colorPalette.length)];
}

async function fetchOSMData() {
  console.log("Fetching geographic data from Overpass API using native fetch...");
  const query = `[out:json][timeout:90];(way["building"](${south},${west},${north},${east});way["highway"](${south},${west},${north},${east});node["natural"="tree"](${south},${west},${north},${east}););out body geom;`;
  
  const response = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    body: query,
    headers: {
      "Content-Type": "text/plain",
      "User-Agent": "GTAPadmanabhnagarMapIngestion/1.0 (contact@cartesiancs.com)"
    }
  });
  
  if (!response.ok) {
    throw new Error(`Overpass API responded with status ${response.status}: ${await response.text()}`);
  }
  
  const data = await response.json();
  return data.elements;
}

function getCentroid(geometry) {
  let latSum = 0;
  let lngSum = 0;
  geometry.forEach(pt => {
    latSum += pt.lat;
    lngSum += pt.lng;
  });
  return { lat: latSum / geometry.length, lng: lngSum / geometry.length };
}

// Generates canvas image as Base64 for procedural textures
function getProceduralFacadeBase64(color = "#cccccc") {
  // Simulating the procedural grid drawing
  return `PROCDATA_FACADE:${color}`;
}

function getAsphaltBase64() {
  return `PROCDATA_ASPHALT`;
}

async function fetchStreetViewImage(lat, lng) {
  if (!googleApiKey) return null;
  try {
    const url = `https://maps.googleapis.com/maps/api/streetview?size=256x256&location=${lat},${lng}&fov=90&heading=0&pitch=10&key=${googleApiKey}`;
    const response = await axios.get(url, { responseType: 'arraybuffer' });
    const base64 = Buffer.from(response.data, 'binary').toString('base64');
    return `data:image/jpeg;base64,${base64}`;
  } catch (err) {
    return null;
  }
}

async function insertBuildingsInBatches(client, buildings) {
  console.log(`Inserting ${buildings.length} buildings in batches of 100...`);
  const batchSize = 100;
  for (let i = 0; i < buildings.length; i += batchSize) {
    const chunk = buildings.slice(i, i + batchSize);
    const queryParts = [];
    const values = [];
    chunk.forEach((bld, index) => {
      const offset = index * 10;
      queryParts.push(`($${offset+1}, $${offset+2}, $${offset+3}, $${offset+4}, $${offset+5}, $${offset+6}, $${offset+7}, $${offset+8}, $${offset+9}, $${offset+10})`);
      values.push(
        bld.id,
        bld.name,
        JSON.stringify(bld.geometry),
        bld.height,
        bld.levels,
        bld.building_type,
        bld.facade_texture_id,
        bld.color,
        JSON.stringify(bld.bounds),
        JSON.stringify(bld.osm_tags)
      );
    });
    
    await client.query(`
      INSERT INTO buildings (id, name, geometry, height, levels, building_type, facade_texture_id, color, bounds, osm_tags)
      VALUES ${queryParts.join(', ')}
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        geometry = EXCLUDED.geometry,
        height = EXCLUDED.height,
        levels = EXCLUDED.levels,
        building_type = EXCLUDED.building_type,
        facade_texture_id = EXCLUDED.facade_texture_id,
        color = EXCLUDED.color,
        bounds = EXCLUDED.bounds,
        osm_tags = EXCLUDED.osm_tags
    `, values);
  }
}

async function insertRoadsInBatches(client, roads) {
  console.log(`Inserting ${roads.length} roads in batches of 100...`);
  const batchSize = 100;
  for (let i = 0; i < roads.length; i += batchSize) {
    const chunk = roads.slice(i, i + batchSize);
    const queryParts = [];
    const values = [];
    chunk.forEach((road, index) => {
      const offset = index * 6;
      queryParts.push(`($${offset+1}, $${offset+2}, $${offset+3}, $${offset+4}, $${offset+5}, $${offset+6})`);
      values.push(road.id, road.name, JSON.stringify(road.geometry), road.road_type, road.lanes, road.texture_id);
    });
    
    await client.query(`
      INSERT INTO roads (id, name, geometry, road_type, lanes, texture_id)
      VALUES ${queryParts.join(', ')}
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        geometry = EXCLUDED.geometry,
        road_type = EXCLUDED.road_type,
        lanes = EXCLUDED.lanes,
        texture_id = EXCLUDED.texture_id
    `, values);
  }
}

async function main() {
  console.log("Connecting to database...");
  const client = new Client({ connectionString });
  await client.connect();
  
  try {
    // 1. Setup Procedural Road Texture in texture_library
    console.log("Setting up Texture Library...");
    const roadTexId = "procedural_asphalt";
    await client.query(`
      INSERT INTO texture_library (id, texture_type, base64_data, width, height, file_size_bytes, source_api)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (id) DO NOTHING
    `, [roadTexId, 'road', getAsphaltBase64(), 128, 128, 5000, 'procedural']);

    // 2. Setup Procedural Facades
    for (const color of colorPalette) {
      const facadeId = `procedural_facade_${color.replace('#', '')}`;
      await client.query(`
        INSERT INTO texture_library (id, texture_type, base64_data, width, height, file_size_bytes, source_api)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (id) DO NOTHING
      `, [facadeId, 'facade', getProceduralFacadeBase64(color), 256, 256, 12000, 'procedural']);
    }

    const elements = await fetchOSMData();
    console.log(`Successfully fetched ${elements.length} OSM elements.`);
    
    const buildingsToInsert = [];
    const roadsToInsert = [];
    const treesToInsert = [];
    
    let buildingCount = 0;
    
    // Parse elements
    for (const el of elements) {
      if (el.tags && el.tags.building) {
        if (!el.geometry || el.geometry.length < 3) continue;
        const geom = el.geometry.map(pt => ({ lat: pt.lat, lng: pt.lon }));
        const center = getCentroid(geom);
        
        let heightVal = parseFloat(el.tags.height || '');
        const levelsVal = parseInt(el.tags['building:levels'] || '', 10);
        if (isNaN(heightVal)) {
          heightVal = !isNaN(levelsVal) ? levelsVal * 3 : 10;
        }

        const bldColor = getRandomColor();
        let facadeTexId = `procedural_facade_${bldColor.replace('#', '')}`;

        // Fetch Google Street View for first 10 buildings
        buildingCount++;
        if (buildingCount <= 10) {
          console.log(`[${buildingCount}] Fetching Street View for building centroid: ${center.lat}, ${center.lng}`);
          const svImage = await fetchStreetViewImage(center.lat, center.lng);
          if (svImage) {
            facadeTexId = `streetview_${el.id}`;
            await client.query(`
              INSERT INTO texture_library (id, texture_type, base64_data, width, height, file_size_bytes, source_api)
              VALUES ($1, $2, $3, $4, $5, $6, $7)
              ON CONFLICT (id) DO UPDATE SET base64_data = EXCLUDED.base64_data
            `, [facadeTexId, 'facade', svImage, 256, 256, 25000, 'google_streetview']);
          }
          await new Promise(r => setTimeout(r, 200));
        }

        // Calculate bounding box
        let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
        geom.forEach(pt => {
          if (pt.lat < minLat) minLat = pt.lat;
          if (pt.lat > maxLat) maxLat = pt.lat;
          if (pt.lng < minLng) minLng = pt.lng;
          if (pt.lng > maxLng) maxLng = pt.lng;
        });

        buildingsToInsert.push({
          id: `building_${el.id}`,
          name: el.tags.name || null,
          geometry: geom,
          height: heightVal,
          levels: !isNaN(levelsVal) ? levelsVal : 3,
          building_type: el.tags.building || 'residential',
          facade_texture_id: facadeTexId,
          color: bldColor,
          bounds: { minLat, maxLat, minLng, maxLng },
          osm_tags: el.tags
        });
        
      } else if (el.tags && el.tags.highway) {
        if (!el.geometry || el.geometry.length < 2) continue;
        const geom = el.geometry.map(pt => ({ lat: pt.lat, lng: pt.lon }));
        roadsToInsert.push({
          id: `road_${el.id}`,
          name: el.tags.name || null,
          geometry: geom,
          road_type: el.tags.highway,
          lanes: parseInt(el.tags.lanes) || 2,
          texture_id: roadTexId
        });
        
      } else if (el.type === 'node' && el.tags && el.tags.natural === 'tree') {
        treesToInsert.push({
          id: `tree_${el.id}`,
          lat: el.lat,
          lng: el.lon,
          tree_type: el.tags.species || 'generic',
          height: parseFloat(el.tags.height) || 6.0
        });
      }
    }
    
    // Execute batched inserts
    if (buildingsToInsert.length > 0) {
      await insertBuildingsInBatches(client, buildingsToInsert);
    }
    if (roadsToInsert.length > 0) {
      await insertRoadsInBatches(client, roadsToInsert);
    }
    
    // Insert vegetation
    console.log(`Inserting ${treesToInsert.length} trees...`);
    for (const tree of treesToInsert) {
      await client.query(`
        INSERT INTO vegetation (id, lat, lng, tree_type, height, user_placed)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (id) DO UPDATE SET
          lat = EXCLUDED.lat,
          lng = EXCLUDED.lng,
          tree_type = EXCLUDED.tree_type,
          height = EXCLUDED.height
      `, [tree.id, tree.lat, tree.lng, tree.tree_type, tree.height, false]);
    }
    
    // Seed default player spawn point and some vehicle spawns if they don't exist
    console.log("Seeding default game objects...");
    const centerLat = (south + north) / 2;
    const centerLng = (west + east) / 2;
    
    await client.query(`
      INSERT INTO game_objects (id, object_type, lat, lng, rotation, model_name, properties)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (id) DO NOTHING
    `, [
      'player_spawn_main',
      'player_spawn',
      centerLat,
      centerLng,
      0,
      'player',
      JSON.stringify({ health: 100 })
    ]);
    
    console.log(`Ingestion completed successfully.`);
    console.log(`- Buildings: ${buildingsToInsert.length}`);
    console.log(`- Roads: ${roadsToInsert.length}`);
    console.log(`- Trees: ${treesToInsert.length}`);
    
  } catch (error) {
    console.error("Error during ingestion:", error);
  } finally {
    await client.end();
  }
}

main();
