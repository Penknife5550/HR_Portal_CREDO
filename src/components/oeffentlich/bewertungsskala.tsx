"use client";

/**
 * Bewertungsskala der oeffentlichen Formulare (UX-Umbau U5d.1, Feinplan 4.8, F9)
 *
 * Waehlt EINE Stufe aus einer festen Reihe: Sterne (1–5) und Punkte (0–10)
 * im Exit-Interview, Noten (1–6) in der Zeugnis-Bewertung.
 *
 *   <Bewertungsskala beschriftungVon="krit-1" wert={note} onWahl={setNote}
 *     stufen={[1, 2, 3, 4, 5, 6].map((n) => ({ wert: n, name: `Note ${n}: ${WORT[n]}` }))} />
 *
 * Regeln:
 *   - Eine Auswahlgruppe (`radiogroup`); ihr Name ist Pflicht — `label` oder
 *     `beschriftungVon` (Id der sichtbaren Frage). Tab erreicht die gewaehlte
 *     Stufe, ohne Wahl die erste; die Pfeiltasten waehlen die naechste bzw.
 *     vorige Stufe, Pos1 und Ende die erste bzw. letzte. Anders als das
 *     Segment geht es nicht rundum — eine Skala hat zwei Enden.
 *   - Jede Stufe hat einen Namen in Worten („Note 2: Gut", „4 Sterne"); er
 *     enthaelt die sichtbare Zahl. Die Wahl hoert der Screenreader ueber
 *     `aria-checked`, nicht nur das Auge.
 *   - Die gewaehlte Stufe hebt sich durch Flaeche UND Schriftstaerke ab, nie
 *     nur durch Farbe. Keine Ampel: Gruen, Gelb und Rot sind Zustaende (E1),
 *     eine Note ist keiner.
 *   - Sterne sind bis zur Wahl gefuellt; beim Ueberfahren mit der Maus zeigt
 *     die Skala die Vorschau, gewaehlt wird erst mit dem Klick. Jede Wahl
 *     (Klick, Tastatur) beendet die Vorschau: Auf Touch-Geraeten loest ein
 *     Tippen `mouseenter` aus, aber nie `mouseleave` — sonst zeigten die
 *     Sterne nach einer Wahl per Tastatur weiter den getippten Wert.
 *   - Zielgroesse 44 px; elf Stufen brechen am Handy um, statt zu rollen.
 *   - `SKALA_FARBEN` ist die EINE Quelle der Farbpaare; der Kontrasttest
 *     liest sie von hier.
 */
import { useRef, useState, type KeyboardEvent } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BewertungsStufe {
  wert: number;
  /** Name fuer Screenreader; enthaelt die sichtbare Zahl („Note 2: Gut"). */
  name: string;
}

/** Farbklassen: Zahl in Ruhe, beim Ueberfahren und gewaehlt (Rand = Grenze des Bedienelements), Stern leer und voll. */
export const SKALA_FARBEN = {
  ruhe: "bg-card text-ink border-ink-2",
  ueberfahren: "hover:bg-neutral-soft",
  gewaehlt: "bg-action text-action-foreground border-action",
  sternLeer: "text-ink-2",
  sternVoll: "text-action fill-current",
} as const;

export interface BewertungsskalaProps {
  stufen: readonly BewertungsStufe[];
  wert: number | null;
  onWahl: (wert: number) => void;
  /** Zahlen in Kaesten oder Sterne. */
  art?: "zahl" | "stern";
  /** Name der Gruppe, wenn keine sichtbare Beschriftung da ist. */
  label?: string;
  /** Id der sichtbaren Frage, die die Gruppe benennt. */
  beschriftungVon?: string;
  className?: string;
}

export function Bewertungsskala({
  stufen,
  wert,
  onWahl,
  art = "zahl",
  label,
  beschriftungVon,
  className,
}: BewertungsskalaProps) {
  const knoepfe = useRef<(HTMLButtonElement | null)[]>([]);
  const [vorschau, setVorschau] = useState<number | null>(null);
  const gewaehlt = stufen.findIndex((s) => s.wert === wert);
  const halt = gewaehlt >= 0 ? gewaehlt : 0;

  const waehle = (index: number) => {
    const ziel = Math.min(Math.max(index, 0), stufen.length - 1);
    setVorschau(null);
    onWahl(stufen[ziel].wert);
    knoepfe.current[ziel]?.focus();
  };

  const taste = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const ziel =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? index + 1
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? index - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? stufen.length - 1
              : null;
    if (ziel === null) return;
    e.preventDefault();
    waehle(ziel);
  };

  const fuellung = vorschau ?? wert;

  return (
    <div
      role="radiogroup"
      aria-label={beschriftungVon ? undefined : label}
      aria-labelledby={beschriftungVon}
      data-bewertungsskala={art}
      onMouseLeave={() => setVorschau(null)}
      className={cn("flex flex-wrap", art === "stern" ? "gap-1" : "gap-1.5 sm:gap-2", className)}
    >
      {stufen.map((stufe, index) => {
        const istGewaehlt = index === gewaehlt;
        const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action";
        return (
          <button
            key={stufe.wert}
            ref={(el) => {
              knoepfe.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={istGewaehlt}
            aria-label={stufe.name}
            tabIndex={index === halt ? 0 : -1}
            onClick={() => {
              setVorschau(null);
              onWahl(stufe.wert);
            }}
            onKeyDown={(e) => taste(e, index)}
            onMouseEnter={art === "stern" ? () => setVorschau(stufe.wert) : undefined}
            className={cn(
              "flex h-11 min-w-11 touch-manipulation items-center justify-center rounded-lg",
              ring,
              art === "zahl" && [
                "border px-2 text-sm transition-colors",
                istGewaehlt ? cn(SKALA_FARBEN.gewaehlt, "font-bold") : cn(SKALA_FARBEN.ruhe, SKALA_FARBEN.ueberfahren, "font-medium"),
              ],
            )}
          >
            {art === "stern" ? (
              <Star
                aria-hidden="true"
                strokeWidth={1.5}
                className={cn(
                  "h-8 w-8 transition-colors",
                  fuellung !== null && fuellung >= stufe.wert ? SKALA_FARBEN.sternVoll : SKALA_FARBEN.sternLeer,
                )}
              />
            ) : (
              stufe.wert
            )}
          </button>
        );
      })}
    </div>
  );
}
