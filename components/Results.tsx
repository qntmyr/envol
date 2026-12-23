"use client";

import { ArrowRight, ExternalLink, Info, PlaneTakeoff } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import {
  bookingUrl,
  formatDates,
  formatMonth,
  formatPrice,
  formatTransfers,
  tripLabel,
} from "@/lib/format";
import { computeGridStats, indexOfMin } from "@/lib/stats";
import type { AirportInfo, ComparePlan, Quote } from "@/lib/types";
import type { QuoteGrid, SearchContext } from "./Comparator";

const plural = (count: number, singular: string, pluralForm = `${singular}s`) =>
  `${count} ${count > 1 ? pluralForm : singular}`;

/** Décalage d'apparition : 30 ms par élément, 200 ms au plus. */
const stagger = (index: number) => ({ "--delay": `${Math.min(index * 30, 200)}ms` }) as CSSProperties;

export function EmptyState({ onRunExample }: { onRunExample: () => void }) {
  return (
    <div className="card state">
      <PlaneTakeoff size={24} className="state-icon" aria-hidden />
      <h2>Aucune comparaison pour l&apos;instant</h2>
      <p>
        Indiquez d&apos;où vous partez et le pays où vous allez. Vous verrez ici quel aéroport de départ
        et quel aéroport d&apos;arrivée reviennent le moins cher en moyenne.
      </p>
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
    <div className="card state">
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

function KpiSkeleton() {
  return (
    <>
      <div className="skeleton skeleton-title" style={{ width: "70%" }} />
      <div className="skeleton skeleton-line" style={{ width: "50%" }} />
      <div className="skeleton skeleton-line" style={{ width: "80%" }} />
    </>
  );
}

/** Affiché le court instant où la liste des aéroports n'est pas encore connue. */
export function ResultsSkeleton() {
  return (
    <div className="results-body" role="status" aria-label="Comparaison des prix en cours">
      <div className="skeleton skeleton-line" style={{ width: "min(320px, 80%)" }} />
      <div className="kpis">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card kpi">
            <div className="skeleton skeleton-line" style={{ width: "60%" }} />
            <KpiSkeleton />
          </div>
        ))}
      </div>
      <div className="card">
        <div className="card-head">
          <div className="skeleton skeleton-title" style={{ width: 220 }} />
        </div>
        <div className="skeleton-grid">
          {Array.from({ length: 36 }, (_, i) => (
            <div key={i} className="skeleton skeleton-cell" />
          ))}
        </div>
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
function Ranking({ title, airports, averages, pending, showDistance }: RankingProps) {
  const known = averages.filter((v): v is number => v !== null);
  const lowest = Math.min(...known);
  const highest = Math.max(...known);
  const order = airports
    .map((airport, index) => ({ airport, average: averages[index] }))
    .sort((a, b) => (a.average ?? Infinity) - (b.average ?? Infinity));

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>{title}</h2>
          <p className="card-sub">La barre montre le surcoût par rapport au moins cher.</p>
        </div>
      </div>
      {pending ? (
        <ul className="rank-list" aria-hidden>
          {airports.map((airport) => (
            <li key={airport.iata} className="rank-row">
              <div className="skeleton skeleton-line" style={{ width: "55%" }} />
              <div className="skeleton rank-track" />
            </li>
          ))}
        </ul>
      ) : (
        <ol className="rank-list">
          {order.map(({ airport, average }, index) => {
            const best = average !== null && average === lowest;
            return (
              <li key={airport.iata} className={best ? "rank-row rank-best" : "rank-row"} style={stagger(index)}>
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
  const summary = `${context.placeLabel} → ${context.countryLabel} · ${formatMonth(plan.month)} · ${tripLabel(plan.trip)}`;

  if (!pending && stats.filled === 0) {
    return (
      <div className="card state">
        <h2>Aucun prix trouvé pour {formatMonth(plan.month)}</h2>
        <p>
          Les {plural(stats.total, "liaison")} testées entre {context.placeLabel} et {context.countryLabel}{" "}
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

  // Teinte : plus le prix est bas, plus la case est marquée. Appliquée une fois tous les prix connus.
  const tint = (price: number) => {
    if (pending) return 0.04;
    const span = stats.max! - stats.min!;
    const t = span === 0 ? 0 : (price - stats.min!) / span;
    return 0.04 + (1 - t) ** 1.6 * 0.3;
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
    `${origins[row].iata} → ${destinations[col].iata} · ${formatPrice(quote.price)} · ${formatDates(quote)} · ${formatTransfers(quote.transfers)}`;
  const focusCell = hovered ?? (pending ? null : best);
  const focusQuote = focusCell ? quotes[focusCell.row][focusCell.col] : null;

  return (
    <div className="results-body">
      <div className="summary-row">
        <p className="summary">{summary}</p>
        <p className="progress-label" data-done={!pending}>
          {received} / {stats.total} liaisons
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
      <div className="kpis">
        <div className="card kpi">
          <p className="kpi-label">Meilleur départ en moyenne</p>
          {pending || bestRow < 0 ? (
            <KpiSkeleton />
          ) : (
            <div className="kpi-body">
              <p className="kpi-value">
                {origins[bestRow].city} <span className="kpi-code">{origins[bestRow].iata}</span>
              </p>
              <p className="kpi-price">
                {formatPrice(stats.rowAverages[bestRow]!)} en moyenne · à {origins[bestRow].distanceKm} km
              </p>
              <p className="kpi-meta">
                {rowSaving !== null && rowSaving >= 1
                  ? `${formatPrice(rowSaving)} de moins que les autres départs`
                  : "Seul départ avec des prix"}
              </p>
            </div>
          )}
        </div>
        <div className="card kpi">
          <p className="kpi-label">Meilleure arrivée en moyenne</p>
          {pending || bestCol < 0 ? (
            <KpiSkeleton />
          ) : (
            <div className="kpi-body" style={stagger(1)}>
              <p className="kpi-value">
                {destinations[bestCol].city} <span className="kpi-code">{destinations[bestCol].iata}</span>
              </p>
              <p className="kpi-price">{formatPrice(stats.colAverages[bestCol]!)} en moyenne</p>
              <p className="kpi-meta">
                {colSaving !== null && colSaving >= 1
                  ? `${formatPrice(colSaving)} de moins que les autres arrivées`
                  : destinations.length === 1
                    ? "Seul aéroport desservi du pays"
                    : "Seule arrivée avec des prix"}
              </p>
            </div>
          )}
        </div>
        <div className="card kpi">
          <p className="kpi-label">Combinaison la moins chère</p>
          {pending || !best || !bestQuote ? (
            <KpiSkeleton />
          ) : (
            <div className="kpi-body" style={stagger(2)}>
              <p className="kpi-value">
                {origins[best.row].iata} <ArrowRight size={18} aria-label="vers" /> {destinations[best.col].iata}
              </p>
              <p className="kpi-price">{formatPrice(best.price)}</p>
              <p className="kpi-meta">
                {formatDates(bestQuote)} ·{" "}
                <a
                  href={bookingUrl(origins[best.row].iata, destinations[best.col].iata, bestQuote)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Voir le vol
                </a>
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="rankings">
        <Ranking
          title="Départs classés par prix moyen"
          airports={origins}
          averages={stats.rowAverages}
          pending={pending}
          showDistance
        />
        <Ranking
          title="Arrivées classées par prix moyen"
          airports={destinations}
          averages={stats.colAverages}
          pending={pending}
        />
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Prix par combinaison</h2>
            <p className="card-sub">
              Prix le plus bas trouvé sur le mois pour chaque liaison. En ligne les départs, en colonne
              les arrivées.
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
                  Départ ↓ · Arrivée →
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
                        <td key={destination.iata} className="cell-empty" title="Aucun prix trouvé">
                          —
                        </td>
                      );
                    }
                    const isBest = !pending && best?.row === i && best.col === j;
                    return (
                      <td key={destination.iata}>
                        <a
                          className={isBest ? "price-cell price-cell-best" : "price-cell"}
                          style={{ "--tint": tint(quote.price), ...stagger(i + j) } as CSSProperties}
                          href={bookingUrl(origin.iata, destination.iata, quote)}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={describe(i, j, quote)}
                          onPointerEnter={() => setHovered({ row: i, col: j })}
                          onFocus={() => setHovered({ row: i, col: j })}
                          onBlur={() => setHovered(null)}
                        >
                          {formatPrice(quote.price)}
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
                        {i === bestRow && <span className="avg-tag">Meilleur départ</span>}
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
                        {j === bestCol && <span className="avg-tag">Meilleure arrivée</span>}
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
              <span className="inspector-label">{hovered ? "Liaison survolée" : "Moins chère"}</span>
              {describe(focusCell.row, focusCell.col, focusQuote)}
            </>
          ) : pending ? (
            `Recherche en cours : ${received} liaisons sur ${stats.total}.`
          ) : (
            "Survolez une case pour voir les dates et les escales."
          )}
        </p>
      </div>

      {!pending && stats.adjusted && (
        <Notice>
          Prix trouvés pour {stats.filled} liaisons sur {stats.total}. Les moyennes sont ajustées pour
          rester comparables entre aéroports.
        </Notice>
      )}

      {!pending && (
        <div className="card reveal">
          <div className="card-head">
            <div>
              <h2>Toutes les combinaisons</h2>
              <p className="card-sub">
                {plural(ranked.length, "liaison")} avec un prix, de la moins chère à la plus chère.
              </p>
            </div>
          </div>
          <div className="table-scroll">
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
