/**
 * Step 2 — Beobachtung
 *
 * Bewertung pro Kategorie/Kriterium auf der vom Template definierten Skala.
 * Skala dynamisch (BRL_1_5: 5–1 oder SCHULNOTEN_1_6: 1–6).
 *
 * Seit U5d.4 waehlt man die Note je Kriterium ueber die `Bewertungsskala`
 * (Auswahlgruppe, benannt nach dem Kriterium; jede Stufe traegt Zahl und
 * Wort der Skala). Die Noten sind neutral gezeichnet (Feinplan F9): eine
 * Note ist kein Zustand, die fruehere Ampel (gruen bis rot) entfaellt.
 *
 * Rechtsgrundlagen:
 * - BRL Nr. 6.1 — Sechs Beurteilungsmerkmale
 * - BRL Nr. 7.3 — 5-Punkte-Skala
 */

import { useId } from "react";
import { Anzahlstand } from "@/components/oeffentlich/anzahlstand";
import { Bewertungsskala, type BewertungsStufe } from "@/components/oeffentlich/bewertungsskala";
import { Hinweis } from "@/components/ui/hinweis";
import {
  BRL_SCALE_LABELS,
  SCHULNOTEN_SCALE_LABELS,
} from "@/lib/beurteilung-defaults";
import { LegalBox } from "./legal-box";
import type { StepProps } from "./types";

/** Ohne Vorlage — Schritt 2 sagt es, seit U5d.4 auch Schritt 3 und 5 (statt leer). */
export const KEINE_VORLAGE_TITEL = "Kein Beurteilungs-Template hinterlegt — bitte HR kontaktieren.";

export function Step2Beobachtung({
  initialData,
  formState,
  setFormState,
  onChange,
}: StepProps) {
  const idBasis = useId();
  const snapshot = initialData.templateSnapshot;
  if (!snapshot) {
    return <Hinweis ton="critical" titel={KEINE_VORLAGE_TITEL} />;
  }

  // Skala bestimmen
  const scaleType = snapshot.scaleType ?? initialData.scaleType ?? "BRL_1_5";
  const scaleLabels =
    snapshot.scaleLabels ??
    (scaleType === "BRL_1_5" ? BRL_SCALE_LABELS : SCHULNOTEN_SCALE_LABELS);

  // Bei BRL_1_5: 5 → 1 (5 ist best), bei SCHULNOTEN: 1 → 6 (1 ist best)
  const grades =
    scaleType === "BRL_1_5" ? [5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6];

  // Name je Stufe fuer Screenreader: Zahl und Wort der Skala („Note 4: Übertrifft die Anforderungen")
  const stufen: BewertungsStufe[] = grades.map((g) => {
    const wort = scaleLabels[String(g)];
    return { wert: g, name: wort ? `Note ${g}: ${wort}` : `Note ${g}` };
  });

  const sortedCategories = [...snapshot.categories].sort(
    (a, b) => a.orderIndex - b.orderIndex,
  );

  function setRating(criterionId: string, value: number) {
    setFormState((p) => ({
      ...p,
      ratings: { ...p.ratings, [criterionId]: value },
    }));
    onChange();
  }

  // Fortschritt
  const totalCriteria = sortedCategories.reduce(
    (sum, c) => sum + c.criteria.length,
    0,
  );
  const ratedCriteria = Object.keys(formState.ratings).filter((k) =>
    sortedCategories.some((c) => c.criteria.some((cr) => cr.id === k)),
  ).length;

  return (
    <div className="space-y-6">
      <LegalBox references={["BRL_6_1", "BRL_7_3"]} />

      {/* Skalen-Legende: Zahl und Wort, ohne Farbe */}
      <div className="rounded-xl p-4 ring-1 ring-hairline">
        <p className="mb-2 text-2xs font-semibold tracking-label text-ink-2 uppercase">
          Bewertungsskala —{" "}
          {scaleType === "BRL_1_5" ? "BRL 1–5" : "Schulnoten 1–6"}
        </p>
        <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
          {grades.map((g) => (
            <li key={g} className="flex items-center gap-2 text-xs text-ink">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded bg-neutral-soft font-bold">
                {g}
              </span>
              <span className="wrap-break-word">{scaleLabels[String(g)]}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Fortschritt in Worten; der Balken ist Zierde */}
      <Anzahlstand
        text={`${ratedCriteria} von ${totalCriteria} Kriterien bewertet`}
        anteil={totalCriteria > 0 ? (ratedCriteria / totalCriteria) * 100 : 0}
      />

      {/* Kategorien */}
      <div className="space-y-6">
        {sortedCategories.map((cat) => {
          const sortedCriteria = [...cat.criteria].sort(
            (a, b) => a.orderIndex - b.orderIndex,
          );
          const catRated = sortedCriteria.filter(
            (cr) => formState.ratings[cr.id] !== undefined,
          ).length;
          const katId = `${idBasis}-kat-${cat.id}`;

          return (
            <section key={cat.id} aria-labelledby={katId} className="rounded-xl ring-1 ring-hairline">
              {/* Kategorie-Kopf */}
              <div className="border-b border-hairline p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 id={katId} className="text-sm font-semibold text-ink wrap-break-word">
                      {cat.name}
                    </h2>
                    {cat.description && (
                      <p className="mt-1 text-xs text-ink-2 wrap-break-word">
                        {cat.description}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-xs text-ink-2">
                    {catRated} von {sortedCriteria.length} bewertet
                  </span>
                </div>
                {cat.legalReference && (
                  <p className="mt-2 inline-flex rounded bg-neutral-soft px-2 py-0.5 text-2xs font-semibold text-ink">
                    {cat.legalReference}
                  </p>
                )}
              </div>

              {/* Kriterien */}
              <div className="divide-y divide-hairline">
                {sortedCriteria.map((crit) => {
                  const kritId = `${idBasis}-krit-${crit.id}`;
                  return (
                    <div key={crit.id} className="p-4">
                      <p id={kritId} className="text-sm font-medium text-ink wrap-break-word">
                        {crit.name}
                      </p>
                      {crit.description && (
                        <p className="mt-0.5 text-xs text-ink-2 wrap-break-word">
                          {crit.description}
                        </p>
                      )}
                      <Bewertungsskala
                        className="mt-3"
                        stufen={stufen}
                        wert={formState.ratings[crit.id] ?? null}
                        onWahl={(wert) => setRating(crit.id, wert)}
                        beschriftungVon={kritId}
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
