import type { Quote } from "../types";
import { ProviderError, type PriceProvider, type QuoteQuery } from "./types";

/**
 * API de données Travelpayouts / Aviasales (gratuite avec un jeton partenaire).
 * Renvoie les prix les plus bas trouvés par les utilisateurs d'Aviasales sur les
 * dernières 48 h : des prix observés, pas une recherche en direct.
 */
const ENDPOINT = "https://api.travelpayouts.com/aviasales/v3/prices_for_dates";
const BOOKING_BASE = "https://www.aviasales.com";
const TIMEOUT_MS = 12_000;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

type Ticket = {
  origin_airport?: string;
  destination_airport?: string;
  price: number;
  airline?: string;
  departure_at?: string;
  return_at?: string;
  transfers?: number;
  link?: string;
};

const cache = new Map<string, { at: number; quote: Quote | null }>();

async function request(url: string, token: string, attempt = 0): Promise<Ticket[]> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { "X-Access-Token": token, Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    throw new ProviderError("unavailable", "Travelpayouts ne répond pas.");
  }

  if (response.status === 401 || response.status === 403) {
    throw new ProviderError("auth", "Travelpayouts a refusé le jeton d'accès.");
  }
  if (response.status === 429 || response.status >= 500) {
    if (attempt < 2) {
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
      return request(url, token, attempt + 1);
    }
    throw new ProviderError(
      response.status === 429 ? "rate_limit" : "unavailable",
      `Travelpayouts a répondu ${response.status}.`,
    );
  }
  if (!response.ok) {
    // 400 : liaison ou paramètre inconnu du fournisseur → pas de prix pour cette case.
    return [];
  }

  const body = (await response.json()) as { success?: boolean; data?: unknown; error?: string };
  if (body.success === false) {
    if (/token|unauthorized/i.test(body.error ?? "")) {
      throw new ProviderError("auth", "Travelpayouts a refusé le jeton d'accès.");
    }
    return [];
  }
  return Array.isArray(body.data) ? (body.data as Ticket[]) : [];
}

export function createTravelpayoutsProvider(token: string): PriceProvider {
  return {
    id: "travelpayouts",
    label: "Travelpayouts (Aviasales)",
    demo: false,
    async getQuote({ origin, destination, month, trip, currency }: QuoteQuery) {
      const key = [origin.iata, destination.iata, month, trip, currency].join("|");
      const cached = cache.get(key);
      if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.quote;

      const params = new URLSearchParams({
        origin: origin.iata,
        destination: destination.iata,
        departure_at: month,
        one_way: trip === "ow" ? "true" : "false",
        currency: currency.toLowerCase(),
        // Sans marché explicite, l'API répond pour le marché russe.
        market: origin.country.toLowerCase(),
        sorting: "price",
        unique: "false",
        direct: "false",
        limit: "30",
      });
      const tickets = await request(`${ENDPOINT}?${params}`, token);

      // L'API regroupe parfois par ville : on ne garde que les billets de ces deux aéroports.
      const cheapest = tickets
        .filter(
          (t) =>
            typeof t.price === "number" &&
            t.price > 0 &&
            (!t.origin_airport || t.origin_airport === origin.iata) &&
            (!t.destination_airport || t.destination_airport === destination.iata) &&
            (trip === "ow" || Boolean(t.return_at)),
        )
        .sort((a, b) => a.price - b.price)[0];

      const quote: Quote | null = cheapest
        ? {
            price: cheapest.price,
            departDate: cheapest.departure_at?.slice(0, 10) ?? `${month}-01`,
            returnDate: trip === "rt" ? cheapest.return_at?.slice(0, 10) : undefined,
            airline: cheapest.airline,
            transfers: cheapest.transfers,
            link: cheapest.link ? `${BOOKING_BASE}${cheapest.link}` : undefined,
          }
        : null;
      cache.set(key, { at: Date.now(), quote });
      return quote;
    },
  };
}
