// Régénère data/airports.json et data/cities.json.
// Usage : node scripts/build-data.mjs [chemin/vers/airline_routes.json]
// Sources : github.com/Jonty/airline-route-data (aéroports + liaisons, mis à jour chaque semaine)
//           GeoNames via le paquet npm all-the-cities (villes).
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ROUTES_URL =
  "https://raw.githubusercontent.com/Jonty/airline-route-data/main/airline_routes.json";
const MIN_CITY_POPULATION = 10000;

const round = (value, digits) => Number(Number(value).toFixed(digits));

async function loadRoutes(localPath) {
  if (localPath) return JSON.parse(await readFile(localPath, "utf8"));
  const response = await fetch(ROUTES_URL);
  if (!response.ok) throw new Error(`Téléchargement impossible : ${response.status}`);
  return response.json();
}

const routes = await loadRoutes(process.argv[2]);

// [iata, nom, ville, pays ISO2, lat, lon, nombre de liaisons directes]
const airports = Object.values(routes)
  .filter((a) => a.iata && a.country_code && a.routes?.length > 0)
  .map((a) => [
    a.iata,
    a.name,
    // « Basel, Switzerland/Mulhouse » → « Basel »
    (a.city_name || a.name).split(",")[0],
    a.country_code,
    round(a.latitude, 4),
    round(a.longitude, 4),
    a.routes.length,
  ])
  .sort((a, b) => b[6] - a[6]);

// [nom, pays ISO2, lat, lon] triées par population décroissante
const cities = require("all-the-cities")
  .filter((c) => c.population >= MIN_CITY_POPULATION)
  .sort((a, b) => b.population - a.population)
  .map((c) => [c.name, c.country, round(c.loc.coordinates[1], 3), round(c.loc.coordinates[0], 3)]);

await writeFile("data/airports.json", JSON.stringify(airports));
await writeFile("data/cities.json", JSON.stringify(cities));
console.log(`${airports.length} aéroports, ${cities.length} villes`);
