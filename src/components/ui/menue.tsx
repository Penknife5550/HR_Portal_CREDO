"use client";

/**
 * Menue „…" (UX-Umbau „Klarer Weg", aus dem Seitenkopf herausgeloest am
 * 08.12.2026, Feinplan Onboarding Tag 7)
 *
 * Ein Knopf, der weitere Handlungen aufklappt (Radix Dropdown). Der Seitenkopf
 * nutzt ihn fuer alles hinter seiner einen Hauptaktion; Listenzeilen (etwa die
 * Stellen der Abteilungskarte) fuer das, was neben ihren Knoepfen keinen Platz
 * hat.
 *
 *   <Menue label="Weitere Aktionen für IT" groesse="sm"
 *     punkte={[{ text: "Link kopieren", onWaehlen: … }, { text: "Link erneuern …", onWaehlen: … }]} />
 *
 * Regeln (vorher im Seitenkopf, unveraendert):
 *   - `label` benennt den Knopf fuer Screenreader; in einer Liste mit dem Namen
 *     der Zeile („Weitere Aktionen für IT"), sonst hiessen alle Knoepfe gleich.
 *   - Menuepunkte, die einen Dialog oeffnen, enden auf „…". Ihr `onWaehlen`
 *     laeuft erst, NACHDEM das Menue geschlossen und der Fokus zurueck auf dem
 *     „…"-Knopf ist: Ein Dialog merkt sich beim Oeffnen, wer den Fokus hatte —
 *     waere das noch der Menuepunkt, gaebe es beim Schliessen kein Ziel mehr.
 *   - Ein kritischer Punkt (`kritisch`) steht am Ende und ist rot; ein
 *     gesperrter bleibt sichtbar (abgeblendet), statt zu verschwinden — und
 *     ist dann auch mit `href` kein Verweis mehr.
 *   - In einem Menue entweder alle Punkte mit Symbol oder keiner.
 *   - `MENUE_FARBEN` ist die EINE Quelle der Farbpaare; der Kontrasttest liest
 *     sie von hier. Schatten `shadow-overlay` wie Dialog und Toast.
 *   - Ohne Punkte zeichnet das Menue nichts.
 */
import { useRef } from "react";
import Link from "next/link";
import * as RadixMenue from "@radix-ui/react-dropdown-menu";
import { MoreHorizontal, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, type ButtonGroesse } from "@/components/ui/button";

export interface MenuePunkt {
  text: string;
  symbol?: LucideIcon;
  /** Aktion; laeuft, nachdem das Menue geschlossen ist. */
  onWaehlen?: () => void;
  /** Stattdessen ein Verweis innerhalb des Portals. */
  href?: string;
  /** Loeschen, stornieren, zurueckziehen. */
  kritisch?: boolean;
  gesperrt?: boolean;
}

/** Farbklassen des Menues (auf `card`): Punkt in Ruhe und hervorgehoben, normal und kritisch. */
export const MENUE_FARBEN = {
  normal: { ruhe: "text-ink", hervor: "data-[highlighted]:bg-neutral-soft" },
  kritisch: { ruhe: "text-critical", hervor: "data-[highlighted]:bg-critical-soft" },
} as const;

const PUNKT =
  "flex cursor-default items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium outline-none select-none " +
  "data-[disabled]:opacity-60";

export interface MenueProps {
  punkte: readonly MenuePunkt[];
  /** Name des „…"-Knopfs fuer Screenreader. */
  label?: string;
  /** Groesse des Knopfs (Vorgabe `md`, in Listenzeilen `sm`). */
  groesse?: ButtonGroesse;
  /** Knopf gesperrt (`aria-disabled`), etwa waehrend eine Aktion laeuft. */
  gesperrt?: boolean;
  /** Laeuft eine Aktion aus diesem Menue? Dann Ladesymbol am Knopf (sperrt ihn zugleich). */
  laedt?: boolean;
  /**
   * Buendig mit welcher Kante des Knopfs (Vorgabe `end`: rechtsbuendig wie im
   * Seitenkopf). Steht der Knopf links in einer Zeile, `start` — sonst klappt
   * das Menue ueber den Rand der Karte nach links.
   */
  ausrichtung?: "start" | "end";
}

export function Menue({
  punkte,
  label = "Weitere Aktionen",
  groesse = "md",
  gesperrt = false,
  laedt = false,
  ausrichtung = "end",
}: MenueProps) {
  const ausstehend = useRef<(() => void) | null>(null);
  if (punkte.length === 0) return null;

  return (
    <RadixMenue.Root>
      <RadixMenue.Trigger asChild>
        <Button
          aria-label={label}
          groesse={groesse}
          aria-disabled={gesperrt || undefined}
          laedt={laedt}
          className={groesse === "sm" ? "px-2" : "px-2.5"}
        >
          {/* Beim Laden steht nur das Ladesymbol des Knopfs da. */}
          {!laedt && <MoreHorizontal aria-hidden="true" className={groesse === "sm" ? "h-4 w-4" : "h-5 w-5"} />}
        </Button>
      </RadixMenue.Trigger>
      <RadixMenue.Portal>
        <RadixMenue.Content
          align={ausrichtung}
          sideOffset={6}
          onCloseAutoFocus={() => {
            // Erst NACH diesem Ereignis liegt der Fokus wieder auf dem
            // „…"-Knopf — dann erst die Aktion (siehe Kopf).
            const aktionJetzt = ausstehend.current;
            ausstehend.current = null;
            if (aktionJetzt) queueMicrotask(aktionJetzt);
          }}
          className="z-50 min-w-48 rounded-xl border border-hairline bg-card p-1 shadow-overlay"
        >
          {punkte.map((punkt, index) => {
            const farben = punkt.kritisch ? MENUE_FARBEN.kritisch : MENUE_FARBEN.normal;
            const Symbol = punkt.symbol;
            const inhalt = (
              <>
                {Symbol && <Symbol aria-hidden="true" className="h-4 w-4 shrink-0" />}
                <span>{punkt.text}</span>
              </>
            );
            const klassen = cn(PUNKT, farben.ruhe, farben.hervor);
            // Ein gesperrter Punkt wird NIE als Verweis gezeichnet: Radix sperrt
            // nur seine eigene Auswahl, der Klick auf ein `<a>` darunter
            // oeffnete die Seite trotzdem.
            return punkt.href && !punkt.gesperrt ? (
              <RadixMenue.Item key={`${index}-${punkt.text}`} asChild className={klassen}>
                <Link href={punkt.href}>{inhalt}</Link>
              </RadixMenue.Item>
            ) : (
              <RadixMenue.Item
                key={`${index}-${punkt.text}`}
                disabled={punkt.gesperrt}
                onSelect={() => {
                  ausstehend.current = punkt.onWaehlen ?? null;
                }}
                className={klassen}
              >
                {inhalt}
              </RadixMenue.Item>
            );
          })}
        </RadixMenue.Content>
      </RadixMenue.Portal>
    </RadixMenue.Root>
  );
}
