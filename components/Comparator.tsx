"use client";

import { LoaderCircle, LocateFixed } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { capitalize, countryName, formatMonth, upcomingMonths } from "@/lib/format";
import { distanceKm } from "@/lib/geo";
import { normalize } from "@/lib/text";
import type {
  AirportInfo,
  ApiError,
  CompareEvent,
  ComparePlan,
  PlaceResult,
  Quote,
  TripType,
} from "@/lib/types";
import { AirportPicker, MAX_AIRPORTS } from "./AirportPicker";
import { Combobox } from "./Combobox";
import { EmptyState, ErrorState, Results, ResultsSkeleton } from "./Results";
import { Tooltip } from "./Tooltip";

type Country = { code: string; name: string; key: string };
type Place = PlaceResult & { label: string };

type Draft = {
  place: Place | null;
  country: string | null;
  month: string;
  trip: TripType;
  radiusKm: number;
  /** Aéroports comparés, et s'ils ont été modifiés à la main. */
  departures: AirportInfo[];
  departuresCustom: boolean;
  arrivals: AirportInfo[];
  arrivalsCustom: boolean;
};

type RunParams = {
  place: Place;
  country: Country;
  month: string;
  trip: TripType;
  radiusKm: number;
  origins: AirportInfo[];
  destinations: AirportInfo[];
};

export type SearchContext = { placeName: string; countryLabel: string };

/** undefined = prix pas encore reçu, null = aucun prix pour la liaison. */
export type QuoteGrid = (Quote | null | undefined)[][];

type Search =
  | { status: "idle" }
  | { status: "connecting" }
  | {
      status: "running" | "done";
      plan: ComparePlan;
      quotes: QuoteGrid;
      received: number;
      context: SearchContext;
    }
  | { status: "error"; message: string; details: string };

const STORAGE_KEY = "envol:recherche:v2";
const RADII = [100, 200, 300, 500];
const DEFAULT_RADIUS = 300;
const EXAMPLE: { place: Place; country: string } = {
  place: { name: "Paris", country: "FR", lat: 48.853, lon: 2.349, label: "Paris, France" },
  country: "JP",
};

const placeLabel = (place: PlaceResult) => `${place.name}, ${countryName(place.country)}`;

function loadDraft(months: string[]): Draft {
  const fallback: Draft = {
    place: null,
    country: null,
    month: months[1],
    trip: "rt",
    radiusKm: DEFAULT_RADIUS,
    departures: [],
    departuresCustom: false,
    arrivals: [],
    arrivalsCustom: false,
  };
  const list = (value: unknown): AirportInfo[] =>
    Array.isArray(value) ? (value as AirportInfo[]).slice(0, MAX_AIRPORTS) : [];
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<Draft> | null;
    if (!saved) return fallback;
    return {
      place: saved.place ?? null,
      country: saved.country ?? null,
      month: saved.month && months.includes(saved.month) ? saved.month : fallback.month,
      trip: saved.trip === "ow" ? "ow" : "rt",
      radiusKm: RADII.includes(saved.radiusKm ?? 0) ? saved.radiusKm! : DEFAULT_RADIUS,
      departures: saved.place ? list(saved.departures) : [],
      departuresCustom: Boolean(saved.place && saved.departuresCustom),
      arrivals: saved.country ? list(saved.arrivals) : [],
      arrivalsCustom: Boolean(saved.country && saved.arrivalsCustom),
    };
  } catch {
    return fallback;
  }
}

function errorMessage(code: string | undefined): string {
  switch (code) {
    case "provider_auth":
      return "Le fournisseur de prix a refusé la clé d'API, donc aucun tarif n'a pu être lu. Vérifiez la variable TRAVELPAYOUTS_TOKEN, puis relancez la comparaison.";
    case "provider_rate_limit":
      return "Le fournisseur de prix limite le nombre de recherches par minute. Patientez une minute, puis relancez la comparaison.";
    default:
      return "Les prix n'ont pas pu être récupérés. Vos paramètres sont conservés : relancez la comparaison dans un instant.";
  }
}

export default function Comparator({ countries: countryCodes }: { countries: string[] }) {
  const months = useMemo(() => upcomingMonths(), []);
  const countries = useMemo<Country[]>(
    () =>
      countryCodes
        .map((code) => {
          const name = countryName(code);
          return { code, name, key: normalize(name) };
        })
        .sort((a, b) => a.name.localeCompare(b.name, "fr")),
    [countryCodes],
  );
  const countryByCode = useMemo(() => new Map(countries.map((c) => [c.code, c])), [countries]);

  const [initial] = useState(() => loadDraft(months));
  const [place, setPlace] = useState<Place | null>(initial.place);
  const [placeText, setPlaceText] = useState(initial.place?.label ?? "");
  const [placeOptions, setPlaceOptions] = useState<PlaceResult[]>([]);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const [country, setCountry] = useState<Country | null>(
    initial.country ? (countryByCode.get(initial.country) ?? null) : null,
  );
  const [countryText, setCountryText] = useState(country?.name ?? "");
  const [countryError, setCountryError] = useState<string | null>(null);

  const [month, setMonth] = useState(initial.month);
  const [trip, setTrip] = useState<TripType>(initial.trip);
  const [radiusKm, setRadiusKm] = useState(initial.radiusKm);
  const [search, setSearch] = useState<Search>({ status: "idle" });

  // Aéroports comparés. Les refs donnent la liste à jour aux actions asynchrones.
  const [departures, setDepartures] = useState(initial.departures);
  const [departuresCustom, setDeparturesCustom] = useState(initial.departuresCustom);
  const [departuresError, setDeparturesError] = useState<string | null>(null);
  const [radiusExpanded, setRadiusExpanded] = useState(false);
  const [arrivals, setArrivals] = useState(initial.arrivals);
  const [arrivalsCustom, setArrivalsCustom] = useState(initial.arrivalsCustom);
  const [arrivalsError, setArrivalsError] = useState<string | null>(null);
  const departuresRef = useRef(initial.departures);
  const arrivalsRef = useRef(initial.arrivals);
  const departuresPending = useRef<Promise<void> | null>(null);
  const arrivalsPending = useRef<Promise<void> | null>(null);
  // Numéro de la dernière demande de suggestions : une réponse plus ancienne est ignorée.
  const departuresRequest = useRef(0);
  const arrivalsRequest = useRef(0);

  const placeInput = useRef<HTMLInputElement>(null);
  const countryInput = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const requestRef = useRef<AbortController | null>(null);

  // Brouillon conservé entre deux visites.
  useEffect(() => {
    const draft: Draft = {
      place,
      country: country?.code ?? null,
      month,
      trip,
      radiusKm,
      departures,
      departuresCustom,
      arrivals,
      arrivalsCustom,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Stockage indisponible (navigation privée) : on continue sans brouillon.
    }
  }, [place, country, month, trip, radiusKm, departures, departuresCustom, arrivals, arrivalsCustom]);

  // Suggestions de villes pendant la saisie.
  useEffect(() => {
    const query = placeText.trim();
    if (place || query.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/places?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        const body = (await response.json()) as { places: PlaceResult[] };
        setPlaceOptions(body.places);
      } catch {
        // Requête remplacée par une saisie plus récente, ou réseau coupé : pas de suggestions.
      }
    }, 120);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [placeText, place]);

  const countryOptions = useMemo(() => {
    const query = normalize(countryText);
    if (!query || country) return countries;
    const starts = countries.filter((c) => c.key.startsWith(query));
    const contains = countries.filter((c) => !c.key.startsWith(query) && c.key.includes(query));
    return [...starts, ...contains];
  }, [countries, countryText, country]);

  const applyDepartures = (list: AirportInfo[], custom: boolean) => {
    departuresRef.current = list;
    setDepartures(list);
    setDeparturesCustom(custom);
    setDeparturesError(null);
  };

  const applyArrivals = (list: AirportInfo[], custom: boolean) => {
    arrivalsRef.current = list;
    setArrivals(list);
    setArrivalsCustom(custom);
    setArrivalsError(null);
  };

  /** Propose les aéroports de départ autour du lieu (remplace la liste en cours). */
  const suggestDepartures = (at: PlaceResult, radius: number) => {
    const request = ++departuresRequest.current;
    const pending = (async () => {
      try {
        const response = await fetch(`/api/airports?near=${at.lat},${at.lon}&radius=${radius}`);
        const body = (await response.json()) as { airports: AirportInfo[]; expanded: boolean };
        if (departuresRequest.current !== request) return;
        applyDepartures(body.airports, false);
        setRadiusExpanded(body.expanded);
      } catch {
        // Réseau coupé : la liste reste telle quelle, la validation signalera si elle est vide.
      }
    })();
    departuresPending.current = pending;
    return pending;
  };

  /** Propose les aéroports d'arrivée du pays (remplace la liste en cours). */
  const suggestArrivals = (code: string) => {
    const request = ++arrivalsRequest.current;
    const pending = (async () => {
      try {
        const response = await fetch(`/api/airports?country=${code}`);
        const body = (await response.json()) as { airports: AirportInfo[] };
        if (arrivalsRequest.current !== request) return;
        applyArrivals(body.airports, false);
      } catch {
        // Idem : la validation signalera une liste vide.
      }
    })();
    arrivalsPending.current = pending;
    return pending;
  };

  const selectPlace = (result: PlaceResult, label = placeLabel(result)) => {
    const selected = { ...result, label };
    setPlace(selected);
    setPlaceText(label);
    setPlaceOptions([]);
    setPlaceError(null);
    void suggestDepartures(selected, radiusKm);
    return selected;
  };

  const selectCountry = (selected: Country) => {
    setCountry(selected);
    setCountryText(selected.name);
    setCountryError(null);
    void suggestArrivals(selected.code);
  };

  // Brouillon d'une version précédente, sans listes : on les propose à l'ouverture.
  useEffect(() => {
    if (initial.place && initial.departures.length === 0 && !initial.departuresCustom) {
      void suggestDepartures(initial.place, initial.radiusKm);
    }
    if (initial.country && initial.arrivals.length === 0 && !initial.arrivalsCustom) {
      void suggestArrivals(initial.country);
    }
    // Une seule fois, à l'ouverture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const locate = () => {
    if (!("geolocation" in navigator)) {
      setPlaceError("La localisation n'est pas disponible dans ce navigateur. Saisissez une ville.");
      return;
    }
    setLocating(true);
    setPlaceError(null);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const lat = Number(coords.latitude.toFixed(3));
        const lon = Number(coords.longitude.toFixed(3));
        let nearest: PlaceResult | null = null;
        try {
          const response = await fetch(`/api/places?near=${lat},${lon}`);
          nearest = ((await response.json()) as { place: PlaceResult | null }).place;
        } catch {
          // Le nom de la ville est un confort : la position suffit pour chercher.
        }
        selectPlace(
          { name: nearest?.name ?? "Ma position", country: nearest?.country ?? "", lat, lon },
          nearest ? `Ma position (près de ${nearest.name})` : "Ma position",
        );
        setLocating(false);
      },
      () => {
        setPlaceError("La localisation n'a pas abouti. Saisissez une ville pour continuer.");
        setLocating(false);
      },
      { timeout: 10_000, maximumAge: 600_000 },
    );
  };

  async function run(params: RunParams) {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    const context: SearchContext = { placeName: params.place.name, countryLabel: params.country.name };
    setSearch({ status: "connecting" });
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultsRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });

    const fail = (code: string | undefined, details: string) =>
      setSearch({ status: "error", message: errorMessage(code), details });

    // Chaque ligne du flux met à jour l'écran : le plan d'abord, puis un prix à la fois.
    const apply = (event: CompareEvent) => {
      if (event.type === "plan") {
        const plan: ComparePlan = event;
        setSearch({
          status: "running",
          plan,
          quotes: plan.origins.map(() => plan.destinations.map(() => undefined)),
          received: 0,
          context,
        });
      } else if (event.type === "quote") {
        setSearch((current) => {
          if (current.status !== "running") return current;
          const quotes = current.quotes.map((row) => [...row]);
          quotes[event.row][event.col] = event.quote;
          return { ...current, quotes, received: current.received + 1 };
        });
      } else if (event.type === "done") {
        setSearch((current) => (current.status === "running" ? { ...current, status: "done" } : current));
      } else {
        fail(event.code, `${event.code} · ${event.message}`);
      }
    };

    try {
      const response = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          lat: params.place.lat,
          lon: params.place.lon,
          country: params.country.code,
          month: params.month,
          trip: params.trip,
          radiusKm: params.radiusKm,
          origins: params.origins.map((airport) => airport.iata),
          destinations: params.destinations.map((airport) => airport.iata),
        }),
      });
      if (!response.ok || !response.body) {
        const body = (await response.json().catch(() => null)) as ApiError | null;
        fail(body?.error.code, `HTTP ${response.status} · ${body?.error.code ?? "inconnu"} · ${body?.error.message ?? ""}`);
        return;
      }

      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (line.trim()) apply(JSON.parse(line) as CompareEvent);
        }
      }
      // Flux coupé avant la fin : on le dit plutôt que de laisser des cases en attente.
      setSearch((current) =>
        current.status === "running" || current.status === "connecting"
          ? { status: "error", message: errorMessage(undefined), details: "Flux interrompu avant la fin" }
          : current,
      );
    } catch (error) {
      if (controller.signal.aborted) return;
      fail(undefined, String(error));
    }
  }

  /** Complète la ville si l'utilisateur a tapé un nom sans choisir de suggestion. */
  async function resolvePlace(): Promise<Place | null> {
    if (place) return place;
    const query = placeText.trim();
    if (!query) {
      setPlaceError("Indiquez votre lieu de départ, par exemple Lyon.");
      return null;
    }
    try {
      const response = await fetch(`/api/places?q=${encodeURIComponent(query)}`);
      const [first] = ((await response.json()) as { places: PlaceResult[] }).places;
      if (first) return selectPlace(first);
    } catch {
      // Traité comme une ville introuvable ci-dessous.
    }
    setPlaceError(`Aucune ville trouvée pour « ${query} ». Essayez une ville voisine plus grande.`);
    return null;
  }

  function resolveCountry(): Country | null {
    if (country) return country;
    if (!countryText.trim()) {
      setCountryError("Choisissez le pays d'arrivée.");
      return null;
    }
    const [first] = countryOptions;
    if (first) {
      selectCountry(first);
      return first;
    }
    setCountryError(`Aucun pays ne correspond à « ${countryText.trim()} ». Choisissez-en un dans la liste.`);
    return null;
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const resolvedCountry = resolveCountry();
    const resolvedPlace = await resolvePlace();
    if (!resolvedPlace) placeInput.current?.focus();
    else if (!resolvedCountry) countryInput.current?.focus();
    if (!resolvedPlace || !resolvedCountry) return;

    // Les aéroports proposés peuvent encore être en route si le lieu vient d'être choisi.
    await Promise.all([departuresPending.current, arrivalsPending.current]);
    const origins = departuresRef.current;
    const destinations = arrivalsRef.current;
    if (origins.length === 0) setDeparturesError("Ajoutez au moins un aéroport de départ pour comparer.");
    if (destinations.length === 0) setArrivalsError("Ajoutez au moins un aéroport d'arrivée pour comparer.");
    if (origins.length === 0 || destinations.length === 0) return;

    run({ place: resolvedPlace, country: resolvedCountry, month, trip, radiusKm, origins, destinations });
  };

  const rerun = (changes: { month?: string; trip?: TripType } = {}) => {
    if (!place || !country) return;
    if (changes.month) setMonth(changes.month);
    if (changes.trip) setTrip(changes.trip);
    run({
      place,
      country,
      month,
      trip,
      radiusKm,
      origins: departuresRef.current,
      destinations: arrivalsRef.current,
      ...changes,
    });
  };

  const runExample = async () => {
    const exampleCountry = countryByCode.get(EXAMPLE.country);
    if (!exampleCountry) return;
    selectPlace(EXAMPLE.place, EXAMPLE.place.label);
    selectCountry(exampleCountry);
    await Promise.all([departuresPending.current, arrivalsPending.current]);
    run({
      place: EXAMPLE.place,
      country: exampleCountry,
      month,
      trip,
      radiusKm,
      origins: departuresRef.current,
      destinations: arrivalsRef.current,
    });
  };

  const addDeparture = (airport: AirportInfo) => {
    if (!place || departuresRef.current.length >= MAX_AIRPORTS) return;
    departuresRequest.current++;
    const km = Math.round(distanceKm(place.lat, place.lon, airport.lat, airport.lon));
    applyDepartures([...departuresRef.current, { ...airport, distanceKm: km }], true);
  };

  const addArrival = (airport: AirportInfo) => {
    if (arrivalsRef.current.length >= MAX_AIRPORTS) return;
    arrivalsRequest.current++;
    applyArrivals([...arrivalsRef.current, airport], true);
  };

  const nextMonth = months[months.indexOf(month) + 1];

  const busy = search.status === "connecting" || search.status === "running";

  return (
    <>
      <form className="card search" onSubmit={onSubmit} noValidate>
        <div className="search-bar">
          <Combobox
            label="Lieu de départ"
            placeholder="Lyon"
            text={placeText}
            inputRef={placeInput}
            options={place ? [] : placeOptions}
            getKey={(option) => `${option.name}-${option.country}-${option.lat}`}
            renderOption={(option) => (
              <>
                <span>{option.name}</span>
                <span className="muted">{countryName(option.country)}</span>
              </>
            )}
            onTextChange={(text) => {
              setPlaceText(text);
              setPlace(null);
              setPlaceError(null);
              if (text.trim().length < 2) setPlaceOptions([]);
              // Sans lieu, plus d'aéroports de départ proposés.
              departuresRequest.current++;
              departuresPending.current = null;
              applyDepartures([], false);
              setRadiusExpanded(false);
            }}
            onSelect={(option) => selectPlace(option)}
            onBlur={() => {
              if (place) return;
              if (!placeText.trim()) setPlaceError("Indiquez votre lieu de départ, par exemple Lyon.");
              else if (placeOptions[0]) selectPlace(placeOptions[0]);
            }}
            error={placeError}
            trailing={
              <Tooltip label="Utiliser ma position">
                <button type="button" className="icon-button" onClick={locate} aria-label="Utiliser ma position">
                  {locating ? <LoaderCircle className="spin" size={18} /> : <LocateFixed size={18} />}
                </button>
              </Tooltip>
            }
          />
          <Combobox
            label="Pays d'arrivée"
            placeholder="Japon"
            text={countryText}
            inputRef={countryInput}
            options={countryOptions}
            getKey={(option) => option.code}
            renderOption={(option) => <span>{option.name}</span>}
            onTextChange={(text) => {
              setCountryText(text);
              setCountry(null);
              setCountryError(null);
              arrivalsRequest.current++;
              arrivalsPending.current = null;
              applyArrivals([], false);
            }}
            onSelect={selectCountry}
            onBlur={() => {
              if (country) return;
              if (!countryText.trim()) setCountryError("Choisissez le pays d'arrivée.");
              else if (countryOptions[0]) selectCountry(countryOptions[0]);
              else setCountryError(`Aucun pays ne correspond à « ${countryText.trim()} ». Choisissez-en un dans la liste.`);
            }}
            error={countryError}
          />
          <div className="cell">
            <div className="cell-main">
              <label htmlFor="month">Mois de départ</label>
              <select id="month" className="cell-input" value={month} onChange={(e) => setMonth(e.target.value)}>
                {months.map((value) => (
                  <option key={value} value={value}>
                    {capitalize(formatMonth(value))}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button type="submit" className="button primary search-submit" aria-busy={busy}>
            <span>Comparer les prix</span>
            {busy && <LoaderCircle className="spin" size={18} aria-hidden />}
          </button>
        </div>

        <div className="search-options">
          <div className="option" role="radiogroup" aria-labelledby="trip-label">
            <span id="trip-label" className="option-label">
              Type de trajet
            </span>
            <div className="segmented" data-value={trip}>
              {(["rt", "ow"] as const).map((value) => (
                <label key={value} className="segment">
                  <input
                    type="radio"
                    name="trip"
                    value={value}
                    checked={trip === value}
                    onChange={() => setTrip(value)}
                  />
                  <span>{value === "rt" ? "Aller-retour" : "Aller simple"}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="option">
            <label htmlFor="radius" className="option-label">
              Distance max. jusqu&apos;à l&apos;aéroport
            </label>
            <select
              id="radius"
              className="input"
              value={radiusKm}
              onChange={(e) => {
                const value = Number(e.target.value);
                setRadiusKm(value);
                // Une liste modifiée à la main n'est pas écrasée par un changement de rayon.
                if (place && !departuresCustom) void suggestDepartures(place, value);
              }}
            >
              {RADII.map((value) => (
                <option key={value} value={value}>
                  {value} km
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="search-airports">
          <AirportPicker
            tone="departure"
            side="de départ"
            airports={departures}
            custom={departuresCustom}
            ready={Boolean(place)}
            emptyHint={
              place
                ? "Aucun aéroport dans la liste. Ajoutez-en un ci-dessous."
                : "Choisissez un lieu de départ : les aéroports proches apparaîtront ici."
            }
            note={
              radiusExpanded && !departuresCustom
                ? `Aucun aéroport desservi à moins de ${radiusKm} km : les plus proches sont proposés.`
                : null
            }
            error={departuresError}
            showDistance
            onAdd={addDeparture}
            onRemove={(iata) =>
              applyDepartures(
                departuresRef.current.filter((airport) => airport.iata !== iata),
                true,
              )
            }
            onReset={place ? () => void suggestDepartures(place, radiusKm) : undefined}
          />
          <AirportPicker
            tone="arrival"
            side="d'arrivée"
            airports={arrivals}
            custom={arrivalsCustom}
            ready={Boolean(country)}
            emptyHint={
              country
                ? "Aucun aéroport dans la liste. Ajoutez-en un ci-dessous."
                : "Choisissez un pays d'arrivée : ses principaux aéroports apparaîtront ici."
            }
            error={arrivalsError}
            onAdd={addArrival}
            onRemove={(iata) =>
              applyArrivals(
                arrivalsRef.current.filter((airport) => airport.iata !== iata),
                true,
              )
            }
            onReset={country ? () => void suggestArrivals(country.code) : undefined}
          />
        </div>
      </form>

      <section ref={resultsRef} id="resultats" className="results" aria-live="polite" aria-busy={busy}>
        {search.status === "idle" && <EmptyState onRunExample={runExample} />}
        {search.status === "connecting" && <ResultsSkeleton />}
        {search.status === "error" && (
          <ErrorState message={search.message} details={search.details} onRetry={() => rerun()} />
        )}
        {(search.status === "running" || search.status === "done") && (
          <Results
            plan={search.plan}
            quotes={search.quotes}
            received={search.received}
            pending={search.status === "running"}
            context={search.context}
            onTryNextMonth={nextMonth ? () => rerun({ month: nextMonth }) : undefined}
            onTryOneWay={search.plan.trip === "rt" ? () => rerun({ trip: "ow" }) : undefined}
          />
        )}
      </section>
    </>
  );
}
