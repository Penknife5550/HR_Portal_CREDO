/**
 * Step 3 — Gesamturteil
 *
 * Manuelle Entscheidung "erfüllt die Anforderungen" Ja/Nein + Pflichtbegründung
 * (mind. 200 Zeichen). Visualisierung der Kategorie-Schnitte als Hilfe, aber
 * KEIN automatisches Gesamturteil (BRL Nr. 7.5).
 *
 * Seit U5d.4: Das Urteil ist eine benannte Auswahlgruppe (zwei Auswahlknoepfe
 * statt zweier Knoepfe, deren Wahl nur die Farbe zeigte), neutral gezeichnet —
 * eine Entscheidung ist kein Zustand (E1). Die Schnitte stehen als Zahl ohne
 * Ampelfarbe.
 *
 * Rechtsgrundlagen:
 * - Art. 33 Abs. 2 GG, § 9 BeamtStG (Bestenauslese)
 * - BRL Nr. 7.5 — Gesamturteil ist KEIN arithmetisches Mittel
 */

import { useId, useMemo } from "react";
import { auswahlZeile } from "@/components/oeffentlich/auswahl-zeile";
import { Feld } from "@/components/oeffentlich/feld";
import { Gruppe, Zeile } from "@/components/ui/gruppe";
import { FELD_KLASSE } from "@/components/ui/textfeld";
import { ZeilenHinweis } from "@/components/ui/zeilen-hinweis";
import { cn } from "@/lib/utils";
import { LegalBox } from "./legal-box";
import type { StepProps } from "./types";

export function Step3Gesamturteil({
  initialData,
  formState,
  setFormState,
  onChange,
}: StepProps) {
  const idBasis = useId();
  const snapshot = initialData.templateSnapshot;

  const sortedCategories = useMemo(
    () =>
      snapshot
        ? [...snapshot.categories].sort((a, b) => a.orderIndex - b.orderIndex)
        : [],
    [snapshot],
  );

  // Kategorie-Schnitte (gewichtet) — nur Visualisierung!
  const categoryAverages = useMemo(() => {
    const result: Record<string, number | null> = {};
    for (const cat of sortedCategories) {
      let totalWeight = 0;
      let weightedSum = 0;
      for (const crit of cat.criteria) {
        const grade = formState.ratings[crit.id];
        if (typeof grade !== "number") continue;
        totalWeight += crit.weight;
        weightedSum += crit.weight * grade;
      }
      result[cat.id] =
        totalWeight === 0 ? null : Math.round((weightedSum / totalWeight) * 100) / 100;
    }
    return result;
  }, [sortedCategories, formState.ratings]);

  if (!snapshot) return null;

  const reasoningLength = formState.overallReasoning.trim().length;
  const reasoningOk = reasoningLength >= 200;
  const decisionMade = formState.meetsRequirementsManual !== null;
  const nochId = `${idBasis}-noch`;
  const nochZeigen = !reasoningOk && reasoningLength > 0;

  function urteilSetzen(wert: boolean) {
    setFormState((p) => ({ ...p, meetsRequirementsManual: wert }));
    onChange();
  }

  return (
    <div className="space-y-6">
      <LegalBox
        references={["BRL_7_5", "Art_33_2_GG", "BeamtStG_9"]}
        intro="Das Gesamturteil ist eine Wertung der Gesamtpersönlichkeit nach Eignung, Befähigung und fachlicher Leistung. Es ist schriftlich zu begründen."
      />

      {/* Kategorie-Schnitte als Uebersicht — Zahl ohne Ampelfarbe */}
      <Gruppe titel="Kategorie-Schnitte (Hilfsvisualisierung)">
        {sortedCategories.map((cat) => {
          const avg = categoryAverages[cat.id];
          return (
            <Zeile key={cat.id} label={cat.name}>
              {avg !== null ? avg.toFixed(2) : "—"}
            </Zeile>
          );
        })}
      </Gruppe>

      {/* Manuelles Gesamturteil */}
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-semibold text-ink wrap-break-word">
          Erfüllt die Lehrkraft die Anforderungen für die Verbeamtung?
          <span className="text-critical" aria-hidden="true">
            {" "}
            *
          </span>
        </legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <UrteilsWahl
            gewaehlt={formState.meetsRequirementsManual === true}
            onWaehlen={() => urteilSetzen(true)}
          >
            Ja, erfüllt die Anforderungen
          </UrteilsWahl>
          <UrteilsWahl
            gewaehlt={formState.meetsRequirementsManual === false}
            onWaehlen={() => urteilSetzen(false)}
          >
            Nein, erfüllt nicht
          </UrteilsWahl>
        </div>
      </fieldset>

      {/* Pflichtbegründung */}
      <div>
        <Feld label="Begründung des Gesamturteils" pflicht hilfe={`${reasoningLength}/200 Zeichen min.`}>
          {(p) => (
            <textarea
              {...p}
              aria-describedby={[p["aria-describedby"], nochZeigen ? nochId : null].filter(Boolean).join(" ") || undefined}
              value={formState.overallReasoning}
              onChange={(e) => {
                setFormState((prev) => ({ ...prev, overallReasoning: e.target.value }));
                onChange();
              }}
              rows={8}
              placeholder="Bitte begründen Sie Ihr Gesamturteil ausführlich und unter Berücksichtigung der Gesamtpersönlichkeit. Beziehen Sie sich auf konkrete Beobachtungen aus dem Unterricht und auf die Zusammenarbeit. Mindestens 200 Zeichen."
              className={cn(FELD_KLASSE, "resize-y py-3")}
            />
          )}
        </Feld>
        {nochZeigen && (
          <p id={nochId} className="mt-1 text-xs text-ink-2">
            Noch {200 - reasoningLength} Zeichen bis zum Mindestumfang.
          </p>
        )}
      </div>

      {!decisionMade && (
        <ZeilenHinweis ton="info">
          Sie müssen sowohl ein Gesamturteil treffen als auch die Begründung
          ausfüllen, bevor Sie zum nächsten Schritt weitergehen können.
        </ZeilenHinweis>
      )}
    </div>
  );
}

/** Ein Auswahlknopf des Gesamturteils, 44 px hoch. */
function UrteilsWahl({
  gewaehlt,
  onWaehlen,
  children,
}: {
  gewaehlt: boolean;
  onWaehlen: () => void;
  children: string;
}) {
  return (
    <label className={auswahlZeile(gewaehlt)}>
      <input
        type="radio"
        name="gesamturteil"
        required
        checked={gewaehlt}
        onChange={onWaehlen}
        className="h-5 w-5 shrink-0 cursor-pointer accent-action"
      />
      <span className="text-sm font-medium text-ink wrap-break-word">{children}</span>
    </label>
  );
}
