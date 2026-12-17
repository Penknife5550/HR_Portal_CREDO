"use client";

/**
 * Referenz-Formular (REFERENZ-Modus, Single-Page)
 *
 * Seit U5d.4 im `FormularRahmen` (Speicherstand im Kopf) auf den Bausteinen:
 * je Pruefpunkt eine benannte Auswahlgruppe Ja/Nein/Teilweise (neutral —
 * eine Antwort ist kein Zustand, E1), Felder mit verknuepfter Beschriftung,
 * Fehler als angesagter Hinweis, der bis zur naechsten Aktion stehen bleibt
 * (F8), und unter dem Knopf der Sperrgrund „Noch offen: …“ mit denselben
 * Bedingungen wie bisher.
 *
 * Der Speicher-Code ist unveraendert: Das Zwischenspeichern schickt wie
 * bisher den Stand VOR der letzten Aenderung (veraltete Closure, Bestand —
 * eigener Fix, F11).
 */

import { useState, useCallback, useRef, useEffect, useId } from "react";
import { auswahlZeile } from "@/components/oeffentlich/auswahl-zeile";
import { Feld } from "@/components/oeffentlich/feld";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { Button } from "@/components/ui/button";
import { Hinweis } from "@/components/ui/hinweis";
import { FELD_KLASSE } from "@/components/ui/textfeld";
import { cn } from "@/lib/utils";
import type { AssessmentData } from "./page";
import { REFERENZ_QUESTIONS } from "@/lib/referenz-labels";

const REFERENZ_OPTIONS = ["Ja", "Nein", "Teilweise"] as const;
const SAVE_DEBOUNCE_MS = 800;

export function ReferenceForm({
  token,
  initialData,
  onSubmitted,
}: {
  token: string;
  initialData: AssessmentData;
  onSubmitted: () => void;
}) {
  const idBasis = useId();
  const [referenceAnswers, setReferenceAnswers] = useState<Record<string, string>>(
    () => (initialData.referenceData as Record<string, string>) || {},
  );
  const [gemeindeReferenz, setGemeindeReferenz] = useState(
    initialData.gemeindeReferenz || "",
  );
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingDataRef = useRef(false);

  const flushSave = useCallback(async () => {
    if (!pendingDataRef.current) return;
    pendingDataRef.current = false;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/civil-service-assessment/${token}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referenceData: referenceAnswers,
          gemeindeReferenz,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Fehler beim Speichern");
      }
    } catch (err) {
      // Bleibt stehen, bis das naechste Speichern oder Einreichen beginnt (F8)
      setError(err instanceof Error ? err.message : "Fehler beim Speichern");
    } finally {
      setSaving(false);
    }
  }, [token, referenceAnswers, gemeindeReferenz]);

  const scheduleSave = useCallback(() => {
    pendingDataRef.current = true;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(flushSave, SAVE_DEBOUNCE_MS);
  }, [flushSave]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  function handleAnswer(id: string, value: string) {
    setReferenceAnswers((prev) => ({ ...prev, [id]: value }));
    scheduleSave();
  }

  function handleGemeinde(value: string) {
    setGemeindeReferenz(value);
    scheduleSave();
  }

  const allAnswered = REFERENZ_QUESTIONS.every((q) => referenceAnswers[q.id]);
  const canSubmit = allAnswered && gemeindeReferenz.trim().length > 0;

  // Sperrgrund in Worten — dieselben Bedingungen wie `canSubmit`
  const offeneFragen = REFERENZ_QUESTIONS.filter((q) => !referenceAnswers[q.id]).length;
  const offenePunkte = [
    offeneFragen > 0 && (offeneFragen === 1 ? "1 Prüfpunkt" : `${offeneFragen} Prüfpunkte`),
    gemeindeReferenz.trim().length === 0 && "Gemeinde-Referenz",
  ].filter(Boolean);
  const sperrGrundId = `${idBasis}-sperrgrund`;

  async function handleSubmit() {
    if (!canSubmit || submitting) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    pendingDataRef.current = true;
    await flushSave();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/civil-service-assessment/${token}/submit`,
        { method: "POST" },
      );
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Fehler beim Einreichen");
      }
      onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler beim Einreichen");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormularRahmen
      titel="Referenz"
      unterzeile={initialData.employee.organizationName}
      kopfKlebt
      speicherstand={saving ? { art: "speichert" } : null}
    >
      <h1 className="text-xl font-semibold text-ink wrap-break-word sm:text-2xl">
        Referenz für {initialData.employee.name}
      </h1>
      <p className="mt-1 text-sm text-ink-2">
        Bitte beantworten Sie die 12 Prüfpunkte und geben Sie eine
        Gemeinde-Referenz ab.
      </p>

      {/* Fehler des letzten Speicher- oder Einreichversuchs — angesagt, weil er
          nach der Handlung erscheint; er bleibt bis zur naechsten Aktion (F8). */}
      {error && (
        <Hinweis ton="critical" titel="Das hat nicht geklappt" ansagen className="mt-4">
          {error}
        </Hinweis>
      )}

      {/* Prüfpunkte: je Punkt eine Auswahlgruppe */}
      <div className="mt-6 space-y-3">
        {REFERENZ_QUESTIONS.map((q, idx) => {
          const current = referenceAnswers[q.id] || "";
          return (
            <fieldset
              key={q.id}
              className="min-w-0 rounded-xl bg-card p-4 ring-1 ring-hairline"
            >
              <legend className="float-left flex w-full items-start gap-2 text-sm font-medium text-ink">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-soft text-xs font-bold">
                  {idx + 1}
                </span>
                <span className="min-w-0 pt-0.5 wrap-break-word">{q.label}</span>
              </legend>
              <div className="clear-both grid grid-cols-1 gap-2 pt-3 sm:grid-cols-3">
                {REFERENZ_OPTIONS.map((opt) => (
                  <label key={opt} className={auswahlZeile(current === opt)}>
                    <input
                      type="radio"
                      name={`referenz-${q.id}`}
                      required
                      checked={current === opt}
                      onChange={() => handleAnswer(q.id, opt)}
                      className="h-5 w-5 shrink-0 cursor-pointer accent-action"
                    />
                    <span className="text-sm font-medium text-ink">{opt}</span>
                  </label>
                ))}
              </div>
              {q.hasTextField && current && (
                <Feld label="Bereich der Mitarbeit" className="mt-3">
                  {(p) => (
                    <input
                      {...p}
                      type="text"
                      value={referenceAnswers[`${q.id}_detail`] || ""}
                      onChange={(e) => handleAnswer(`${q.id}_detail`, e.target.value)}
                      placeholder="Welcher Bereich?"
                      className={FELD_KLASSE}
                      autoComplete="off"
                    />
                  )}
                </Feld>
              )}
            </fieldset>
          );
        })}
      </div>

      {/* Gemeinde-Referenz */}
      <div className="mt-6 rounded-xl bg-card p-4 ring-1 ring-hairline">
        <Feld
          label="Gemeinde-Referenz"
          pflicht
          hilfe="Bitte geben Sie eine ausführliche Referenz über die Gemeindemitgliedschaft und das Engagement der Lehrkraft ab."
        >
          {(p) => (
            <textarea
              {...p}
              value={gemeindeReferenz}
              onChange={(e) => handleGemeinde(e.target.value)}
              rows={5}
              placeholder="Ausführliche Gemeinde-Referenz…"
              className={cn(FELD_KLASSE, "resize-y py-2.5")}
            />
          )}
        </Feld>
      </div>

      {/* Submit — gesperrt wie bisher, der Grund steht darunter und beschreibt den Knopf */}
      <div className="mt-6">
        <Button
          variante="primary"
          onClick={handleSubmit}
          laedt={submitting}
          aria-disabled={!canSubmit || undefined}
          aria-describedby={!canSubmit ? sperrGrundId : undefined}
          className="h-12 w-full text-base"
        >
          {submitting ? "Wird eingereicht…" : "Referenz einreichen"}
        </Button>
        {!canSubmit && (
          <p id={sperrGrundId} className="mt-2 text-center text-xs text-ink-2">
            Noch offen: {offenePunkte.join(", ")}.
          </p>
        )}
      </div>
    </FormularRahmen>
  );
}
