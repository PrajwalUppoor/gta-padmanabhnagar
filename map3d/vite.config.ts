import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import dts from "vite-plugin-dts";
import pg from "pg";
import dotenv from "dotenv";
import path from "path";

const { Pool } = pg;
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const rawConnUrl = process.env.SUPABSE_CONNECTION_URL || "";
const dbPass = process.env.SUPABASE_DB_PASS || "";
const connectionString = rawConnUrl.replace("[YOUR-PASSWORD]", dbPass);

let pool: any = null;
if (connectionString) {
  pool = new Pool({ connectionString });
}

const apiPlugin = () => ({
  name: "api-plugin",
  configureServer(server: any) {
    server.middlewares.use(async (req: any, res: any, next: any) => {
      if (!pool) {
        return next();
      }

      const url = new URL(req.url || "", `http://${req.headers.host}`);

      if (req.method === "GET" && url.pathname === "/api/map") {
        try {
          const buildingsRes = await pool.query(
            `SELECT b.*, t.base64_data as streetview_image
             FROM buildings b
             LEFT JOIN texture_library t ON b.facade_texture_id = t.id`
          );
          const roadsRes = await pool.query("SELECT * FROM roads");
          const vegetationRes = await pool.query("SELECT * FROM vegetation");
          const gameObjectsRes = await pool.query("SELECT * FROM game_objects");

          // Enhanced data from new tables
          let placesRows = [];
          let elevationRows = [];
          let trafficInfraRows = [];
          let landUseRows = [];
          let mapTilesRows = [];

          try { placesRows = (await pool.query("SELECT * FROM places")).rows; } catch(e) {}
          try { elevationRows = (await pool.query("SELECT * FROM elevation_grid ORDER BY grid_y, grid_x")).rows; } catch(e) {}
          try { trafficInfraRows = (await pool.query("SELECT * FROM traffic_infrastructure")).rows; } catch(e) {}
          try { landUseRows = (await pool.query("SELECT * FROM land_use")).rows; } catch(e) {}
          try { mapTilesRows = (await pool.query("SELECT zoom, tile_x, tile_y, base64_data FROM map_tiles")).rows; } catch(e) {}

          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              buildings: buildingsRes.rows,
              roads: roadsRes.rows,
              vegetation: vegetationRes.rows,
              gameObjects: gameObjectsRes.rows,
              places: placesRows,
              elevation: elevationRows,
              trafficInfra: trafficInfraRows,
              landUse: landUseRows,
              mapTiles: mapTilesRows,
            })
          );
        } catch (err: any) {
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: err.message }));
        }
        return;
      }

      if (req.method === "POST" && url.pathname === "/api/buildings/update") {
        let body = "";
        req.on("data", (chunk: any) => {
          body += chunk;
        });
        req.on("end", async () => {
          try {
            const data = JSON.parse(body);
            await pool.query(
              "UPDATE buildings SET name = $1, height = $2, color = $3 WHERE id = $4",
              [data.name, data.height, data.color, data.id]
            );
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: true }));
          } catch (err: any) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: err.message }));
          }
        });
        return;
      }

      if (req.method === "POST" && url.pathname === "/api/objects/spawn") {
        let body = "";
        req.on("data", (chunk: any) => {
          body += chunk;
        });
        req.on("end", async () => {
          try {
            const data = JSON.parse(body);
            await pool.query(
              "INSERT INTO game_objects (id, object_type, lat, lng, rotation, model_name, properties) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO UPDATE SET lat = EXCLUDED.lat, lng = EXCLUDED.lng, rotation = EXCLUDED.rotation",
              [
                data.id,
                data.object_type,
                data.lat,
                data.lng,
                data.rotation || 0,
                data.model_name,
                JSON.stringify(data.properties || {}),
              ]
            );
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: true }));
          } catch (err: any) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: err.message }));
          }
        });
        return;
      }

      if (req.method === "POST" && url.pathname === "/api/objects/delete") {
        let body = "";
        req.on("data", (chunk: any) => {
          body += chunk;
        });
        req.on("end", async () => {
          try {
            const data = JSON.parse(body);
            await pool.query("DELETE FROM game_objects WHERE id = $1", [data.id]);
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: true }));
          } catch (err: any) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: err.message }));
          }
        });
        return;
      }

      // Admin API Endpoints
      if (req.method === "GET" && url.pathname === "/api/admin/config") {
        try {
          // Attempt DB query if table exists
          let configRows = [];
          try {
            const result = await pool.query("SELECT * FROM game_config");
            configRows = result.rows;
          } catch (e) {}

          const configObj: Record<string, any> = {};
          configRows.forEach((row: any) => {
            configObj[row.key] = row.value;
          });

          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify(configObj));
        } catch (err: any) {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ status: "fallback" }));
        }
        return;
      }

      if (req.method === "POST" && url.pathname === "/api/admin/config") {
        let body = "";
        req.on("data", (chunk: any) => { body += chunk; });
        req.on("end", async () => {
          try {
            const data = JSON.parse(body);
            try {
              await pool.query(
                `CREATE TABLE IF NOT EXISTS game_config (key TEXT PRIMARY KEY, value JSONB, updated_at TIMESTAMP DEFAULT NOW())`
              );
              for (const [key, value] of Object.entries(data)) {
                await pool.query(
                  `INSERT INTO game_config (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
                  [key, JSON.stringify(value)]
                );
              }
            } catch (e) {}

            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: true }));
          } catch (err: any) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: err.message }));
          }
        });
        return;
      }

      if (req.method === "GET" && url.pathname === "/api/admin/missions") {
        try {
          let missionsRows = [];
          try {
            const result = await pool.query("SELECT * FROM missions ORDER BY created_at DESC");
            missionsRows = result.rows;
          } catch (e) {}
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify(missionsRows));
        } catch (err: any) {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify([]));
        }
        return;
      }

      if (req.method === "POST" && url.pathname === "/api/admin/missions") {
        let body = "";
        req.on("data", (chunk: any) => { body += chunk; });
        req.on("end", async () => {
          try {
            const data = JSON.parse(body);
            try {
              await pool.query(
                `CREATE TABLE IF NOT EXISTS missions (id TEXT PRIMARY KEY, title TEXT, description TEXT, reward_cash INTEGER, target_lat NUMERIC, target_lng NUMERIC, objective_type TEXT, created_at TIMESTAMP DEFAULT NOW())`
              );
              await pool.query(
                `INSERT INTO missions (id, title, description, reward_cash, target_lat, target_lng, objective_type) VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description`,
                [data.id, data.title, data.description, data.rewardCash || 10000, data.targetLat || 12.921, data.targetLng || 77.561, data.objectiveType || "reach_location"]
              );
            } catch (e) {}
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: true }));
          } catch (err: any) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: err.message }));
          }
        });
        return;
      }

      next();
    });
  },
});

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    apiPlugin(),
    dts({
      insertTypesEntry: true,
    }),
    react({
      jsxImportSource: "@emotion/react",
      babel: {
        plugins: ["@emotion/babel-plugin"],
      },
    }),
  ],
  resolve: {
    alias: [{ find: "@", replacement: "/src" }],
  },
});
