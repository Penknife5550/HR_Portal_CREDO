"use client";

/**
 * LK-Antragsformular – Antrag auf Uebernahme ins Planstelleninhaberverhaeltnis
 *
 * 12 Voraussetzungen als Karten, Auto-Save (entprellt), Einreichen.
 *
 * Seit U5d.4 (Feinplan U5, 4.8) im `FormularRahmen` mit Speicherstand; der
 * Zaehler steht als `Anzahlstand` im Inhalt, der Fuss klebt (`sticky` mit
 * `scroll-padding-bottom`) statt fest ueber der ganzen Breite zu liegen.
 * Aufrufe, Entprellung, Datenzuschnitt und Wortlaut sind unveraendert (Test
 * `verbeamtung-antrag-seite.test.tsx`) — ausser Umlauten statt
 * Ersatzschreibung. Die Selbsterklaerungen an den Ankreuzfeldern und der
 * Datenschutzsatz sind Rechtstexte und bleiben Wort fuer Wort (F10). Bekannte
 * Fehler der Logik (Stellenumfang ab 0 erfuellt, Einreichen nach gescheitertem
 * Speichern, PUT nach dem Einreichen, rohe Fehlertexte) bleiben bis zum
 * eigenen Fix (F11).
 */

import { useState, useMemo, useCallback, useRef, useId } from "react";
import { Anzahlstand } from "@/components/oeffentlich/anzahlstand";
import { auswahlZeile } from "@/components/oeffentlich/auswahl-zeile";
import { Feld } from "@/components/oeffentlich/feld";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { Button } from "@/components/ui/button";
import { Hinweis } from "@/components/ui/hinweis";
import { Statuspille, type StatusTon } from "@/components/ui/statuspille";
import { FELD_KLASSE } from "@/components/ui/textfeld";
import { ZeilenHinweis } from "@/components/ui/zeilen-hinweis";
import { cn } from "@/lib/utils";
import type { ApplicationData } from "./page";

// =============================================
// Konstanten: Die 12 Kriterien
// =============================================

interface CriterionDefinition {
  key: string;
  title: string;
  description: string;
  type: "checkbox" | "number" | "checkbox-textarea" | "checkbox-date" | "text" | "info";
  /** Selbsterklaerung am Ankreuzfeld — Rechtstext, Wort fuer Wort (F10). */
  checkboxLabel?: string;
  /** Beschriftung des Text- bzw. Datumsfelds (seit U5d.4 verknuepft; Gemeinde und Faecher hatten vorher nur den Platzhalter). */
  fieldLabel?: string;
  /** Platzhalter im Feld — Wortlaut wie vor dem Umbau (nur Umlaute), auch wo er die neue Beschriftung wiederholt. */
  placeholder?: string;
  /** Info-Text für Kriterien, die nicht von der LK geprüft werden */
  infoText?: string;
  /** Validierungsfunktion */
  validate?: (value: unknown) => boolean;
  /** Minimum für number-Felder */
  min?: number;
}

const CRITERIA: CriterionDefinition[] = [
  {
    key: "hasUnlimitedContract",
    title: "Unbefristeter Arbeitsvertrag",
    description: "Sie benötigen einen unbefristeten Arbeitsvertrag an der FES.",
    type: "checkbox",
    checkboxLabel: "Ich bestaetige einen unbefristeten Arbeitsvertrag",
  },
  {
    key: "intendedLongTermStay",
    title: "Langfristige Mitarbeit (10+ Jahre)",
    description: "Die Verbeamtung setzt die Absicht voraus, mindestens 10 weitere Jahre an der FES tätig zu sein.",
    type: "checkbox",
    checkboxLabel: "Ich beabsichtige mindestens 10 weitere Jahre an der FES zu arbeiten",
  },
  {
    key: "workloadPercent",
    title: "Mindestens 75% Stellenumfang",
    description: "Der aktuelle Stellenumfang muss mindestens 75% betragen.",
    type: "number",
    fieldLabel: "Stellenumfang",
    placeholder: "z.B. 100",
    min: 0,
    validate: (v) => typeof v === "number" && v >= 75,
  },
  {
    key: "dienstlicheBeurteilung",
    title: "Dienstliche Beurteilung < 3,0",
    description: "Ihre dienstliche Beurteilung muss insgesamt besser als 3,0 sein.",
    type: "info",
    infoText: "Wird im nächsten Schritt durch die Schulleitung geprüft.",
  },
  {
    key: "activeCommunityMembership",
    title: "Aktive Gemeindemitgliedschaft",
    description: "Eine aktive Mitgliedschaft in einer christlichen Gemeinde mit einem Dienstbereich wird vorausgesetzt.",
    type: "checkbox-textarea",
    checkboxLabel: "Ich bin aktives Mitglied einer christlichen Gemeinde",
    fieldLabel: "Name der Gemeinde und Dienstbereich",
    placeholder: "Name der Gemeinde und Dienstbereich (z.B. Jugendarbeit, Worship, Kinderkirche...)",
  },
  {
    key: "biblischeIntegration",
    title: "Biblische Integration",
    description: "Die Integration biblischer Prinzipien in den Unterricht wird erwartet.",
    type: "info",
    infoText: "Wird durch die Schulleitung beurteilt.",
  },
  {
    key: "vebsSeminarCompleted",
    title: "VEBS-Grundlagenseminar",
    description: "Die Teilnahme am VEBS-Grundlagenseminar ist Voraussetzung für die Verbeamtung.",
    type: "checkbox-date",
    checkboxLabel: "Ich habe am VEBS-Grundlagenseminar teilgenommen",
    fieldLabel: "Datum",
  },
  {
    key: "statusErfueller",
    title: "Status Erfüller",
    description: "Sie benötigen das 2. Staatsexamen mit 2 Fächern (Status: Erfüller).",
    type: "checkbox",
    checkboxLabel: "Ich besitze das 2. Staatsexamen mit 2 Faechern",
  },
  {
    key: "subjectCombination",
    title: "Notwendige Fächerkombination",
    description: "Ihre Fächerkombination muss den schulischen Bedarf decken.",
    type: "text",
    fieldLabel: "Meine Fächer",
    placeholder: "Meine Fächer: z.B. Deutsch, Mathematik",
    validate: (v) => typeof v === "string" && v.trim().length > 0,
  },
  {
    key: "foerdervereinMember",
    title: "Förderverein-Mitgliedschaft",
    description: "Die Mitgliedschaft im Förderverein der FES Minden ist erforderlich.",
    type: "checkbox",
    checkboxLabel: "Ich bin Mitglied im Foerderverein der FES Minden",
  },
  {
    key: "empfehlungSchulleitung",
    title: "Empfehlung Schulleitung",
    description: "Die Schulleitung muss eine Empfehlung für Ihre Verbeamtung aussprechen.",
    type: "info",
    infoText: "Wird von der Schulleitung erteilt.",
  },
  {
    key: "amtsaerztlicheUntersuchung",
    title: "Amtsärztliche Gesundheitsuntersuchung",
    description: "Die amtsärztliche Gesundheitsuntersuchung ist der letzte Schritt vor der Verbeamtung.",
    type: "info",
    infoText: "Wird nach positiver Beiratsentscheidung veranlasst.",
  },
];

/** Kriterien, die die LK selbst pruefen kann */
const SELF_CHECKABLE_KEYS = new Set(
  CRITERIA.filter((c) => c.type !== "info").map((c) => c.key)
);

/** Debounce-Timeout für Auto-Save in ms */
const SAVE_DEBOUNCE_MS = 1200;

/** Abstand ueber dem Fuss, den `scroll-padding-bottom` zusaetzlich freihaelt. */
const FUSS_LUFT = 8;

type KriteriumStatus = "fulfilled" | "missing" | "pending";

/** Status → Pille. Ton nach „wer ist dran“: offen = die Lehrkraft, wird geprüft = andere. */
const PILLE: Record<KriteriumStatus, { ton: StatusTon; text: string }> = {
  fulfilled: { ton: "ok", text: "erfüllt" },
  pending: { ton: "wait", text: "wird geprüft" },
  missing: { ton: "info", text: "offen" },
};

/** Satz an einer Karte, die der Server beim Einreichen als fehlend meldet. */
const FEHLT_LAUT_SERVER = "Beim Einreichen als nicht erfüllt gemeldet.";

// =============================================
// Props
// =============================================

interface ApplicationFormProps {
  token: string;
  initialData: ApplicationData;
}

// =============================================
// Hilfsfunktionen
// =============================================

/** Status eines Kriteriums */
function getStatusIndicator(
  criterion: CriterionDefinition,
  values: Record<string, unknown>
): KriteriumStatus {
  // Info-Kriterien sind immer "pending" (werden durch andere geprueft)
  if (criterion.type === "info") return "pending";

  const val = values[criterion.key];

  switch (criterion.type) {
    case "checkbox":
      return val === true ? "fulfilled" : "missing";
    case "number":
      return typeof val === "number" && val >= (criterion.min ?? 75) ? "fulfilled" : "missing";
    case "text":
      return typeof val === "string" && val.trim().length > 0 ? "fulfilled" : "missing";
    case "checkbox-textarea": {
      const checked = val === true;
      // Textarea-Value liegt unter dem Key + "Detail"
      const detail = values[criterion.key + "Detail"];
      const hasDetail = typeof detail === "string" && detail.trim().length > 0;
      return checked && hasDetail ? "fulfilled" : "missing";
    }
    case "checkbox-date": {
      const checked = val === true;
      const dateVal = values[criterion.key + "Date"];
      const hasDate = typeof dateVal === "string" && dateVal.trim().length > 0;
      return checked && hasDate ? "fulfilled" : "missing";
    }
    default:
      return "missing";
  }
}

/**
 * Callback-Ref des klebenden Fusses: seine Hoehe als `scroll-padding-bottom`
 * (WCAG 2.4.11). Waechst der Fuss (ein Fehler erscheint darin), waehrend ein
 * Feld darueber den Fokus hat, rollt das Feld wieder frei — das Polster wirkt
 * sonst erst beim naechsten Fokuswechsel.
 */
function fussFreihalten(fuss: HTMLDivElement | null) {
  if (!fuss) return;
  const wurzel = document.documentElement;
  const vorher = wurzel.style.scrollPaddingBottom;
  const setzen = () => {
    wurzel.style.scrollPaddingBottom = `${fuss.offsetHeight + FUSS_LUFT}px`;
    const aktiv = document.activeElement;
    if (
      aktiv instanceof HTMLElement &&
      aktiv !== document.body &&
      !fuss.contains(aktiv) &&
      typeof aktiv.scrollIntoView === "function" &&
      aktiv.getBoundingClientRect().bottom > fuss.getBoundingClientRect().top
    ) {
      aktiv.scrollIntoView({ block: "nearest" });
    }
  };
  setzen();
  const groesse = typeof ResizeObserver !== "undefined" ? new ResizeObserver(setzen) : null;
  groesse?.observe(fuss);
  return () => {
    groesse?.disconnect();
    wurzel.style.scrollPaddingBottom = vorher;
  };
}

// =============================================
// Komponente
// =============================================

export function ApplicationForm({ token, initialData }: ApplicationFormProps) {
  // Initiale Werte aus gespeicherten Daten oder leeres Objekt
  const [values, setValues] = useState<Record<string, unknown>>(() => {
    const saved = initialData.applicationData?.prerequisites;
    if (saved && typeof saved === "object") return { ...saved };
    // Auch aus process.prerequisites laden (falls schon mal gespeichert)
    if (initialData.prerequisites && typeof initialData.prerequisites === "object") {
      return { ...initialData.prerequisites };
    }
    return {};
  });

  const [employeeStatement, setEmployeeStatement] = useState(
    initialData.applicationData?.employeeStatement || ""
  );

  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Das letzte Speichern scheiterte — der Kopf sagt dann „Nicht gespeichert“
  // statt des Stands vom letzten Erfolg (seit U5d.4 eine Statusmeldung).
  const [speichernFehler, setSpeichernFehler] = useState(false);
  const [missingCriteria, setMissingCriteria] = useState<string[]>([]);
  // Der Hinweis „Mindestens 75%“ erst nach dem Verlassen des Felds — sonst
  // meldete er sich nach der ersten Ziffer von „80“. Ein geladener Wert gilt
  // als verlassen. Spaet melden, frueh zuruecknehmen: Eine Eingabe laesst nur
  // einen schon stehenden Hinweis stehen, solange der Wert unter 75 bleibt;
  // ab 75 verschwindet er, ein neuer kommt erst wieder beim Verlassen (sonst
  // meldete er sich beim Ueberschreiben eines geladenen Werts mitten im Tippen).
  const [umfangVerlassen, setUmfangVerlassen] = useState(() =>
    CRITERIA.some((c) => c.type === "number" && typeof values[c.key] === "number")
  );

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sperrGrundId = useId();
  const erklaerungId = useId();
  const erklaerungHilfeId = useId();

  // =============================================
  // Berechnungen
  // =============================================

  const criteriaStatus = useMemo(() => {
    const statuses: Record<string, KriteriumStatus> = {};
    for (const c of CRITERIA) {
      statuses[c.key] = getStatusIndicator(c, values);
    }
    return statuses;
  }, [values]);

  const fulfilledCount = useMemo(
    () => Object.values(criteriaStatus).filter((s) => s === "fulfilled").length,
    [criteriaStatus]
  );

  const pendingCount = useMemo(
    () => Object.values(criteriaStatus).filter((s) => s === "pending").length,
    [criteriaStatus]
  );

  const selfCheckableCount = CRITERIA.filter((c) => c.type !== "info").length;

  const selfCheckableFulfilled = useMemo(
    () =>
      CRITERIA.filter((c) => c.type !== "info" && criteriaStatus[c.key] === "fulfilled").length,
    [criteriaStatus]
  );

  const canSubmit = selfCheckableFulfilled === selfCheckableCount;

  const progressPercent = useMemo(() => {
    return Math.round((fulfilledCount / 12) * 100);
  }, [fulfilledCount]);

  // Was haelt „Antrag einreichen“ noch fest? Dieselbe Bedingung wie `canSubmit`:
  // die Nummern der Selbstangaben, die noch nicht erfuellt sind.
  const offeneNummern = useMemo(
    () =>
      CRITERIA.map((c, i) => (c.type !== "info" && criteriaStatus[c.key] !== "fulfilled" ? i + 1 : 0)).filter(
        (n) => n > 0
      ),
    [criteriaStatus]
  );

  const sperrGrund = canSubmit
    ? null
    : `Noch offen: ${offeneNummern.length === 1 ? "Voraussetzung" : "Voraussetzungen"} ${offeneNummern.join(", ")}`;

  // =============================================
  // Auto-Save
  // =============================================

  const doSave = useCallback(
    async (currentValues: Record<string, unknown>, currentStatement: string) => {
      setSaving(true);
      setErrorMessage(null);
      setSpeichernFehler(false);
      try {
        // Fuer die API aufbereiten: flache Werte + Detail/Date-Felder in prerequisites zusammenfuehren
        const prerequisites: Record<string, unknown> = {};
        for (const c of CRITERIA) {
          if (c.type === "info") continue;
          const val = currentValues[c.key];
          prerequisites[c.key] = val;

          if (c.type === "checkbox-textarea") {
            prerequisites[c.key + "Detail"] = currentValues[c.key + "Detail"] || "";
          }
          if (c.type === "checkbox-date") {
            prerequisites[c.key + "Date"] = currentValues[c.key + "Date"] || "";
          }
        }

        const res = await fetch(`/api/civil-service-application/${token}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prerequisites,
            employeeStatement: currentStatement || undefined,
          }),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => null);
          throw new Error(err?.error || "Speichern fehlgeschlagen");
        }

        setLastSaved(new Date());
      } catch (err) {
        // Bleibt stehen, bis das naechste Speichern bzw. Einreichen beginnt (F8).
        setErrorMessage(err instanceof Error ? err.message : "Speichern fehlgeschlagen");
        setSpeichernFehler(true);
      } finally {
        setSaving(false);
      }
    },
    [token]
  );

  const scheduleSave = useCallback(
    (newValues: Record<string, unknown>, newStatement: string) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        doSave(newValues, newStatement);
      }, SAVE_DEBOUNCE_MS);
    },
    [doSave]
  );

  // =============================================
  // Event Handlers
  // =============================================

  const updateValue = useCallback(
    (key: string, value: unknown) => {
      setValues((prev) => {
        const next = { ...prev, [key]: value };
        scheduleSave(next, employeeStatement);
        return next;
      });
      // Fehlermeldung zuruecksetzen wenn Kriterium korrigiert wird
      setMissingCriteria((prev) => prev.filter((k) => k !== key));
    },
    [scheduleSave, employeeStatement]
  );

  const handleStatementChange = useCallback(
    (value: string) => {
      setEmployeeStatement(value);
      scheduleSave(values, value);
    },
    [scheduleSave, values]
  );

  // =============================================
  // Einreichen
  // =============================================

  const handleSubmit = useCallback(async () => {
    if (!canSubmit || submitting) return;

    setSubmitting(true);
    setErrorMessage(null);
    setMissingCriteria([]);

    try {
      // Erst einmal explizit speichern
      await doSave(values, employeeStatement);

      // Dann einreichen
      const res = await fetch(`/api/civil-service-application/${token}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const result = await res.json();

      if (!res.ok) {
        if (result.missingCriteria) {
          setMissingCriteria(result.missingCriteria);
        }
        throw new Error(result.error || "Einreichen fehlgeschlagen");
      }

      setSubmitted(true);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Einreichen fehlgeschlagen");
    } finally {
      setSubmitting(false);
    }
  }, [canSubmit, submitting, doSave, values, employeeStatement, token]);

  // =============================================
  // Erfolgsanzeige
  // =============================================

  if (submitted) {
    return (
      <LinkZustand titel="Antrag auf Verbeamtung" unterzeile={initialData.organizationName} art="fertig" ueberschrift="Antrag erfolgreich eingereicht">
        <p className="leading-relaxed">
          Ihr Antrag auf Übernahme ins Planstelleninhaberverhältnis wurde erfolgreich eingereicht. Die Schulleitung
          und der Beirat werden über Ihren Antrag informiert.
        </p>
        <div className="mt-6 rounded-lg bg-surface p-4 text-left ring-1 ring-hairline">
          <h2 className="mb-2 text-2xs font-medium tracking-label text-ink-2 uppercase">Nächste Schritte</h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-ink-2">
            <li>Die Schulleitung prüft Ihre Angaben und erstellt eine Beurteilung</li>
            <li>Der Beirat entscheidet über Ihren Antrag</li>
            <li>Bei positiver Entscheidung folgt die amtsärztliche Untersuchung</li>
          </ol>
        </div>
        <p className="mt-6">Sie können dieses Fenster jetzt schließen.</p>
      </LinkZustand>
    );
  }

  // =============================================
  // Formular
  // =============================================

  return (
    <FormularRahmen
      titel="Antrag auf Verbeamtung"
      unterzeile={initialData.organizationName}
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
      <h1 className="text-xl font-semibold text-ink wrap-break-word sm:text-2xl">
        Antrag auf Übernahme ins Planstelleninhaberverhältnis
      </h1>
      <p className="mt-2 text-sm text-ink-2 wrap-break-word">
        {initialData.employeeName} &middot; {initialData.organizationName}
      </p>
      <p className="mt-3 text-sm text-ink-2">
        Bitte prüfen Sie die folgenden 12 Voraussetzungen. Einige Kriterien können Sie selbst bestätigten, andere
        werden durch die Schulleitung oder den Amtsarzt geprüft. Ihre Angaben werden automatisch gespeichert.
      </p>

      {/* Stand in Worten; der Balken ist Zierde */}
      <Anzahlstand
        className="mt-6"
        text={`${fulfilledCount} von 12 Voraussetzungen erfüllt`}
        zusatz={`${pendingCount} werden später geprüft`}
        anteil={progressPercent}
      />

      {/* ===== Die zwoelf Voraussetzungen ===== */}
      <ol role="list" className="mt-4 space-y-4">
        {CRITERIA.map((criterion, index) => {
          const status = criteriaStatus[criterion.key];
          const isMissing = missingCriteria.includes(criterion.key);
          const pille = PILLE[status];
          const zeigePille = status !== "missing" || SELF_CHECKABLE_KEYS.has(criterion.key);

          return (
            <li
              key={criterion.key}
              data-voraussetzung={criterion.key}
              className={cn("rounded-xl bg-card", isMissing ? "ring-2 ring-critical" : "ring-1 ring-hairline")}
            >
              {/* Kopf: Nummer (Zierde — hoerbar in der Ueberschrift, weil der
                  Sperrgrund offene Voraussetzungen nach Nummer nennt), Titel, Stand */}
              <div className="flex items-start gap-3 p-4 sm:px-5">
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-soft text-xs font-semibold text-ink-2"
                >
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <h2 className="text-sm font-semibold text-ink wrap-break-word">
                      <span className="sr-only">{`Voraussetzung ${index + 1}: `}</span>
                      {criterion.title}
                    </h2>
                    {zeigePille && <Statuspille ton={pille.ton}>{pille.text}</Statuspille>}
                  </div>
                  <p className="mt-1 text-xs text-ink-2">{criterion.description}</p>
                  {isMissing && (
                    <ZeilenHinweis ton="critical" className="mt-2">
                      {FEHLT_LAUT_SERVER}
                    </ZeilenHinweis>
                  )}
                </div>
              </div>

              {/* Eingabe bzw. Hinweis, wer prueft */}
              <div className="border-t border-hairline px-4 py-3 sm:px-5">
                {criterion.type === "info" && <ZeilenHinweis ton="info">{criterion.infoText}</ZeilenHinweis>}

                {(criterion.type === "checkbox" ||
                  criterion.type === "checkbox-textarea" ||
                  criterion.type === "checkbox-date") && (
                  <label className={auswahlZeile(values[criterion.key] === true)}>
                    <input
                      type="checkbox"
                      checked={values[criterion.key] === true}
                      onChange={(e) => updateValue(criterion.key, e.target.checked)}
                      className="h-5 w-5 shrink-0 cursor-pointer accent-action"
                      autoComplete="off"
                    />
                    <span className="text-sm text-ink wrap-break-word">{criterion.checkboxLabel}</span>
                  </label>
                )}

                {criterion.type === "number" && (
                  <Feld
                    label={criterion.fieldLabel!}
                    fehler={
                      umfangVerlassen &&
                      typeof values[criterion.key] === "number" &&
                      (values[criterion.key] as number) < 75
                        ? "Mindestens 75% erforderlich"
                        : null
                    }
                  >
                    {(p) => (
                      <div className="relative w-32">
                        <input
                          {...p}
                          type="number"
                          min={0}
                          max={100}
                          step={5}
                          value={typeof values[criterion.key] === "number" ? (values[criterion.key] as number) : ""}
                          onChange={(e) => {
                            const num = e.target.value === "" ? undefined : Number(e.target.value);
                            const alt = values[criterion.key];
                            const hinweisSteht = umfangVerlassen && typeof alt === "number" && alt < 75;
                            setUmfangVerlassen(hinweisSteht && num !== undefined && num < 75);
                            updateValue(criterion.key, num);
                          }}
                          onBlur={() => setUmfangVerlassen(true)}
                          placeholder={criterion.placeholder}
                          className={cn(FELD_KLASSE, "pr-8")}
                          autoComplete="off"
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-ink-2">
                          %
                        </span>
                      </div>
                    )}
                  </Feld>
                )}

                {criterion.type === "checkbox-textarea" && values[criterion.key] === true && (
                  <Feld label={criterion.fieldLabel!} className="mt-3">
                    {(p) => (
                      <textarea
                        {...p}
                        value={(values[criterion.key + "Detail"] as string) || ""}
                        onChange={(e) => updateValue(criterion.key + "Detail", e.target.value)}
                        placeholder={criterion.placeholder}
                        rows={2}
                        className={cn(FELD_KLASSE, "resize-none")}
                        autoComplete="off"
                      />
                    )}
                  </Feld>
                )}

                {criterion.type === "checkbox-date" && values[criterion.key] === true && (
                  <Feld label={criterion.fieldLabel!} className="mt-3">
                    {(p) => (
                      <input
                        {...p}
                        type="date"
                        value={(values[criterion.key + "Date"] as string) || ""}
                        onChange={(e) => updateValue(criterion.key + "Date", e.target.value)}
                        className={cn(FELD_KLASSE, "sm:w-auto")}
                        autoComplete="off"
                      />
                    )}
                  </Feld>
                )}

                {criterion.type === "text" && (
                  <Feld label={criterion.fieldLabel!}>
                    {(p) => (
                      <input
                        {...p}
                        type="text"
                        value={(values[criterion.key] as string) || ""}
                        onChange={(e) => updateValue(criterion.key, e.target.value)}
                        placeholder={criterion.placeholder}
                        className={FELD_KLASSE}
                        autoComplete="off"
                      />
                    )}
                  </Feld>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {/* ===== Persönliche Erklärung (optional) ===== */}
      <div className="mt-8 rounded-xl bg-card p-4 ring-1 ring-hairline sm:px-5">
        <h2 className="text-sm font-semibold text-ink">
          <label htmlFor={erklaerungId}>Persönliche Erklärung (optional)</label>
        </h2>
        <p id={erklaerungHilfeId} className="mt-1 text-xs text-ink-2">
          Hier können Sie eine persönliche Erklärung oder Anmerkungen zu Ihrem Antrag hinzufügen.
        </p>
        <textarea
          id={erklaerungId}
          aria-describedby={erklaerungHilfeId}
          value={employeeStatement}
          onChange={(e) => handleStatementChange(e.target.value)}
          placeholder="Ihre persönliche Erklärung..."
          rows={4}
          className={cn(FELD_KLASSE, "mt-3 resize-none")}
          autoComplete="off"
        />
      </div>

      {/* ===== Fuss: klebt am unteren Rand, mit dem Datenschutzsatz (wie vorher im festen Fuss) ===== */}
      <div
        ref={fussFreihalten}
        data-antrag-fuss=""
        className="sticky bottom-0 z-10 -mx-4 mt-6 border-t border-hairline bg-card px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:mx-0 sm:rounded-xl sm:border-t-0 sm:ring-1 sm:ring-hairline"
      >
        {/* Fehler des letzten Speicher- oder Einreichversuchs — dort, wo man
            klickt; angesagt, weil er nach der Aktion erscheint. Er bleibt, bis
            das naechste Speichern bzw. Einreichen beginnt (F8). */}
        {errorMessage && (
          <Hinweis ton="critical" titel="Das hat nicht geklappt" ansagen className="mb-3">
            {errorMessage}
          </Hinweis>
        )}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <p className="text-xs text-ink-2">
              <span className="font-medium text-ink">
                {selfCheckableFulfilled}/{selfCheckableCount}
              </span>{" "}
              Selbstprüfungen erfüllt
              {pendingCount > 0 && <span className="ml-2">+ {pendingCount} extern</span>}
            </p>
            {/* Warum „Antrag einreichen“ noch nicht geht — unter dem Stand, am Knopf als Beschreibung */}
            {sperrGrund && (
              <p id={sperrGrundId} className="mt-0.5 text-sm text-ink-2 wrap-break-word">
                {sperrGrund}
              </p>
            )}
          </div>
          <Button
            variante="primary"
            onClick={handleSubmit}
            laedt={submitting}
            aria-disabled={!canSubmit || undefined}
            aria-describedby={sperrGrund ? sperrGrundId : undefined}
            className="min-h-11 sm:shrink-0"
          >
            {submitting ? "Wird eingereicht..." : "Antrag einreichen"}
          </Button>
        </div>
        {/* Datenschutz — Rechtstext, Wort fuer Wort (auch mit Ersatzschreibung) */}
        <p className="mt-2 text-center text-xs text-ink-2 wrap-break-word">
          Ihre Daten werden gemäß der DSGVO verarbeitet und ausschliesslich für den Verbeamtungsvorgang verwendet. Die Speicherung erfolgt verschluesselt auf Servern der CREDO-Gruppe.
        </p>
      </div>
    </FormularRahmen>
  );
}
