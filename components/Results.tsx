"use client";

import { ExternalLink, Info } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { computeGridStats, indexOfMin } from "@/lib/stats";
import type { AirportInfo, ComparePlan, Quote } from "@/lib/types";
import { Annotate } from "./Annotate";
import type { QuoteGrid, SearchContext } from "./Comparator";
import { CountUp } from "./CountUp";
import { useLocale } from "./LocaleContext";

/** Décalage d'apparition des tuiles : 30 ms par diagonale, 200 ms au plus. */
const stagger = (index: number) => `${Math.min(index * 30, 200)}ms`;

/** Du vert vif (le moins cher) au corail (le plus cher), en passant par le sable. */
const RAMP = [
  [198, 242, 61],
  [228, 238, 100],
  [242, 190, 120],
  [250, 142, 106],
];

function tileColor(t: number): string {
  const position = Math.min(Math.max(t, 0), 1) * (RAMP.length - 1);
  const index = Math.min(Math.floor(position), RAMP.length - 2);
  const mix = position - index;
  const channel = (i: number) => Math.round(RAMP[index][i] + (RAMP[index + 1][i] - RAMP[index][i]) * mix);
  return `rgb(${channel(0)}, ${channel(1)}, ${channel(2)})`;
}

export function EmptyState({ onRunExample }: { onRunExample: () => void }) {
  const { t } = useLocale();
  return (
    <div className="state">
      <h2>{t.states.emptyTitle}</h2>
      <p>{t.states.emptyText}</p>
      <div className="preview" aria-hidden>
        {Array.from({ length: 25 }, (_, i) => (
          <span key={i} />
        ))}
      </div>
      <button type="button" className="button secondary" onClick={onRunExample}>
        {t.states.tryExample}
      </button>
    </div>
  );
}

export function ErrorState({
  message,
  details,
  onRetry,
}: {
  message: string;
  details: string;
  onRetry: () => void;
}) {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);
  return (
    <div className="state">
      <h2>{t.states.errorTitle}</h2>
      <p>{message}</p>
      <div className="state-actions">
        <button type="button" className="button primary" onClick={onRetry}>
          {t.states.retry}
        </button>
        <button
          type="button"
          className="button secondary"
          onClick={async () => {
            await navigator.clipboard?.writeText(details);
            setCopied(true);
          }}
        >
          {copied ? t.states.copied : t.states.copyDetails}
        </button>
      </div>
    </div>
  );
}

function AnswerSkeleton() {
  return (
    <>
      <div className="skeleton skeleton-title" style={{ width: "70%" }} />
      <div className="skeleton skeleton-line" style={{ width: "85%" }} />
      <div className="skeleton skeleton-line" style={{ width: "55%" }} />
    </>
  );
}

/** Affiché le court instant où la liste des aéroports n'est pas encore connue. */
export function ResultsSkeleton() {
  const { t } = useLocale();
  return (
    <div className="results-body" role="status" aria-label={t.results.loading}>
      <div className="skeleton skeleton-line" style={{ width: "min(320px, 80%)" }} />
      <div className="answer">
        {[0, 1, 2].map((i) => (
          <div key={i} className="answer-item">
            <div className="skeleton skeleton-line" style={{ width: "50%" }} />
            <AnswerSkeleton />
          </div>
        ))}
      </div>
    </div>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="notice">
      <Info size={16} aria-hidden />
      <span>{children}</span>
    </p>
  );
}

function AirportName({ airport }: { airport: AirportInfo }) {
  return (
    <>
      <span className="iata">{airport.iata}</span>
      <span className="airport-city">{airport.city}</span>
    </>
  );
}

type RankingProps = {
  title: string;
  tone: string;
  airports: AirportInfo[];
  averages: (number | null)[];
  pending: boolean;
  showDistance?: boolean;
};

/**
 * Aéroports classés du moins cher au plus cher en moyenne. La barre montre le
 * surcoût par rapport au moins cher : les prix moyens sont trop proches pour
 * qu'une barre partant de zéro laisse voir l'écart.
 */
function Ranking({ title, tone, airports, averages, pending, showDistance }: RankingProps) {
  const { t, f } = useLocale();
  const known = averages.filter((v): v is number => v !== null);
  const lowest = Math.min(...known);
  const highest = Math.max(...known);
  const order = airports
    .map((airport, index) => ({ airport, average: averages[index] }))
    .sort((a, b) => (a.average ?? Infinity) - (b.average ?? Infinity));

  return (
    <div className="block" style={{ "--tone": tone } as CSSProperties}>
      <div>
        <h2>{title}</h2>
        <p className="block-sub">{t.results.rankSub}</p>
      </div>
      {pending ? (
        <ul className="rank-list" aria-hidden>
          {airports.map((airport) => (
            <li key={airport.iata} className="rank-row">
              <div className="skeleton skeleton-line" style={{ width: "55%" }} />
            </li>
          ))}
        </ul>
      ) : (
        <ol className="rank-list">
          {order.map(({ airport, average }, index) => {
            const best = average !== null && average === lowest;
            return (
              <li key={airport.iata} className={best ? "rank-row rank-best" : "rank-row"}>
                <div className="rank-line">
                  <span className="rank-pos">{index + 1}</span>
                  <span className="rank-name">
                    <AirportName airport={airport} />
                    {showDistance && airport.distanceKm !== undefined && (
                      <span className="rank-distance">{t.results.away(airport.distanceKm)}</span>
                    )}
                  </span>
                  {average === null ? (
                    <span className="rank-delta">{t.results.noPriceShort}</span>
                  ) : (
                    <>
                      <span className="rank-delta">
                        {best ? t.results.cheapest : `+ ${f.price(average - lowest)}`}
                      </span>
                      <span className="rank-price">{f.price(average)}</span>
                    </>
                  )}
                </div>
                <div className="rank-track">
                  {average !== null && average > lowest && (
                    <div
                      className="rank-fill"
                      style={{ width: `${((average - lowest) / (highest - lowest)) * 100}%` }}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

type Props = {
  plan: ComparePlan;
  quotes: QuoteGrid;
  received: number;
  pending: boolean;
  context: SearchContext;
  onTryNextMonth?: () => void;
  onTryOneWay?: () => void;
  /** Présent quand un filtre d'escales est actif : relance sans le filtre. */
  onTryAnyStops?: () => void;
};

export function Results({
  plan,
  quotes,
  received,
  pending,
  context,
  onTryNextMonth,
  onTryOneWay,
  onTryAnyStops,
}: Props) {
  const { t, f } = useLocale();
  const { origins, destinations } = plan;
  const [hovered, setHovered] = useState<{ row: number; col: number } | null>(null);
  const stats = computeGridStats(quotes.map((row) => row.map((quote) => quote?.price ?? null)));
  const summary = [
    `${context.placeName} → ${context.countryLabel}`,
    f.month(plan.month),
    f.trip(plan.trip),
    f.stopsFilter(plan.stops),
  ]
    .filter(Boolean)
    .join(", ");

  if (!pending && stats.filled === 0) {
    return (
      <div className="state">
        <h2>{t.states.zeroTitle(f.month(plan.month))}</h2>
        <p>{t.states.zeroText(stats.total, context.placeName, context.countryLabel, f.trip(plan.trip))}</p>
        <div className="state-actions">
          {onTryAnyStops && (
            <button type="button" className="button primary" onClick={onTryAnyStops}>
              {t.states.tryAnyStops}
            </button>
          )}
          {onTryNextMonth && (
            <button type="button" className={onTryAnyStops ? "button secondary" : "button primary"} onClick={onTryNextMonth}>
              {t.states.tryNextMonth}
            </button>
          )}
          {onTryOneWay && (
            <button type="button" className="button secondary" onClick={onTryOneWay}>
              {t.states.tryOneWay}
            </button>
          )}
        </div>
      </div>
    );
  }

  const bestRow = indexOfMin(stats.rowAverages);
  const bestCol = indexOfMin(stats.colAverages);
  const best = stats.best;
  const bestQuote = best ? (quotes[best.row][best.col] as Quote) : null;

  const saving = (values: (number | null)[], index: number) => {
    const others = values.filter((v, i): v is number => v !== null && i !== index);
    if (others.length === 0) return null;
    return others.reduce((sum, v) => sum + v, 0) / others.length - values[index]!;
  };
  const rowSaving = pending ? null : saving(stats.rowAverages, bestRow);
  const colSaving = pending ? null : saving(stats.colAverages, bestCol);

  // Couleur de tuile, une fois tous les prix connus (avant, l'échelle bougerait à chaque arrivée).
  const tile = (price: number) => {
    if (pending) return undefined;
    const span = stats.max! - stats.min!;
    return tileColor(span === 0 ? 0 : (price - stats.min!) / span);
  };

  const ranked = origins
    .flatMap((origin, i) =>
      destinations.flatMap((destination, j) => {
        const quote = quotes[i][j];
        return quote ? [{ origin, destination, quote }] : [];
      }),
    )
    .sort((a, b) => a.quote.price - b.quote.price);
  const showAirline = ranked.some((row) => row.quote.airline);

  const describe = (row: number, col: number, quote: Quote) =>
    `${origins[row].iata} → ${destinations[col].iata}: ${f.price(quote.price)}, ${f.stay(quote)}, ${f.transfers(quote.transfers).toLowerCase()}`;
  const focusCell = hovered ?? (pending ? null : best);
  const focusQuote = focusCell ? quotes[focusCell.row][focusCell.col] : null;

  return (
    <div className="results-body">
      <div className="summary-row">
        <p className="summary">{summary}</p>
        <p className="progress-label" data-done={!pending}>
          {t.results.progress(received, stats.total)}
        </p>
      </div>
      <div className="progress" data-done={!pending} aria-hidden>
        <div className="progress-fill" style={{ transform: `scaleX(${stats.total ? received / stats.total : 0})` }} />
      </div>

      {plan.provider.demo && (
        <Notice>
          <strong>{t.results.demoTitle}</strong> {t.results.demoText}
        </Notice>
      )}
      {plan.radiusExpanded && (
        <Notice>{t.results.radiusExpanded(plan.radiusKm)}</Notice>
      )}

      <div className="answer">
        <div className="answer-item" style={{ "--tone": "var(--sky)" } as CSSProperties}>
          <p className="answer-label">
            <span className="swatch" aria-hidden />
            {t.results.bestDeparture}
          </p>
          {pending || bestRow < 0 ? (
            <AnswerSkeleton />
          ) : (
            <>
              <p className="answer-value">
                <Annotate type="underline" colorVar="--lime" strokeWidth={5} padding={1}>
                  {origins[bestRow].city}
                </Annotate>{" "}
                <span className="answer-code">{origins[bestRow].iata}</span>
              </p>
              <p className="answer-fact">
                <strong>
                  <CountUp value={stats.rowAverages[bestRow]!} format={f.price} />
                </strong>
                {origins[bestRow].distanceKm !== undefined
                  ? t.results.averageAt(origins[bestRow].distanceKm!)
                  : t.results.average}
                {rowSaving !== null && rowSaving >= 1 && t.results.savingDepartures(f.price(rowSaving))}
              </p>
            </>
          )}
        </div>
        <div className="answer-item" style={{ "--tone": "var(--sage)" } as CSSProperties}>
          <p className="answer-label">
            <span className="swatch" aria-hidden />
            {t.results.bestArrival}
          </p>
          {pending || bestCol < 0 ? (
            <AnswerSkeleton />
          ) : (
            <>
              <p className="answer-value">
                <Annotate type="underline" colorVar="--lime" strokeWidth={5} padding={1}>
                  {destinations[bestCol].city}
                </Annotate>{" "}
                <span className="answer-code">{destinations[bestCol].iata}</span>
              </p>
              <p className="answer-fact">
                <strong>
                  <CountUp value={stats.colAverages[bestCol]!} format={f.price} />
                </strong>
                {t.results.average}
                {colSaving !== null && colSaving >= 1 && t.results.savingArrivals(f.price(colSaving))}
              </p>
            </>
          )}
        </div>
        <div className="answer-item" style={{ "--tone": "var(--lime)" } as CSSProperties}>
          <p className="answer-label">
            <span className="swatch round" aria-hidden />
            {t.results.cheapestRoute}
          </p>
          {pending || !best || !bestQuote ? (
            <AnswerSkeleton />
          ) : (
            <>
              <p className="answer-value">
                {origins[best.row].iata} → {destinations[best.col].iata}
              </p>
              <p className="answer-fact">
                <strong>
                  <CountUp value={best.price} format={f.price} />
                </strong>
                , {f.stay(bestQuote)}.{" "}
                <a
                  href={f.bookingUrl(origins[best.row].iata, destinations[best.col].iata, bestQuote)}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t.results.seeFlight}
                </a>
              </p>
            </>
          )}
        </div>
      </div>

      <div className="block">
        <div className="block-head">
          <div>
            <h2>{t.results.routesTitle(stats.total)}</h2>
            <p className="block-sub">{t.results.routesSub}</p>
          </div>
          <div className="legend" aria-hidden>
            <span>{t.results.cheaper}</span>
            <span className="legend-ramp" />
            <span>{t.results.dearer}</span>
          </div>
        </div>
        <div className="table-scroll">
          <table className="matrix" onPointerLeave={() => setHovered(null)}>
            <thead>
              <tr>
                <th scope="col" className="corner">
                  {t.results.corner}
                </th>
                {destinations.map((destination, j) => (
                  <th
                    key={destination.iata}
                    scope="col"
                    title={destination.name}
                    data-active={hovered?.col === j || undefined}
                  >
                    <AirportName airport={destination} />
                  </th>
                ))}
                <th scope="col" className="avg-head">
                  {t.results.averageHead}
                </th>
              </tr>
            </thead>
            <tbody>
              {origins.map((origin, i) => (
                <tr key={origin.iata}>
                  <th scope="row" title={origin.name} data-active={hovered?.row === i || undefined}>
                    <AirportName airport={origin} />
                    {origin.distanceKm !== undefined && (
                      <span className="airport-distance">{t.results.away(origin.distanceKm)}</span>
                    )}
                  </th>
                  {destinations.map((destination, j) => {
                    const quote = quotes[i][j];
                    if (quote === undefined) {
                      return (
                        <td key={destination.iata}>
                          <div className="skeleton skeleton-cell" />
                        </td>
                      );
                    }
                    if (quote === null) {
                      return (
                        <td key={destination.iata} title={t.results.noPrice}>
                          <span className="tile-empty">—</span>
                        </td>
                      );
                    }
                    const isBest = !pending && best?.row === i && best.col === j;
                    const price = f.price(quote.price);
                    return (
                      <td key={destination.iata}>
                        <a
                          className={isBest ? "tile tile-best" : "tile"}
                          data-pending={pending}
                          style={{ "--tile": tile(quote.price), "--delay": stagger(i + j) } as CSSProperties}
                          href={f.bookingUrl(origin.iata, destination.iata, quote)}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={describe(i, j, quote)}
                          onPointerEnter={() => setHovered({ row: i, col: j })}
                          onFocus={() => setHovered({ row: i, col: j })}
                          onBlur={() => setHovered(null)}
                        >
                          {isBest ? (
                            <Annotate type="circle" colorVar="--on-color" strokeWidth={2} padding={6}>
                              {price}
                            </Annotate>
                          ) : (
                            price
                          )}
                        </a>
                      </td>
                    );
                  })}
                  <td className={!pending && i === bestRow ? "avg avg-best" : "avg"}>
                    {pending ? (
                      <div className="skeleton skeleton-line" />
                    ) : (
                      <>
                        {stats.rowAverages[i] === null ? "—" : f.price(stats.rowAverages[i]!)}
                        {i === bestRow && <span className="avg-tag">{t.results.bestDepartureTag}</span>}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">{t.results.averageHead}</th>
                {destinations.map((destination, j) => (
                  <td key={destination.iata} className={!pending && j === bestCol ? "avg avg-best" : "avg"}>
                    {pending ? (
                      <div className="skeleton skeleton-line" />
                    ) : (
                      <>
                        {stats.colAverages[j] === null ? "—" : f.price(stats.colAverages[j]!)}
                        {j === bestCol && <span className="avg-tag">{t.results.bestArrivalTag}</span>}
                      </>
                    )}
                  </td>
                ))}
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="inspector">
          {focusCell && focusQuote ? (
            <>
              <span className="inspector-label">{hovered ? t.results.underCursor : t.results.cheapestTag}</span>
              {describe(focusCell.row, focusCell.col, focusQuote)}
            </>
          ) : pending ? (
            t.results.searching(received, stats.total)
          ) : (
            t.results.hoverHint
          )}
        </p>
      </div>

      <div className="rankings">
        <Ranking
          title={t.results.rankDepartures}
          tone="var(--sky)"
          airports={origins}
          averages={stats.rowAverages}
          pending={pending}
          showDistance
        />
        <Ranking
          title={t.results.rankArrivals}
          tone="var(--sage)"
          airports={destinations}
          averages={stats.colAverages}
          pending={pending}
        />
      </div>

      {!pending && stats.adjusted && (
        <Notice>{t.results.adjusted(stats.filled, stats.total)}</Notice>
      )}

      {!pending && (
        <div className="block">
          <div>
            <h2>{t.results.allRoutes}</h2>
            <p className="block-sub">{t.results.withPrice(ranked.length)}</p>
          </div>
          <div className="card table-scroll">
            <table className="list">
              <thead>
                <tr>
                  <th scope="col">{t.results.colDeparture}</th>
                  <th scope="col">{t.results.colArrival}</th>
                  <th scope="col" className="num">
                    {t.results.colPrice}
                  </th>
                  <th scope="col">{t.results.colDates}</th>
                  <th scope="col">{t.results.colStops}</th>
                  {showAirline && <th scope="col">{t.results.colAirline}</th>}
                  <th scope="col">
                    <span className="sr-only">{t.results.colLink}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {ranked.map(({ origin, destination, quote }) => (
                  <tr key={`${origin.iata}-${destination.iata}`}>
                    <td>
                      <AirportName airport={origin} />
                    </td>
                    <td>
                      <AirportName airport={destination} />
                    </td>
                    <td className="num price">{f.price(quote.price)}</td>
                    <td>{f.dates(quote)}</td>
                    <td>{f.transfers(quote.transfers)}</td>
                    {showAirline && <td>{quote.airline ?? "—"}</td>}
                    <td className="action">
                      <a href={f.bookingUrl(origin.iata, destination.iata, quote)} target="_blank" rel="noreferrer">
                        {t.results.seeFlight} <ExternalLink size={14} aria-hidden />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="source">
        {plan.provider.demo
          ? t.results.sourceDemo
          : t.results.sourceLive(plan.provider.label)}
      </p>
    </div>
  );
}
