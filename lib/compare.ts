import { arrivalAirports, departureAirports, getAirport, withDistance } from "./airports";
import { getProvider } from "./providers";
import { ProviderError } from "./providers/types";
import { maxStops, type AirportInfo, type CompareEvent, type CompareRequest } from "./types";

const CURRENCY = "EUR";
const CONCURRENCY = 6;

const pick = (codes: string[]): AirportInfo[] =>
  codes.flatMap((code) => {
    const airport = getAirport(code);
    return airport ? [airport] : [];
  });

/**
 * Compare chaque départ avec chaque arrivée et signale les prix un par un, dès
 * qu'ils sont connus, pour que la grille se remplisse au fil de la recherche.
 */
export async function runComparison(
  request: CompareRequest,
  emit: (event: CompareEvent) => void,
): Promise<void> {
  const provider = getProvider();
  const automatic = departureAirports(request.lat, request.lon, request.radiusKm);
  const origins = request.origins
    ? pick(request.origins).map((airport) => withDistance(airport, request.lat, request.lon))
    : automatic.airports;
  const expanded = request.origins ? false : automatic.expanded;
  const destinations = request.destinations ? pick(request.destinations) : arrivalAirports(request.country);

  emit({
    type: "plan",
    provider: { id: provider.id, label: provider.label, demo: provider.demo },
    currency: CURRENCY,
    month: request.month,
    trip: request.trip,
    stops: request.stops,
    country: request.country,
    radiusKm: request.radiusKm,
    radiusExpanded: expanded,
    origins,
    destinations,
  });

  const routes = origins.flatMap((origin, row) =>
    destinations.map((destination, col) => ({ origin, destination, row, col })),
  );
  let failedRoutes = 0;
  let fatal: ProviderError | null = null;
  let next = 0;

  const worker = async () => {
    while (next < routes.length && !fatal) {
      const { origin, destination, row, col } = routes[next++];
      if (origin.iata === destination.iata) {
        emit({ type: "quote", row, col, quote: null });
        continue;
      }
      try {
        const quote = await provider.getQuote({
          origin,
          destination,
          month: request.month,
          trip: request.trip,
          maxStops: maxStops(request.stops),
          currency: CURRENCY,
        });
        emit({ type: "quote", row, col, quote });
      } catch (error) {
        // Une clé refusée ou un quota dépassé touche toutes les liaisons : inutile de continuer.
        if (error instanceof ProviderError && error.code !== "unavailable") {
          fatal = error;
          return;
        }
        failedRoutes++;
        emit({ type: "quote", row, col, quote: null });
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, routes.length) }, worker));

  const failure: ProviderError | null =
    fatal ??
    (routes.length > 0 && failedRoutes === routes.length
      ? new ProviderError("unavailable", "Aucune liaison n'a pu être interrogée.")
      : null);
  if (failure) {
    emit({ type: "error", code: `provider_${failure.code}`, message: failure.message });
    return;
  }
  emit({ type: "done", failedRoutes });
}
