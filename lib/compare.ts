import { arrivalAirports, departureAirports } from "./airports";
import { getProvider } from "./providers";
import { ProviderError } from "./providers/types";
import type { CompareRequest, CompareResponse, Quote } from "./types";

const CURRENCY = "EUR";
const CONCURRENCY = 6;

/** Exécute les tâches avec au plus `limit` requêtes simultanées. */
async function runPool<T>(tasks: (() => Promise<T>)[], limit: number): Promise<T[]> {
  const results = new Array<T>(tasks.length);
  let next = 0;
  const worker = async () => {
    while (next < tasks.length) {
      const index = next++;
      results[index] = await tasks[index]();
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}

export async function compare(request: CompareRequest): Promise<CompareResponse> {
  const provider = getProvider();
  const { airports: origins, expanded } = departureAirports(request.lat, request.lon, request.radiusKm);
  const destinations = arrivalAirports(request.country);

  let failedRoutes = 0;
  let fatal: ProviderError | null = null;

  const tasks = origins.flatMap((origin) =>
    destinations.map((destination) => async (): Promise<Quote | null> => {
      if (origin.iata === destination.iata || fatal) return null;
      try {
        return await provider.getQuote({
          origin,
          destination,
          month: request.month,
          trip: request.trip,
          currency: CURRENCY,
        });
      } catch (error) {
        // Une clé refusée ou un quota dépassé touche toutes les liaisons : inutile de continuer.
        if (error instanceof ProviderError && error.code !== "unavailable") fatal = error;
        failedRoutes++;
        return null;
      }
    }),
  );

  const flat = await runPool(tasks, CONCURRENCY);
  if (fatal) throw fatal;
  if (tasks.length > 0 && failedRoutes === tasks.length) {
    throw new ProviderError("unavailable", "Aucune liaison n'a pu être interrogée.");
  }

  const quotes = origins.map((_, i) => flat.slice(i * destinations.length, (i + 1) * destinations.length));

  return {
    provider: { id: provider.id, label: provider.label, demo: provider.demo },
    currency: CURRENCY,
    month: request.month,
    trip: request.trip,
    country: request.country,
    radiusKm: request.radiusKm,
    radiusExpanded: expanded,
    origins,
    destinations,
    quotes,
    failedRoutes,
  };
}
