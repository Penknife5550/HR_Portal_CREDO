"use client";

/**
 * Zeugnis-Bewertungsbogen – Vorgesetzten-Ansicht (Magic Link)
 *
 * Zeigt den Bewertungsbogen mit allen Kategorien und Kriterien.
 * Noten können per Klick vergeben werden (1-6).
 * Auto-Save bei Änderung, finale Einreichung per Button.
 *
 * Seit U5d.1 (Feinplan U5, 4.8) im `FormularRahmen`; die Noten waehlt die
 * `Bewertungsskala` — neutral, ohne Ampel (F9). Aufrufe, Entprellung und
 * Wortlaut sind unveraendert (Test `zeugnis-bewertung-seite.test.tsx`); ein
 * Fehler bleibt stehen, bis die naechste Aktion beginnt (F8).
 */

import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { Anzahlstand } from "@/components/oeffentlich/anzahlstand";
import { Bewertungsskala } from "@/components/oeffentlich/bewertungsskala";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { Button } from "@/components/ui/button";
import { Hinweis } from "@/components/ui/hinweis";
import { FELD_KLASSE } from "@/components/ui/textfeld";
import { formatDatumDE } from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  ZeugnisBewertungData,
  SnapshotCategory,
  SnapshotCriterion,
} from "./page";

// =============================================
// Konstanten
// =============================================

const GRADE_LABELS: Record<number, string> = {
  1: "Sehr gut",
  2: "Gut",
  3: "Befriedigend",
  4: "Ausreichend",
  5: "Mangelhaft",
  6: "Ungenügend",
};

/** Stufen der Skala: die Zahl sichtbar, Zahl und Wort fuer Screenreader. */
const NOTEN = [1, 2, 3, 4, 5, 6].map((n) => ({ wert: n, name: `Note ${n}: ${GRADE_LABELS[n]}` }));

/** Debounce-Timeout in ms */
const SAVE_DEBOUNCE_MS = 800;

// =============================================
// Props
// =============================================

interface ZeugnisBewertungFormProps {
  token: string;
  initialData: ZeugnisBewertungData;
}

// =============================================
// Komponente
// =============================================

export function ZeugnisBewertungForm({
  token,
  initialData,
}: ZeugnisBewertungFormProps) {
  // Grades: criterionId -> grade (1-6)
  const [grades, setGrades] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const r of initialData.ratings) {
      map[r.snapshotCriterionId] = r.grade;
    }
    return map;
  });

  // Comments: criterionId -> comment
  const [comments, setComments] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const r of initialData.ratings) {
      if (r.comment) map[r.snapshotCriterionId] = r.comment;
    }
    return map;
  });

  // UI State
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    () => {
      // Alle Kategorien standardmäßig offen
      return new Set(
        initialData.templateSnapshot.categories.map((c) => c.id)
      );
    }
  );
  const [expandedComments, setExpandedComments] = useState<Set<string>>(
    new Set()
  );
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Das letzte Speichern scheiterte — der Kopf sagt „Nicht gespeichert“ statt
  // des Stands vom letzten Erfolg (Statusmeldung, Befund aus U5d.4).
  const [speichernFehler, setSpeichernFehler] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Debounce Ref
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRatingsRef = useRef<
    { snapshotCriterionId: string; snapshotCategoryId: string; grade: number; comment: string | null }[]
  >([]);

  // Sortierte Kategorien
  const sortedCategories = useMemo(
    () =>
      [...initialData.templateSnapshot.categories].sort(
        (a, b) => a.orderIndex - b.orderIndex
      ),
    [initialData.templateSnapshot.categories]
  );

  // Gesamtanzahl Kriterien
  const totalCriteria = useMemo(
    () =>
      sortedCategories.reduce((sum, cat) => sum + cat.criteria.length, 0),
    [sortedCategories]
  );

  // Bewertete Kriterien (nur die im Template vorhandenen zaehlen)
  const validCriterionIds = useMemo(
    () => new Set(sortedCategories.flatMap((cat) => cat.criteria.map((c) => c.id))),
    [sortedCategories]
  );
  const ratedCriteria = useMemo(
    () => Object.keys(grades).filter((id) => validCriterionIds.has(id)).length,
    [grades, validCriterionIds]
  );

  // Fortschritt in Prozent
  const progressPercent = useMemo(
    () =>
      totalCriteria > 0
        ? Math.round((ratedCriteria / totalCriteria) * 100)
        : 0,
    [ratedCriteria, totalCriteria]
  );

  // Alle bewertet?
  const allRated = ratedCriteria === totalCriteria && totalCriteria > 0;

  // =============================================
  // Notenberechnung
  // =============================================

  /** Durchschnitt einer einzelnen Kategorie */
  const getCategoryAverage = useCallback(
    (category: SnapshotCategory): number | null => {
      let totalWeight = 0;
      let weightedSum = 0;

      for (const crit of category.criteria) {
        const grade = grades[crit.id];
        if (grade === undefined) continue;
        totalWeight += crit.weight;
        weightedSum += crit.weight * grade;
      }

      if (totalWeight === 0) return null;
      return Math.round((weightedSum / totalWeight) * 100) / 100;
    },
    [grades]
  );

  /** Gesamtdurchschnitt (gewichtet über Kategorien) */
  const overallGrade = useMemo(() => {
    let totalCategoryWeight = 0;
    let weightedCategorySum = 0;

    for (const cat of sortedCategories) {
      const avg = getCategoryAverage(cat);
      if (avg === null) continue;
      totalCategoryWeight += cat.weight;
      weightedCategorySum += cat.weight * avg;
    }

    if (totalCategoryWeight === 0) return null;
    return Math.round((weightedCategorySum / totalCategoryWeight) * 100) / 100;
  }, [sortedCategories, getCategoryAverage]);

  // =============================================
  // Auto-Save
  // =============================================

  const flushSave = useCallback(async () => {
    const toSave = [...pendingRatingsRef.current];
    if (toSave.length === 0) return;
    pendingRatingsRef.current = [];

    setSaving(true);
    setErrorMessage(null);
    setSpeichernFehler(false);

    try {
      const res = await fetch(`/api/zeugnis-bewertung/${token}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ratings: toSave }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Fehler beim Speichern");
      }

      setLastSaved(new Date());
    } catch (err) {
      // Bleibt stehen, bis die naechste Aktion beginnt (F8) — frueher nach 5 s weg.
      setErrorMessage(
        err instanceof Error ? err.message : "Fehler beim Speichern."
      );
      setSpeichernFehler(true);
    } finally {
      setSaving(false);
    }
  }, [token]);

  const scheduleSave = useCallback(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      flushSave();
    }, SAVE_DEBOUNCE_MS);
  }, [flushSave]);

  // Cleanup Timer on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  // =============================================
  // Event-Handler
  // =============================================

  /** Note setzen */
  const handleGradeChange = useCallback(
    (
      criterion: SnapshotCriterion,
      categoryId: string,
      grade: number
    ) => {
      setGrades((prev) => ({ ...prev, [criterion.id]: grade }));

      // Zum Pending-Batch hinzufügen
      // Existierenden Eintrag updaten oder neuen hinzufügen
      const existing = pendingRatingsRef.current.findIndex(
        (r) => r.snapshotCriterionId === criterion.id
      );
      const entry = {
        snapshotCriterionId: criterion.id,
        snapshotCategoryId: categoryId,
        grade,
        comment: comments[criterion.id] || null,
      };
      if (existing >= 0) {
        pendingRatingsRef.current[existing] = entry;
      } else {
        pendingRatingsRef.current.push(entry);
      }

      scheduleSave();
    },
    [comments, scheduleSave]
  );

  /** Kommentar ändern (speichert auch automatisch) */
  const handleCommentChange = useCallback(
    (criterionId: string, categoryId: string, value: string) => {
      setComments((prev) => ({ ...prev, [criterionId]: value }));

      const grade = grades[criterionId];
      if (grade === undefined) return; // Nur speichern wenn schon benotet

      const existing = pendingRatingsRef.current.findIndex(
        (r) => r.snapshotCriterionId === criterionId
      );
      const entry = {
        snapshotCriterionId: criterionId,
        snapshotCategoryId: categoryId,
        grade,
        comment: value || null,
      };
      if (existing >= 0) {
        pendingRatingsRef.current[existing] = entry;
      } else {
        pendingRatingsRef.current.push(entry);
      }

      scheduleSave();
    },
    [grades, scheduleSave]
  );

  /** Kategorie auf-/zuklappen */
  const toggleCategory = (catId: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId);
      else next.add(catId);
      return next;
    });
  };

  /** Kommentar-Feld auf-/zuklappen */
  const toggleComment = (criterionId: string) => {
    setExpandedComments((prev) => {
      const next = new Set(prev);
      if (next.has(criterionId)) next.delete(criterionId);
      else next.add(criterionId);
      return next;
    });
  };

  /** Einreichen */
  const handleSubmit = useCallback(async () => {
    if (!allRated || submitting) return;

    // Zuerst alle offenen Änderungen speichern
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    await flushSave();

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch(`/api/zeugnis-bewertung/${token}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Fehler beim Einreichen");
      }

      setSubmitted(true);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Fehler beim Einreichen."
      );
    } finally {
      setSubmitting(false);
    }
  }, [allRated, submitting, token, flushSave]);

  // =============================================
  // Erfolgsanzeige nach Einreichung
  // =============================================

  if (submitted) {
    return (
      <LinkZustand
        titel="Zeugnis-Bewertung"
        unterzeile={initialData.employee.organizationName}
        art="fertig"
        ueberschrift="Bewertung eingereicht"
      >
        <p>
          Vielen Dank für Ihre Bewertung von <span className="font-medium text-ink">{initialData.employee.name}</span>.
        </p>

        {/* Zusammenfassung */}
        <div className="mt-6 rounded-lg bg-surface p-4 text-left ring-1 ring-hairline">
          <h2 className="mb-3 text-sm font-semibold text-ink">Zusammenfassung</h2>
          <div className="space-y-2">
            {sortedCategories.map((cat) => {
              const avg = getCategoryAverage(cat);
              return (
                <div key={cat.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-ink-2">{cat.name}</span>
                  <span className="font-medium text-ink">{avg !== null ? avg.toFixed(2) : "—"}</span>
                </div>
              );
            })}
            <div className="mt-2 border-t border-hairline pt-2">
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-ink">Gesamtnote</span>
                <span className="text-lg font-bold text-ink">
                  {overallGrade !== null ? overallGrade.toFixed(2) : "—"}
                  {overallGrade !== null && (
                    <span className="ml-2 text-sm font-medium text-ink-2">
                      ({GRADE_LABELS[Math.round(overallGrade)]})
                    </span>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-6">
          Die Personalabteilung wird die Bewertung prüfen und das Arbeitszeugnis erstellen. Sie können dieses Fenster
          jetzt schließen.
        </p>
      </LinkZustand>
    );
  }

  // =============================================
  // Hauptformular
  // =============================================

  /** Anzahl bewerteter Kriterien in einer Kategorie */
  const getCategoryRatedCount = (category: SnapshotCategory): number =>
    category.criteria.filter((c) => grades[c.id] !== undefined).length;

  const offen = totalCriteria - ratedCriteria;

  return (
    <FormularRahmen
      titel="Zeugnis-Bewertung"
      unterzeile={initialData.employee.organizationName}
      kopfKlebt
      speicherstand={
        saving
          ? { art: "speichert" }
          : speichernFehler
            ? { art: "fehler" }
            : lastSaved
              ? { art: "gespeichert", um: lastSaved }
              : null
      }
    >
      <h1 className="text-xl font-semibold text-ink sm:text-2xl">Zeugnis-Bewertungsbogen</h1>
      {initialData.supervisorName && (
        <p className="mt-1 text-sm text-ink-2">Bewerter: {initialData.supervisorName}</p>
      )}

      {/* Wer bewertet wird */}
      <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-card p-4 text-sm ring-1 ring-hairline sm:grid-cols-4 sm:p-5">
        <div>
          <dt className="text-xs text-ink-2">Mitarbeiter/in</dt>
          <dd className="font-medium text-ink wrap-break-word">{initialData.employee.name}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-2">Einrichtung</dt>
          <dd className="font-medium text-ink wrap-break-word">{initialData.employee.organizationName}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-2">Berufsgruppe</dt>
          <dd className="font-medium text-ink">
            {initialData.jobGroup === "PAEDAGOGISCH" ? "Pädagogisch" : "Nicht-Pädagogisch"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-2">Letzter Arbeitstag</dt>
          <dd className="font-medium text-ink">{formatDatumDE(initialData.employee.lastWorkingDay)}</dd>
        </div>
      </dl>

      {/* Fehler des letzten Speicher- oder Einreichversuchs — angesagt, weil er
          nach dem Klick erscheint; er bleibt bis zur naechsten Aktion (F8). */}
      {errorMessage && (
        <Hinweis ton="critical" titel="Das hat nicht geklappt" ansagen className="mt-4">
          {errorMessage}
        </Hinweis>
      )}

      {/* Stand in Worten; der Balken ist Zierde */}
      <Anzahlstand
        className="mt-6"
        text={`${ratedCriteria} von ${totalCriteria} Kriterien bewertet`}
        anteil={progressPercent}
      />

      {/* ===== Kategorien ===== */}
      <div className="mt-4 space-y-4">
        {sortedCategories.map((category) => {
          const isExpanded = expandedCategories.has(category.id);
          const catAvg = getCategoryAverage(category);
          const catRated = getCategoryRatedCount(category);
          const catTotal = category.criteria.length;
          const sortedCriteria = [...category.criteria].sort((a, b) => a.orderIndex - b.orderIndex);
          const inhaltId = `kategorie-${category.id}`;

          return (
            <section key={category.id} className="rounded-xl bg-card ring-1 ring-hairline" data-kategorie={category.id}>
              {/* Kopf: Ueberschrift mit Knopf darin (Akkordeon), Beschreibung darunter */}
              <h2>
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={inhaltId}
                  onClick={() => toggleCategory(category.id)}
                  className="flex min-h-14 w-full items-center gap-3 rounded-xl px-4 py-3 text-left hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action sm:px-5"
                >
                  <span className="min-w-0 flex-1 text-sm font-semibold text-ink wrap-break-word sm:text-base">
                    {category.name}
                  </span>
                  {catAvg !== null && (
                    <>
                      <span className="sr-only">Schnitt</span>
                      <span className="shrink-0 rounded-full bg-neutral-soft px-2.5 py-0.5 text-xs font-semibold text-ink">
                        {catAvg.toFixed(1)}
                      </span>
                    </>
                  )}
                  <span className="sr-only">bewertet</span>
                  <span className="shrink-0 text-xs text-ink-2">
                    {catRated}/{catTotal}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn("h-5 w-5 shrink-0 text-ink-2 transition-transform duration-200", isExpanded && "rotate-180")}
                  />
                </button>
              </h2>
              {category.description && (
                <p className="-mt-2 px-4 pb-3 text-xs text-ink-2 sm:px-5">{category.description}</p>
              )}

              {/* Kriterien */}
              {isExpanded && (
                <div id={inhaltId} className="divide-y divide-hairline border-t border-hairline">
                  {sortedCriteria.map((criterion) => {
                    const selectedGrade = grades[criterion.id];
                    const commentExpanded = expandedComments.has(criterion.id);
                    const commentValue = comments[criterion.id] || "";
                    const nameId = `kriterium-${criterion.id}`;
                    const kommentarId = `kommentar-${criterion.id}`;

                    return (
                      <div key={criterion.id} className="px-4 py-4 sm:px-5" data-kriterium={criterion.id}>
                        <div className="mb-3">
                          <p id={nameId} className="text-sm font-medium text-ink wrap-break-word">
                            {criterion.name}
                          </p>
                          {criterion.description && (
                            <p className="mt-0.5 text-xs text-ink-2">{criterion.description}</p>
                          )}
                        </div>

                        <Bewertungsskala
                          stufen={NOTEN}
                          beschriftungVon={nameId}
                          wert={selectedGrade ?? null}
                          onWahl={(grade) => handleGradeChange(criterion, category.id, grade)}
                        />

                        {selectedGrade !== undefined && (
                          <p className="mt-1.5 text-xs font-medium text-ink-2">{GRADE_LABELS[selectedGrade]}</p>
                        )}

                        <Button
                          variante="ghost"
                          groesse="sm"
                          aria-expanded={commentExpanded}
                          aria-controls={commentExpanded ? kommentarId : undefined}
                          onClick={() => toggleComment(criterion.id)}
                          className="-ml-3 mt-2"
                        >
                          {commentExpanded
                            ? "Kommentar ausblenden"
                            : commentValue
                              ? "Kommentar bearbeiten"
                              : "Kommentar hinzufügen"}
                        </Button>

                        {commentExpanded && (
                          <textarea
                            id={kommentarId}
                            value={commentValue}
                            onChange={(e) => handleCommentChange(criterion.id, category.id, e.target.value)}
                            placeholder="Optionaler Kommentar zur Bewertung..."
                            aria-label={`Kommentar zu ${criterion.name}`}
                            rows={2}
                            autoComplete="off"
                            className={cn(FELD_KLASSE, "mt-2")}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* ===== Gesamtnote ===== */}
      <section aria-labelledby="gesamtergebnis-titel" className="mt-8 rounded-xl bg-card p-6 text-center ring-1 ring-hairline">
        <h2 id="gesamtergebnis-titel" className="mb-4 text-sm font-semibold text-ink-2">
          Gesamtergebnis
        </h2>
        {overallGrade !== null ? (
          <>
            <p className="text-4xl font-semibold text-ink">{overallGrade.toFixed(2)}</p>
            <p className="mt-2 text-lg font-medium text-ink-2">{GRADE_LABELS[Math.round(overallGrade)]}</p>
            <dl className="mx-auto mt-4 max-w-sm space-y-1.5 text-left">
              {sortedCategories.map((cat) => {
                const avg = getCategoryAverage(cat);
                return (
                  <div key={cat.id} className="flex items-center justify-between gap-3 text-sm">
                    <dt className="text-ink-2">{cat.name}</dt>
                    <dd className="font-medium text-ink">{avg !== null ? avg.toFixed(2) : "—"}</dd>
                  </div>
                );
              })}
            </dl>
          </>
        ) : (
          <p className="text-sm text-ink-2">Bewerten Sie alle Kriterien, um die Gesamtnote zu sehen.</p>
        )}
      </section>

      {/* ===== Einreichen ===== */}
      <div className="mt-6">
        <Button
          variante="primary"
          onClick={handleSubmit}
          laedt={submitting}
          aria-disabled={!allRated || undefined}
          aria-describedby={!allRated ? "einreichen-hinweis" : undefined}
          className="h-12 w-full text-base"
        >
          {submitting
            ? "Wird eingereicht..."
            : allRated
              ? "Bewertung einreichen"
              : `Noch ${offen} Bewertung${offen !== 1 ? "en" : ""} offen`}
        </Button>
        {!allRated && (
          <p id="einreichen-hinweis" className="mt-2 text-center text-xs text-ink-2">
            Bitte bewerten Sie alle Kriterien, bevor Sie die Bewertung einreichen.
          </p>
        )}
      </div>

      <p className="mt-8 text-center text-sm text-ink-2">Bei Fragen wenden Sie sich an die Personalabteilung.</p>
      <p className="mt-2 text-center text-xs text-ink-2">
        Ihre Eingaben werden verschlüsselt übertragen und gemäß DSGVO verarbeitet. Die Bewertung dient ausschließlich
        zur Erstellung des qualifizierten Arbeitszeugnisses.
      </p>
      <p className="mt-1 text-center text-xs text-ink-2">
        &copy; {new Date().getFullYear()} Christlicher Schulverein Minden e.V.
      </p>
    </FormularRahmen>
  );
}
