import axios from 'axios';

async function main() {
  try {
    const res = await axios.get("http://localhost:5173/api/map");
    if (res.data.elevation && res.data.elevation.length > 0) {
      console.log("Elevation item keys and sample:", res.data.elevation[0]);
    } else {
      console.log("Elevation array is empty or missing!");
    }
  } catch (err) {
    console.error(err);
  }
}
main();
