/**
 * Stand einer Anzahl auf einer oeffentlichen Link-Seite (UX-Umbau U5d.4)
 *
 *   7 von 12 Voraussetzungen erfüllt
 *   ███████████░░░░░░░░░░
 *
 * Das Gegenstueck zum `Fortschritt` fuer Formulare ohne Schritte: Zeugnis-
 * Bewertung („n von m Kriterien bewertet“) und Antrag der Verbeamtung
 * („n von 12 Voraussetzungen erfüllt“). Gebaut mit dem zweiten Aufrufer
 * (Feinplan U5, 4.8, „Wie gebaut: U5d.1“).
 *
 * Regeln:
 *   - Der Stand steht in Worten (`text`); der Balken ist Zierde (`aria-hidden`).
 *   - `anteil` in Prozent, auf 0–100 begrenzt.
 *   - Keine Client-Komponente: kein Zustand, keine Ereignisse.
 */
import type { ReactNode } from "react";

export interface AnzahlstandProps {
  /** Der Stand in Worten, etwa „7 von 12 Voraussetzungen erfüllt“. */
  text: ReactNode;
  /** Gefuellter Anteil des Balkens in Prozent. */
  anteil: number;
  /** Zusatz unter dem Stand, etwa „4 werden später geprüft“. */
  zusatz?: ReactNode;
  className?: string;
}

/** Begrenzt den Anteil auf 0–100; ungueltige Werte zaehlen als 0. */
export function anteilBegrenzt(anteil: number): number {
  if (!Number.isFinite(anteil)) return 0;
  return Math.min(100, Math.max(0, Math.round(anteil)));
}

export function Anzahlstand({ text, anteil, zusatz, className }: AnzahlstandProps) {
  return (
    <div className={className} data-zaehler="">
      <p className="text-sm font-medium text-ink wrap-break-word">{text}</p>
      {zusatz ? <p className="mt-0.5 text-xs text-ink-2 wrap-break-word">{zusatz}</p> : null}
      <div aria-hidden="true" className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-soft">
        <div
          className="h-full rounded-full bg-action transition-[width] duration-500"
          style={{ width: `${anteilBegrenzt(anteil)}%` }}
        />
      </div>
    </div>
  );
}
