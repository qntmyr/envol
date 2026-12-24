export type TripType = "rt" | "ow";

/** Nombre maximal d'escales accepté par trajet : aucune, une au plus, ou sans limite. */
export type StopsFilter = "direct" | "one" | "any";

export const maxStops = (filter: StopsFilter): number | null =>
  filter === "direct" ? 0 : filter === "one" ? 1 : null;

export type AirportInfo = {
  iata: string;
  name: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  routes: number;
  /** Distance depuis le lieu de départ choisi (départs uniquement). */
  distanceKm?: number;
};

export type Quote = {
  price: number;
  departDate: string;
  returnDate?: string;
  airline?: string;
  transfers?: number;
  link?: string;
};

export type CompareRequest = {
  lat: number;
  lon: number;
  country: string;
  month: string;
  trip: TripType;
  stops: StopsFilter;
  radiusKm: number;
  /** Codes des aéroports choisis (5 au plus de chaque côté). Absents : sélection automatique. */
  origins?: string[];
  destinations?: string[];
};

/** Ce qui est connu avant le premier prix : quels aéroports vont être comparés. */
export type ComparePlan = {
  provider: { id: string; label: string; demo: boolean };
  currency: string;
  month: string;
  trip: TripType;
  stops: StopsFilter;
  country: string;
  radiusKm: number;
  /** Vrai si aucun aéroport n'était dans le rayon et qu'on a pris les plus proches. */
  radiusExpanded: boolean;
  origins: AirportInfo[];
  destinations: AirportInfo[];
};

/** Une ligne du flux renvoyé par /api/compare (JSON, une ligne par événement). */
export type CompareEvent =
  | ({ type: "plan" } & ComparePlan)
  /** Prix de la liaison départ `row` → arrivée `col`. null = aucun prix trouvé. */
  | { type: "quote"; row: number; col: number; quote: Quote | null }
  | { type: "done"; failedRoutes: number }
  | { type: "error"; code: string; message: string };

export type PlaceResult = {
  name: string;
  country: string;
  lat: number;
  lon: number;
};

export type ApiError = {
  error: { code: string; message: string; details?: string };
};
