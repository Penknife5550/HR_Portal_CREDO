"use client";

/**
 * Beurteilungs-Formular — Schulleitungs-Ansicht (Magic Link)
 *
 * Zwei Modi:
 * - BEURTEILUNG: 5-Step-Wizard mit Auto-Save, Rechtsgrundlagen je Schritt
 *                und manuellem Gesamturteil (kein arithmetisches Mittel).
 * - REFERENZ:    Single-Page (delegiert an ReferenceForm)
 *
 * Seit U5d.4 (Feinplan U5, 4.8) im `FormularRahmen` mit `Fortschritt` und
 * `SchrittFuss` wie Exit-Interview und Elternzeit; die Ueberschrift des
 * Schritts ist die h1 der Seite. Der Status-Stepper im Kopf entfaellt hier
 * (Entscheidung F12) — den Stand traegt der `Fortschritt`. Aufrufe,
 * Reihenfolge, Entprellung (800 ms) und Wortlaut sind unveraendert (Test
 * `verbeamtung-beurteilung-seite.test.tsx`); ein Fehler bleibt stehen, bis
 * die naechste Aktion beginnt (F8). Bekannte Logikfehler (Datumsumrechnung,
 * Einreichen nach gescheitertem Speichern, Doppel-Einreichen …) bleiben bis
 * zum eigenen Fix (F11).
 */

import {
  useState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type FormEvent,
} from "react";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { Fortschritt } from "@/components/oeffentlich/fortschritt";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { SchrittFuss } from "@/components/oeffentlich/schritt-fuss";
import { Hinweis } from "@/components/ui/hinweis";
import type { AssessmentData } from "./page";
import { ReferenceForm } from "./reference-form";
import {
  buildInitialFormState,
  type BeurteilungFormState,
} from "./steps/types";
import { Step1Vorbereitung } from "./steps/step1-vorbereitung";
import { KEINE_VORLAGE_TITEL, Step2Beobachtung } from "./steps/step2-beobachtung";
import { Step3Gesamturteil } from "./steps/step3-gesamturteil";
import { Step4Gespraech } from "./steps/step4-gespraech";
import { Step5Summary } from "./steps/step5-summary";

const SAVE_DEBOUNCE_MS = 800;

/** Die fuenf Schritte: Titel im Fortschritt, Ueberschrift (h1) und Einleitung der Schrittkarte. */
const STEPS: { titel: string; ueberschrift: string; einleitung: string }[] = [
  {
    titel: "Vorbereitung",
    ueberschrift: "Schritt 1 — Vorbereitung",
    einleitung:
      "Tragen Sie die Eckdaten zum Unterrichtsbesuch ein und bestätigen Sie, dass keine Befangenheit vorliegt.",
  },
  {
    titel: "Beobachtung",
    ueberschrift: "Schritt 2 — Beobachtung",
    einleitung:
      "Bewerten Sie jedes Kriterium gemäß der vorgegebenen Skala. Sie können in alle Kategorien zwischenwechseln, der Stand wird automatisch gespeichert.",
  },
  {
    titel: "Gesamturteil",
    ueberschrift: "Schritt 3 — Gesamturteil",
    einleitung:
      "Treffen Sie eine eigenständige, abwägende Gesamtbeurteilung. Die Kategorie-Schnitte unten dienen nur als Übersicht — Ihr Urteil ist KEIN arithmetisches Mittel.",
  },
  {
    titel: "Gespräch",
    ueberschrift: "Schritt 4 — Nachbesprechung & Beurteilungsgespräch",
    einleitung:
      "Dokumentieren Sie die Gespräche mit der Lehrkraft. Das Beurteilungsgespräch ist zwingend vor Abfassung der Beurteilung zu führen.",
  },
  {
    titel: "Einreichen",
    ueberschrift: "Schritt 5 — Zusammenfassung & Einreichen",
    einleitung:
      "Bitte prüfen Sie alle Angaben sorgfältig. Nach dem Einreichen kann die Beurteilung nicht mehr verändert werden.",
  },
];

interface AssessmentFormProps {
  token: string;
  initialData: AssessmentData;
}

export function AssessmentForm({ token, initialData }: AssessmentFormProps) {
  // REFERENZ → eigene Komponente
  if (initialData.assessmentType === "REFERENZ") {
    return <ReferenceFormWrapper token={token} initialData={initialData} />;
  }

  return <BeurteilungWizard token={token} initialData={initialData} />;
}

// =============================================
// REFERENZ Wrapper (Formular oder Dank)
// =============================================
function ReferenceFormWrapper({
  token,
  initialData,
}: AssessmentFormProps) {
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <SubmittedScreen
        formTitel="Referenz"
        unterzeile={initialData.employee.organizationName}
        title="Referenz eingereicht"
        employeeName={initialData.employee.name}
        verifyToken={initialData.verifyToken}
      />
    );
  }

  return (
    <ReferenceForm
      token={token}
      initialData={initialData}
      onSubmitted={() => setSubmitted(true)}
    />
  );
}

// =============================================
// BEURTEILUNG Multi-Step Wizard
// =============================================
function BeurteilungWizard({ token, initialData }: AssessmentFormProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formState, setFormState] = useState<BeurteilungFormState>(() =>
    buildInitialFormState(initialData),
  );
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Das letzte Speichern scheiterte — der Kopf sagt „Nicht gespeichert“ statt
  // des Stands vom letzten Erfolg (er ist seit U5d.4 eine Statusmeldung).
  const [speichernFehler, setSpeichernFehler] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingDataRef = useRef(false);
  const formStateRef = useRef(formState);
  formStateRef.current = formState;

  // =============================================
  // Auto-Save (debounced)
  // =============================================
  const flushSave = useCallback(async () => {
    if (!pendingDataRef.current) return;
    pendingDataRef.current = false;

    setSaving(true);
    setErrorMessage(null);
    setSpeichernFehler(false);

    const fs = formStateRef.current;
    const body: Record<string, unknown> = {
      ratingsData: fs.ratings,
      scheduledDate: fs.scheduledDate
        ? new Date(fs.scheduledDate).toISOString()
        : null,
      fach: fs.fach,
      klasse: fs.klasse,
      vertrauenslehrkraft: fs.vertrauenslehrkraft,
      unbiasedConfirmed: fs.unbiasedConfirmed,
      meetsRequirementsManual: fs.meetsRequirementsManual,
      overallReasoning: fs.overallReasoning,
      postReviewAt: fs.postReviewAt
        ? new Date(fs.postReviewAt).toISOString()
        : null,
      postReviewNotes: fs.postReviewNotes,
      beurteilungsgespraechAt: fs.beurteilungsgespraechAt
        ? new Date(fs.beurteilungsgespraechAt).toISOString()
        : null,
      beurteilungsgespraechNotes: fs.beurteilungsgespraechNotes,
    };

    try {
      const res = await fetch(`/api/civil-service-assessment/${token}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Fehler beim Speichern");
      }
      setLastSaved(new Date());
    } catch (err) {
      // Bleibt stehen, bis das naechste Speichern oder Einreichen beginnt (F8)
      setErrorMessage(
        err instanceof Error ? err.message : "Fehler beim Speichern.",
      );
      setSpeichernFehler(true);
    } finally {
      setSaving(false);
    }
  }, [token]);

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

  // =============================================
  // Validierung pro Step
  // =============================================
  const stepValidation = useMemo(() => {
    const snapshot = initialData.templateSnapshot;
    const totalCriteria =
      snapshot?.categories.reduce((s, c) => s + c.criteria.length, 0) ?? 0;
    const ratedCriteria = Object.keys(formState.ratings).length;
    const reasoningLength = formState.overallReasoning.trim().length;

    return {
      step1: formState.unbiasedConfirmed,
      step2: ratedCriteria === totalCriteria && totalCriteria > 0,
      step3:
        formState.meetsRequirementsManual !== null && reasoningLength >= 200,
      step4: Boolean(formState.beurteilungsgespraechAt),
      step5: true,
      totalCriteria,
      ratedCriteria,
    };
  }, [formState, initialData.templateSnapshot]);

  const canSubmit =
    stepValidation.step1 &&
    stepValidation.step2 &&
    stepValidation.step3 &&
    stepValidation.step4;

  // =============================================
  // Step-Navigation
  // =============================================
  function goToStep(step: number) {
    if (step < 1 || step > STEPS.length) return;
    // Erst speichern, dann wechseln
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    if (pendingDataRef.current) {
      void flushSave();
    }
    setCurrentStep(step);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const handleChange = useCallback(() => {
    scheduleSave();
  }, [scheduleSave]);

  // =============================================
  // Submit
  // =============================================
  async function handleSubmit() {
    if (!canSubmit || submitting) return;

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    pendingDataRef.current = true;
    await flushSave();

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch(
        `/api/civil-service-assessment/${token}/submit`,
        { method: "POST" },
      );
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Fehler beim Einreichen");
      }
      setSubmitted(true);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Fehler beim Einreichen.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  /** „Weiter“ bzw. auf dem letzten Schritt „Beurteilung einreichen“ (Absendeknopf der Schrittkarte). */
  function absenden(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (currentStep < STEPS.length) goToStep(currentStep + 1);
    else void handleSubmit();
  }

  // =============================================
  // Erfolgsbildschirm
  // =============================================
  if (submitted) {
    return (
      <SubmittedScreen
        formTitel="Dienstliche Beurteilung"
        unterzeile={initialData.employee.organizationName}
        title="Beurteilung eingereicht"
        employeeName={initialData.employee.name}
        verifyToken={initialData.verifyToken}
      />
    );
  }

  // =============================================
  // Hauptformular
  // =============================================
  const stepProps = {
    initialData,
    formState,
    setFormState,
    onChange: handleChange,
  };

  const schritt = STEPS[currentStep - 1];
  const letzterSchritt = currentStep === STEPS.length;
  // Ohne Vorlage haben Schritt 3 und 5 keinen Inhalt (Bestand). Seit U5d.4 steht
  // dort trotzdem der Kopf (die h1 der Ansicht) und derselbe Hinweis wie in Schritt 2.
  const ohneInhalt = !initialData.templateSnapshot && (currentStep === 3 || currentStep === 5);

  // Sperrgrund des Einreichens: dieselben Bedingungen wie `canSubmit`, kurz in Worten
  const offenePunkte = [
    !stepValidation.step1 && "Befangenheits-Erklärung",
    !stepValidation.step2 && "Bewertungen",
    !stepValidation.step3 && "Gesamturteil und Begründung",
    !stepValidation.step4 && "Beurteilungsgespräch",
  ].filter(Boolean);
  const sperrGrund =
    letzterSchritt && !canSubmit ? `Noch offen: ${offenePunkte.join(", ")}.` : null;

  return (
    <FormularRahmen
      titel="Dienstliche Beurteilung"
      unterzeile={`${initialData.employee.name} · ${initialData.employee.organizationName} · ${initialData.assessmentNumber}. Unterrichtsbesuch`}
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
      {/* Jeder Schritt anspringbar wie vorher die Reiter; „erledigt“ aus der Pruefung je Schritt */}
      <Fortschritt
        schritte={STEPS.map((s, i) => ({
          titel: s.titel,
          erledigt: [stepValidation.step1, stepValidation.step2, stepValidation.step3, stepValidation.step4, false][i],
        }))}
        aktuell={currentStep - 1}
        erreicht={STEPS.length - 1}
        onSprung={(index) => goToStep(index + 1)}
        gesperrt={submitting}
        freieWahl
      />

      <form onSubmit={absenden} noValidate className="rounded-xl bg-card ring-1 ring-hairline">
        <div className="border-b border-hairline px-4 py-4 sm:px-6">
          <h1 className="text-lg font-semibold text-ink wrap-break-word">{schritt.ueberschrift}</h1>
          <p className="mt-0.5 text-sm text-ink-2 wrap-break-word">{schritt.einleitung}</p>
        </div>

        <div className="p-4 sm:p-6">
          {/* Fehler des letzten Speicher- oder Einreichversuchs — angesagt, weil er
              nach der Handlung erscheint; er bleibt bis zur naechsten Aktion (F8). */}
          {errorMessage && (
            <Hinweis ton="critical" titel="Das hat nicht geklappt" ansagen className="mb-6">
              {errorMessage}
            </Hinweis>
          )}

          {ohneInhalt && <Hinweis ton="critical" titel={KEINE_VORLAGE_TITEL} />}
          {currentStep === 1 && <Step1Vorbereitung {...stepProps} />}
          {currentStep === 2 && <Step2Beobachtung {...stepProps} />}
          {currentStep === 3 && <Step3Gesamturteil {...stepProps} />}
          {currentStep === 4 && <Step4Gespraech {...stepProps} />}
          {currentStep === 5 && <Step5Summary {...stepProps} />}

          {/* Validierungs-Hinweise im letzten Step */}
          {letzterSchritt && !canSubmit && (
            <Hinweis ton="info" titel="Vor dem Einreichen sind folgende Punkte erforderlich:" className="mt-6">
              <ul className="list-disc space-y-1 pl-5">
                {!stepValidation.step1 && (
                  <li>Schritt 1: Befangenheits-Erklärung bestätigen</li>
                )}
                {!stepValidation.step2 && (
                  <li>
                    Schritt 2: Alle {stepValidation.totalCriteria} Kriterien
                    bewerten ({stepValidation.ratedCriteria} bisher)
                  </li>
                )}
                {!stepValidation.step3 && (
                  <li>
                    Schritt 3: Gesamturteil + Begründung (mind. 200 Zeichen)
                  </li>
                )}
                {!stepValidation.step4 && (
                  <li>Schritt 4: Beurteilungsgespräch dokumentieren</li>
                )}
              </ul>
            </Hinweis>
          )}

          <SchrittFuss
            onZurueck={currentStep > 1 ? () => goToStep(currentStep - 1) : undefined}
            weiterText={
              letzterSchritt
                ? submitting
                  ? "Wird eingereicht…"
                  : "Beurteilung einreichen"
                : "Weiter"
            }
            laedt={submitting}
            sperrGrund={sperrGrund}
          />
        </div>
      </form>

      <p className="mt-6 text-center text-xs text-ink-2">
        Ihre Eingaben werden verschlüsselt übertragen und gemäß DSGVO
        verarbeitet.
      </p>
      <p className="mt-1 text-center text-xs text-ink-2">
        &copy; {new Date().getFullYear()} Christlicher Schulverein Minden e.V. · CREDO HR-Portal
      </p>
    </FormularRahmen>
  );
}

// =============================================
// Erfolgsbildschirm (Zertifikat-Layout)
// =============================================
function SubmittedScreen({
  formTitel,
  unterzeile,
  title,
  employeeName,
  verifyToken,
}: {
  formTitel: string;
  unterzeile: string;
  title: string;
  employeeName: string;
  verifyToken: string | null;
}) {
  const verifyHash = useMemo(() => {
    if (!verifyToken) return null;
    const clean = verifyToken.replace(/-/g, "");
    return `CRD-${clean.slice(0, 4).toUpperCase()}-${clean.slice(4, 8).toUpperCase()}`;
  }, [verifyToken]);

  return (
    <LinkZustand titel={formTitel} unterzeile={unterzeile} art="fertig" ueberschrift={title}>
      <p>
        Vielen Dank für Ihre Beurteilung von <span className="font-medium text-ink">{employeeName}</span>.
      </p>

      {verifyHash && (
        <div className="mt-6 rounded-lg bg-surface p-4 ring-1 ring-hairline">
          <h2 className="mb-1 text-2xs font-semibold tracking-label text-ink-2 uppercase">Verifikations-Code</h2>
          <p className="font-mono text-base font-bold text-ink">{verifyHash}</p>
          <p className="mt-2 text-xs">
            Über diesen Code kann die Beurteilung später durch unabhängige Dritte (z. B. Bezirksregierung) verifiziert
            werden.
          </p>
        </div>
      )}

      <p className="mt-6">
        Die Personalabteilung wird die Beurteilung prüfen und der Lehrkraft zur Bekanntgabe vorlegen. Sie können
        dieses Fenster jetzt schließen.
      </p>
    </LinkZustand>
  );
}
