import rawAirports from "@/data/airports.json";
import { distanceKm } from "./geo";
import type { AirportInfo } from "./types";

type Row = [string, string, string, string, number, number, number];

/** Triés par nombre de liaisons directes décroissant (voir scripts/build-data.mjs). */
const AIRPORTS: AirportInfo[] = (rawAirports as Row[]).map(
  ([iata, name, city, country, lat, lon, routes]) => ({ iata, name, city, country, lat, lon, routes }),
);

export const MAX_AIRPORTS = 5;
/** En dessous, un aérodrome dessert trop peu de destinations pour être un vrai point de départ. */
const MIN_ROUTES_FOR_DEPARTURE = 5;
/** Distance à laquelle la desserte d'un aéroport compte moitié moins dans le classement. */
const PROXIMITY_KM = 150;

/** Pays ayant au moins un aéroport desservi, avec leur nombre d'aéroports. */
export function listCountries(): { code: string; airports: number }[] {
  const counts = new Map<string, number>();
  for (const a of AIRPORTS) counts.set(a.country, (counts.get(a.country) ?? 0) + 1);
  return [...counts].map(([code, airports]) => ({ code, airports }));
}

export function hasCountry(code: string): boolean {
  return AIRPORTS.some((a) => a.country === code);
}

/**
 * Les aéroports les mieux desservis du pays (jusqu'à 5). Les pistes secondaires
 * très peu desservies par rapport au premier aéroport sont écartées : elles
 * n'ont presque jamais de prix et fausseraient la comparaison.
 */
export function arrivalAirports(country: string): AirportInfo[] {
  const inCountry = AIRPORTS.filter((a) => a.country === country);
  if (inCountry.length === 0) return [];
  const threshold = Math.max(3, inCountry[0].routes * 0.05);
  return inCountry.filter((a, i) => i === 0 || a.routes >= threshold).slice(0, MAX_AIRPORTS);
}

/**
 * Aéroports de départ : les mieux desservis dans le rayon autour du lieu choisi
 * (à desserte comparable, les plus proches), affichés du plus proche au plus lointain. Si le rayon est vide, on prend les
 * plus proches, quelle que soit la distance.
 */
export function departureAirports(
  lat: number,
  lon: number,
  radiusKm: number,
): { airports: AirportInfo[]; expanded: boolean } {
  const withDistance = AIRPORTS.map((a) => ({
    ...a,
    distanceKm: Math.round(distanceKm(lat, lon, a.lat, a.lon)),
  }));
  const byDistance = (a: AirportInfo, b: AirportInfo) => a.distanceKm! - b.distanceKm!;

  const inRadius = withDistance.filter((a) => a.distanceKm <= radiusKm);
  const served = inRadius.filter((a) => a.routes >= MIN_ROUTES_FOR_DEPARTURE);
  const pool = served.length > 0 ? served : inRadius;
  if (pool.length > 0) {
    // Les mieux desservis d'abord, avec un avantage aux plus proches : un aéroport
    // moyen à 70 km passe devant un aéroport à peine plus gros à 290 km.
    const score = (a: AirportInfo) => a.routes / (1 + a.distanceKm! / PROXIMITY_KM);
    const selected = [...pool].sort((a, b) => score(b) - score(a)).slice(0, MAX_AIRPORTS);
    return { airports: selected.sort(byDistance), expanded: false };
  }

  const nearest = withDistance
    .filter((a) => a.routes >= MIN_ROUTES_FOR_DEPARTURE)
    .sort(byDistance)
    .slice(0, MAX_AIRPORTS);
  return { airports: nearest, expanded: true };
}
