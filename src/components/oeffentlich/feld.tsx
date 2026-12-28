"use client";

/**
 * Beschriftetes Formularfeld der oeffentlichen Formulare (UX-Umbau U5d.2)
 *
 *   Geburtsdatum *
 *   Wie in der Geburtsurkunde.      ← nur mit `hilfe`
 *   [ 03.11.2026        ]
 *   Bitte mind. 10 Zeichen …        ← nur mit `fehler`
 *
 * Fuer Felder, die `Textfeld` nicht abdeckt (Datum, Auswahl, mehrzeiliger
 * Text) oder die einen Pflichtstern brauchen. Das Feld selbst baut die Seite
 * (mit `FELD_KLASSE`); `Feld` reicht ihm per Render-Funktion, was es braucht:
 *
 *   <Feld label="Geburtsdatum" pflicht>
 *     {(p) => <input type="date" {...p} className={FELD_KLASSE} … />}
 *   </Feld>
 *
 * Regeln:
 *   - Die Beschriftung ist ein echtes `<label for>` — nie nur ein Platzhalter.
 *   - `pflicht` zeigt den Stern (nur Zierde, `aria-hidden`) und setzt
 *     `required` am Feld; Pruefen bleibt Sache der Seite (Formulare mit
 *     `noValidate`).
 *   - `hilfe` (seit U5d.3) steht zwischen Beschriftung und Feld, wie beim
 *     `Textfeld`, und beschreibt das Feld (`aria-describedby`, vor dem Fehler).
 *   - `fehler` steht als Text unter dem Feld, haengt per `aria-describedby`
 *     am Feld, setzt `aria-invalid` und wird angesagt (`role="alert"`): Er
 *     erscheint nach einer Aktion, und die Seite legt den Fokus nicht um.
 *     Angesagt wird er, wenn er erscheint — derselbe Text noch einmal muss
 *     deshalb erst geleert UND gezeichnet werden (`flushSync`), sonst bleibt
 *     das Element stehen und niemand hoert den zweiten Versuch.
 *   - `ansagen={false}` nur fuer einen Fehler, der schon beim Laden steht und
 *     sich beim Tippen aendert (ein Zaehler): Er bleibt am Feld
 *     (`aria-describedby`, `aria-invalid`), wird aber nicht bei jedem
 *     Tastendruck angesagt.
 */
import { useId, type ReactNode } from "react";
import { TEXTFELD_FARBEN } from "@/components/ui/textfeld";
import { cn } from "@/lib/utils";

export interface FeldEigenschaften {
  id: string;
  required?: boolean;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
}

export interface FeldProps {
  label: string;
  pflicht?: boolean;
  /** Ein Satz, was in das Feld gehoert oder was mit der Angabe geschieht. */
  hilfe?: ReactNode;
  /** Was an der Eingabe falsch ist; leer = kein Fehler. */
  fehler?: string | null;
  /** Den Fehler ansagen (`role="alert"`); `false` nur fuer einen mitzaehlenden Fehler. */
  ansagen?: boolean;
  className?: string;
  children: (eigenschaften: FeldEigenschaften) => ReactNode;
}

export function Feld({ label, pflicht = false, hilfe, fehler, ansagen = true, className, children }: FeldProps) {
  const id = useId();
  const hilfeId = `${id}-hilfe`;
  const fehlerId = `${id}-fehler`;
  const hatFehler = !!fehler?.trim();
  const beschreibung = [hilfe ? hilfeId : null, hatFehler ? fehlerId : null].filter(Boolean).join(" ");

  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className={cn("block text-sm font-semibold wrap-break-word", TEXTFELD_FARBEN.beschriftung)}>
        {label}
        {pflicht && (
          <span className="text-critical" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {hilfe && (
        <p id={hilfeId} className={cn("text-xs wrap-break-word", TEXTFELD_FARBEN.hilfe)}>
          {hilfe}
        </p>
      )}
      {children({
        id,
        required: pflicht || undefined,
        "aria-invalid": hatFehler ? true : undefined,
        "aria-describedby": beschreibung || undefined,
      })}
      {hatFehler && (
        <p id={fehlerId} role={ansagen ? "alert" : undefined} className={cn("text-sm wrap-break-word", TEXTFELD_FARBEN.fehler)}>
          {fehler}
        </p>
      )}
    </div>
  );
}
