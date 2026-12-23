"use client";

import { ArrowRight, ExternalLink, Info, PlaneTakeoff } from "lucide-react";
import { useState } from "react";
import {
  bookingUrl,
  formatDates,
  formatMonth,
  formatPrice,
  formatTransfers,
  tripLabel,
} from "@/lib/format";
import { computeGridStats, indexOfMin } from "@/lib/stats";
import type { AirportInfo, CompareResponse, Quote } from "@/lib/types";
import type { SearchContext } from "./Comparator";

const plural = (count: number, singular: string, pluralForm = `${singular}s`) =>
  `${count} ${count > 1 ? pluralForm : singular}`;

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

export function ResultsSkeleton() {
  return (
    <div className="skeleton-wrap" role="status" aria-label="Comparaison des prix en cours">
      <div className="skeleton skeleton-line" style={{ width: "min(320px, 80%)" }} />
      <div className="kpis">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card kpi">
            <div className="skeleton skeleton-line" style={{ width: "60%" }} />
            <div className="skeleton skeleton-title" style={{ width: "75%" }} />
            <div className="skeleton skeleton-line" style={{ width: "45%" }} />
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

function Notice({ children }: { children: React.ReactNode }) {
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

type Props = {
  data: CompareResponse;
  context: SearchContext;
  onTryNextMonth?: () => void;
  onTryOneWay?: () => void;
};

export function Results({ data, context, onTryNextMonth, onTryOneWay }: Props) {
  const { origins, destinations, quotes } = data;
  const stats = computeGridStats(quotes.map((row) => row.map((quote) => quote?.price ?? null)));
  const summary = `${context.placeLabel} → ${context.countryLabel} · ${formatMonth(data.month)} · ${tripLabel(data.trip)}`;

  if (stats.filled === 0) {
    return (
      <div className="card state">
        <h2>Aucun prix trouvé pour {formatMonth(data.month)}</h2>
        <p>
          Les {plural(stats.total, "liaison")} testées entre {context.placeLabel} et {context.countryLabel}{" "}
          n&apos;ont pas de tarif récent en {tripLabel(data.trip)} ce mois-là.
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
  const best = stats.best!;
  const bestQuote = quotes[best.row][best.col]!;

  const known = (values: (number | null)[]) => values.filter((v): v is number => v !== null);
  const saving = (values: (number | null)[], index: number) => {
    const others = known(values.filter((_, i) => i !== index));
    if (others.length === 0) return null;
    return others.reduce((sum, v) => sum + v, 0) / others.length - values[index]!;
  };
  const rowSaving = saving(stats.rowAverages, bestRow);
  const colSaving = saving(stats.colAverages, bestCol);

  // Teinte : plus le prix est bas, plus la case est marquée.
  const tint = (price: number) => {
    const span = stats.max! - stats.min!;
    const t = span === 0 ? 0 : (price - stats.min!) / span;
    return 0.03 + (1 - t) ** 1.6 * 0.3;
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

  const cellTitle = (origin: AirportInfo, destination: AirportInfo, quote: Quote) =>
    `${origin.iata} → ${destination.iata} · ${formatPrice(quote.price)} · ${formatDates(quote)} · ${formatTransfers(quote.transfers)}`;

  return (
    <div className="results-body">
      <p className="summary">{summary}</p>

      {data.provider.demo && (
        <Notice>
          <strong>Prix simulés.</strong> Aucune clé d&apos;API n&apos;est configurée : les aéroports et le
          classement fonctionnent, mais les montants ne sont pas de vrais tarifs.
        </Notice>
      )}
      {data.radiusExpanded && (
        <Notice>
          Aucun aéroport desservi à moins de {data.radiusKm} km : les plus proches ont été utilisés.
        </Notice>
      )}
      {stats.adjusted && (
        <Notice>
          Prix trouvés pour {stats.filled} liaisons sur {stats.total}. Les moyennes sont ajustées pour
          rester comparables entre aéroports.
        </Notice>
      )}

      <div className="kpis">
        <div className="card kpi">
          <p className="kpi-label">Meilleur départ en moyenne</p>
          <p className="kpi-value">
            {origins[bestRow].city} <span className="kpi-code">{origins[bestRow].iata}</span>
          </p>
          <p className="kpi-price">{formatPrice(stats.rowAverages[bestRow]!)} en moyenne</p>
          <p className="kpi-meta">
            {rowSaving !== null && rowSaving >= 1
              ? `${formatPrice(rowSaving)} de moins que les autres départs`
              : "Seul départ avec des prix"}
            {` · à\u00a0${origins[bestRow].distanceKm}\u00a0km`}
          </p>
        </div>
        <div className="card kpi">
          <p className="kpi-label">Meilleure arrivée en moyenne</p>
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
        <div className="card kpi">
          <p className="kpi-label">Combinaison la moins chère</p>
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
          <table className="matrix">
            <thead>
              <tr>
                <th scope="col" className="corner">
                  Départ ↓ · Arrivée →
                </th>
                {destinations.map((destination) => (
                  <th key={destination.iata} scope="col" title={destination.name}>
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
                  <th scope="row" title={origin.name}>
                    <AirportName airport={origin} />
                    <span className="airport-distance">à {origin.distanceKm} km</span>
                  </th>
                  {destinations.map((destination, j) => {
                    const quote = quotes[i][j];
                    if (!quote) {
                      return (
                        <td key={destination.iata} className="cell-empty" title="Aucun prix trouvé">
                          —
                        </td>
                      );
                    }
                    const isBest = i === best.row && j === best.col;
                    return (
                      <td key={destination.iata}>
                        <a
                          className={isBest ? "cell cell-best" : "cell"}
                          style={{ "--tint": tint(quote.price) } as React.CSSProperties}
                          href={bookingUrl(origin.iata, destination.iata, quote)}
                          target="_blank"
                          rel="noreferrer"
                          title={cellTitle(origin, destination, quote)}
                        >
                          {formatPrice(quote.price)}
                        </a>
                      </td>
                    );
                  })}
                  <td className={i === bestRow ? "avg avg-best" : "avg"}>
                    {stats.rowAverages[i] === null ? "—" : formatPrice(stats.rowAverages[i]!)}
                    {i === bestRow && <span className="avg-tag">Meilleur départ</span>}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Moyenne</th>
                {destinations.map((destination, j) => (
                  <td key={destination.iata} className={j === bestCol ? "avg avg-best" : "avg"}>
                    {stats.colAverages[j] === null ? "—" : formatPrice(stats.colAverages[j]!)}
                    {j === bestCol && <span className="avg-tag">Meilleure arrivée</span>}
                  </td>
                ))}
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div className="card">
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

      <p className="source">
        {data.provider.demo
          ? "Montants simulés à partir de la distance et de la taille des aéroports."
          : `Prix : ${data.provider.label}, relevés lors de recherches récentes. À confirmer au moment de réserver.`}
      </p>
    </div>
  );
}
