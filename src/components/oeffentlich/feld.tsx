"use client";

/**
 * Beschriftetes Formularfeld der oeffentlichen Formulare (UX-Umbau U5d.2)
 *
 *   Geburtsdatum *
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
 *   - `fehler` steht als Text unter dem Feld, haengt per `aria-describedby`
 *     am Feld, setzt `aria-invalid` und wird angesagt (`role="alert"`): Er
 *     erscheint nach einer Aktion, und die Seite legt den Fokus nicht um.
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
  /** Was an der Eingabe falsch ist; leer = kein Fehler. */
  fehler?: string | null;
  className?: string;
  children: (eigenschaften: FeldEigenschaften) => ReactNode;
}

export function Feld({ label, pflicht = false, fehler, className, children }: FeldProps) {
  const id = useId();
  const fehlerId = `${id}-fehler`;
  const hatFehler = !!fehler?.trim();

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
      {children({
        id,
        required: pflicht || undefined,
        "aria-invalid": hatFehler ? true : undefined,
        "aria-describedby": hatFehler ? fehlerId : undefined,
      })}
      {hatFehler && (
        <p id={fehlerId} role="alert" className={cn("text-sm wrap-break-word", TEXTFELD_FARBEN.fehler)}>
          {fehler}
        </p>
      )}
    </div>
  );
}
