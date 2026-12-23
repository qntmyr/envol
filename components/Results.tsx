"use client";

import { ExternalLink, Info } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import {
  bookingUrl,
  formatDates,
  formatMonth,
  formatPrice,
  formatStay,
  formatTransfers,
  tripLabel,
} from "@/lib/format";
import { computeGridStats, indexOfMin } from "@/lib/stats";
import type { AirportInfo, ComparePlan, Quote } from "@/lib/types";
import { Annotate } from "./Annotate";
import type { QuoteGrid, SearchContext } from "./Comparator";
import { CountUp } from "./CountUp";

const plural = (count: number, singular: string, pluralForm = `${singular}s`) =>
  `${count} ${count > 1 ? pluralForm : singular}`;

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
  return (
    <div className="state">
      <h2>Rien à comparer pour l&apos;instant</h2>
      <p>
        Indiquez d&apos;où vous partez et le pays où vous allez. Les prix des 25 liaisons se poseront ici,
        une case après l&apos;autre.
      </p>
      <div className="preview" aria-hidden>
        {Array.from({ length: 25 }, (_, i) => (
          <span key={i} />
        ))}
      </div>
      <button type="button" className="button secondary" onClick={onRunExample}>
        Essayer avec Paris → Japon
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
  const [copied, setCopied] = useState(false);
  return (
    <div className="state">
      <h2>La comparaison n&apos;a pas abouti</h2>
      <p>{message}</p>
      <div className="state-actions">
        <button type="button" className="button primary" onClick={onRetry}>
          Relancer la comparaison
        </button>
        <button
          type="button"
          className="button secondary"
          onClick={async () => {
            await navigator.clipboard?.writeText(details);
            setCopied(true);
          }}
        >
          {copied ? "Détails copiés" : "Copier les détails de l'erreur"}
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
  return (
    <div className="results-body" role="status" aria-label="Comparaison des prix en cours">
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
        <p className="block-sub">La barre montre le surcoût par rapport au moins cher.</p>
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
                    {showDistance && <span className="rank-distance">à {airport.distanceKm} km</span>}
                  </span>
                  {average === null ? (
                    <span className="rank-delta">Aucun prix</span>
                  ) : (
                    <>
                      <span className="rank-delta">
                        {best ? "Le moins cher" : `+ ${formatPrice(average - lowest)}`}
                      </span>
                      <span className="rank-price">{formatPrice(average)}</span>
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
};

export function Results({ plan, quotes, received, pending, context, onTryNextMonth, onTryOneWay }: Props) {
  const { origins, destinations } = plan;
  const [hovered, setHovered] = useState<{ row: number; col: number } | null>(null);
  const stats = computeGridStats(quotes.map((row) => row.map((quote) => quote?.price ?? null)));
  const summary = `${context.placeName} → ${context.countryLabel}, ${formatMonth(plan.month)}, ${tripLabel(plan.trip)}`;

  if (!pending && stats.filled === 0) {
    return (
      <div className="state">
        <h2>Aucun prix trouvé pour {formatMonth(plan.month)}</h2>
        <p>
          Les {plural(stats.total, "liaison")} testées entre {context.placeName} et {context.countryLabel}{" "}
          n&apos;ont pas de tarif récent en {tripLabel(plan.trip)} ce mois-là.
        </p>
        <div className="state-actions">
          {onTryNextMonth && (
            <button type="button" className="button primary" onClick={onTryNextMonth}>
              Essayer le mois suivant
            </button>
          )}
          {onTryOneWay && (
            <button type="button" className="button secondary" onClick={onTryOneWay}>
              Comparer en aller simple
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
    `${origins[row].iata} → ${destinations[col].iata} : ${formatPrice(quote.price)}, ${formatStay(quote)}, ${formatTransfers(quote.transfers).toLowerCase()}`;
  const focusCell = hovered ?? (pending ? null : best);
  const focusQuote = focusCell ? quotes[focusCell.row][focusCell.col] : null;

  return (
    <div className="results-body">
      <div className="summary-row">
        <p className="summary">{summary}</p>
        <p className="progress-label" data-done={!pending}>
          {received} liaisons sur {stats.total}
        </p>
      </div>
      <div className="progress" data-done={!pending} aria-hidden>
        <div className="progress-fill" style={{ transform: `scaleX(${stats.total ? received / stats.total : 0})` }} />
      </div>

      {plan.provider.demo && (
        <Notice>
          <strong>Prix simulés.</strong> Aucune clé d&apos;API n&apos;est configurée : les aéroports et le
          classement fonctionnent, mais les montants ne sont pas de vrais tarifs.
        </Notice>
      )}
      {plan.radiusExpanded && (
        <Notice>
          Aucun aéroport desservi à moins de {plan.radiusKm} km : les plus proches ont été utilisés.
        </Notice>
      )}

      <div className="answer">
        <div className="answer-item" style={{ "--tone": "var(--sky)" } as CSSProperties}>
          <p className="answer-label">
            <span className="swatch" aria-hidden />
            Le meilleur départ, en moyenne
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
                  <CountUp value={stats.rowAverages[bestRow]!} format={formatPrice} />
                </strong>{" "}
                en moyenne, à {origins[bestRow].distanceKm} km.
                {rowSaving !== null && rowSaving >= 1 && (
                  <> Soit {formatPrice(rowSaving)} de moins que les autres départs.</>
                )}
              </p>
            </>
          )}
        </div>
        <div className="answer-item" style={{ "--tone": "var(--sage)" } as CSSProperties}>
          <p className="answer-label">
            <span className="swatch" aria-hidden />
            La meilleure arrivée, en moyenne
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
                  <CountUp value={stats.colAverages[bestCol]!} format={formatPrice} />
                </strong>{" "}
                en moyenne.
                {colSaving !== null && colSaving >= 1 && (
                  <> Soit {formatPrice(colSaving)} de moins que les autres arrivées.</>
                )}
              </p>
            </>
          )}
        </div>
        <div className="answer-item" style={{ "--tone": "var(--lime)" } as CSSProperties}>
          <p className="answer-label">
            <span className="swatch round" aria-hidden />
            La liaison la moins chère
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
                  <CountUp value={best.price} format={formatPrice} />
                </strong>
                , {formatStay(bestQuote)}.{" "}
                <a
                  href={bookingUrl(origins[best.row].iata, destinations[best.col].iata, bestQuote)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Voir le vol
                </a>
              </p>
            </>
          )}
        </div>
      </div>

      <div className="block">
        <div className="block-head">
          <div>
            <h2>Les {stats.total} liaisons</h2>
            <p className="block-sub">
              Le prix le plus bas relevé sur le mois. Les départs sont en ligne, les arrivées en colonne.
            </p>
          </div>
          <div className="legend" aria-hidden>
            <span>Moins cher</span>
            <span className="legend-ramp" />
            <span>Plus cher</span>
          </div>
        </div>
        <div className="table-scroll">
          <table className="matrix" onPointerLeave={() => setHovered(null)}>
            <thead>
              <tr>
                <th scope="col" className="corner">
                  Départ ↓ Arrivée →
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
                  Moyenne
                </th>
              </tr>
            </thead>
            <tbody>
              {origins.map((origin, i) => (
                <tr key={origin.iata}>
                  <th scope="row" title={origin.name} data-active={hovered?.row === i || undefined}>
                    <AirportName airport={origin} />
                    <span className="airport-distance">à {origin.distanceKm} km</span>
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
                        <td key={destination.iata} title="Aucun prix trouvé">
                          <span className="tile-empty">—</span>
                        </td>
                      );
                    }
                    const isBest = !pending && best?.row === i && best.col === j;
                    const price = formatPrice(quote.price);
                    return (
                      <td key={destination.iata}>
                        <a
                          className={isBest ? "tile tile-best" : "tile"}
                          data-pending={pending}
                          style={{ "--tile": tile(quote.price), "--delay": stagger(i + j) } as CSSProperties}
                          href={bookingUrl(origin.iata, destination.iata, quote)}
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
                        {stats.rowAverages[i] === null ? "—" : formatPrice(stats.rowAverages[i]!)}
                        {i === bestRow && <span className="avg-tag">meilleur départ</span>}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Moyenne</th>
                {destinations.map((destination, j) => (
                  <td key={destination.iata} className={!pending && j === bestCol ? "avg avg-best" : "avg"}>
                    {pending ? (
                      <div className="skeleton skeleton-line" />
                    ) : (
                      <>
                        {stats.colAverages[j] === null ? "—" : formatPrice(stats.colAverages[j]!)}
                        {j === bestCol && <span className="avg-tag">meilleure arrivée</span>}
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
              <span className="inspector-label">{hovered ? "sous le curseur" : "la moins chère"}</span>
              {describe(focusCell.row, focusCell.col, focusQuote)}
            </>
          ) : pending ? (
            `Recherche en cours : ${received} liaisons sur ${stats.total}.`
          ) : (
            "Survolez une case pour voir les dates et les escales."
          )}
        </p>
      </div>

      <div className="rankings">
        <Ranking
          title="Les départs, du moins cher au plus cher"
          tone="var(--sky)"
          airports={origins}
          averages={stats.rowAverages}
          pending={pending}
          showDistance
        />
        <Ranking
          title="Les arrivées, du moins cher au plus cher"
          tone="var(--sage)"
          airports={destinations}
          averages={stats.colAverages}
          pending={pending}
        />
      </div>

      {!pending && stats.adjusted && (
        <Notice>
          Prix trouvés pour {stats.filled} liaisons sur {stats.total}. Les moyennes sont corrigées pour
          rester comparables entre aéroports.
        </Notice>
      )}

      {!pending && (
        <div className="block">
          <div>
            <h2>Toutes les liaisons, par prix</h2>
            <p className="block-sub">{plural(ranked.length, "liaison")} avec un prix.</p>
          </div>
          <div className="card table-scroll">
            <table className="list">
              <thead>
                <tr>
                  <th scope="col">Départ</th>
                  <th scope="col">Arrivée</th>
                  <th scope="col" className="num">
                    Prix
                  </th>
                  <th scope="col">Dates</th>
                  <th scope="col">Escales</th>
                  {showAirline && <th scope="col">Compagnie</th>}
                  <th scope="col">
                    <span className="sr-only">Lien</span>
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
                    <td className="num price">{formatPrice(quote.price)}</td>
                    <td>{formatDates(quote)}</td>
                    <td>{formatTransfers(quote.transfers)}</td>
                    {showAirline && <td>{quote.airline ?? "—"}</td>}
                    <td className="action">
                      <a href={bookingUrl(origin.iata, destination.iata, quote)} target="_blank" rel="noreferrer">
                        Voir le vol <ExternalLink size={14} aria-hidden />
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
          ? "Montants simulés à partir de la distance et de la taille des aéroports."
          : `Prix : ${plan.provider.label}, relevés lors de recherches récentes. À confirmer au moment de réserver.`}
      </p>
    </div>
  );
}
