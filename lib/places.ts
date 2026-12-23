import rawCities from "@/data/cities.json";
import { distanceKm } from "./geo";
import { FRENCH_ALIASES } from "./places-aliases";
import { normalize } from "./text";
import type { PlaceResult } from "./types";

type Row = [string, string, number, number];

/** Triées par population décroissante (voir scripts/build-data.mjs). */
const CITIES = (rawCities as Row[]).map(([name, country, lat, lon]) => ({
  name,
  country,
  lat,
  lon,
  key: normalize(name),
}));

const toResult = ({ name, country, lat, lon }: (typeof CITIES)[number]): PlaceResult => ({
  name,
  country,
  lat,
  lon,
});

export function searchPlaces(query: string, limit = 8): PlaceResult[] {
  const q = normalize(query);
  if (q.length < 2) return [];

  const results: PlaceResult[] = [];
  const seen = new Set<string>();
  const add = (city: (typeof CITIES)[number]) => {
    const id = `${city.name}|${city.country}|${city.lat}`;
    if (seen.has(id) || results.length >= limit) return;
    seen.add(id);
    results.push(toResult(city));
  };

  for (const [alias, [name, country]] of Object.entries(FRENCH_ALIASES)) {
    if (!alias.startsWith(q)) continue;
    const city = CITIES.find((c) => c.name === name && c.country === country);
    if (city) add(city);
  }
  // Villes dont le nom commence par la recherche, puis celles dont un mot commence ainsi.
  for (const city of CITIES) {
    if (results.length >= limit) break;
    if (city.key.startsWith(q)) add(city);
  }
  if (q.length >= 3) {
    // Mot à l'intérieur du nom : « foy » trouve Sainte-Foy-lès-Lyon.
    for (const city of CITIES) {
      if (results.length >= limit) break;
      if (city.key.split(/[\s-]/).some((word) => word.startsWith(q))) add(city);
    }
  }
  return results;
}

export function nearestPlace(lat: number, lon: number): PlaceResult | null {
  let best: (typeof CITIES)[number] | null = null;
  let bestDistance = Infinity;
  for (const city of CITIES) {
    // Pré-filtre grossier pour éviter 32 000 calculs trigonométriques.
    if (Math.abs(city.lat - lat) > 2) continue;
    const d = distanceKm(lat, lon, city.lat, city.lon);
    if (d < bestDistance) {
      bestDistance = d;
      best = city;
    }
  }
  return best ? toResult(best) : null;
}
