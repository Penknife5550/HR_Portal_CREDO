"use client";

/**
 * Ganzseiten-Zustaende der oeffentlichen Link-Seiten (UX-Umbau U5a)
 *
 * Laden, „Link geht nicht" und „erledigt" — frueher als Karte mit Claim-Logo,
 * Kreis mit Inline-SVG und CREDO-Linie vierzehnmal kopiert.
 *
 *   <LinkZustand titel="Personalfragebogen" art="laedt" />
 *   <LinkZustand titel="Personalfragebogen" art="grund" grund={linkGrund(status, text)} onErneut={laden} />
 *   <LinkZustand titel="Exit-Interview" art="fertig" ueberschrift="Vielen Dank!">Ihre Antworten …</LinkZustand>
 *
 * Regeln:
 *   - Titel und Satz eines Grundes kommen aus `LINK_TEXTE`
 *     (`src/lib/oeffentliche-links.ts`); `ueberschrift`/Kinder ersetzen sie
 *     nur, wo ein Modul eigene, abgestimmte Texte hat (Paket 4).
 *   - „Bereits abgesendet" und „zurückgezogen" sind keine Fehler: Haken statt
 *     Warnzeichen.
 *   - Unter einem Fehler steht die Antwortadresse der Personalabteilung
 *     (`useKontakt`, Entscheidung F2) — ohne gepflegte Adresse nur der Satz.
 *   - „Erneut versuchen" nur, wo ein zweiter Versuch helfen kann (Netz, zu
 *     viele Anfragen, noch nicht freigeschaltet) und die Seite einen Weg gibt.
 *   - Die Ueberschrift ist die `h1` der Seite.
 */
import type { ReactNode } from "react";
import { Check, Link2Off } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skelett } from "@/components/ui/skelett";
import { Textverweis } from "@/components/ui/textverweis";
import { LINK_TEXTE, istFertigGrund, type LinkGrund } from "@/lib/oeffentliche-links";
import { FormularRahmen } from "./formular-rahmen";
import { useKontakt } from "./kontakt";

type ZustandArt =
  | { art: "laedt" }
  | { art: "grund"; grund: LinkGrund; onErneut?: () => void }
  | { art: "fertig" };

export type LinkZustandProps = ZustandArt & {
  /** Titel des Formulars im Kopf. */
  titel: string;
  unterzeile?: ReactNode;
  /** Eigene Ueberschrift statt der des Grundes (bei `fertig` Pflicht). */
  ueberschrift?: string;
  /** Eigener Text statt des Satzes; bei `fertig` der Inhalt unter der Ueberschrift. */
  children?: ReactNode;
};

/** Die Antwortadresse als Satz: „Personalabteilung: personal@…" */
export function KontaktZeile() {
  const kontakt = useKontakt();
  if (!kontakt) return null;
  return (
    <p className="mt-4 text-sm text-ink-2">
      Personalabteilung: <Textverweis href={`mailto:${kontakt}`}>{kontakt}</Textverweis>
    </p>
  );
}

export function LinkZustand(props: LinkZustandProps) {
  const { titel, unterzeile, ueberschrift, children } = props;

  if (props.art === "laedt") {
    return (
      <FormularRahmen titel={titel} unterzeile={unterzeile} breite="schmal">
        <Skelett art="gruppe" zeilen={3} label="Seite wird geladen." />
      </FormularRahmen>
    );
  }

  const fertig = props.art === "fertig" || istFertigGrund(props.grund);
  const text = props.art === "grund" ? LINK_TEXTE[props.grund] : null;
  const Symbol = fertig ? Check : Link2Off;

  return (
    <FormularRahmen titel={titel} unterzeile={unterzeile} breite="schmal">
      <section
        data-link-zustand={props.art === "grund" ? props.grund : "FERTIG"}
        className="rounded-xl bg-card px-6 py-10 text-center ring-1 ring-hairline"
      >
        <span
          aria-hidden="true"
          className={
            fertig
              ? "mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ok-soft text-ok"
              : "mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-neutral-soft text-ink-2"
          }
        >
          <Symbol className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-lg font-semibold text-ink wrap-break-word">
          {ueberschrift ?? text?.titel ?? ""}
        </h1>
        <div className="mx-auto mt-2 max-w-md text-sm text-ink-2 wrap-break-word">
          {children ?? text?.satz}
        </div>
        {text?.kontakt && <KontaktZeile />}
        {props.art === "grund" && text?.erneut && props.onErneut && (
          <div className="mt-6">
            <Button variante="secondary" onClick={props.onErneut}>
              Erneut versuchen
            </Button>
          </div>
        )}
      </section>
    </FormularRahmen>
  );
}
