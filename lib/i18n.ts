import type { Quote, StopsFilter, TripType } from "./types";

export const LOCALES = ["fr", "en"] as const;
export type Locale = (typeof LOCALES)[number];

/** Adresse de la page d'accueil dans chaque langue. */
export const HOME_PATH: Record<Locale, string> = { fr: "/", en: "/en" };

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

const fr = {
  meta: {
    title: "Envol — d'où vaut-il mieux partir ?",
    description:
      "Envol compare 5 aéroports autour de toi avec 5 aéroports du pays où tu vas, et montre lesquels reviennent le moins cher en moyenne.",
  },
  nav: { cta: "Compare tes vols", language: "Langue", skip: "Aller au contenu", main: "Navigation principale" },
  hero: {
    title: "D'où vaut-il mieux partir\u00a0?",
    lead: "Envol compare 5 aéroports autour de toi avec 5 aéroports du pays où tu vas, puis montre lesquels reviennent le moins cher en moyenne.",
    note: "25 liaisons testées d'un coup",
  },
  footer: "Aéroports et liaisons : airline-route-data. Villes : GeoNames.",
  form: {
    place: "Lieu de départ",
    placeExample: "Lyon",
    country: "Pays d'arrivée",
    countryExample: "Japon",
    month: "Mois de départ",
    trip: "Type de trajet",
    roundTrip: "Aller-retour",
    oneWay: "Aller simple",
    radius: "Distance max. jusqu'à l'aéroport",
    stops: "Escales",
    stopsOptions: { direct: "Sans escale", one: "1 ou moins", any: "Tout" } as Record<StopsFilter, string>,
    submit: "Comparer les prix",
    locate: "Utiliser ma position",
    myPosition: "Ma position",
    myPositionNear: (city: string) => `Ma position (près de ${city})`,
  },
  errors: {
    placeRequired: "Indique ton lieu de départ, par exemple Lyon.",
    placeNotFound: (query: string) => `Aucune ville trouvée pour « ${query} ». Essaie une ville voisine plus grande.`,
    countryRequired: "Choisis le pays d'arrivée.",
    countryNotFound: (query: string) => `Aucun pays ne correspond à « ${query} ». Choisis-en un dans la liste.`,
    geoUnavailable: "La localisation n'est pas disponible dans ce navigateur. Saisis une ville.",
    geoFailed: "La localisation n'a pas abouti. Saisis une ville pour continuer.",
    departuresEmpty: "Ajoute au moins un aéroport de départ pour comparer.",
    arrivalsEmpty: "Ajoute au moins un aéroport d'arrivée pour comparer.",
    auth: "Le fournisseur de prix a refusé la clé d'API, donc aucun tarif n'a pu être lu. Vérifie la variable TRAVELPAYOUTS_TOKEN, puis relance la comparaison.",
    rateLimit:
      "Le fournisseur de prix limite le nombre de recherches par minute. Patiente une minute, puis relance la comparaison.",
    generic:
      "Les prix n'ont pas pu être récupérés. Tes paramètres sont conservés : relance la comparaison dans un instant.",
  },
  picker: {
    departures: "Aéroports de départ",
    arrivals: "Aéroports d'arrivée",
    reset: "Rétablir la sélection automatique",
    needPlace: "Choisis un lieu de départ : les aéroports proches apparaîtront ici.",
    needCountry: "Choisis un pays d'arrivée : ses principaux aéroports apparaîtront ici.",
    empty: "Aucun aéroport dans la liste. Ajoutes-en un ci-dessous.",
    full: (max: number) => `Maximum de ${max} atteint. Retire un aéroport pour en ajouter un autre.`,
    addDeparture: "Ajouter un aéroport de départ",
    addArrival: "Ajouter un aéroport d'arrivée",
    addExample: "CDG ou Paris",
    remove: (code: string, city: string) => `Retirer ${code} ${city}`,
    radiusExpanded: (km: number) => `Aucun aéroport desservi à moins de ${km} km : les plus proches sont proposés.`,
  },
  results: {
    loading: "Comparaison des prix en cours",
    progress: (received: number, total: number) => `${received} liaisons sur ${total}`,
    demoTitle: "Prix simulés.",
    demoText:
      "Aucune clé d'API n'est configurée : les aéroports et le classement fonctionnent, mais les montants ne sont pas de vrais tarifs.",
    radiusExpanded: (km: number) => `Aucun aéroport desservi à moins de ${km} km : les plus proches ont été utilisés.`,
    bestDeparture: "Le meilleur départ, en moyenne",
    bestArrival: "La meilleure arrivée, en moyenne",
    cheapestRoute: "La liaison la moins chère",
    averageAt: (km: number) => ` en moyenne, à ${km} km.`,
    average: " en moyenne.",
    savingDepartures: (amount: string) => ` Soit ${amount} de moins que les autres départs.`,
    savingArrivals: (amount: string) => ` Soit ${amount} de moins que les autres arrivées.`,
    seeFlight: "Voir le vol",
    routesTitle: (total: number) => `Les ${total} liaisons`,
    routesSub: "Le prix le plus bas relevé sur le mois. Les départs sont en ligne, les arrivées en colonne.",
    cheaper: "Moins cher",
    dearer: "Plus cher",
    corner: "Départ ↓ Arrivée →",
    averageHead: "Moyenne",
    away: (km: number) => `à ${km} km`,
    noPrice: "Aucun prix trouvé",
    bestDepartureTag: "meilleur départ",
    bestArrivalTag: "meilleure arrivée",
    underCursor: "sous le curseur",
    cheapestTag: "la moins chère",
    searching: (received: number, total: number) => `Recherche en cours : ${received} liaisons sur ${total}.`,
    hoverHint: "Survole une case pour voir les dates et les escales.",
    rankDepartures: "Les départs, du moins cher au plus cher",
    rankArrivals: "Les arrivées, du moins cher au plus cher",
    rankSub: "La barre montre le surcoût par rapport au moins cher.",
    cheapest: "Le moins cher",
    noPriceShort: "Aucun prix",
    adjusted: (filled: number, total: number) =>
      `Prix trouvés pour ${filled} liaisons sur ${total}. Les moyennes sont corrigées pour rester comparables entre aéroports.`,
    allRoutes: "Toutes les liaisons, par prix",
    withPrice: (count: number) => `${plural(count, "liaison", "liaisons")} avec un prix.`,
    colDeparture: "Départ",
    colArrival: "Arrivée",
    colPrice: "Prix",
    colDates: "Dates",
    colStops: "Escales",
    colAirline: "Compagnie",
    colLink: "Lien",
    sourceDemo: "Montants simulés à partir de la distance et de la taille des aéroports.",
    sourceLive: (provider: string) =>
      `Prix : ${provider}, relevés lors de recherches récentes. À confirmer au moment de réserver.`,
  },
  states: {
    emptyTitle: "Rien à comparer pour l'instant",
    emptyText:
      "Indique d'où tu pars et le pays où tu vas. Les prix des 25 liaisons se poseront ici, une case après l'autre.",
    tryExample: "Essayer avec Paris → Japon",
    errorTitle: "La comparaison n'a pas abouti",
    retry: "Relancer la comparaison",
    copyDetails: "Copier les détails de l'erreur",
    copied: "Détails copiés",
    zeroTitle: (month: string) => `Aucun prix trouvé pour ${month}`,
    zeroText: (total: number, place: string, country: string, trip: string) =>
      `Les ${plural(total, "liaison testée", "liaisons testées")} entre ${place} et ${country} n'ont pas de tarif récent en ${trip} ce mois-là.`,
    tryNextMonth: "Essayer le mois suivant",
    tryOneWay: "Comparer en aller simple",
    tryAnyStops: "Comparer avec toutes les escales",
  },
  format: {
    trip: (trip: TripType): string => (trip === "rt" ? "aller-retour" : "aller simple"),
    stopsFilter: { direct: "sans escale", one: "1 escale ou moins", any: "" } as Record<StopsFilter, string>,
    direct: "Direct",
    stops: (count: number) => plural(count, "escale", "escales"),
    stayRange: (from: string, to: string) => `du ${from} au ${to}`,
    stayDay: (day: string) => `le ${day}`,
    firstDay: "1er",
    flightsQuery: (origin: string, destination: string, when: string) =>
      `Flights from ${origin} to ${destination} ${when}`,
  },
};

export type Messages = typeof fr;

const en: Messages = {
  meta: {
    title: "Envol — where is it best to fly from?",
    description:
      "Envol compares 5 airports near you with 5 airports in the country you are going to, and shows which ones are cheapest on average.",
  },
  nav: { cta: "Compare your flights", language: "Language", skip: "Skip to content", main: "Main navigation" },
  hero: {
    title: "Where is it best to fly from?",
    lead: "Envol compares 5 airports near you with 5 airports in the country you are going to, then shows which ones are cheapest on average.",
    note: "25 routes checked in one go",
  },
  footer: "Airports and routes: airline-route-data. Cities: GeoNames.",
  form: {
    place: "Leaving from",
    placeExample: "Lyon",
    country: "Going to (country)",
    countryExample: "Japan",
    month: "Departure month",
    trip: "Trip type",
    roundTrip: "Return",
    oneWay: "One way",
    radius: "Max. distance to the airport",
    stops: "Stops",
    stopsOptions: { direct: "Direct", one: "1 or fewer", any: "Any" } as Record<StopsFilter, string>,
    submit: "Compare prices",
    locate: "Use my location",
    myPosition: "My location",
    myPositionNear: (city: string) => `My location (near ${city})`,
  },
  errors: {
    placeRequired: "Enter where you are leaving from, for example Lyon.",
    placeNotFound: (query: string) => `No city found for “${query}”. Try a larger city nearby.`,
    countryRequired: "Choose the country you are going to.",
    countryNotFound: (query: string) => `No country matches “${query}”. Choose one from the list.`,
    geoUnavailable: "Location is not available in this browser. Enter a city instead.",
    geoFailed: "Your location could not be read. Enter a city to continue.",
    departuresEmpty: "Add at least one departure airport to compare.",
    arrivalsEmpty: "Add at least one arrival airport to compare.",
    auth: "The price provider refused the API key, so no fares could be read. Check the TRAVELPAYOUTS_TOKEN variable, then run the comparison again.",
    rateLimit: "The price provider limits searches per minute. Wait a minute, then run the comparison again.",
    generic: "The prices could not be loaded. Your settings are kept: run the comparison again in a moment.",
  },
  picker: {
    departures: "Departure airports",
    arrivals: "Arrival airports",
    reset: "Restore the automatic selection",
    needPlace: "Choose where you are leaving from: nearby airports will show here.",
    needCountry: "Choose a country: its main airports will show here.",
    empty: "No airport in the list. Add one below.",
    full: (max: number) => `Maximum of ${max} reached. Remove an airport to add another.`,
    addDeparture: "Add a departure airport",
    addArrival: "Add an arrival airport",
    addExample: "CDG or Paris",
    remove: (code: string, city: string) => `Remove ${code} ${city}`,
    radiusExpanded: (km: number) => `No served airport within ${km} km: the nearest ones are suggested.`,
  },
  results: {
    loading: "Comparing prices",
    progress: (received: number, total: number) => `${received} of ${total} routes`,
    demoTitle: "Simulated prices.",
    demoText:
      "No API key is set up: the airports and the ranking work, but the amounts are not real fares.",
    radiusExpanded: (km: number) => `No served airport within ${km} km: the nearest ones were used.`,
    bestDeparture: "Best departure, on average",
    bestArrival: "Best arrival, on average",
    cheapestRoute: "Cheapest route",
    averageAt: (km: number) => ` on average, ${km} km away.`,
    average: " on average.",
    savingDepartures: (amount: string) => ` That is ${amount} less than the other departures.`,
    savingArrivals: (amount: string) => ` That is ${amount} less than the other arrivals.`,
    seeFlight: "View flight",
    routesTitle: (total: number) => `The ${total} routes`,
    routesSub: "The lowest price seen over the month. Departures in rows, arrivals in columns.",
    cheaper: "Cheaper",
    dearer: "Dearer",
    corner: "From ↓ To →",
    averageHead: "Average",
    away: (km: number) => `${km} km away`,
    noPrice: "No price found",
    bestDepartureTag: "best departure",
    bestArrivalTag: "best arrival",
    underCursor: "under the cursor",
    cheapestTag: "the cheapest",
    searching: (received: number, total: number) => `Searching: ${received} of ${total} routes.`,
    hoverHint: "Hover a tile to see the dates and stops.",
    rankDepartures: "Departures, cheapest first",
    rankArrivals: "Arrivals, cheapest first",
    rankSub: "The bar shows the extra cost against the cheapest.",
    cheapest: "Cheapest",
    noPriceShort: "No price",
    adjusted: (filled: number, total: number) =>
      `Prices found for ${filled} of ${total} routes. Averages are corrected so airports stay comparable.`,
    allRoutes: "All routes, by price",
    withPrice: (count: number) => `${plural(count, "route", "routes")} with a price.`,
    colDeparture: "From",
    colArrival: "To",
    colPrice: "Price",
    colDates: "Dates",
    colStops: "Stops",
    colAirline: "Airline",
    colLink: "Link",
    sourceDemo: "Amounts simulated from the distance and the size of the airports.",
    sourceLive: (provider: string) =>
      `Prices: ${provider}, seen in recent searches. Check them again when you book.`,
  },
  states: {
    emptyTitle: "Nothing to compare yet",
    emptyText:
      "Enter where you are leaving from and the country you are going to. The prices of the 25 routes will land here, one tile at a time.",
    tryExample: "Try Paris → Japan",
    errorTitle: "The comparison did not go through",
    retry: "Run the comparison again",
    copyDetails: "Copy the error details",
    copied: "Details copied",
    zeroTitle: (month: string) => `No price found for ${month}`,
    zeroText: (total: number, place: string, country: string, trip: string) =>
      `The ${plural(total, "route checked", "routes checked")} between ${place} and ${country} have no recent ${trip} fare that month.`,
    tryNextMonth: "Try the next month",
    tryOneWay: "Compare one-way prices",
    tryAnyStops: "Compare with any number of stops",
  },
  format: {
    trip: (trip: TripType) => (trip === "rt" ? "return" : "one way"),
    stopsFilter: { direct: "direct only", one: "1 stop or fewer", any: "" } as Record<StopsFilter, string>,
    direct: "Direct",
    stops: (count: number) => plural(count, "stop", "stops"),
    stayRange: (from: string, to: string) => `${from} to ${to}`,
    stayDay: (day: string) => `on ${day}`,
    firstDay: "1",
    flightsQuery: (origin: string, destination: string, when: string) =>
      `Flights from ${origin} to ${destination} ${when}`,
  },
};

export const MESSAGES: Record<Locale, Messages> = { fr, en };

const INTL: Record<Locale, string> = { fr: "fr-FR", en: "en-GB" };

/** Mise en forme des prix, dates et noms de pays dans la langue choisie. */
export function createFormat(locale: Locale) {
  const messages = MESSAGES[locale];
  const tag = INTL[locale];
  const price = new Intl.NumberFormat(tag, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const shortDate = new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", timeZone: "UTC" });
  const dayMonth = new Intl.DateTimeFormat(tag, { day: "numeric", month: "long", timeZone: "UTC" });
  const longMonth = new Intl.DateTimeFormat(tag, { month: "long", year: "numeric", timeZone: "UTC" });
  const regions = new Intl.DisplayNames([locale], { type: "region" });

  const date = (iso: string) => new Date(`${iso}T00:00:00Z`);
  const formatDate = (iso: string) => shortDate.format(date(iso));
  const longDay = (iso: string) => dayMonth.format(date(iso)).replace(/^1 /, `${messages.format.firstDay} `);

  return {
    locale,
    collator: tag,
    price: (value: number) => price.format(Math.round(value)),
    month: (month: string) => longMonth.format(date(`${month}-01`)),
    country(code: string): string {
      try {
        return regions.of(code) ?? code;
      } catch {
        return code;
      }
    },
    trip: messages.format.trip,
    stopsFilter: (filter: StopsFilter) => messages.format.stopsFilter[filter],
    /** « 20 mars → 26 mars », pour les tableaux. */
    dates: (quote: Quote) =>
      quote.returnDate ? `${formatDate(quote.departDate)} → ${formatDate(quote.returnDate)}` : formatDate(quote.departDate),
    /** « du 20 au 26 mars », « du 28 mars au 4 avril » ou « le 20 mars » pour un aller simple. */
    stay(quote: Quote): string {
      if (!quote.returnDate) return messages.format.stayDay(longDay(quote.departDate));
      const sameMonth = quote.departDate.slice(0, 7) === quote.returnDate.slice(0, 7);
      const from = sameMonth ? longDay(quote.departDate).split(" ")[0] : longDay(quote.departDate);
      return messages.format.stayRange(from, longDay(quote.returnDate));
    },
    transfers(count: number | undefined): string {
      if (count === undefined) return "—";
      return count === 0 ? messages.format.direct : messages.format.stops(count);
    },
    /** Lien vers l'offre du fournisseur si elle existe, sinon recherche Google Flights équivalente. */
    bookingUrl(origin: string, destination: string, quote: Quote): string {
      if (quote.link) return quote.link;
      const when = quote.returnDate
        ? `on ${quote.departDate} through ${quote.returnDate}`
        : `on ${quote.departDate} one way`;
      const query = messages.format.flightsQuery(origin, destination, when);
      return `https://www.google.com/travel/flights?hl=${locale}&curr=EUR&q=${encodeURIComponent(query)}`;
    },
  };
}

export type Format = ReturnType<typeof createFormat>;

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Les 12 prochains mois (AAAA-MM), à partir du mois en cours. */
export function upcomingMonths(now = new Date()): string[] {
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(now.getFullYear(), now.getMonth() + i, 1));
    return d.toISOString().slice(0, 7);
  });
}
