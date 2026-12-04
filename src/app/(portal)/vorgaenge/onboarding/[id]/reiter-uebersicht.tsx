"use client";

/**
 * Reiter „Übersicht“ der Onboarding-Detailseite.
 *
 * Aus `dashboard/[id]/detail-content.tsx` herausgeloest (UX-Umbau, Tag 0 des
 * Feinplans Onboarding, docs/module/ux-ui/onboarding-feinplan.md) — ohne
 * inhaltliche Aenderung.
 */

import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import { ProcessWorkflowStepper } from "@/components/process-workflow-stepper";
import { formatProgress } from "@/lib/fragebogen-steps";
import { istHrStatus, mitarbeiterAbgesendet, mitarbeiterName, vorgesetzteAbgesendet, vorgesetztenLinkAbgelaufen } from "@/lib/onboarding-spuren";
import { formatModalitaetenFortschritt, modalitaetenFortschritt } from "@/lib/validations/supervisor-data";
import { onboardingWorkflowSchritte, spurenChips } from "./uebersicht-schritte";
import { ArbeitsortFeld } from "@/components/ausstattung/arbeitsort-feld";
import { arbeitsortSperrGrund, checklistFortschritt } from "@/lib/ausstattung";
import { Card, FieldRow, StatusMiniCard } from "./bausteine";
import { formatDate, formatDateTime } from "./formate";
import { DownloadIcon } from "./symbole";
import type { DetailData, LinkMeldung, NoteData, TabId } from "./typen";

// =============================================
// Tab 1: Uebersicht
// =============================================

/** Exportiert fuer den Komponententest (Stepper-Schritt „Checkliste abarbeiten"). */
export function TabOverview({
  data,
  appUrl,
  supervisorEmail,
  setSupervisorEmail,
  generatingLink,
  generateSupervisorLink,
  linkResult,
  linkMeldung,
  notes,
  newNote,
  setNewNote,
  savingNote,
  addNote,
  onboardingId,
  setActiveTab,
  oeffnePaketDialog,
  oeffneAbteilungenDialog,
  darfBearbeiten,
  onArbeitsortGeaendert,
}: {
  data: DetailData;
  appUrl: string;
  supervisorEmail: string;
  setSupervisorEmail: (v: string) => void;
  generatingLink: boolean;
  generateSupervisorLink: () => void;
  linkResult: string | null;
  /** Fehler oder Hinweis zum Vorgesetzten-Link (z. B. Mail nicht versendet). */
  linkMeldung: LinkMeldung | null;
  notes: NoteData[];
  newNote: string;
  setNewNote: (v: string) => void;
  savingNote: boolean;
  addNote: () => void;
  onboardingId: string;
  setActiveTab: (tab: TabId) => void;
  oeffnePaketDialog: () => void;
  /** Wechselt in den Tab Checkliste und oeffnet „Abteilungen informieren". */
  oeffneAbteilungenDialog: () => void;
  /**
   * `HR_EDIT_ROLES` — ohne dieses Recht zeigt die Uebersicht keine
   * schreibenden Knoepfe (Stepper und Karte „Vorgesetzten-Link"). Die Routen
   * lehnen mit 403 ab; ein Knopf, der nur diesen Fehler erzeugt, ist keiner.
   */
  darfBearbeiten: boolean;
  /** Nach „Arbeitsort ändern…“: Vorgang neu laden. Ohne (etwa im Test) bleibt die Anzeige stehen. */
  onArbeitsortGeaendert?: () => void | Promise<void>;
}) {
  const fragebogenLink = `${appUrl}/fragebogen/${data.token}`;
  const modalitaetenLink = data.supervisorToken
    ? `${appUrl}/modalitaeten/${data.supervisorToken}`
    : null;

  const supervisorLinkExists = !!data.supervisorToken;

  // Neuer Vorgesetzten-Link: moeglich, solange die Modalitaeten offen sind und
  // HR den Vorgang nicht geprueft/abgeschlossen/abgelaufen gesetzt hat — genau
  // die Bedingungen, unter denen die Route einen Link ersetzt (sonst 409).
  // Angeboten wird er, wenn der alte abgelaufen ist oder HR eine andere
  // Adresse eintraegt (falscher Empfaenger). Frueher gab es bei vorhandenem
  // Link nur „Kopieren": Ein abgelaufener, nie benutzter Link sperrte den
  // Vorgang dauerhaft, weil `bereitZurPruefung` auf die Modalitaeten wartet.
  const linkAbgelaufen = vorgesetztenLinkAbgelaufen(data);
  const neuerLinkMoeglich =
    supervisorLinkExists && !vorgesetzteAbgesendet(data) && !istHrStatus(data.status);
  const andereAdresse =
    supervisorEmail.trim().toLowerCase() !== (data.supervisorEmail ?? "").trim().toLowerCase();
  const neuenLinkErzeugenAktiv =
    neuerLinkMoeglich && !!supervisorEmail.trim() && (linkAbgelaufen || andereAdresse);

  // Die Schritte selbst stehen rein und getestet in `./uebersicht-schritte`.
  // Sie lesen ausschliesslich die Spuren-Funktionen (`mitarbeiterAbgesendet`,
  // `vorgesetzteAbgesendet`, `bereitZurPruefung`) — die Modalitaeten-Spur
  // haengt dort an KEINER Stelle am Fragebogen.
  const workflowSteps = onboardingWorkflowSchritte(data, {
    darfBearbeiten,
    fragebogenLink,
    modalitaetenLink,
    supervisorAdresseEingetragen: !!supervisorEmail.trim(),
    linkWirdErzeugt: generatingLink,
    vorgesetztenLinkErzeugen: generateSupervisorLink,
    abteilungenInformieren: oeffneAbteilungenDialog,
    csvExport: () => {
      window.location.href = `/api/onboarding/${onboardingId}/export?format=csv`;
    },
    // Oeffnet denselben Dialog wie die Karte — und wechselt dorthin, damit
    // sichtbar bleibt, wo der Versand zuhause ist.
    dokumenteVersenden: () => {
      setActiveTab("documents");
      oeffnePaketDialog();
    },
  });

  // Speist die Karte „Status-Übersicht" — dieselbe Quelle wie die Chips im
  // Kopf der Seite (E10).
  const chips = spurenChips(data);
  // Ohne entfallene Aufgaben (F2) — dieselbe Rechnung wie Reiter und Checkliste.
  const checklisteStand = checklistFortschritt(data.checklistItems);

  return (
    <div className="space-y-6">
      {/* ===== WORKFLOW STEPPER ===== */}
      <ProcessWorkflowStepper steps={workflowSteps} />

      {/* 2-Column Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left Column */}
        <div className="space-y-6">
          {/* Person Card */}
          <Card title="Person">
            <FieldRow label="E-Mail" value={data.email} />
            <FieldRow label="Name" value={mitarbeiterName(data) ?? "\u2014"} />
            <FieldRow
              label="Einrichtung"
              value={`${data.organization.name} (${data.organization.mandantNumber})`}
            />
            {/* Arbeitsort (E-A10): aenderbar nur mit Bearbeitungsrecht, solange
                der Modalitaeten-Link nicht erzeugt ist und kein HR-Status
                vorliegt — dieselbe Regel wie PATCH …/arbeitsort. */}
            <ArbeitsortFeld
              onboardingId={onboardingId}
              einrichtung={data.organization}
              arbeitsort={data.arbeitsort}
              aenderbar={
                darfBearbeiten &&
                !arbeitsortSperrGrund({
                  linkErzeugt: !!data.supervisorToken,
                  hrStatus: istHrStatus(data.status),
                })
              }
              onGeaendert={onArbeitsortGeaendert ?? (() => {})}
            />
            <FieldRow label="Eingeladen am" value={formatDate(data.invitedAt)} />
            {data.submittedAt && <FieldRow label="Eingereicht am" value={formatDate(data.submittedAt)} />}
          </Card>

          {/* Personalfragebogen Card */}
          <Card title="Personalfragebogen">
            <FieldRow
              label="Status"
              value={
                // Die Spur, nicht `isComplete`: Im Altfall „Zeitstempel ohne
                // isComplete" stand hier „in Bearbeitung", waehrend Server und
                // Statuszeile „eingereicht" sagten.
                mitarbeiterAbgesendet(data)
                  ? data.submittedAt
                    ? `Eingereicht am ${formatDate(data.submittedAt)}`
                    : "Eingereicht"
                  : formatProgress(data.fragebogenFortschritt)
              }
            />
            <div className="mt-3">
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Fragebogen-Link</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={fragebogenLink}
                  className="min-w-0 flex-1 rounded-md border border-input bg-muted px-3 py-1.5 font-mono text-xs text-foreground outline-none"
                />
                <CopyButton text={fragebogenLink} />
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Supervisor Link Card */}
          <Card title="Vorgesetzten-Link">
            {/* Ueber beiden Zweigen: Nach dem Erzeugen laedt die Seite neu und
                wechselt in den „Link vorhanden"-Zweig — ein Hinweis wie „E-Mail
                nicht versendet" muss dort noch zu sehen sein. */}
            {linkMeldung && (
              <p
                role={linkMeldung.art === "fehler" ? "alert" : "status"}
                className={`mb-3 rounded-md border px-3 py-2 text-xs ${
                  linkMeldung.art === "fehler"
                    ? "border-destructive/30 bg-destructive/5 text-destructive"
                    : "border-border bg-muted text-muted-foreground"
                }`}
              >
                {linkMeldung.text}
              </p>
            )}
            {data.supervisorToken ? (
              <div className="space-y-3">
                <FieldRow
                  label="Status"
                  value={
                    // `currentStep` ist ein 0-basierter INDEX — roh angezeigt
                    // stand hier „Schritt 0 von 5", waehrend die Fuehrungskraft
                    // „Schritt 1 / 5" sah. `modalitaetenFortschritt` rechnet um
                    // und kennt den Fall „noch nicht begonnen" wieder.
                    vorgesetzteAbgesendet(data)
                      ? data.supervisorSubmittedAt
                        ? `Eingereicht am ${formatDate(data.supervisorSubmittedAt)}`
                        : "Eingereicht"
                      : formatModalitaetenFortschritt(
                          modalitaetenFortschritt(data.supervisorData),
                        )
                  }
                />
                {data.supervisorEmail && <FieldRow label="E-Mail Vorgesetzter" value={data.supervisorEmail} />}
                {neuerLinkMoeglich && data.supervisorTokenExpiresAt && (
                  <FieldRow
                    label={linkAbgelaufen ? "Link abgelaufen am" : "Link gültig bis"}
                    value={formatDate(data.supervisorTokenExpiresAt)}
                  />
                )}
                <div className="mt-2">
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">Modalitaeten-Link</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={modalitaetenLink || ""}
                      className="min-w-0 flex-1 rounded-md border border-input bg-muted px-3 py-1.5 font-mono text-xs text-foreground outline-none"
                    />
                    {modalitaetenLink && <CopyButton text={modalitaetenLink} />}
                  </div>
                </div>
                {/* Neuer Link: bei abgelaufenem Link oder anderer Adresse. Die
                    Route ersetzt den Token; was die Fuehrungskraft schon
                    eingetragen hat, bleibt stehen. Nur mit Bearbeitungsrecht
                    (die Route verlangt HR_EDIT_ROLES). */}
                {neuerLinkMoeglich && darfBearbeiten && (
                  <div className="space-y-2 border-t border-border pt-3">
                    <p className={`text-xs ${linkAbgelaufen ? "text-destructive" : "text-muted-foreground"}`}>
                      {linkAbgelaufen
                        ? "Der Link ist abgelaufen – die Führungskraft kann damit nichts mehr absenden. Erzeugen Sie einen neuen Link; bereits eingetragene Angaben bleiben erhalten."
                        : "Falscher Empfänger? Mit einer anderen Adresse wird ein neuer Link erzeugt, der bisherige wird damit ungültig."}
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        aria-label="E-Mail der Führungskraft"
                        value={supervisorEmail}
                        onChange={(e) => setSupervisorEmail(e.target.value)}
                        placeholder="vorgesetzter@einrichtung.de"
                        className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-credo-blau focus:ring-1 focus:ring-credo-blau"
                        onKeyDown={(e) => e.key === "Enter" && neuenLinkErzeugenAktiv && generateSupervisorLink()}
                      />
                      <button
                        onClick={generateSupervisorLink}
                        disabled={generatingLink || !neuenLinkErzeugenAktiv}
                        className="shrink-0 rounded-md bg-credo-gruen px-4 py-2 text-sm font-medium text-white transition-all hover:bg-[#5a9420] active:scale-95 disabled:opacity-50"
                      >
                        {generatingLink ? "..." : "Neuen Link erzeugen"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : !darfBearbeiten ? (
              // Ohne Bearbeitungsrecht nur der Stand — kein Formular, das beim
              // Absenden an der Rollenpruefung der Route scheitert.
              <p className="text-xs text-muted-foreground">
                Noch kein Vorgesetzten-Link generiert.
              </p>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  Noch kein Vorgesetzten-Link generiert. Geben Sie die E-Mail des Vorgesetzten ein.
                </p>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={supervisorEmail}
                    onChange={(e) => setSupervisorEmail(e.target.value)}
                    placeholder="vorgesetzter@einrichtung.de"
                    className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-credo-blau focus:ring-1 focus:ring-credo-blau"
                    onKeyDown={(e) => e.key === "Enter" && generateSupervisorLink()}
                  />
                  <button
                    onClick={generateSupervisorLink}
                    disabled={generatingLink || !supervisorEmail.trim()}
                    className="shrink-0 rounded-md bg-credo-gruen px-4 py-2 text-sm font-medium text-white transition-all hover:bg-[#5a9420] active:scale-95 disabled:opacity-50"
                  >
                    {generatingLink ? "..." : "Generieren"}
                  </button>
                </div>
                {linkResult && (
                  <div className="rounded-md border border-credo-gruen/30 bg-credo-gruen/5 p-3">
                    <p className="mb-2 text-xs font-medium text-credo-gruen">Link erstellt!</p>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={linkResult}
                        className="min-w-0 flex-1 rounded-md border border-input bg-muted px-3 py-1.5 font-mono text-xs outline-none"
                      />
                      <CopyButton text={linkResult} />
                    </div>
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Quick Status Card */}
          <Card title="Status-Übersicht">
            <div className="grid grid-cols-2 gap-3">
              {/* DIESELBE Quelle wie die Chips im Kopf (`spurenChips`): Zwei
                  Rechnungen ueber denselben Stand liefen frueher auseinander —
                  die Karte kannte „Ausstehend", der Stepper „Schritt 1 von 5". */}
              <StatusMiniCard
                label="Fragebogen"
                value={chips[0].kurz}
                done={chips[0].ton === "fertig"}
              />
              <StatusMiniCard
                label="Vorgesetzter"
                value={chips[1].kurz}
                done={chips[1].ton === "fertig"}
              />
              {/* Mit laufender Nachforderung darunter ihr Kurzstand, fertig aus
                  der Uebersicht („1 von 3 angenommen · 1 zu prüfen · Frist …").
                  Dann ist die Karte auch nicht gruen: Es fehlt noch etwas. */}
              <StatusMiniCard
                label="Dokumente"
                value={`${data.documents.length} Datei${data.documents.length !== 1 ? "en" : ""}`}
                done={data.documents.length > 0 && !data.unterlagen?.laufend}
                zusatz={data.unterlagen?.kurzstand ? `Nachforderung: ${data.unterlagen.kurzstand}` : null}
              />
              <StatusMiniCard
                label="Checkliste"
                value={
                  data.checklistItems.length > 0
                    ? `${checklisteStand.erledigt}/${checklisteStand.gesamt}`
                    : "Keine"
                }
                done={checklisteStand.alleErledigt}
              />
            </div>
          </Card>
        </div>
      </div>

      {/* Notes Section */}
      <Card title="Notizen">
        {/* Add Note */}
        <div className="mb-4">
          <div className="flex gap-2">
            <textarea
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Neue Notiz hinzufügen..."
              rows={2}
              className="min-w-0 flex-1 resize-none rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-credo-blau focus:ring-1 focus:ring-credo-blau"
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) addNote();
              }}
            />
            <button
              onClick={addNote}
              disabled={savingNote || !newNote.trim()}
              className="shrink-0 self-end rounded-md bg-credo-gruen px-4 py-2 text-sm font-medium text-white transition-all hover:bg-[#5a9420] active:scale-95 disabled:opacity-50"
            >
              {savingNote ? "..." : "Speichern"}
            </button>
          </div>
          <p className="mt-1 text-[10px] text-muted-foreground">Strg+Enter zum Speichern</p>
        </div>

        {/* Note List */}
        {notes.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">Noch keine Notizen vorhanden.</p>
        ) : (
          <div className="space-y-3">
            {notes.map((note) => (
              <div key={note.id} className="rounded-lg border border-border bg-muted/30 p-3">
                <p className="whitespace-pre-wrap text-sm text-foreground">{note.content}</p>
                <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="font-medium">
                    {note.createdBy.firstName} {note.createdBy.lastName}
                  </span>
                  <span>&middot;</span>
                  <span>{formatDateTime(note.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Export Buttons */}
      <div className="flex gap-3">
        <a
          href={`/api/onboarding/${onboardingId}/export?format=csv`}
          download
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-medium text-foreground transition-all hover:bg-muted hover:shadow-sm active:scale-[0.98]"
        >
          <DownloadIcon className="h-4 w-4 text-muted-foreground" />
          CSV Export
        </a>
        <a
          href={`/api/onboarding/${onboardingId}/export?format=json`}
          download
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-medium text-foreground transition-all hover:bg-muted hover:shadow-sm active:scale-[0.98]"
        >
          <DownloadIcon className="h-4 w-4 text-muted-foreground" />
          JSON Export
        </a>
      </div>
    </div>
  );
}
