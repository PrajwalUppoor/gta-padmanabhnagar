import pg from 'pg';
const { Client } = pg;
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
  console.error("Connection string is missing!");
  process.exit(1);
}

// Padmanabhanagar bounding box
const south = 12.9038;
const west = 77.5458;
const north = 12.9255;
const east = 77.5670;

// Indian building color palette based on common Bengaluru residential colors
const colorPalette = {
  residential: ['#FFF8DC', '#FFE5B4', '#FAEBD7', '#FFF5EE', '#F5F5DC', '#FFE4E1', '#E8F5E9', '#FFF0E6'],
  commercial: ['#E0F7FA', '#FCE4EC', '#FFF3E0', '#E8EAF6', '#F3E5F5', '#FFFDE7'],
  temple: ['#FFD54F', '#FF8F00', '#FFA726', '#FFB74D'],
  school: ['#E3F2FD', '#BBDEFB', '#90CAF9'],
  hospital: ['#E8F5E9', '#C8E6C9', '#FFFFFF'],
  government: ['#D7CCC8', '#BCAAA4', '#8D6E63'],
};

function getColorForType(tags) {
  // Check for building:colour tag first (most accurate)
  if (tags['building:colour']) return { color: tags['building:colour'], source: 'osm_tag' };
  if (tags['building:color']) return { color: tags['building:color'], source: 'osm_tag' };

  // Infer from type
  const amenity = tags.amenity || '';
  const shop = tags.shop || '';
  const building = tags.building || '';

  if (['temple', 'place_of_worship'].includes(amenity) || tags.religion) {
    const palette = colorPalette.temple;
    return { color: palette[Math.floor(Math.random() * palette.length)], source: 'type_inferred' };
  }
  if (['school', 'college', 'university'].includes(amenity)) {
    const palette = colorPalette.school;
    return { color: palette[Math.floor(Math.random() * palette.length)], source: 'type_inferred' };
  }
  if (['hospital', 'clinic', 'doctors'].includes(amenity)) {
    const palette = colorPalette.hospital;
    return { color: palette[Math.floor(Math.random() * palette.length)], source: 'type_inferred' };
  }
  if (shop || ['commercial', 'retail', 'office', 'supermarket'].includes(building)) {
    const palette = colorPalette.commercial;
    return { color: palette[Math.floor(Math.random() * palette.length)], source: 'type_inferred' };
  }
  if (['government', 'public'].includes(building)) {
    const palette = colorPalette.government;
    return { color: palette[Math.floor(Math.random() * palette.length)], source: 'type_inferred' };
  }

  // Default residential
  const palette = colorPalette.residential;
  return { color: palette[Math.floor(Math.random() * palette.length)], source: 'procedural' };
}

function getCentroid(geometry) {
  let latSum = 0, lngSum = 0;
  geometry.forEach(pt => { latSum += pt.lat; lngSum += pt.lng; });
  return { lat: latSum / geometry.length, lng: lngSum / geometry.length };
}

function getBounds(geometry) {
  let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
  geometry.forEach(pt => {
    if (pt.lat < minLat) minLat = pt.lat;
    if (pt.lat > maxLat) maxLat = pt.lat;
    if (pt.lng < minLng) minLng = pt.lng;
    if (pt.lng > maxLng) maxLng = pt.lng;
  });
  return { minLat, maxLat, minLng, maxLng };
}

async function fetchOSMData() {
  console.log("📡 Fetching enhanced OSM data from Overpass API...");
  const query = `[out:json][timeout:120];
(
  way["building"](${south},${west},${north},${east});
  relation["building"](${south},${west},${north},${east});
  way["highway"](${south},${west},${north},${east});
  node["natural"="tree"](${south},${west},${north},${east});
  node["amenity"](${south},${west},${north},${east});
  way["amenity"](${south},${west},${north},${east});
  node["shop"](${south},${west},${north},${east});
  way["shop"](${south},${west},${north},${east});
  way["leisure"](${south},${west},${north},${east});
  node["highway"="traffic_signals"](${south},${west},${north},${east});
  node["highway"="bus_stop"](${south},${west},${north},${east});
  node["traffic_calming"](${south},${west},${north},${east});
  node["highway"="street_lamp"](${south},${west},${north},${east});
  way["barrier"](${south},${west},${north},${east});
  way["natural"="water"](${south},${west},${north},${east});
  way["landuse"](${south},${west},${north},${east});
  node["power"="tower"](${south},${west},${north},${east});
  node["amenity"="fuel"](${south},${west},${north},${east});
  node["amenity"="atm"](${south},${west},${north},${east});
  node["amenity"="parking"](${south},${west},${north},${east});
  way["amenity"="parking"](${south},${west},${north},${east});
);
out body geom;`;

  const response = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    body: query,
    headers: {
      "Content-Type": "text/plain",
      "User-Agent": "GTAPadmanabhnagarEnhanced/2.0"
    }
  });

  if (!response.ok) {
    throw new Error(`Overpass API responded with status ${response.status}: ${await response.text()}`);
  }

  const data = await response.json();
  return data.elements;
}

async function insertBatch(client, table, columns, rows, conflictId) {
  if (rows.length === 0) return;
  const batchSize = 50;
  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize);
    const colCount = columns.length;
    const queryParts = [];
    const values = [];
    chunk.forEach((row, index) => {
      const offset = index * colCount;
      const placeholders = columns.map((_, ci) => `$${offset + ci + 1}`).join(', ');
      queryParts.push(`(${placeholders})`);
      columns.forEach((col, ci) => {
        values.push(row[ci]);
      });
    });

    const updateCols = columns.filter(c => c !== conflictId).map(c => `${c} = EXCLUDED.${c}`).join(', ');
    const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${queryParts.join(', ')} ON CONFLICT (${conflictId}) DO UPDATE SET ${updateCols}`;
    await client.query(sql, values);
  }
}

async function main() {
  console.log("🔧 Connecting to database...");
  const client = new Client({ connectionString });
  await client.connect();

  try {
    const elements = await fetchOSMData();
    console.log(`✅ Fetched ${elements.length} OSM elements.`);

    const buildings = [];
    const roads = [];
    const trees = [];
    const trafficInfra = [];
    const landUseZones = [];

    for (const el of elements) {
      const tags = el.tags || {};

      // ---- BUILDINGS ----
      if (tags.building && el.geometry && el.geometry.length >= 3) {
        const geom = el.geometry.map(pt => ({ lat: pt.lat, lng: pt.lon }));
        const centroid = getCentroid(geom);
        const bounds = getBounds(geom);

        let heightVal = parseFloat(tags.height || '');
        const levelsVal = parseInt(tags['building:levels'] || '', 10);
        if (isNaN(heightVal)) {
          heightVal = !isNaN(levelsVal) ? levelsVal * 3 : (tags.building === 'yes' ? 9 : 10);
        }

        const { color, source: colorSource } = getColorForType(tags);
        const roofShape = tags['roof:shape'] || 'flat';
        const material = tags['building:material'] || null;
        const nameKn = tags['name:kn'] || null;

        // Determine building type from tags
        let buildingType = tags.building;
        if (tags.amenity) buildingType = tags.amenity;
        if (tags.shop) buildingType = `shop_${tags.shop}`;

        const facadeTexId = `procedural_facade_${color.replace('#', '')}`;

        buildings.push([
          `building_${el.id}`,               // id
          tags.name || null,                 // name
          JSON.stringify(geom),              // geometry
          heightVal,                         // height
          !isNaN(levelsVal) ? levelsVal : Math.ceil(heightVal / 3), // levels
          buildingType,                      // building_type
          facadeTexId,                       // facade_texture_id
          color,                             // color
          JSON.stringify(bounds),            // bounds
          JSON.stringify(tags),              // osm_tags
          nameKn,                            // name_kn
          roofShape,                         // roof_shape
          material,                          // material
          colorSource,                       // color_source
        ]);

      // ---- ROADS ----
      } else if (tags.highway && el.geometry && el.geometry.length >= 2) {
        // Skip non-road highway types
        if (['traffic_signals', 'bus_stop', 'street_lamp', 'crossing'].includes(tags.highway)) continue;

        const geom = el.geometry.map(pt => ({ lat: pt.lat, lng: pt.lon }));
        const lanes = parseInt(tags.lanes) || (
          ['primary', 'secondary', 'trunk'].includes(tags.highway) ? 4 :
          ['tertiary', 'residential'].includes(tags.highway) ? 2 : 2
        );
        const surface = tags.surface || 'asphalt';
        const lit = tags.lit === 'yes';
        const sidewalk = tags.sidewalk || 'both';
        const nameKn = tags['name:kn'] || null;
        const maxSpeed = parseInt(tags.maxspeed) || 50;
        const oneWay = tags.oneway === 'yes';
        const width = parseFloat(tags.width) || (lanes * 3.5);

        roads.push([
          `road_${el.id}`,                   // id
          tags.name || null,                 // name
          JSON.stringify(geom),              // geometry
          tags.highway,                      // road_type
          lanes,                             // lanes
          'procedural_asphalt',              // texture_id
          surface,                           // surface
          lit,                               // lit
          sidewalk,                          // sidewalk
          nameKn,                            // name_kn
        ]);

      // ---- TREES ----
      } else if (el.type === 'node' && tags.natural === 'tree') {
        trees.push([
          `tree_${el.id}`,
          el.lat,
          el.lon,
          tags.species || tags['genus'] || 'generic',
          parseFloat(tags.height) || 6.0,
          false
        ]);

      // ---- TRAFFIC INFRASTRUCTURE ----
      } else if (el.type === 'node' && (
        tags.highway === 'traffic_signals' ||
        tags.highway === 'bus_stop' ||
        tags.traffic_calming ||
        tags.highway === 'street_lamp' ||
        tags.power === 'tower' ||
        tags.amenity === 'fuel' ||
        tags.amenity === 'atm'
      )) {
        let infraType = 'unknown';
        if (tags.highway === 'traffic_signals') infraType = 'traffic_signal';
        else if (tags.highway === 'bus_stop') infraType = 'bus_stop';
        else if (tags.traffic_calming) infraType = 'speed_bump';
        else if (tags.highway === 'street_lamp') infraType = 'street_lamp';
        else if (tags.power === 'tower') infraType = 'power_tower';
        else if (tags.amenity === 'fuel') infraType = 'fuel_station';
        else if (tags.amenity === 'atm') infraType = 'atm';

        trafficInfra.push([
          `infra_${el.id}`,
          infraType,
          el.lat,
          el.lon,
          JSON.stringify(tags),
          null
        ]);

      // ---- LAND USE ----
      } else if (tags.landuse && el.geometry && el.geometry.length >= 3) {
        const geom = el.geometry.map(pt => ({ lat: pt.lat, lng: pt.lon }));
        landUseZones.push([
          `landuse_${el.id}`,
          tags.landuse,
          JSON.stringify(geom),
          tags.name || null,
          JSON.stringify(tags),
        ]);

      // ---- LEISURE (parks, gardens) → also land use ----
      } else if (tags.leisure && el.geometry && el.geometry.length >= 3) {
        const geom = el.geometry.map(pt => ({ lat: pt.lat, lng: pt.lon }));
        landUseZones.push([
          `leisure_${el.id}`,
          tags.leisure,
          JSON.stringify(geom),
          tags.name || null,
          JSON.stringify(tags),
        ]);
      }
    }

    // Pre-seed texture library with ALL colors used by buildings
    console.log("🎨 Pre-seeding texture library with facade colors...");
    const allColors = new Set();
    // Collect all palette colors
    Object.values(colorPalette).flat().forEach(c => allColors.add(c));
    // Collect all colors used by buildings (including OSM-tagged ones)
    buildings.forEach(bld => {
      const color = bld[7]; // color column
      if (color) allColors.add(color);
    });
    for (const color of allColors) {
      const facadeId = `procedural_facade_${color.replace('#', '')}`;
      await client.query(`
        INSERT INTO texture_library (id, texture_type, base64_data, width, height, file_size_bytes, source_api)
        VALUES ($1, 'facade', $2, 256, 256, 12000, 'procedural')
        ON CONFLICT (id) DO NOTHING
      `, [facadeId, `PROCDATA_FACADE:${color}`]);
    }
    console.log(`   Seeded ${allColors.size} facade texture entries`);

    // Pre-seed asphalt texture for roads
    await client.query(`
      INSERT INTO texture_library (id, texture_type, base64_data, width, height, file_size_bytes, source_api)
      VALUES ('procedural_asphalt', 'road', 'PROCDATA_ASPHALT', 256, 256, 12000, 'procedural')
      ON CONFLICT (id) DO NOTHING
    `);
    console.log(`   Seeded procedural_asphalt road texture`);

    // Insert buildings
    console.log(`🏢 Inserting ${buildings.length} buildings...`);
    await insertBatch(client, 'buildings',
      ['id', 'name', 'geometry', 'height', 'levels', 'building_type', 'facade_texture_id', 'color', 'bounds', 'osm_tags', 'name_kn', 'roof_shape', 'material', 'color_source'],
      buildings, 'id');

    // Insert roads
    console.log(`🛣️  Inserting ${roads.length} roads...`);
    await insertBatch(client, 'roads',
      ['id', 'name', 'geometry', 'road_type', 'lanes', 'texture_id', 'surface', 'lit', 'sidewalk', 'name_kn'],
      roads, 'id');

    // Insert trees
    console.log(`🌳 Inserting ${trees.length} trees...`);
    await insertBatch(client, 'vegetation',
      ['id', 'lat', 'lng', 'tree_type', 'height', 'user_placed'],
      trees, 'id');

    // Insert traffic infrastructure
    console.log(`🚦 Inserting ${trafficInfra.length} traffic infrastructure elements...`);
    await insertBatch(client, 'traffic_infrastructure',
      ['id', 'infra_type', 'lat', 'lng', 'properties', 'nearest_road_id'],
      trafficInfra, 'id');

    // Insert land use
    console.log(`🗺️  Inserting ${landUseZones.length} land use zones...`);
    await insertBatch(client, 'land_use',
      ['id', 'use_type', 'geometry', 'name', 'properties'],
      landUseZones, 'id');

    console.log("\n✅ Enhanced OSM ingestion complete!");
    console.log(`   • Buildings: ${buildings.length}`);
    console.log(`   • Roads: ${roads.length}`);
    console.log(`   • Trees: ${trees.length}`);
    console.log(`   • Traffic infra: ${trafficInfra.length}`);
    console.log(`   • Land use zones: ${landUseZones.length}`);

  } catch (error) {
    console.error("❌ Error during ingestion:", error);
  } finally {
    await client.end();
  }
}

main();
