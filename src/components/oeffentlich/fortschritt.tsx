"use client";

/**
 * Fortschritt eines mehrschrittigen Formulars (UX-Umbau U5b, Feinplan 4.1)
 *
 * Ersetzt die Schritt-Pillen von Fragebogen und Modalitaeten: Zehn Pillen
 * passten nicht in 1.440 px, am Handy blieben Haken ohne Titel. Jetzt:
 *
 *   Schritt 3 von 10 · Bankverbindung                     Alle Schritte ▾
 *   ███████░░░░░░░░░░░░░░
 *
 * Regeln:
 *   - Der Stand steht in Worten; der Balken ist Zierde (`aria-hidden`).
 *   - „Alle Schritte" klappt die Liste auf. Anspringen laesst sich jeder schon
 *     erreichte Schritt (`erreicht` = weitester Index); was noch nicht erreicht
 *     ist, steht gesperrt da. Jede Zeile sagt ihren Zustand in Worten
 *     („erledigt", „aktuell", „noch nicht erreicht"), nicht nur per Farbe.
 *   - Die Liste bleibt im DOM, auch zugeklappt (`hidden`) — so behalten die
 *     Knoepfe ihren Namen und ihr `title` „Schritt N: Titel".
 *   - Ob ein Sprung erst fragen muss, entscheidet die Seite (`onSprung`).
 *   - Nach einem Sprung liegt der Fokus auf „Alle Schritte“ — der gewaehlte
 *     Knopf verschwindet mit der Liste, sonst fiele der Fokus auf die Seite
 *     (U5d.4; fragt die Seite erst nach, kehrt ihr Dialog dorthin zurueck).
 *   - `freieWahl` (U5d.4, Beurteilung der Verbeamtung — dort waren die
 *     Schritte vorher Reiter): jeder Schritt ist anspringbar, auch ein noch
 *     nicht besuchter; das Wort je Zeile kommt dann aus `erledigt` des
 *     Schritts („erledigt“/„offen“), nicht aus dem weitesten Besuch — sonst
 *     hiesse nach einem Sprung nach vorn alles davor „erledigt“.
 *   - Farben nur aus Tokens.
 */
import { useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FortschrittSchritt {
  titel: string;
  /** Nur mit `freieWahl`: der Schritt ist inhaltlich fertig. */
  erledigt?: boolean;
}

export interface FortschrittProps {
  schritte: FortschrittSchritt[];
  /** Index des aktuellen Schritts (0-basiert). */
  aktuell: number;
  /** Weitester je erreichter Index; davor ist alles anspringbar. */
  erreicht: number;
  /** Sprung auf einen erreichten Schritt. */
  onSprung?: (index: number) => void;
  /** Waehrend einer laufenden Aktion: nichts anspringbar. */
  gesperrt?: boolean;
  /** Jeder Schritt anspringbar; Wort je Zeile aus `erledigt` (siehe oben). */
  freieWahl?: boolean;
}

/** „Schritt 3 von 10 · Bankverbindung" */
export function fortschrittText(aktuell: number, schritte: FortschrittSchritt[]): string {
  const titel = schritte[aktuell]?.titel ?? "";
  return `Schritt ${aktuell + 1} von ${schritte.length}${titel ? ` · ${titel}` : ""}`;
}

export function Fortschritt({
  schritte,
  aktuell,
  erreicht,
  onSprung,
  gesperrt = false,
  freieWahl = false,
}: FortschrittProps) {
  const [offen, setOffen] = useState(false);
  const listeId = useId();
  const umschalterRef = useRef<HTMLButtonElement>(null);
  const anteil = schritte.length ? Math.round(((aktuell + 1) / schritte.length) * 100) : 0;

  return (
    <div className="mb-4" data-fortschritt="">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-ink wrap-break-word">{fortschrittText(aktuell, schritte)}</p>
        {onSprung && (
          <button
            ref={umschalterRef}
            type="button"
            aria-expanded={offen}
            aria-controls={listeId}
            onClick={() => setOffen((o) => !o)}
            className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-sm text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action"
          >
            Alle Schritte
            <ChevronDown aria-hidden="true" className={cn("h-4 w-4 transition-transform", offen && "rotate-180")} />
          </button>
        )}
      </div>
      <div aria-hidden="true" className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-soft">
        <div className="h-full rounded-full bg-action transition-[width] duration-500" style={{ width: `${anteil}%` }} />
      </div>
      {onSprung && (
        <ol id={listeId} role="list" hidden={!offen} className="mt-3 rounded-xl bg-card ring-1 ring-hairline">
          {schritte.map((schritt, index) => {
            const istAktuell = index === aktuell;
            const erreichbar = freieWahl || index <= erreicht;
            const anspringbar = erreichbar && !istAktuell && !gesperrt;
            const fertig = freieWahl ? Boolean(schritt.erledigt) : index < erreicht;
            const wort = istAktuell
              ? "aktuell"
              : freieWahl
                ? fertig
                  ? "erledigt"
                  : "offen"
                : index < erreicht
                  ? "erledigt"
                  : index === erreicht
                    ? "begonnen"
                    : "noch nicht erreicht";
            return (
              <li key={index} className="border-b border-hairline last:border-b-0">
                <button
                  type="button"
                  title={
                    erreichbar
                      ? `Schritt ${index + 1}: ${schritt.titel}`
                      : `Schritt ${index + 1}: ${schritt.titel} — noch nicht erreicht`
                  }
                  aria-current={istAktuell ? "step" : undefined}
                  disabled={!anspringbar && !istAktuell}
                  onClick={() => {
                    if (!anspringbar) return;
                    umschalterRef.current?.focus();
                    setOffen(false);
                    onSprung(index);
                  }}
                  className={cn(
                    "flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm",
                    istAktuell ? "font-semibold text-ink" : erreichbar ? "text-ink hover:bg-surface" : "text-ink-2",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs",
                      fertig && !istAktuell ? "bg-ok-soft text-ok" : istAktuell ? "bg-action text-action-foreground" : "bg-neutral-soft text-ink-2",
                    )}
                  >
                    {fertig && !istAktuell ? <Check className="h-3.5 w-3.5" /> : index + 1}
                  </span>
                  <span className="min-w-0 flex-1 wrap-break-word">{schritt.titel}</span>
                  <span className="shrink-0 text-xs text-ink-2">{wort}</span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
