import axios from 'axios';

async function main() {
  try {
    console.log("Fetching /api/map...");
    const res = await axios.get("http://localhost:5173/api/map");
    console.log("Response keys:", Object.keys(res.data));
    console.log("Buildings count:", res.data.buildings?.length);
    console.log("Roads count:", res.data.roads?.length);
    console.log("Elevation count:", res.data.elevation?.length);
    console.log("Places count:", res.data.places?.length);
    console.log("Map tiles count:", res.data.mapTiles?.length);
  } catch (err) {
    console.error("Failed to fetch API:", err.message);
  }
}
main();
