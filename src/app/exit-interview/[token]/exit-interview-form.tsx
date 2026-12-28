"use client";

/**
 * Exit-Interview – Multi-Step Survey Form (Magic Link)
 *
 * Step 0: DSGVO-Einwilligung
 * Steps 1-N: Kategorien mit Fragen
 * Letzter Step: Zusammenfassung + Absenden
 *
 * Seit U5d.1 (Feinplan U5, 4.8) im `FormularRahmen` mit `Fortschritt` und
 * `SchrittFuss` wie der Personalfragebogen; Sterne und Punkte waehlt die
 * `Bewertungsskala`. Aufrufe, Reihenfolge und Wortlaut sind unveraendert
 * (Test `exit-interview-seite.test.tsx`); ein Fehler bleibt stehen, bis die
 * naechste Aktion beginnt (F8).
 */

import { useState, useCallback, useMemo, useEffect, useId, type FormEvent } from "react";
import { Star } from "lucide-react";
import { auswahlZeile } from "@/components/oeffentlich/auswahl-zeile";
import { Bewertungsskala } from "@/components/oeffentlich/bewertungsskala";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { Fortschritt } from "@/components/oeffentlich/fortschritt";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { SchrittFuss } from "@/components/oeffentlich/schritt-fuss";
import { Gruppe, Zeile } from "@/components/ui/gruppe";
import { Hinweis } from "@/components/ui/hinweis";
import { FELD_KLASSE } from "@/components/ui/textfeld";
import { cn } from "@/lib/utils";
import type {
  ExitInterviewData,
  TemplateSnapshotCategory,
  TemplateSnapshotQuestion,
} from "./page";

// =============================================
// Typen
// =============================================

interface ExitInterviewFormProps {
  token: string;
  initialData: ExitInterviewData;
}

/** Lokaler Antwort-State pro Frage */
interface AnswerState {
  ratingValue?: number | null;
  textValue?: string | null;
  choiceValues?: string[] | null;
  singleChoiceValue?: string | null;
}

/** Hat die Frage eine Antwort? Dieselbe Regel fuer „Weiter" und die Zusammenfassung. */
function istBeantwortet(q: TemplateSnapshotQuestion, a: AnswerState | undefined): boolean {
  if (!a) return false;
  switch (q.questionType) {
    case "RATING_5_STAR":
    case "ENPS":
      return a.ratingValue != null;
    case "FREE_TEXT":
      return a.textValue != null && a.textValue.trim().length > 0;
    case "MULTIPLE_CHOICE":
      return a.choiceValues != null && a.choiceValues.length > 0;
    case "SINGLE_CHOICE":
      return !!a.singleChoiceValue;
    default:
      return false;
  }
}

const STERNE = [1, 2, 3, 4, 5].map((n) => ({ wert: n, name: `${n} Stern${n !== 1 ? "e" : ""}` }));
const PUNKTE = Array.from({ length: 11 }, (_, n) => ({ wert: n, name: `${n} von 10` }));

// =============================================
// Komponente
// =============================================

export function ExitInterviewForm({ token, initialData }: ExitInterviewFormProps) {
  const { templateSnapshot, employeeFirstName, organizationName } = initialData;

  // -- Kategorien und Fragen nach orderIndex. Eine Rollenauswahl gibt es auf
  //    der oeffentlichen Seite nicht (die Rolle der Person kommt nicht mit).
  const filteredCategories = useMemo(() => {
    return templateSnapshot.categories
      .map((cat) => ({
        ...cat,
        questions: [...cat.questions].sort((a, b) => a.orderIndex - b.orderIndex),
      }))
      .filter((cat) => cat.questions.length > 0)
      .sort((a, b) => a.orderIndex - b.orderIndex);
  }, [templateSnapshot]);

  // Schritte: Datenschutz (0) + Kategorien (1..N) + Zusammenfassung (N+1)
  const totalSteps = filteredCategories.length + 2;
  const summaryStepIndex = filteredCategories.length + 1;

  // -- Zustand
  const [currentStep, setCurrentStep] = useState(0);
  const [dsgvoAccepted, setDsgvoAccepted] = useState(initialData.dsgvoAccepted);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>(() => {
    const initial: Record<string, AnswerState> = {};
    for (const resp of initialData.responses) {
      initial[resp.snapshotQuestionId] = {
        ratingValue: resp.ratingValue,
        textValue: resp.textValue,
        choiceValues: resp.choiceValues,
        singleChoiceValue: resp.singleChoiceValue,
      };
    }
    return initial;
  });
  const [saving, setSaving] = useState(false);
  const [gespeichertUm, setGespeichertUm] = useState<Date | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Das letzte Speichern scheiterte — der Kopf sagt „Nicht gespeichert“ statt
  // des Stands vom letzten Erfolg (Statusmeldung, Befund aus U5d.4).
  const [speichernFehler, setSpeichernFehler] = useState(false);

  // Bei jedem Schrittwechsel nach oben
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentStep]);

  // -- Antworten des Schritts per PUT speichern
  const saveCurrentStep = useCallback(async (stepAnswers?: Record<string, AnswerState>, saveDsgvo?: boolean) => {
    setSaving(true);
    setErrorMessage(null);
    setSpeichernFehler(false);
    try {
      const answersToSave = stepAnswers || answers;

      const responses: Array<{
        snapshotQuestionId: string;
        ratingValue?: number | null;
        textValue?: string | null;
        choiceValues?: string[] | null;
        singleChoiceValue?: string | null;
      }> = [];

      for (const [questionId, answer] of Object.entries(answersToSave)) {
        responses.push({
          snapshotQuestionId: questionId,
          ratingValue: answer.ratingValue ?? null,
          textValue: answer.textValue ?? null,
          choiceValues: answer.choiceValues ?? null,
          singleChoiceValue: answer.singleChoiceValue ?? null,
        });
      }

      const body: Record<string, unknown> = { responses };
      if (saveDsgvo) {
        body.dsgvoAccepted = true;
      }

      const res = await fetch(`/api/exit-interview/${token}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as { error?: string }).error || "Fehler beim Speichern");
      }
      setGespeichertUm(new Date());
    } catch (err) {
      // Bleibt stehen, bis die naechste Aktion beginnt (F8) — frueher nach 5 s weg.
      setErrorMessage(err instanceof Error ? err.message : "Fehler beim Speichern.");
      setSpeichernFehler(true);
    } finally {
      setSaving(false);
    }
  }, [token, answers]);

  // -- Blaettern
  const goNext = useCallback(async () => {
    const saveDsgvo = currentStep === 0 && dsgvoAccepted;
    await saveCurrentStep(answers, saveDsgvo || false);
    setCurrentStep((prev) => Math.min(prev + 1, totalSteps - 1));
  }, [currentStep, dsgvoAccepted, answers, saveCurrentStep, totalSteps]);

  const goBack = useCallback(() => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  }, []);

  // -- Absenden
  const handleSubmit = useCallback(async () => {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      // Zuletzt alle Antworten speichern
      await saveCurrentStep(answers, false);

      const res = await fetch(`/api/exit-interview/${token}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as { error?: string }).error || "Fehler beim Einreichen");
      }

      setSubmitted(true);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Fehler beim Einreichen.");
    } finally {
      setSubmitting(false);
    }
  }, [token, answers, saveCurrentStep]);

  // -- Antwort einer Frage aendern
  const updateAnswer = useCallback((questionId: string, update: Partial<AnswerState>) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        ...update,
      },
    }));
  }, []);

  // -- Was haelt den Schritt noch fest? Nummern der offenen Pflichtfragen (1-basiert).
  const offenePflichtfragen = useMemo(() => {
    if (currentStep < 1 || currentStep > filteredCategories.length) return [];
    return filteredCategories[currentStep - 1].questions
      .map((q, i) => (q.isRequired && !istBeantwortet(q, answers[q.id]) ? i + 1 : 0))
      .filter((n) => n > 0);
  }, [currentStep, answers, filteredCategories]);

  const sperrGrund =
    currentStep === 0 && !dsgvoAccepted
      ? "Bitte stimmen Sie zuerst dem Datenschutzhinweis zu."
      : offenePflichtfragen.length > 0
        ? `Noch offen: ${offenePflichtfragen.map((n) => `Frage ${n}`).join(", ")}`
        : null;

  const absenden = (e: FormEvent) => {
    e.preventDefault();
    if (sperrGrund || saving || submitting) return;
    if (currentStep === summaryStepIndex) void handleSubmit();
    else void goNext();
  };

  // -- Dank nach dem Absenden
  if (submitted) {
    return (
      <LinkZustand titel="Exit-Interview" unterzeile={organizationName} art="fertig" ueberschrift="Vielen Dank!">
        <p>Ihre Antworten wurden erfolgreich übermittelt.</p>
        <p className="mt-2">
          Vielen Dank, {employeeFirstName}, dass Sie sich die Zeit genommen haben. Ihre Rückmeldung hilft uns,{" "}
          {organizationName} weiterzuentwickeln. Sie können dieses Fenster jetzt schließen.
        </p>
      </LinkZustand>
    );
  }

  const kategorie =
    currentStep >= 1 && currentStep <= filteredCategories.length ? filteredCategories[currentStep - 1] : null;

  const unterzeile =
    currentStep === 0
      ? "Exit-Interview"
      : kategorie
        ? kategorie.description
        : "Bitte prüfen Sie Ihre Antworten, bevor Sie das Interview absenden.";

  const schritte = [
    { titel: "Willkommen" },
    ...filteredCategories.map((cat) => ({ titel: cat.name })),
    { titel: "Zusammenfassung" },
  ];

  return (
    <FormularRahmen
      titel="Exit-Interview"
      unterzeile={organizationName}
      kopfKlebt
      speicherstand={
        saving
          ? { art: "speichert" }
          : speichernFehler
            ? { art: "fehler" }
            : gespeichertUm
              ? { art: "gespeichert", um: gespeichertUm }
              : null
      }
    >
      <Fortschritt schritte={schritte} aktuell={currentStep} erreicht={currentStep} />

      {/* Fehler des letzten Speicher- oder Absendeversuchs — angesagt, weil er
          nach dem Klick erscheint; er bleibt bis zur naechsten Aktion (F8). */}
      {errorMessage && (
        <Hinweis ton="critical" titel="Das hat nicht geklappt" ansagen className="mb-4">
          {errorMessage}
        </Hinweis>
      )}

      <form onSubmit={absenden} noValidate className="rounded-xl bg-card ring-1 ring-hairline">
        <div className="border-b border-hairline px-4 py-4 sm:px-6">
          {kategorie && (
            <p className="text-xs font-medium text-ink-2">
              Kategorie {currentStep} von {filteredCategories.length}
            </p>
          )}
          <h1 className="text-lg font-semibold text-ink wrap-break-word">
            {currentStep === 0 ? `Willkommen, ${employeeFirstName}` : kategorie ? kategorie.name : "Zusammenfassung"}
          </h1>
          {unterzeile && <p className="mt-0.5 text-sm text-ink-2 wrap-break-word">{unterzeile}</p>}
        </div>

        <div className="p-4 sm:p-6">
          {currentStep === 0 && (
            <DsgvoStep
              introText={templateSnapshot.introText}
              dsgvoText={templateSnapshot.dsgvoText}
              accepted={dsgvoAccepted}
              onAcceptChange={setDsgvoAccepted}
            />
          )}

          {kategorie && <CategoryStep category={kategorie} answers={answers} onUpdateAnswer={updateAnswer} />}

          {currentStep === summaryStepIndex && <SummaryStep categories={filteredCategories} answers={answers} />}

          <SchrittFuss
            onZurueck={currentStep > 0 ? goBack : undefined}
            weiterText={currentStep === summaryStepIndex ? "Absenden" : "Weiter"}
            laedt={saving || submitting}
            sperrGrund={sperrGrund}
          />
        </div>
      </form>

      <p className="mt-6 text-center text-xs text-ink-2">
        Ihre Eingaben werden verschlüsselt übertragen und gemäß DSGVO verarbeitet.
      </p>
      <p className="mt-1 text-center text-xs text-ink-2">
        &copy; {new Date().getFullYear()} Christlicher Schulverein Minden e.V.
      </p>
    </FormularRahmen>
  );
}

// =============================================
// Schritt 0: Einwilligung zum Datenschutz
// =============================================

function DsgvoStep({
  introText,
  dsgvoText,
  accepted,
  onAcceptChange,
}: {
  introText: string | null;
  dsgvoText: string | null;
  accepted: boolean;
  onAcceptChange: (v: boolean) => void;
}) {
  const titelId = useId();
  return (
    <div className="space-y-6">
      {introText && <p className="whitespace-pre-line text-sm leading-relaxed text-ink">{introText}</p>}

      <section aria-labelledby={titelId}>
        <h2 id={titelId} className="mb-3 text-sm font-semibold text-ink">
          Datenschutzhinweis (DSGVO)
        </h2>
        {/* Der Text kann laenger sein als der Kasten: per Tastatur erreichbar, damit er sich rollen laesst. */}
        <div
          tabIndex={dsgvoText ? 0 : undefined}
          role={dsgvoText ? "region" : undefined}
          aria-labelledby={dsgvoText ? titelId : undefined}
          className={cn(
            "mb-5 rounded-lg bg-surface p-4 text-xs leading-relaxed text-ink-2",
            dsgvoText && "max-h-60 overflow-y-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action",
          )}
        >
          {dsgvoText ? (
            <p className="whitespace-pre-line">{dsgvoText}</p>
          ) : (
            <p>
              Ihre Antworten werden vertraulich behandelt und ausschließlich in anonymisierter
              Form zur Verbesserung unserer Arbeitsbedingungen ausgewertet. Die Datenverarbeitung
              erfolgt gemäß DSGVO Art. 6 Abs. 1 lit. a.
            </p>
          )}
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-lg p-4 ring-1 ring-inset ring-hairline hover:bg-surface">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => onAcceptChange(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-action"
          />
          <span className="text-sm text-ink">
            Ich habe den Datenschutzhinweis gelesen und stimme der Verarbeitung meiner
            Antworten zu den genannten Zwecken zu.
          </span>
        </label>
      </section>
    </div>
  );
}

// =============================================
// Schritte 1–N: Kategorie mit ihren Fragen
// =============================================

function CategoryStep({
  category,
  answers,
  onUpdateAnswer,
}: {
  category: TemplateSnapshotCategory;
  answers: Record<string, AnswerState>;
  onUpdateAnswer: (questionId: string, update: Partial<AnswerState>) => void;
}) {
  return (
    <div className="divide-y divide-hairline">
      {category.questions.map((question, idx) => (
        <QuestionCard
          key={question.id}
          question={question}
          answer={answers[question.id] || {}}
          onUpdate={(update) => onUpdateAnswer(question.id, update)}
          index={idx + 1}
        />
      ))}
    </div>
  );
}

// =============================================
// Frage
// =============================================

function QuestionCard({
  question,
  answer,
  onUpdate,
  index,
}: {
  question: TemplateSnapshotQuestion;
  answer: AnswerState;
  onUpdate: (update: Partial<AnswerState>) => void;
  index: number;
}) {
  const frageId = useId();
  const nummerId = useId();
  const beschriftung = `${nummerId} ${frageId}`;
  const auswahl = question.questionType === "MULTIPLE_CHOICE" || question.questionType === "SINGLE_CHOICE";
  // Ankreuzfelder buendelt ein fieldset mit der Frage als legend; Skala und
  // Textfeld benennt die Frage ueber ihre Id. Der Abstand sitzt an der Zeile
  // aussen — im fieldset laege der Innenabstand oben unter der legend.
  const Huelle = auswahl ? "fieldset" : "div";
  const Frage = auswahl ? "legend" : "div";

  return (
    <div className="py-5 first:pt-0 last:pb-0" data-frage={question.id}>
      <Huelle className="min-w-0">
        <Frage className="mb-4 flex w-full items-start gap-3">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-soft text-xs font-semibold text-ink-2"
          >
            {index}
          </span>
          <span className="min-w-0 flex-1">
            {/* Die Nummer im Kreis ist Zierde; hoerbar wird sie hier — der
                Sperrgrund nennt offene Fragen nach Nummer („Noch offen: Frage 2“).
                Skala und Textfeld nennen sie ueber `beschriftung`. */}
            <span id={nummerId} className="sr-only">{`Frage ${index}: `}</span>
            <span id={frageId} className="block text-sm font-medium text-ink wrap-break-word sm:text-base">
              {question.questionText}
            </span>
            {!question.isRequired && <span className="mt-0.5 block text-xs text-ink-2">Optional</span>}
          </span>
        </Frage>

        {question.questionType === "RATING_5_STAR" && (
          <div className="flex items-center gap-2">
            <Bewertungsskala
              art="stern"
              stufen={STERNE}
              beschriftungVon={beschriftung}
              wert={answer.ratingValue ?? null}
              onWahl={(v) => onUpdate({ ratingValue: v })}
            />
            {answer.ratingValue ? <span className="text-sm text-ink-2">{answer.ratingValue}/5</span> : null}
          </div>
        )}

        {question.questionType === "ENPS" && (
          <div>
            <Bewertungsskala
              stufen={PUNKTE}
              beschriftungVon={beschriftung}
              wert={answer.ratingValue ?? null}
              onWahl={(v) => onUpdate({ ratingValue: v })}
            />
            <div className="mt-2 flex justify-between gap-3 text-xs text-ink-2">
              <span>Überhaupt nicht</span>
              <span>Sehr wahrscheinlich</span>
            </div>
          </div>
        )}

        {question.questionType === "FREE_TEXT" && (
          <FreeText beschriftungVon={beschriftung} value={answer.textValue ?? ""} onChange={(v) => onUpdate({ textValue: v })} />
        )}

        {question.questionType === "MULTIPLE_CHOICE" && (
          <MultipleChoice
            options={question.options || []}
            value={answer.choiceValues ?? []}
            onChange={(v) => onUpdate({ choiceValues: v })}
          />
        )}

        {question.questionType === "SINGLE_CHOICE" && (
          <SingleChoice
            options={question.options || []}
            value={answer.singleChoiceValue ?? null}
            onChange={(v) => onUpdate({ singleChoiceValue: v })}
            questionId={question.id}
          />
        )}
      </Huelle>
    </div>
  );
}

// =============================================
// Freitext
// =============================================

function FreeText({
  beschriftungVon,
  value,
  onChange,
}: {
  beschriftungVon: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const maxChars = 2000;
  const zaehlerId = useId();

  return (
    <div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, maxChars))}
        rows={4}
        placeholder="Ihre Antwort..."
        aria-labelledby={beschriftungVon}
        aria-describedby={zaehlerId}
        className={cn(FELD_KLASSE, "py-3")}
      />
      <p id={zaehlerId} className="mt-1 text-right text-xs text-ink-2">
        {value.length} / {maxChars}
      </p>
    </div>
  );
}

// =============================================
// Mehrfachauswahl (Ankreuzfelder) und Einfachauswahl (Auswahlknoepfe)
// =============================================

function MultipleChoice({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const toggleOption = (option: string) => {
    if (value.includes(option)) {
      onChange(value.filter((v) => v !== option));
    } else {
      onChange([...value, option]);
    }
  };

  return (
    <div className="space-y-2">
      {options.map((option) => {
        const checked = value.includes(option);
        return (
          <label key={option} className={auswahlZeile(checked)}>
            <input
              type="checkbox"
              checked={checked}
              onChange={() => toggleOption(option)}
              className="h-5 w-5 shrink-0 cursor-pointer accent-action"
            />
            <span className="text-sm text-ink wrap-break-word">{option}</span>
          </label>
        );
      })}
    </div>
  );
}

function SingleChoice({
  options,
  value,
  onChange,
  questionId,
}: {
  options: string[];
  value: string | null;
  onChange: (v: string) => void;
  questionId: string;
}) {
  return (
    <div className="space-y-2">
      {options.map((option) => {
        const selected = value === option;
        return (
          <label key={option} className={auswahlZeile(selected)}>
            <input
              type="radio"
              name={`radio-${questionId}`}
              checked={selected}
              onChange={() => onChange(option)}
              className="h-5 w-5 shrink-0 cursor-pointer accent-action"
            />
            <span className="text-sm text-ink wrap-break-word">{option}</span>
          </label>
        );
      })}
    </div>
  );
}

// =============================================
// Zusammenfassung
// =============================================

function SummaryStep({
  categories,
  answers,
}: {
  categories: TemplateSnapshotCategory[];
  answers: Record<string, AnswerState>;
}) {
  const totalQuestions = categories.reduce((acc, cat) => acc + cat.questions.length, 0);
  const answeredQuestions = categories.reduce(
    (acc, cat) => acc + cat.questions.filter((q) => istBeantwortet(q, answers[q.id])).length,
    0,
  );
  const anteil = totalQuestions > 0 ? Math.round((answeredQuestions / totalQuestions) * 100) : 0;

  const keineAntwort = <span className="text-ink-2">Keine Antwort</span>;

  const renderAnswerPreview = (q: TemplateSnapshotQuestion) => {
    const a = answers[q.id];
    if (!istBeantwortet(q, a) || !a) return keineAntwort;

    switch (q.questionType) {
      case "RATING_5_STAR":
        return (
          <span className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                aria-hidden="true"
                strokeWidth={1.5}
                className={cn("h-4 w-4", star <= (a.ratingValue ?? 0) ? "fill-current text-action" : "text-ink-2")}
              />
            ))}
            <span className="ml-1 text-xs text-ink-2">{a.ratingValue}/5</span>
          </span>
        );
      case "ENPS":
        return <span className="font-semibold text-ink">{a.ratingValue}/10</span>;
      case "FREE_TEXT": {
        const text = a.textValue ?? "";
        return <span className="text-ink">{text.length > 120 ? `${text.slice(0, 120)}...` : text}</span>;
      }
      case "MULTIPLE_CHOICE":
        return (
          <span className="flex flex-wrap gap-1.5">
            {(a.choiceValues ?? []).map((c) => (
              <span key={c} className="rounded-full bg-neutral-soft px-2.5 py-0.5 text-xs font-medium text-ink">
                {c}
              </span>
            ))}
          </span>
        );
      case "SINGLE_CHOICE":
        return (
          <span className="rounded-full bg-neutral-soft px-2.5 py-0.5 text-xs font-medium text-ink">
            {a.singleChoiceValue}
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg bg-surface p-4">
        <p className="text-xs text-ink-2">Beantwortete Fragen</p>
        <p className="text-lg font-semibold text-ink">
          {answeredQuestions} / {totalQuestions}
        </p>
        <div aria-hidden="true" className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-neutral-soft">
          <div className="h-full rounded-full bg-action" style={{ width: `${anteil}%` }} />
        </div>
      </div>

      {categories.map((cat) => (
        <Gruppe key={cat.id} titel={cat.name}>
          {cat.questions.map((q) => (
            <Zeile key={q.id}>
              <p className="mb-1.5 text-xs text-ink-2">
                {q.questionText}
                {!q.isRequired && " (optional)"}
              </p>
              {renderAnswerPreview(q)}
            </Zeile>
          ))}
        </Gruppe>
      ))}

      <p className="rounded-lg bg-surface p-4 text-sm text-ink">
        Mit dem Klick auf <strong>Absenden</strong> werden Ihre Antworten endgültig übermittelt.
      </p>
    </div>
  );
}
