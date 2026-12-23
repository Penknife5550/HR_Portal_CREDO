"use client";

/**
 * Rahmen der oeffentlichen Link-Seiten (UX-Umbau U5a, Feinplan 4.1)
 *
 * Eine Fassung fuer alle 17 Seiten, die man ueber einen Link aus einer E-Mail
 * oeffnet (Fragebogen, Modalitaeten, Abteilungslinks, Unterlagen, Verbeamtung,
 * Elternzeit, BEM, Vertrag …). Frueher baute jede Seite ihren Kopf selbst —
 * drei davon sogar ihre eigene CREDO-Linie.
 *
 *   <FormularRahmen titel="Personalfragebogen" unterzeile="Berufskolleg"
 *     speicherstand={{ art: "gespeichert", um: letzterStand }}>
 *     …
 *   </FormularRahmen>
 *
 * Regeln:
 *   - Der Titel des Formulars steht im Kopf als Text, NICHT als `h1`: Die
 *     Ueberschrift der Seite gehoert dem Inhalt (dem Schritt, dem Zustand) —
 *     genau eine `h1` je Seite.
 *   - Der Speicherstand ist eine Statusmeldung (`role="status"`); er nennt die
 *     Uhrzeit in deutscher Zeit, nie nur einen Haken.
 *   - Keine Anrede, keine Fachbegriffe des Portals im Kopf.
 *   - Speicherstand bzw. Zusatz stehen ab 640 px rechts, darunter unter der
 *     Unterzeile (U5c): Neben dem Logo blieben am Handy sonst nur rund 70 px
 *     fuer den Titel, und er braeche Buchstabe fuer Buchstabe um.
 *   - Farben nur aus Tokens; das Logo ist eines (`credo_logo.svg`).
 *   - Klebt der Kopf (`kopfKlebt`), haelt `scroll-padding-top` an der Wurzel
 *     seine Hoehe frei (WCAG 2.4.11, seit U5d.2): Sonst rollte der Browser beim
 *     Rueckwaerts-Tabben ein Feld nur bis an die Oberkante des Fensters — unter
 *     den Kopf. Gegenstueck zu `scroll-padding-bottom` der Fussleiste
 *     (`SchrittFuss`); beim Aushaengen kommt der alte Wert zurueck.
 */
import { useCallback, type ReactNode } from "react";
import Image from "next/image";
import { CredoLinie } from "@/components/credo-linie";
import { formatZeitpunktDE } from "@/lib/format";
import { cn } from "@/lib/utils";

export type Speicherstand =
  | { art: "speichert" }
  | { art: "gespeichert"; um?: Date | string | null }
  | { art: "fehler"; text?: string };

/** „Gespeichert 14:02" — nur die Uhrzeit, in deutscher Zeit. */
export function speicherstandText(stand: Speicherstand): string {
  if (stand.art === "speichert") return "Wird gespeichert …";
  if (stand.art === "fehler") return stand.text || "Nicht gespeichert";
  const zeitpunkt = formatZeitpunktDE(stand.um ?? null);
  const uhrzeit = zeitpunkt.split(", ")[1] ?? "";
  return uhrzeit ? `Gespeichert ${uhrzeit}` : "Gespeichert";
}

export interface FormularRahmenProps {
  /** Was das ist: „Personalfragebogen", „Aufgaben für Ihre Abteilung" … */
  titel: string;
  /** Fuer wen bzw. welche Einrichtung — eine kurze Zeile. */
  unterzeile?: ReactNode;
  /** Rechts im Kopf; ohne Wert steht dort nichts (oder `kopfZusatz`). */
  speicherstand?: Speicherstand | null;
  /** Etwas Kleines rechts im Kopf statt des Speicherstands (Zaehler o. Ae.). */
  kopfZusatz?: ReactNode;
  /** Breite des Inhalts: `schmal` fuer Zustandsseiten, sonst Formularbreite. */
  breite?: "schmal" | "normal" | "breit";
  /** Klebt der Kopf beim Rollen oben? Fuer lange Formulare. */
  kopfKlebt?: boolean;
  children: ReactNode;
}

const BREITE = {
  schmal: "max-w-lg",
  normal: "max-w-3xl",
  breit: "max-w-5xl",
} as const;

/** Abstand unter dem Kopf, den `scroll-padding-top` zusaetzlich freihaelt. */
const KOPF_LUFT = 8;

/** Callback-Ref des klebenden Kopfs: seine Hoehe als `scroll-padding-top`. */
function kopfFreihalten(kopf: HTMLElement | null) {
  if (!kopf) return;
  const wurzel = document.documentElement;
  const vorher = wurzel.style.scrollPaddingTop;
  const setzen = () => {
    wurzel.style.scrollPaddingTop = `${kopf.offsetHeight + KOPF_LUFT}px`;
  };
  setzen();
  const groesse = typeof ResizeObserver !== "undefined" ? new ResizeObserver(setzen) : null;
  groesse?.observe(kopf);
  return () => {
    groesse?.disconnect();
    wurzel.style.scrollPaddingTop = vorher;
  };
}

export function FormularRahmen({
  titel,
  unterzeile,
  speicherstand,
  kopfZusatz,
  breite = "normal",
  kopfKlebt = false,
  children,
}: FormularRahmenProps) {
  // Nur der klebende Kopf haelt Platz frei; ein mitrollender verdeckt nichts.
  const kopfRef = useCallback((kopf: HTMLElement | null) => (kopfKlebt ? kopfFreihalten(kopf) : undefined), [kopfKlebt]);

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header ref={kopfRef} className={cn("bg-card", kopfKlebt && "sticky top-0 z-20")}>
        <div className={cn("mx-auto flex w-full items-center gap-3 px-4 py-3", BREITE[breite])}>
          <Image src="/credo_logo.svg" alt="CREDO" width={96} height={32} priority className="h-8 w-auto shrink-0" />
          <div className="min-w-0 flex-1 border-l border-hairline pl-3 sm:flex sm:items-center sm:gap-3">
            <div className="min-w-0 sm:flex-1">
              <p className="text-sm font-semibold text-ink wrap-break-word">{titel}</p>
              {unterzeile && <p className="text-xs text-ink-2 wrap-break-word">{unterzeile}</p>}
            </div>
            {speicherstand ? (
              <p
                role="status"
                data-speicherstand={speicherstand.art}
                className={cn(
                  "mt-0.5 text-xs sm:mt-0 sm:shrink-0",
                  speicherstand.art === "fehler" ? "font-medium text-critical" : "text-ink-2",
                )}
              >
                {speicherstandText(speicherstand)}
              </p>
            ) : (
              kopfZusatz && <div className="mt-0.5 sm:mt-0 sm:shrink-0">{kopfZusatz}</div>
            )}
          </div>
        </div>
        <CredoLinie height={3} />
      </header>
      <main className={cn("mx-auto w-full flex-1 px-4 py-6 sm:py-10", BREITE[breite])}>{children}</main>
    </div>
  );
}
