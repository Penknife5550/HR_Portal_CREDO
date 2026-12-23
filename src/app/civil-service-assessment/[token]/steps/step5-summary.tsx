/**
 * Step 5 — Zusammenfassung & Submit
 *
 * Read-Only-Übersicht aller Eingaben als `Gruppe`/`Zeile` (U5d.4): Werte in
 * Worten statt Farbe und Haken, jedes Kriterium mit vollem Namen und Note
 * statt gekuerzter Kaestchen mit Tooltip, Zeitpunkte so, wie sie im Feld
 * stehen (`zeitpunkt`). Vorschau des Verifikations-Codes.
 *
 * Rechtsgrundlagen:
 * - § 92 Abs. 1 LBG NRW — Personalakte
 */

import { useMemo } from "react";
import { Gruppe, Zeile } from "@/components/ui/gruppe";
import { LegalBox } from "./legal-box";
import type { StepProps } from "./types";

/**
 * Zeitpunkt eines Felds als „TT.MM.JJJJ, HH:MM“; leer bzw. unlesbar → Strich.
 *
 * Der Wert kommt aus einem `datetime-local`-Feld („JJJJ-MM-TTTHH:MM“, ohne
 * Zeitzone) und wird nur umgestellt, nie ueber `Date` umgerechnet: Sonst
 * laese ihn ein Geraet ausserhalb der deutschen Zeit in seiner Zone, und die
 * Zusammenfassung zeigte eine andere Uhrzeit (am Abend sogar einen anderen
 * Tag) als das Feld, in das getippt wurde.
 */
function zeitpunkt(wert: string): string {
  const teile = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(wert);
  if (!teile) return "—";
  const [, jahr, monat, tag, stunde, minute] = teile;
  return `${tag}.${monat}.${jahr}, ${stunde}:${minute}`;
}

export function Step5Summary({ initialData, formState }: StepProps) {
  const snapshot = initialData.templateSnapshot;

  const sortedCategories = useMemo(
    () =>
      snapshot
        ? [...snapshot.categories].sort((a, b) => a.orderIndex - b.orderIndex)
        : [],
    [snapshot],
  );

  // Verifikations-Hash (8 Zeichen aus verifyToken)
  const verifyHash = useMemo(() => {
    if (!initialData.verifyToken) return null;
    const clean = initialData.verifyToken.replace(/-/g, "");
    return `CRD-${clean.slice(0, 4).toUpperCase()}-${clean.slice(4, 8).toUpperCase()}`;
  }, [initialData.verifyToken]);

  if (!snapshot) return null;

  return (
    <div className="space-y-6">
      <LegalBox
        references={["LBG_92_1"]}
        intro="Nach dem Einreichen wird die Beurteilung der Lehrkraft zur Bekanntgabe vorgelegt. Die Lehrkraft hat das Recht auf eine Gegenäußerung."
      />

      {/* Stammdaten */}
      <Gruppe titel="Beurteilte Lehrkraft">
        <Zeile label="Name">{initialData.employee.name}</Zeile>
        <Zeile label="Schule">{initialData.employee.organizationName}</Zeile>
        <Zeile label="Beurteilung Nr.">{`${initialData.assessmentNumber}. Unterrichtsbesuch`}</Zeile>
      </Gruppe>

      {/* Vorbereitung */}
      <Gruppe titel="Vorbereitung">
        <Zeile label="Termin">{zeitpunkt(formState.scheduledDate)}</Zeile>
        <Zeile label="Fach">{formState.fach || "—"}</Zeile>
        <Zeile label="Klasse / Lerngruppe">{formState.klasse || "—"}</Zeile>
        <Zeile label="Vertrauenslehrkraft">{formState.vertrauenslehrkraft || "—"}</Zeile>
        <Zeile label="Befangenheit">
          {formState.unbiasedConfirmed ? "keine Befangenheit bestätigt" : "noch nicht bestätigt"}
        </Zeile>
      </Gruppe>

      {/* Bewertungen: je Kategorie Stand in Worten, je Kriterium Name und Note */}
      <Gruppe titel="Bewertungen">
        {sortedCategories.map((cat) => {
          const ratedCriteria = cat.criteria.filter(
            (cr) => formState.ratings[cr.id] !== undefined,
          );
          return (
            <Zeile key={cat.id}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-ink wrap-break-word">{cat.name}</span>
                <span className="shrink-0 text-xs text-ink-2">
                  {ratedCriteria.length} von {cat.criteria.length} bewertet
                </span>
              </div>
              <ul className="mt-2 space-y-1">
                {cat.criteria.map((crit) => {
                  const grade = formState.ratings[crit.id];
                  return (
                    <li key={crit.id} className="flex items-baseline justify-between gap-3 text-xs">
                      <span className="min-w-0 text-ink-2 wrap-break-word">{crit.name}</span>
                      <span className="shrink-0 font-medium text-ink">
                        {grade !== undefined ? `Note ${grade}` : "nicht bewertet"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </Zeile>
          );
        })}
      </Gruppe>

      {/* Gesamturteil */}
      <Gruppe titel="Gesamturteil">
        <Zeile label="Anforderungen">
          {formState.meetsRequirementsManual === true
            ? "Erfüllt"
            : formState.meetsRequirementsManual === false
              ? "Nicht erfüllt"
              : "noch nicht entschieden"}
        </Zeile>
        {formState.overallReasoning && (
          <Zeile>
            <p className="text-ink-2">Begründung</p>
            <p className="mt-1 whitespace-pre-line wrap-break-word">{formState.overallReasoning}</p>
          </Zeile>
        )}
      </Gruppe>

      {/* Gespräche */}
      <Gruppe titel="Gespräche">
        <Zeile label="Nachbesprechung">
          {formState.postReviewAt ? zeitpunkt(formState.postReviewAt) : "nicht dokumentiert"}
        </Zeile>
        <Zeile label="Beurteilungsgespräch">
          {formState.beurteilungsgespraechAt
            ? zeitpunkt(formState.beurteilungsgespraechAt)
            : "noch nicht dokumentiert"}
        </Zeile>
      </Gruppe>

      {/* Verifikations-Hinweis */}
      {verifyHash && (
        <Gruppe titel="Verifikation">
          <Zeile>
            <p>
              Diese Beurteilung erhält nach dem Einreichen einen einmaligen
              Verifikations-Code für unabhängige Dritte (z.B. Bezirksregierung):
            </p>
            <p className="mt-2 font-mono text-base font-bold">{verifyHash}</p>
          </Zeile>
        </Gruppe>
      )}
    </div>
  );
}
