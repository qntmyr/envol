import type { AirportInfo, Quote, TripType } from "../types";

export type QuoteQuery = {
  origin: AirportInfo;
  destination: AirportInfo;
  /** AAAA-MM */
  month: string;
  trip: TripType;
  /** Nombre maximal d'escales par trajet, ou null sans limite. */
  maxStops: number | null;
  currency: string;
};

/** Erreur qui concerne toute la recherche (clé refusée, quota…), pas une seule liaison. */
export class ProviderError extends Error {
  constructor(
    public code: "auth" | "rate_limit" | "unavailable",
    message: string,
  ) {
    super(message);
  }
}

export interface PriceProvider {
  id: string;
  label: string;
  demo: boolean;
  /** Prix le plus bas connu pour la liaison sur le mois, ou null s'il n'y en a pas. */
  getQuote(query: QuoteQuery): Promise<Quote | null>;
}
