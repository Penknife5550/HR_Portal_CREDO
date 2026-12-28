"use client";

/**
 * Lehrkraft-Bekanntgabe-Formular
 *
 * Zeigt die eingereichte Beurteilung als Read-Only und erlaubt der Lehrkraft:
 * 1. Die Beurteilung zur Kenntnis zu nehmen (Pflicht-Checkbox)
 * 2. Optional eine Gegenaeusserung gemäß § 92 Abs. 1 Satz 6 LBG NRW
 *    abzugeben (mehrzeilig, max. 10.000 Zeichen)
 * 3. Final zu bestaetigen
 *
 * Seit U5d.4 (Feinplan U5, 4.8) im `FormularRahmen`: Eckdaten, Gesamturteil
 * und Gespraech als `Gruppe`/`Zeile`, Noten neutral mit Zahl und Wort (F9,
 * keine Ampel), das Gesamturteil als Text (E1). Den Stand nennt ein Satz aus
 * `beurteilungStandText` statt des Steppers (F12). Die Gegenaeusserung ist ein
 * `Feld` mit sichtbarer Beschriftung; ein Fehler steht als angesagter
 * `Hinweis` am Knopf und bleibt bis zum naechsten Absenden (F8), der gesperrte
 * Knopf nennt seinen Grund. Aufruf, Body und Wortlaut sind unveraendert (Test
 * `verbeamtung-kenntnisnahme-seite.test.tsx`); Rechtstexte Wort fuer Wort.
 */

import { useState, useMemo, useId } from "react";
import { Feld } from "@/components/oeffentlich/feld";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { auswahlZeile } from "@/components/oeffentlich/auswahl-zeile";
import { Button } from "@/components/ui/button";
import { Gruppe, Zeile } from "@/components/ui/gruppe";
import { Hinweis } from "@/components/ui/hinweis";
import { FELD_KLASSE } from "@/components/ui/textfeld";
import { beurteilungStandText, deriveBeurteilungStatus } from "@/lib/beurteilung-status";
import { formatZeitpunktDE } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoteMarke } from "@/components/oeffentlich/note-marke";
import { LegalBox } from "../../civil-service-assessment/[token]/steps/legal-box";
import {
  BRL_SCALE_LABELS,
  SCHULNOTEN_SCALE_LABELS,
} from "@/lib/beurteilung-defaults";
import type { AcknowledgementData } from "./page";

interface Props {
  token: string;
  initialData: AcknowledgementData;
}

/** Sperrgrund des Knopfs, solange der Haken fehlt (dieselbe Bedingung wie die Sperre). */
const SPERRGRUND = "Noch offen: Bestätigung der Kenntnisnahme";

export function AcknowledgementForm({ token, initialData }: Props) {
  const [acknowledged, setAcknowledged] = useState(false);
  const [rebuttalText, setRebuttalText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(
    Boolean(initialData.acknowledgedByEmployeeAt),
  );
  const zaehlerId = useId();
  const sperrgrundId = useId();

  const isBeurteilung = initialData.assessmentType === "BEURTEILUNG";
  const snapshot = initialData.templateSnapshot;
  const ratings = initialData.ratingsData ?? {};

  const status = useMemo(
    () =>
      deriveBeurteilungStatus({
        unbiasedConfirmed: initialData.unbiasedConfirmed,
        ratingsData: initialData.ratingsData,
        meetsRequirementsManual: initialData.meetsRequirementsManual,
        overallReasoning: initialData.overallReasoning,
        beurteilungsgespraechAt: initialData.beurteilungsgespraechAt,
        submittedAt: initialData.submittedAt,
        releasedToEmployeeAt: initialData.releasedToEmployeeAt,
        acknowledgedByEmployeeAt: submitted
          ? new Date().toISOString()
          : initialData.acknowledgedByEmployeeAt,
        archivedAt: initialData.archivedAt,
        templateSnapshot: snapshot,
      }),
    [initialData, snapshot, submitted],
  );
  const standText = beurteilungStandText(status);

  const scaleType =
    snapshot?.scaleType ?? initialData.scaleType ?? "BRL_1_5";
  const scaleLabels =
    snapshot?.scaleLabels ??
    (scaleType === "BRL_1_5" ? BRL_SCALE_LABELS : SCHULNOTEN_SCALE_LABELS);

  const sortedCategories = useMemo(() => {
    if (!snapshot) return [];
    return [...snapshot.categories].sort(
      (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0),
    );
  }, [snapshot]);

  // Verifikations-Hash (Phase 6 Vorbereitung)
  const verifyHash = useMemo(() => {
    if (!initialData.verifyToken) return null;
    const clean = initialData.verifyToken.replace(/-/g, "");
    return `CRD-${clean.slice(0, 4).toUpperCase()}-${clean.slice(4, 8).toUpperCase()}`;
  }, [initialData.verifyToken]);

  async function handleSubmit() {
    if (!acknowledged || submitting) return;
    try {
      setSubmitting(true);
      setError(null);
      const res = await fetch(
        `/api/civil-service-acknowledgement/${token}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            acknowledged: true,
            rebuttalText: rebuttalText.trim() || null,
          }),
        },
      );
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || "Fehler beim Bestätigen");
      }
      setSubmitted(true);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verbindungsfehler.");
    } finally {
      setSubmitting(false);
    }
  }

  // =============================================
  // Erfolgs-Bildschirm nach Bestätigung
  // =============================================
  if (submitted) {
    return (
      <LinkZustand
        titel="Kenntnisnahme der Beurteilung"
        unterzeile={initialData.employee.organizationName}
        art="fertig"
        ueberschrift="Bekanntgabe quittiert"
      >
        <p>
          Vielen Dank, <strong className="font-medium text-ink">{initialData.employee.name}</strong>. Ihre Quittierung
          wurde gespeichert
          {rebuttalText.trim().length > 0 ? " — Ihre Gegenäußerung ist Teil der Personalakte." : "."}
        </p>
        {/* Stand in Worten statt des Steppers (F12) */}
        <p className="mt-4">
          Stand: <span className="font-medium text-ink">{standText}</span>
        </p>
        <p className="mt-6">
          Die Beurteilung wird nun zu Ihrer Personalakte genommen. Sie können dieses Fenster schließen.
        </p>
      </LinkZustand>
    );
  }

  // =============================================
  // Hauptansicht — Read-Only-Beurteilung + Quittierung
  // =============================================
  return (
    <FormularRahmen
      titel="Kenntnisnahme der Beurteilung"
      unterzeile={`${initialData.employee.organizationName} · ${initialData.assessmentNumber}. ${
        isBeurteilung ? "Unterrichtsbesuch" : "Referenz"
      }`}
    >
      <div className="space-y-6">
        {/* Einleitung */}
        <div>
          <h1 className="text-xl font-semibold text-ink wrap-break-word sm:text-2xl">
            Bekanntgabe Ihrer dienstlichen Beurteilung
          </h1>
          {/* Stand in Worten statt des Steppers (F12) */}
          <p className="mt-1 text-sm text-ink-2">
            Stand: <span className="font-medium text-ink">{standText}</span>
          </p>
          <p className="mt-3 text-sm text-ink wrap-break-word">
            Sehr geehrte/r {initialData.employee.name}, im Folgenden sehen Sie
            Ihre dienstliche Beurteilung Nr. {initialData.assessmentNumber}.
            Bitte prüfen Sie die Inhalte sorgfältig. Sie können eine
            schriftliche Gegenäußerung abgeben, bevor Sie die Bekanntgabe
            quittieren.
          </p>
        </div>

        {/* Rechtsgrundlage (Rechtstext, Wort fuer Wort) */}
        <LegalBox
          references={["LBG_92_1", "LBG_92_1_S6"]}
          intro="Vor Aufnahme in die Personalakte hat die beurteilte Person das Recht auf eine schriftliche Gegenäußerung. Diese wird der Beurteilung dauerhaft beigefügt."
        />

        {isBeurteilung && (
          <>
            <Gruppe titel="Eckdaten">
              <Zeile label="Beurteilende Schulleitung">
                {initialData.recipientName ?? initialData.recipientEmail}
              </Zeile>
              <Zeile label="Termin Unterrichtsbesuch">
                {formatZeitpunktDE(initialData.scheduledDate)}
              </Zeile>
              <Zeile label="Fach">{initialData.fach}</Zeile>
              <Zeile label="Klasse / Lerngruppe">{initialData.klasse}</Zeile>
              <Zeile label="Vertrauenslehrkraft">{initialData.vertrauenslehrkraft}</Zeile>
              <Zeile label="Eingereicht am">{formatZeitpunktDE(initialData.submittedAt)}</Zeile>
            </Gruppe>

            {/* Bewertungen: je Kategorie eine Gruppe, Noten neutral mit Zahl und Wort (F9) */}
            {snapshot && sortedCategories.length > 0 && (
              <section aria-labelledby="bewertungen-titel" className="space-y-4">
                <div className="flex items-baseline justify-between gap-3 px-1">
                  <h2 id="bewertungen-titel" className="text-sm font-semibold text-ink">
                    Bewertungen
                  </h2>
                  <p className="text-xs font-medium text-ink-2">
                    <span className="sr-only">Skala: </span>
                    {scaleType === "BRL_1_5" ? "BRL 1–5" : "Schulnoten 1–6"}
                  </p>
                </div>
                {sortedCategories.map((cat) => {
                  const sortedCriteria = [...cat.criteria].sort(
                    (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0),
                  );
                  return (
                    <Gruppe
                      key={cat.id}
                      titel={cat.name}
                      beschreibung={cat.legalReference ?? undefined}
                      ebene={3}
                    >
                      {sortedCriteria.map((cr) => {
                        const grade = ratings[cr.id];
                        const wort = typeof grade === "number" ? scaleLabels[String(grade)] : undefined;
                        return (
                          <Zeile
                            key={cr.id}
                            className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1.5"
                          >
                            <div className="min-w-0 flex-1 basis-56">
                              <p className="wrap-break-word">{cr.name}</p>
                              {cr.description && (
                                <p className="mt-0.5 text-xs text-ink-2 wrap-break-word">
                                  {cr.description}
                                </p>
                              )}
                            </div>
                            <NoteMarke note={grade} wort={wort} className="sm:max-w-xs" />
                          </Zeile>
                        );
                      })}
                    </Gruppe>
                  );
                })}
              </section>
            )}

            {/* Gesamturteil: neutral als Text (E1) */}
            <Gruppe titel="Gesamturteil">
              <Zeile label="Erfüllt die Anforderungen?">
                {initialData.meetsRequirementsManual === true
                  ? "Ja, erfüllt"
                  : initialData.meetsRequirementsManual === false
                    ? "Nein, erfüllt nicht"
                    : null}
              </Zeile>
              {initialData.overallReasoning && (
                <Zeile>
                  <p className="text-xs text-ink-2">Begründung</p>
                  <p className="mt-1 whitespace-pre-line wrap-break-word">
                    {initialData.overallReasoning}
                  </p>
                </Zeile>
              )}
            </Gruppe>

            <Gruppe titel="Beurteilungsgespräch">
              <Zeile label="Datum">
                {formatZeitpunktDE(initialData.beurteilungsgespraechAt)}
              </Zeile>
              {initialData.beurteilungsgespraechNotes && (
                <Zeile>
                  <p className="whitespace-pre-line wrap-break-word">
                    {initialData.beurteilungsgespraechNotes}
                  </p>
                </Zeile>
              )}
            </Gruppe>
          </>
        )}

        {/* REFERENZ-Inhalt (kompakte Anzeige) */}
        {!isBeurteilung && (
          <Gruppe titel="Eingereichte Referenz">
            {initialData.gemeindeReferenz ? (
              <Zeile>
                <p className="text-xs text-ink-2">Gemeinde-Referenz</p>
                <p className="mt-1 whitespace-pre-line wrap-break-word">
                  {initialData.gemeindeReferenz}
                </p>
              </Zeile>
            ) : (
              // Ohne Gemeinde-Referenz bleibt die Gruppe nicht leer (Strich wie in `Zeile`).
              <Zeile className="text-ink-2">—</Zeile>
            )}
          </Gruppe>
        )}

        {/* Gegenäußerung (Belehrung Wort fuer Wort als Hilfe am Feld) */}
        <div className="rounded-xl bg-card p-4 ring-1 ring-hairline sm:p-6">
          <Feld
            label="Ihre Gegenäußerung (optional)"
            hilfe="Sie können hier eine schriftliche Stellungnahme zur Beurteilung abgeben. Diese wird der Beurteilung dauerhaft als Gegenäußerung beigefügt (§ 92 Abs. 1 Satz 6 LBG NRW)."
          >
            {(p) => (
              <textarea
                {...p}
                aria-describedby={[p["aria-describedby"], zaehlerId].filter(Boolean).join(" ")}
                value={rebuttalText}
                onChange={(e) => setRebuttalText(e.target.value)}
                rows={6}
                placeholder="Optional: Ihre Gegenäußerung — Punkte, denen Sie widersprechen, weitere Sachverhalte, eigene Einschätzung."
                className={cn(FELD_KLASSE, "resize-y")}
              />
            )}
          </Feld>
          <p id={zaehlerId} className="mt-1.5 text-right text-xs text-ink-2">
            {rebuttalText.length} / 10.000 Zeichen
          </p>
        </div>

        {/* Quittierung (Belehrung und Erklaerung Wort fuer Wort) */}
        <section
          aria-labelledby="quittieren-titel"
          className="rounded-xl bg-card p-4 ring-1 ring-hairline sm:p-6"
        >
          <h2 id="quittieren-titel" className="text-base font-semibold text-ink wrap-break-word">
            Bekanntgabe quittieren
            <span className="text-critical" aria-hidden="true">
              {" *"}
            </span>
          </h2>
          <p className="mt-1 text-sm text-ink wrap-break-word">
            Mit der Quittierung bestätigen Sie, dass Sie die Beurteilung
            gelesen und zur Kenntnis genommen haben. Erst nach Ihrer
            Quittierung wird die Beurteilung in Ihre Personalakte
            aufgenommen.
          </p>
          <label className={cn(auswahlZeile(acknowledged), "mt-4 items-start")}>
            <input
              type="checkbox"
              required
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-action"
            />
            <span className="text-sm text-ink">
              <strong className="font-semibold">Ich habe die Beurteilung gelesen</strong> und nehme sie
              hiermit zur Kenntnis. Mir ist bewusst, dass ich diese Quittierung
              nicht zurückziehen kann.
            </span>
          </label>
        </section>

        {/* Fehler des Quittierens — angesagt, am Knopf; er bleibt bis zum
            naechsten Absenden (F8). Der Text des Servers steht roh da (Bestand). */}
        {error && (
          <Hinweis ton="critical" titel="Das hat nicht geklappt" ansagen>
            {error}
          </Hinweis>
        )}

        {/* Absenden: ohne Haken gesperrt (fokussierbar) mit sichtbarem Grund */}
        <div className="flex flex-col items-stretch gap-2 sm:items-end">
          <Button
            variante="primary"
            onClick={handleSubmit}
            laedt={submitting}
            aria-disabled={!acknowledged || undefined}
            aria-describedby={!acknowledged ? sperrgrundId : undefined}
          >
            {submitting
              ? "Wird gespeichert…"
              : rebuttalText.trim().length > 0
                ? "Quittieren mit Gegenäußerung"
                : "Quittieren ohne Gegenäußerung"}
          </Button>
          {!acknowledged && (
            <p id={sperrgrundId} className="text-sm text-ink-2 wrap-break-word sm:text-right">
              {SPERRGRUND}
            </p>
          )}
        </div>

        {/* Verifikations-Hinweis */}
        {verifyHash && (
          <p className="text-center text-xs text-ink-2">
            Verifikations-Code dieser Beurteilung:{" "}
            <span className="font-mono font-semibold text-ink">{verifyHash}</span>
          </p>
        )}

        {/* Datenschutzsatz und Traeger (der Rahmen hat keine Fusszeile) */}
        <div className="border-t border-hairline pt-6 text-center">
          <p className="text-xs text-ink-2">
            Ihre Eingaben werden verschlüsselt übertragen und gemäß DSGVO
            verarbeitet.
          </p>
          <p className="mt-1 text-xs text-ink-2">
            © {new Date().getFullYear()} Christlicher Schulverein Minden e.V. ·
            CREDO HR-Portal
          </p>
        </div>
      </div>
    </FormularRahmen>
  );
}
