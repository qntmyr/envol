import type { Quote, TripType } from "./types";

const price = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const shortDate = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const longMonth = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });
const regions = new Intl.DisplayNames(["fr"], { type: "region" });

export const formatPrice = (value: number) => price.format(Math.round(value));
export const formatDate = (iso: string) => shortDate.format(new Date(`${iso}T00:00:00Z`));
export const formatMonth = (month: string) => longMonth.format(new Date(`${month}-01T00:00:00Z`));
export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function countryName(code: string): string {
  try {
    return regions.of(code) ?? code;
  } catch {
    return code;
  }
}

export const tripLabel = (trip: TripType) => (trip === "rt" ? "aller-retour" : "aller simple");

export function formatDates(quote: Quote): string {
  return quote.returnDate
    ? `${formatDate(quote.departDate)} → ${formatDate(quote.returnDate)}`
    : formatDate(quote.departDate);
}

const dayMonth = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });

/** « du 20 au 26 mars », « du 28 mars au 4 avril » ou « le 20 mars » pour un aller simple. */
export function formatStay(quote: Quote): string {
  const text = (iso: string) => dayMonth.format(new Date(`${iso}T00:00:00Z`)).replace(/^1 /, "1er ");
  if (!quote.returnDate) return `le ${text(quote.departDate)}`;
  const sameMonth = quote.departDate.slice(0, 7) === quote.returnDate.slice(0, 7);
  const from = sameMonth ? text(quote.departDate).split(" ")[0] : text(quote.departDate);
  return `du ${from} au ${text(quote.returnDate)}`;
}

export function formatTransfers(transfers: number | undefined): string {
  if (transfers === undefined) return "—";
  if (transfers === 0) return "Direct";
  return transfers === 1 ? "1 escale" : `${transfers} escales`;
}

/** Lien vers l'offre du fournisseur si elle existe, sinon recherche Google Flights équivalente. */
export function bookingUrl(origin: string, destination: string, quote: Quote): string {
  if (quote.link) return quote.link;
  const when = quote.returnDate
    ? `on ${quote.departDate} through ${quote.returnDate}`
    : `on ${quote.departDate} one way`;
  const query = `Flights from ${origin} to ${destination} ${when}`;
  return `https://www.google.com/travel/flights?hl=fr&curr=EUR&q=${encodeURIComponent(query)}`;
}

/** Les 12 prochains mois (AAAA-MM), à partir du mois en cours. */
export function upcomingMonths(now = new Date()): string[] {
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(now.getFullYear(), now.getMonth() + i, 1));
    return d.toISOString().slice(0, 7);
  });
}
