import { distanceKm } from "../geo";
import type { PriceProvider, QuoteQuery } from "./types";

/**
 * Prix simulés, utilisés tant qu'aucune clé d'API n'est configurée. Ils sont
 * déterministes (mêmes paramètres → mêmes prix) et plausibles (distance, taille
 * des aéroports, saison), mais ne reflètent aucun tarif réel.
 */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

const SEASON = [0.92, 0.9, 0.95, 1.02, 1.05, 1.12, 1.28, 1.3, 1.05, 0.97, 0.9, 1.15];

export const demoProvider: PriceProvider = {
  id: "demo",
  label: "Prix simulés",
  demo: true,
  async getQuote({ origin, destination, month, trip, maxStops }: QuoteQuery) {
    const pair = `${origin.iata}-${destination.iata}`;
    const small = Math.min(origin.routes, destination.routes) < 15;
    if (hash(`${pair}|${month}|gap`) < (small ? 0.3 : 0.04)) return null;

    const km = distanceKm(origin.lat, origin.lon, destination.lat, destination.lon);
    const monthIndex = Number(month.slice(5, 7)) - 1;
    // Un grand aéroport a plus de concurrence, donc des prix plus bas.
    const hub = (routes: number) => 1.22 - 0.11 * Math.log10(Math.max(routes, 1));
    const airportBias = (iata: string) => 0.9 + hash(iata) * 0.2;
    const oneWay =
      (35 + km * 0.055) *
      hub(origin.routes) *
      hub(destination.routes) *
      airportBias(origin.iata) *
      airportBias(destination.iata) *
      SEASON[monthIndex] *
      (0.93 + hash(`${pair}|${month}`) * 0.14);

    // Escales du billet le moins cher, puis ce qu'il reste si le filtre l'écarte.
    const cheapestStops = km > 6000 && small ? 2 : km > 6000 || small ? 1 : hash(`${pair}|stops`) < 0.6 ? 0 : 1;
    const directExists = Math.min(origin.routes, destination.routes) >= 60 && km < 12_500;
    let transfers = cheapestStops;
    let premium = 1;
    if (maxStops !== null && cheapestStops > maxStops) {
      if (maxStops === 0 && !directExists) return null;
      if (maxStops === 1 && small && km > 9000) return null;
      transfers = maxStops;
      premium = 1 + 0.14 * (cheapestStops - maxStops);
    }
    const price = Math.round((trip === "rt" ? oneWay * 1.8 : oneWay) * premium);

    const day = 1 + Math.floor(hash(`${pair}|${month}|day`) * 20);
    const depart = new Date(Date.UTC(Number(month.slice(0, 4)), monthIndex, day));
    const back = new Date(depart.getTime() + (5 + Math.floor(hash(`${pair}|stay`) * 9)) * 86_400_000);
    const iso = (d: Date) => d.toISOString().slice(0, 10);

    return {
      price,
      departDate: iso(depart),
      returnDate: trip === "rt" ? iso(back) : undefined,
      transfers,
    };
  },
};
