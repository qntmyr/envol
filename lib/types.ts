export type TripType = "rt" | "ow";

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
  radiusKm: number;
};

export type CompareResponse = {
  provider: { id: string; label: string; demo: boolean };
  currency: string;
  month: string;
  trip: TripType;
  country: string;
  radiusKm: number;
  /** Vrai si aucun aéroport n'était dans le rayon et qu'on a pris les plus proches. */
  radiusExpanded: boolean;
  origins: AirportInfo[];
  destinations: AirportInfo[];
  /** quotes[i][j] : départ i → arrivée j. null = aucun prix trouvé. */
  quotes: (Quote | null)[][];
  /** Nombre de liaisons dont la recherche a échoué (erreur réseau ou fournisseur). */
  failedRoutes: number;
};

export type PlaceResult = {
  name: string;
  country: string;
  lat: number;
  lon: number;
};

export type ApiError = {
  error: { code: string; message: string; details?: string };
};
