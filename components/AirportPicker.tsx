"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import type { AirportInfo } from "@/lib/types";
import { Combobox } from "./Combobox";
import { useLocale } from "./LocaleContext";

export const MAX_AIRPORTS = 5;

type Props = {
  /** Couleur du côté : bleu ciel pour les départs, vert sauge pour les arrivées. */
  tone: "departure" | "arrival";
  title: string;
  /** Libellé du champ d'ajout. */
  addLabel: string;
  airports: AirportInfo[];
  /** Vrai dès que la liste a été modifiée à la main. */
  custom: boolean;
  /** Faux tant que le lieu (ou le pays) n'est pas choisi : rien à ajouter encore. */
  ready: boolean;
  /** Affiché quand la liste est vide. */
  emptyHint: string;
  note?: string | null;
  error?: string | null;
  showDistance?: boolean;
  onAdd: (airport: AirportInfo) => void;
  onRemove: (iata: string) => void;
  /** Absent quand il n'y a pas de sélection automatique à rétablir. */
  onReset?: () => void;
};

/** Liste modifiable des aéroports comparés d'un côté du trajet (5 au plus). */
export function AirportPicker({
  tone,
  title,
  addLabel,
  airports,
  custom,
  ready,
  emptyHint,
  note,
  error,
  showDistance,
  onAdd,
  onRemove,
  onReset,
}: Props) {
  const { t } = useLocale();
  const [text, setText] = useState("");
  const [options, setOptions] = useState<AirportInfo[]>([]);
  const full = airports.length >= MAX_AIRPORTS;

  // Suggestions d'aéroports pendant la saisie.
  useEffect(() => {
    const query = text.trim();
    if (query.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/airports?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        setOptions(((await response.json()) as { airports: AirportInfo[] }).airports);
      } catch {
        // Requête remplacée par une saisie plus récente, ou réseau coupé : pas de suggestions.
      }
    }, 120);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [text]);

  const chosen = new Set(airports.map((a) => a.iata));
  const available = text.trim().length < 2 ? [] : options.filter((option) => !chosen.has(option.iata));

  return (
    <div className="picker" data-tone={tone}>
      <div className="picker-head">
        <span className="picker-title">{title}</span>
        <span className="picker-count">
          {airports.length} / {MAX_AIRPORTS}
        </span>
        {custom && onReset && (
          <button type="button" className="link-button" onClick={onReset}>
            {t.picker.reset}
          </button>
        )}
      </div>

      {airports.length === 0 ? (
        <p className="picker-hint">{emptyHint}</p>
      ) : (
        <ul className="chips">
          {airports.map((airport) => (
            <li key={airport.iata}>
              <button
                type="button"
                className="chip"
                onClick={() => onRemove(airport.iata)}
                aria-label={t.picker.remove(airport.iata, airport.city)}
                title={airport.name}
              >
                <span className="iata">{airport.iata}</span>
                <span className="chip-city">{airport.city}</span>
                {showDistance && airport.distanceKm !== undefined && (
                  <span className="chip-distance">{airport.distanceKm} km</span>
                )}
                <X size={14} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      {note && <p className="picker-note">{note}</p>}
      {error && <p className="field-error">{error}</p>}

      {!ready ? null : full ? (
        <p className="picker-full">{t.picker.full(MAX_AIRPORTS)}</p>
      ) : (
        <Combobox
          variant="field"
          label={addLabel}
          placeholder={t.picker.addExample}
          text={text}
          options={available}
          getKey={(option) => option.iata}
          renderOption={(option) => (
            <>
              <span>
                <span className="iata">{option.iata}</span> {option.city}
              </span>
              <span className="muted option-name">{option.name}</span>
            </>
          )}
          onTextChange={setText}
          onSelect={(option) => {
            onAdd(option);
            setText("");
            setOptions([]);
          }}
        />
      )}
    </div>
  );
}
