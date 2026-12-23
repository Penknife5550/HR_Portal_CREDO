/**
 * AuditView — Read-Only-Sicht der Verify-Page (Phase 6).
 *
 * Server-Component, kein eigener Client-Code. Wird mobil, im Inkognito-Browser
 * und via QR-Code-Scan aus dem PDF aufgerufen — entsprechend leichtgewichtig.
 *
 * Seit U5d.4 (Feinplan U5, 4.8) im `FormularRahmen` der oeffentlichen Seiten
 * (der Rahmen ist eine Client-Komponente, bekommt aber nur Text): Die
 * Ueberschrift ist die `h1` im Inhalt, die Abschnitte sind `Gruppe`/`Zeile`.
 *   - Stand in Worten statt des Steppers (Entscheidung F12): Der Stepper
 *     zeigte den aktuellen Schritt nur ueber Farbe und Abkuerzungen.
 *   - Noten neutral, mit dem Wort der Skala sichtbar (F9) — frueher Ampelfarben
 *     und das Wort nur im Tooltip. Ja/Nein/Teilweise und das Gesamturteil
 *     ebenfalls neutral als Text (E1): eine Bewertung ist kein Zustand.
 *   - Rechtsgrundlagen mit voller Bezeichnung sichtbar (frueher nur Tooltip).
 *   - Nichts wird abgeschnitten (frueher `truncate` an Namen und Hinweisen).
 *   - Der Fussvermerk steht AUSSERHALB von `main` (contentinfo).
 * Wortlaut, Datenzuschnitt und Rechenweg der Schnitte sind unveraendert.
 */

import type { ReactNode } from "react";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { Gruppe, Zeile } from "@/components/ui/gruppe";
import { beurteilungStandText, deriveBeurteilungStatus } from "@/lib/beurteilung-status";
import { formatDatumDE, formatZeitpunktDE } from "@/lib/format";
import {
  BRL_SCALE_LABELS,
  SCHULNOTEN_SCALE_LABELS,
} from "@/lib/beurteilung-defaults";
import { getLegalReferences } from "@/lib/legal-references";
import { REFERENZ_LABELS } from "@/lib/referenz-labels";
import {
  AUDIT_ACTION_LABELS,
  buildVerifyHash,
  type VerifyAssessmentData,
} from "@/lib/verify-assessment";
import { NoteMarke } from "@/components/oeffentlich/note-marke";
import { PRUEFSEITE_TITEL } from "./texte";

interface SnapshotCriterion {
  id: string;
  name: string;
  description?: string | null;
  weight?: number;
  orderIndex?: number;
}

interface SnapshotCategory {
  id: string;
  name: string;
  weight?: number;
  orderIndex?: number;
  legalReference?: string | null;
  criteria: SnapshotCriterion[];
}

interface Snapshot {
  name?: string;
  scaleType?: "BRL_1_5" | "SCHULNOTEN_1_6";
  scaleLabels?: Record<string, string>;
  categories: SnapshotCategory[];
}

// Deutsche Zeit, nicht die des Servers: Die Seite rendert im Container (UTC).
// Ohne Zeitzone stuende jede Uhrzeit 1–2 Stunden zu frueh, und ein Zeitpunkt
// kurz nach Mitternacht fiele auf einen anderen Tag als im Beurteilungs-PDF,
// dessen QR-Code hierher fuehrt (pdf-export.ts rechnet ebenfalls in Berlin).
function formatDateTime(iso: string | null | undefined): string {
  return formatZeitpunktDE(iso) || "—";
}

function formatDate(iso: string | null | undefined): string {
  return formatDatumDE(iso) || "—";
}

/** Klassen einer kleinen Beschriftung ueber einem Freitext in einer Zeile. */
const KLEINE_BESCHRIFTUNG = "text-xs font-medium text-ink-2";

export function AuditView({ data }: { data: VerifyAssessmentData }) {
  const { process, assessment, auditLog } = data;
  const isBeurteilung = assessment.assessmentType === "BEURTEILUNG";
  const verifyHash = buildVerifyHash(assessment.verifyToken);

  const snapshot = assessment.templateSnapshot as Snapshot | null;
  const ratings = assessment.ratingsData ?? {};
  const scaleType = snapshot?.scaleType ?? assessment.scaleType ?? "BRL_1_5";
  const scaleLabels =
    snapshot?.scaleLabels ??
    (scaleType === "BRL_1_5" ? BRL_SCALE_LABELS : SCHULNOTEN_SCALE_LABELS);

  const status = deriveBeurteilungStatus({
    unbiasedConfirmed: assessment.unbiasedConfirmed,
    ratingsData: assessment.ratingsData,
    meetsRequirementsManual: assessment.meetsRequirementsManual,
    overallReasoning: assessment.overallReasoning,
    beurteilungsgespraechAt: assessment.beurteilungsgespraechAt,
    submittedAt: assessment.submittedAt,
    releasedToEmployeeAt: assessment.releasedToEmployeeAt,
    acknowledgedByEmployeeAt: assessment.acknowledgedByEmployeeAt,
    archivedAt: assessment.archivedAt,
    templateSnapshot: snapshot
      ? { categories: snapshot.categories.map((c) => ({ criteria: c.criteria })) }
      : null,
  });

  const sortedCategories = snapshot
    ? [...snapshot.categories].sort(
        (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0),
      )
    : [];

  return (
    <>
      <FormularRahmen titel={PRUEFSEITE_TITEL} unterzeile={process.organizationName}>
        <h1 className="text-xl font-semibold text-ink wrap-break-word sm:text-2xl">
          Verifikation Dienstliche Beurteilung
        </h1>
        <p className="mt-1 text-sm text-ink-2">
          Read-Only-Audit-Sicht für Bezirksregierung und unabhängige Auditoren
        </p>

        <div className="mt-6 space-y-6">
          {/* Pruefcode (wie im PDF) und Stand in Worten (F12); Gruppe ohne Titel, kein eigener Bereich */}
          <Gruppe>
            {verifyHash && (
              <Zeile label="Verifikations-Code">
                <span className="font-mono text-base font-semibold">{verifyHash}</span>
              </Zeile>
            )}
            <Zeile label="Workflow-Status">{beurteilungStandText(status)}</Zeile>
          </Gruppe>

          {/* Stammdaten */}
          <Gruppe titel="Stammdaten">
            <Zeile label="Vorgang">{process.displayId}</Zeile>
            <Zeile label="Beurteilung">
              {`${assessment.assessmentNumber}. ${isBeurteilung ? "Unterrichtsbesuch" : "Referenz"}`}
            </Zeile>
            <Zeile label="Lehrkraft">{`${process.employeeFirstName} ${process.employeeLastName}`}</Zeile>
            <Zeile label="Personal-Nr.">{process.employeePersonalNr ?? "—"}</Zeile>
            <Zeile label="Schulträger / Mandant">
              {`${process.mandantNumber} — ${process.organizationName}`}
            </Zeile>
            <Zeile label="Schulleitung">
              {assessment.recipientName
                ? `${assessment.recipientName} (${assessment.recipientEmail})`
                : assessment.recipientEmail}
            </Zeile>
          </Gruppe>

          {isBeurteilung && (
            <>
              {/* Vorbereitung */}
              <Gruppe titel="Vorbereitung">
                <Zeile label="Termin">{formatDateTime(assessment.scheduledDate)}</Zeile>
                <Zeile label="Angekündigt am">{formatDateTime(assessment.announcedAt)}</Zeile>
                <Zeile label="Fach">{assessment.fach ?? "—"}</Zeile>
                <Zeile label="Klasse / Lerngruppe">{assessment.klasse ?? "—"}</Zeile>
                <Zeile label="Vertrauenslehrkraft">{assessment.vertrauenslehrkraft ?? "—"}</Zeile>
                <Zeile label="Befangenheit">
                  {assessment.unbiasedConfirmed
                    ? `Keine bestätigt (${formatDateTime(assessment.unbiasedConfirmedAt)})`
                    : "Nicht bestätigt"}
                </Zeile>
                <Rechtsgrundlage keys={["BRL_4_10", "BRL_8_3"]} />
              </Gruppe>

              {/* Bewertungen */}
              {snapshot && sortedCategories.length > 0 && (
                <Gruppe
                  titel="Bewertungen"
                  beschreibung={`Skala-Snapshot zum Zeitpunkt der Beurteilung — ${
                    scaleType === "BRL_1_5" ? "5 = beste Note" : "1 = beste Note"
                  }`}
                  aktion={
                    <span className="inline-flex rounded-md bg-neutral-soft px-2 py-0.5 text-xs font-semibold text-ink">
                      {scaleType === "BRL_1_5" ? "BRL 1–5" : "Schulnoten 1–6"}
                    </span>
                  }
                >
                  {sortedCategories.map((cat) => {
                    const sortedCriteria = [...cat.criteria].sort(
                      (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0),
                    );
                    let totalWeight = 0;
                    let weightedSum = 0;
                    let countRated = 0;
                    for (const cr of sortedCriteria) {
                      const grade = ratings[cr.id];
                      if (typeof grade !== "number") continue;
                      countRated++;
                      const w = cr.weight ?? 1;
                      totalWeight += w;
                      weightedSum += w * grade;
                    }
                    const avg =
                      totalWeight > 0
                        ? Math.round((weightedSum / totalWeight) * 100) / 100
                        : null;

                    return (
                      <div key={cat.id} className="divide-y divide-hairline">
                        {/* Kopf der Kategorie: Name, Rechtsgrundlage, Zaehler, Schnitt */}
                        <Zeile>
                          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                            <div className="min-w-0 flex-1 basis-48 wrap-break-word">
                              <h3 className="font-semibold text-ink">{cat.name}</h3>
                              {cat.legalReference && (
                                <p className="mt-0.5 text-xs text-ink-2">{cat.legalReference}</p>
                              )}
                            </div>
                            <div className="text-right wrap-break-word">
                              <p className="text-xs text-ink-2">
                                <span className="sr-only">bewertet </span>
                                {countRated}/{sortedCriteria.length}
                              </p>
                              {avg !== null && (
                                <p className="font-semibold text-ink">
                                  <Schnitt wert={avg} />
                                </p>
                              )}
                            </div>
                          </div>
                        </Zeile>
                        {sortedCriteria.map((cr) => (
                          <Zeile key={cr.id}>
                            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                              <div className="min-w-0 flex-1 basis-48 wrap-break-word">
                                <p className="text-ink">{cr.name}</p>
                                {cr.description && (
                                  <p className="mt-0.5 text-xs text-ink-2">{cr.description}</p>
                                )}
                              </div>
                              <NoteMarke
                                note={ratings[cr.id]}
                                wort={typeof ratings[cr.id] === "number" ? scaleLabels[String(ratings[cr.id])] : undefined}
                              />
                            </div>
                          </Zeile>
                        ))}
                      </div>
                    );
                  })}
                </Gruppe>
              )}

              {/* Gesamturteil */}
              <Gruppe titel="Gesamturteil">
                <Zeile label="Erfüllt die Anforderungen?">
                  {assessment.meetsRequirementsManual === true
                    ? "Ja, erfüllt"
                    : assessment.meetsRequirementsManual === false
                      ? "Nein, erfüllt nicht"
                      : "Keine Entscheidung"}
                </Zeile>
                {assessment.overallGrade !== null && (
                  <Zeile label="Hilfsvisualisierung — Gesamtschnitt" className="text-xs">
                    <Schnitt wert={assessment.overallGrade} />
                  </Zeile>
                )}
                {assessment.overallReasoning && (
                  <Freitext beschriftung="Begründung">{assessment.overallReasoning}</Freitext>
                )}
                <Rechtsgrundlage keys={["BRL_7_5"]} />
              </Gruppe>

              {/* Gespraeche */}
              <Gruppe titel="Gespräche">
                <Gespraech
                  beschriftung="Nachbesprechung"
                  zeitpunkt={assessment.postReviewAt}
                  notiz={assessment.postReviewNotes}
                />
                <Gespraech
                  beschriftung="Beurteilungsgespräch"
                  zeitpunkt={assessment.beurteilungsgespraechAt}
                  notiz={assessment.beurteilungsgespraechNotes}
                />
                <Rechtsgrundlage keys={["BRL_9_1", "BRL_10_1"]} />
              </Gruppe>

              {/* Bekanntgabe + Gegenaeusserung */}
              <Gruppe titel="Bekanntgabe & Gegenäußerung">
                <Zeile label="Bekanntgabe-Link erstellt">
                  {formatDateTime(assessment.releasedToEmployeeAt)}
                </Zeile>
                <Zeile label="Quittiert am">{formatDateTime(assessment.acknowledgedByEmployeeAt)}</Zeile>
                {assessment.rebuttalText && (
                  <Zeile>
                    <p className={KLEINE_BESCHRIFTUNG}>Gegenäußerung der Lehrkraft</p>
                    {assessment.rebuttalAt && (
                      <p className="mt-0.5 text-xs text-ink-2">
                        eingegangen {formatDateTime(assessment.rebuttalAt)}
                      </p>
                    )}
                    <p className="mt-1 whitespace-pre-line wrap-break-word">{assessment.rebuttalText}</p>
                  </Zeile>
                )}
                <Rechtsgrundlage keys={["LBG_92_1", "LBG_92_1_S6"]} />
              </Gruppe>
            </>
          )}

          {/* REFERENZ */}
          {!isBeurteilung && assessment.referenceData && (
            <ReferenzPruefpunkte
              antworten={assessment.referenceData}
              gemeindeReferenz={assessment.gemeindeReferenz}
            />
          )}

          {/* Audit-Trail */}
          <Gruppe titel="Audit-Trail">
            {auditLog.length === 0 ? (
              <Zeile className="text-ink-2">Keine protokollierten Aktionen.</Zeile>
            ) : (
              // Ausdruecklich `role="list"`: Ohne Listenzeichen sagt Safari/VoiceOver die Liste sonst nicht an.
              <ol role="list" className="divide-y divide-hairline">
                {auditLog.map((log) => (
                  <li
                    key={log.id}
                    className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm"
                  >
                    <div className="min-w-0 flex-1 basis-48 wrap-break-word">
                      <p className="font-medium text-ink">
                        {AUDIT_ACTION_LABELS[log.action] ?? log.action}
                      </p>
                      {log.actorName && (
                        <p className="text-xs text-ink-2">durch {log.actorName}</p>
                      )}
                    </div>
                    <span className="text-xs text-ink-2">{formatDateTime(log.createdAt)}</span>
                  </li>
                ))}
              </ol>
            )}
            <Rechtsgrundlage keys={["BRL_14"]} />
          </Gruppe>

          {/* Status-Daten */}
          <Gruppe titel="Schlüsseldaten">
            <Zeile label="Eingereicht am">{formatDate(assessment.submittedAt)}</Zeile>
            <Zeile label="Bekanntgegeben am">{formatDate(assessment.releasedToEmployeeAt)}</Zeile>
            <Zeile label="Quittiert am">{formatDate(assessment.acknowledgedByEmployeeAt)}</Zeile>
            <Zeile label="In Personalakte">{formatDate(assessment.archivedAt)}</Zeile>
          </Gruppe>
        </div>
      </FormularRahmen>

      {/* Fussvermerk ausserhalb von main: eigener Bereich (contentinfo) */}
      <footer className="bg-surface">
        <div className="mx-auto max-w-3xl px-4 pb-10">
          <p className="border-t border-hairline pt-4 text-center text-xs text-ink-2">
            Verifiziert durch das CREDO HR-Portal — diese Sicht ist nicht
            indiziert und kann nur mit dem vollständigen Verifikations-Token
            aufgerufen werden.
          </p>
        </div>
      </footer>
    </>
  );
}

// =============================================
// Hilfs-Komponenten
// =============================================

/**
 * Ein Schnitt wie bisher als „Ø 3.67“; ein Screenreader hoert „Schnitt“ statt
 * des Zeichens.
 */
function Schnitt({ wert }: { wert: number }) {
  return (
    <>
      <span aria-hidden="true">Ø</span>
      <span className="sr-only">Schnitt</span> {wert.toFixed(2)}
    </>
  );
}

/** Freitext mit kleiner Beschriftung darueber (Begruendung, Gemeinde-Referenz). */
function Freitext({ beschriftung, children }: { beschriftung: string; children: ReactNode }) {
  return (
    <Zeile>
      <p className={KLEINE_BESCHRIFTUNG}>{beschriftung}</p>
      <p className="mt-1 whitespace-pre-line wrap-break-word">{children}</p>
    </Zeile>
  );
}

/** Ein Gespraech: Zeitpunkt in der Zeile, die Notiz darunter. */
function Gespraech({
  beschriftung,
  zeitpunkt,
  notiz,
}: {
  beschriftung: string;
  zeitpunkt: string | null;
  notiz: string | null;
}) {
  return (
    <Zeile>
      <div className="flex items-baseline justify-between gap-4">
        <span className="max-w-[50%] text-ink-2 wrap-break-word">{beschriftung}</span>
        <span className="min-w-0 text-right font-medium text-ink wrap-anywhere">{formatDateTime(zeitpunkt)}</span>
      </div>
      {notiz && <p className="mt-2 whitespace-pre-line wrap-break-word">{notiz}</p>}
    </Zeile>
  );
}

/**
 * Pruefpunkte der Referenz: Antwort neutral als Text (E1), feste Reihenfolge.
 * Ohne beantworteten Pruefpunkt und ohne Gemeinde-Referenz bleibt die Gruppe
 * leer wie bisher (Bestand, Wortlaut unveraendert — kein neuer Satz in U5d.4).
 */
function ReferenzPruefpunkte({
  antworten,
  gemeindeReferenz,
}: {
  antworten: Record<string, string>;
  gemeindeReferenz: string | null;
}) {
  return (
    <Gruppe titel="Prüfpunkte">
      {Object.keys(REFERENZ_LABELS)
        .filter((key) => antworten[key])
        .map((key) => (
          <Zeile key={key} label={REFERENZ_LABELS[key]}>
            {antworten[key]}
          </Zeile>
        ))}
      {gemeindeReferenz && <Freitext beschriftung="Gemeinde-Referenz">{gemeindeReferenz}</Freitext>}
    </Gruppe>
  );
}

/**
 * Rechtsgrundlagen eines Abschnitts: Kurzform und volle Bezeichnung sichtbar
 * (wie die Rechtsgrundlage-Box der Beurteilung) — frueher stand die volle
 * Bezeichnung nur im Tooltip, den es auf dem Handy nicht gibt.
 */
function Rechtsgrundlage({ keys }: { keys: string[] }) {
  const refs = getLegalReferences(...keys);
  if (refs.length === 0) return null;
  return (
    <Zeile>
      <p className={KLEINE_BESCHRIFTUNG}>Rechtsgrundlage</p>
      <ul role="list" className="mt-1 space-y-1">
        {refs.map((r) => (
          <li key={r.key} className="flex items-start gap-2 text-xs text-ink">
            <span className="shrink-0 rounded-md bg-neutral-soft px-1.5 py-0.5 font-semibold">{r.shortLabel}</span>
            <span className="min-w-0 pt-0.5 wrap-break-word">{r.title}</span>
          </li>
        ))}
      </ul>
    </Zeile>
  );
}
