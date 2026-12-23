import { demoProvider } from "./demo";
import { createTravelpayoutsProvider } from "./travelpayouts";
import type { PriceProvider } from "./types";

/** Travelpayouts si un jeton est configuré, sinon des prix simulés clairement signalés. */
export function getProvider(): PriceProvider {
  const token = process.env.TRAVELPAYOUTS_TOKEN?.trim();
  return token ? createTravelpayoutsProvider(token) : demoProvider;
}
