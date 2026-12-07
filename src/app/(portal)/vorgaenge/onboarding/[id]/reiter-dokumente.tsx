"use client";

/**
 * Reiter „Dokumente“ der Onboarding-Detailseite.
 *
 * Aus `dashboard/[id]/detail-content.tsx` herausgeloest (UX-Umbau, Tag 0 des
 * Feinplans Onboarding, docs/module/ux-ui/onboarding-feinplan.md) — ohne
 * inhaltliche Aenderung.
 */

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { DokumentenpaketSection } from "@/components/dokumentenpaket-section";
import { IndividuelleMailKarte } from "@/components/individuelle-mail/individuelle-mail-karte";
import { documentStatusLabel } from "@/lib/constants";
import type { UnterlagenMeldung } from "@/components/unterlagen/aktionen";
import { NachforderungDialog } from "@/components/unterlagen/nachforderung-dialog";
import { NachforderungKarte, UnterlagenMeldungen } from "@/components/unterlagen/nachforderung-karte";
import type { NachforderungDialogAnfrage } from "@/lib/unterlagen";
import { TemplateGenerationSection } from "@/components/template-generation-section";
import { documentTypeLabel } from "@/lib/required-documents";
import { statusLabel } from "@/lib/minijob-status";
import { formatBytes } from "@/lib/format";
import { mitarbeiterName } from "@/lib/onboarding-spuren";
import { onboardingKurzschritte } from "./uebersicht-schritte";
import { ProtokollUpload } from "@/components/ausgaben/protokoll-upload";
import { PROTOKOLL_UPLOAD_TYP } from "@/lib/ausgaben";
import { formatDate } from "./formate";
import { AblaufAbzeichen } from "./nachweise";
import { CheckIcon, DocumentIcon, DownloadIcon, UploadCloudIcon } from "./symbole";
import type { DetailData, FristAenderung } from "./typen";

function OnboardingExportSection({ onboardingId }: { onboardingId: string }) {
  const [downloading, setDownloading] = useState<string | null>(null);
  // Fehler erscheinen als Zeile in der Karte statt als Systemmeldung (alert).
  const [exportError, setExportError] = useState<string | null>(null);

  const handleDownload = async (type: string) => {
    setDownloading(type);
    setExportError(null);
    try {
      const res = await fetch(`/api/onboarding/${onboardingId}/pdf-export?type=${type}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Export fehlgeschlagen" }));
        setExportError(err.error || "Export fehlgeschlagen.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = res.headers.get("Content-Disposition")?.split("filename=")[1]?.replace(/"/g, "") || `${type}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setExportError("Verbindungsfehler beim Export.");
    } finally {
      setDownloading(null);
    }
  };

  // Verdichtet: aus fuenf gleich aussehenden Karten (ca. 400 px) wird eine
  // Schaltflaechenzeile (ca. 110 px). "Dokumente" heisst jetzt
  // "Dokumentenuebersicht", damit im Tab "Dokumente" kein Knopf "Dokumente" steht.
  const exports = [
    { key: "gesamtakte", title: "Gesamtakte" },
    { key: "fragebogen", title: "Fragebogen" },
    { key: "modalitaeten", title: "Modalitäten" },
    { key: "dokumente", title: "Dokumentenübersicht" },
    { key: "checkliste", title: "Checkliste" },
  ];

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <h3 className="text-sm font-bold text-foreground mb-1 flex items-center gap-2">
        <svg className="h-5 w-5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        PDF-Export für DMS
      </h3>
      <p className="text-xs text-muted-foreground mb-3">
        Jedes Dokument erhält einen QR-Code auf der Deckseite zur automatischen DMS-Zuordnung.
      </p>
      {exportError && (
        <div className="mb-3 rounded-lg border border-credo-rot/30 bg-credo-rot/10 px-3 py-2 text-xs text-credo-rot">
          {exportError}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {exports.map((e) => (
          <button
            key={e.key}
            onClick={() => handleDownload(e.key)}
            disabled={downloading === e.key}
            className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent disabled:opacity-50"
          >
            {downloading === e.key ? "…" : e.title}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---- Schritt-Anzeige im Dokumente-Hub ("Sie sind hier") ----
//
// Die Stationen kommen aus `onboardingKurzschritte` (rein, getestet). Neu ist,
// dass ZWEI Stationen gleichzeitig hervorgehoben sein koennen: Solange weder
// Fragebogen noch Modalitaeten da sind, ist HR an zwei Stellen zugleich.
function StepHinweis({ data }: { data: DetailData }) {
  const { schritte, aktuell } = onboardingKurzschritte(data);
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-3">
      <span className="mr-1 text-xs text-muted-foreground">Sie sind hier:</span>
      {schritte.map((s, i) => (
        <span key={s.label} className="flex items-center gap-1.5">
          {i > 0 && <span className="text-border">&rsaquo;</span>}
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
              aktuell.has(i)
                ? "bg-credo-blau/10 text-credo-blau"
                : s.done
                  ? "text-credo-gruen"
                  : "text-muted-foreground"
            }`}
          >
            {s.done && !aktuell.has(i) && <CheckIcon className="h-3 w-3" />}
            {s.label}
          </span>
        </span>
      ))}
    </div>
  );
}

function OnboardingErstellenSection({
  onboardingId,
  organizationId,
  canEdit,
  rvEntscheidung,
  betriebsnummerFehlt,
  istMinijob,
  aktualisierung,
}: {
  onboardingId: string;
  organizationId: string;
  canEdit: boolean;
  rvEntscheidung?: string | null;
  betriebsnummerFehlt: boolean;
  /** Nur dort ist das RV-Merkblatt einschlaegig. */
  istMinijob: boolean;
  /** Steigt nach jedem Paketversand — laedt die Liste "bereits erstellt" nach. */
  aktualisierung: number;
}) {
  // Nutzt die generische Hub-Komponente; Onboarding-Spezifika (Modul, amtliche
  // Formulare der Minijob-Checkliste) bleiben hier gekapselt.
  const statisch = [
    {
      name: "Masernschutz – Nachweis-Bescheinigung",
      tag: "Amtliches NRW-Formular (zum Ausfüllen beim Arzt)",
      href: "/system-dokumente/masernschutz-nrw.pdf",
      label: "PDF öffnen",
    },
  ];

  // Das Merkblatt gehoert zum Minijob-Verfahren. In einem TV-L- oder
  // Beamten-Vorgang steht es nur im Weg.
  if (istMinijob || rvEntscheidung) {
    statisch.push({
      name: "Merkblatt zur Befreiung von der Rentenversicherungspflicht",
      tag: "Amtliche Anlage der Minijob-Zentrale, Stand 30.06.2026",
      href: "/system-dokumente/merkblatt-rv-befreiung.pdf",
      label: "PDF öffnen",
    });
  }

  // Der Antrag entsteht nur, wenn der Beschaeftigte sich dafuer entschieden hat
  // — und nur, wenn die Betriebsnummer des Mandanten hinterlegt ist. Fehlt sie,
  // erscheint statt eines Knopfes der Grund: Ein deaktivierter Knopf ohne
  // Begruendung ist hier schlimmer als gar keiner.
  const antragsArt =
    rvEntscheidung === "BEFREIUNG_BEANTRAGT"
      ? "BEFREIUNG"
      : rvEntscheidung === "AUFHEBUNG_BEANTRAGT"
        ? "AUFHEBUNG"
        : null;

  if (antragsArt && !betriebsnummerFehlt) {
    statisch.push({
      name:
        antragsArt === "BEFREIUNG"
          ? "Antrag auf Befreiung von der Rentenversicherungspflicht"
          : "Antrag auf Aufhebung der Befreiung von der Rentenversicherungspflicht",
      tag: "Vorausgefüllt · gehört nach § 8 Abs. 2 Nr. 4a BVV in die Entgeltunterlagen",
      href: `/api/onboarding/${onboardingId}/rv-antrag?art=${antragsArt}`,
      label: "PDF erzeugen",
    });
  }

  return (
    <>
      {antragsArt && betriebsnummerFehlt && (
        <div className="rounded-2xl border-2 border-[#FBC900]/50 bg-[#FBC900]/10 p-4">
          <p className="text-sm font-semibold text-foreground">
            Der Antrag zur Rentenversicherung kann nicht erzeugt werden
          </p>
          <p className="mt-1 text-xs text-foreground/80">
            Für diesen Mandanten ist keine BA-Betriebsnummer hinterlegt. Der
            amtliche Antrag verlangt sie im Arbeitgeberteil. Sie tragen sie unter{" "}
            <Link href="/mandanten" className="font-medium underline">
              Mandanten
            </Link>{" "}
            nach.
          </p>
        </div>
      )}
      <TemplateGenerationSection
        modul="ONBOARDING"
        refId={onboardingId}
        organizationId={organizationId}
        canEdit={canEdit}
        staticDocuments={statisch}
        emptyHint="Keine Onboarding-Vorlagen hinterlegt. Vorlagen legen Sie unter „Brief-Vorlagen“ an."
        aktualisierung={aktualisierung}
      />
    </>
  );
}
/** Id des Rahmens um Meldung und Karte „Unterlagen nachfordern" — Fokusziel nach dem Dialog. */
const NACHFORDERUNG_FOKUSZIEL = "unterlagen-nachforderung";

/**
 * Reiter „Dokumente". Exportiert fuer den Komponententest (Position der Karte
 * „Unterlagen nachfordern", Dokumentenliste mit Bezeichnung und Herkunft).
 */
export function TabDocuments({
  data,
  onboardingId,
  canEdit,
  onFristGeaendert,
  paketDialogOffen,
  setPaketDialogOffen,
  onAktualisiert = () => {},
  nachforderungDialog = null,
  onNachfordern = () => {},
  onNachforderungSchliessen = () => {},
  onNachforderungErfolg = () => {},
  unterlagenMeldung = null,
  onUnterlagenMeldungSchliessen = () => {},
  karteSprung = 0,
  onKarteSprungErledigt,
}: {
  data: DetailData;
  onboardingId: string;
  /** `HR_EDIT_ROLES` — zugleich `darfAktionen` der Karte „Unterlagen nachfordern". */
  canEdit: boolean;
  /** Meldet eine geaenderte Dokumentenfrist nach oben — siehe `setzeDokumentFrist`. */
  onFristGeaendert: (docId: string, aenderung: FristAenderung) => void;
  paketDialogOffen: boolean;
  setPaketDialogOffen: (offen: boolean) => void;
  /** Vorgang leise neu laden (`loadData(true)`) — nach jeder Aktion der Karte. */
  onAktualisiert?: () => void | Promise<unknown>;
  /** Offener Dialog „Unterlagen nachfordern…"/„Unterlagen ergänzen…", sonst null. */
  nachforderungDialog?: NachforderungDialogAnfrage | null;
  /** Oeffnet den Dialog (Knoepfe der Karte). */
  onNachfordern?: (anfrage: NachforderungDialogAnfrage) => void;
  onNachforderungSchliessen?: () => void;
  /**
   * Der Dialog meldet gespeichert: `erfolg` (gruen, Mail zugestellt), `fehler`
   * (rot, Mail nicht zugestellt) oder `warnung` (gelb, Mail uebersprungen bzw. N2).
   */
  onNachforderungErfolg?: (meldung: { art: "erfolg" | "warnung" | "fehler"; text: string }) => void | Promise<void>;
  unterlagenMeldung?: UnterlagenMeldung | null;
  onUnterlagenMeldungSchliessen?: () => void;
  /** Zaehlt bei „Zur Nachforderung" hoch — dann rollt der Reiter zur Karte. */
  karteSprung?: number;
  /**
   * Der Sprung ist erledigt: Die Seite setzt den Zaehler zurueck — sonst
   * rollte der Reiter bei jedem spaeteren Wechsel hierher erneut zur Karte.
   */
  onKarteSprungErledigt?: () => void;
}) {
  // Ein Paketversand legt fuer jede mitgeschickte Vorlage ein Dokument an. Die
  // Erstellen- und die Versenden-Karte sind Geschwister und wissen nichts
  // voneinander — dieser Zaehler ist das Signal von der einen zur anderen.
  const [versandZaehler, setVersandZaehler] = useState(0);

  const unterlagen = data.unterlagen ?? null;

  // „Zur Nachforderung" (Kasten, Warnbalken): zur Karte rollen und den Fokus
  // dorthin setzen, damit auch die Tastatur dort weitermacht. Beim Wechsel aus
  // einem anderen Reiter laeuft der Effekt gleich beim Einhaengen.
  const karteRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!karteSprung) return;
    karteRef.current?.scrollIntoView?.({ block: "start", behavior: "smooth" });
    karteRef.current?.focus({ preventScroll: true });
    onKarteSprungErledigt?.();
  }, [karteSprung, onKarteSprungErledigt]);

  // Die Statustabelle steht in `@/lib/constants` (DOCUMENT_STATUS_LABELS) und
  // NICHT mehr hier: Als lokale Kopie fehlte ihr der Wert EXPIRED, den der
  // naechtliche Cron setzt — und der Rueckfall `|| UPLOADED` machte daraus das
  // graue Abzeichen „Hochgeladen" neben dem roten „Abgelaufen" der Ampel.

  // Schluessel MUESSEN dem Enum DocumentType entsprechen (prisma/schema.prisma).
  // Frueher standen hier PERSONALAUSWEIS, LOHNSTEUERBESCHEINIGUNG und
  // SOZIALVERSICHERUNGSAUSWEIS — die es im Datenmodell gar nicht gibt; real
  // vorkommende Arten fielen dadurch alle auf Grau zurueck.
  const DOC_TYPE_COLORS: Record<string, string> = {
    ARBEITSVERTRAG: "bg-[#009AC6]/10 text-[#009AC6]",
    FUEHRUNGSZEUGNIS: "bg-red-100 text-red-700",
    KK_BESCHEINIGUNG: "bg-credo-gruen/10 text-credo-gruen",
    GEBURTSURKUNDE_EIGEN: "bg-amber-100 text-amber-700",
    GEBURTSURKUNDE_KIND: "bg-amber-100 text-amber-700",
    SV_AUSWEIS: "bg-purple-100 text-purple-700",
    ZEUGNIS: "bg-sky-100 text-sky-700",
    ABSCHLUSSZEUGNIS: "bg-sky-100 text-sky-700",
    MASERNSCHUTZ: "bg-orange-100 text-orange-700",
    INFEKTIONSSCHUTZ: "bg-orange-100 text-orange-700",
    RV_BEFREIUNG: "bg-teal-100 text-teal-700",
    SB_AUSWEIS: "bg-indigo-100 text-indigo-700",
    VL_VERTRAG: "bg-lime-100 text-lime-700",
    BAV_VERTRAG: "bg-lime-100 text-lime-700",
    // Befristete Nachweise und PKV — fielen bis Paket 4 auf Grau zurueck.
    AUFENTHALTSTITEL: "bg-rose-100 text-rose-700",
    ARBEITSERLAUBNIS: "bg-rose-100 text-rose-700",
    PKV_NACHWEIS: "bg-credo-gruen/10 text-credo-gruen",
    SONSTIGES: "bg-gray-100 text-gray-600",
  };

  const downloadAll = () => {
    data.documents.forEach((doc, index) => {
      setTimeout(() => {
        const link = document.createElement("a");
        link.href = `/api/onboarding/${onboardingId}/documents/${doc.id}`;
        link.download = doc.fileName;
        link.click();
      }, index * 300);
    });
  };

  return (
    <div className="space-y-6">
      {/* Prozessschritt-Anzeige */}
      <StepHinweis data={data} />

      {/* Dokumente erstellen */}
      <OnboardingErstellenSection
        onboardingId={onboardingId}
        organizationId={data.organization.id}
        canEdit={canEdit}
        rvEntscheidung={data.personalData?.rvEntscheidung ?? null}
        betriebsnummerFehlt={!data.organization.betriebsnummer}
        istMinijob={data.questionnaireType === "MINIJOB"}
        aktualisierung={versandZaehler}
      />

      {/* Dokumentenpaket versenden */}
      <DokumentenpaketSection
        modul="ONBOARDING"
        refId={onboardingId}
        canEdit={canEdit}
        offen={paketDialogOffen}
        onOffenChange={setPaketDialogOffen}
        onVersendet={() => setVersandZaehler((n) => n + 1)}
      />

      {/* Individuelle E-Mail (Paket 3) — direkt unter dem Paket, eigener Nachweis. */}
      <IndividuelleMailKarte modul="ONBOARDING" refId={onboardingId} canEdit={canEdit} />

      {/* Unterlagen nachfordern (Paket 4) — nach „Dokumente versenden" und vor
          den hochgeladenen Dokumenten: Was die Karte annimmt, erscheint direkt
          darunter in der Liste. Die Meldung des Dialogs steht darueber.
          Der Rahmen ist zugleich das Fokusziel nach dem Dialog und nach „Zur
          Nachforderung": Nach dem Anfordern ist der ausloesende Knopf weg
          (Kasten: jetzt „Zur Nachforderung", Karte: die laufende), ohne Ziel
          laege der Fokus auf `body`. Eine Gruppe mit Namen, keine zweite
          Landmarke — die Karte selbst ist schon ein benannter Abschnitt. */}
      {unterlagen && (
        <div
          ref={karteRef}
          id={NACHFORDERUNG_FOKUSZIEL}
          tabIndex={-1}
          role="group"
          aria-label="Unterlagen nachfordern"
          className="scroll-mt-4 space-y-3 outline-none"
          data-block="nachforderung"
        >
          {unterlagenMeldung && (
            <UnterlagenMeldungen meldung={unterlagenMeldung} onSchliessen={onUnterlagenMeldungSchliessen} />
          )}
          {/* Jede Aktion der Karte bringt ihre eigene Meldung mit — die des
              Dialogs darueber waere dann veraltet und stuende womoeglich gruen
              ueber einer neuen roten. */}
          <NachforderungKarte
            uebersicht={unterlagen}
            darfAktionen={canEdit}
            onAktualisiert={() => {
              onUnterlagenMeldungSchliessen();
              return onAktualisiert();
            }}
            onNachfordern={onNachfordern}
          />
        </div>
      )}
      {canEdit && unterlagen?.darfAktionen && nachforderungDialog && (
        <NachforderungDialog
          uebersicht={unterlagen}
          modus={nachforderungDialog.modus}
          vorauswahl={nachforderungDialog.vorauswahl}
          onSchliessen={onNachforderungSchliessen}
          onErfolg={onNachforderungErfolg}
          // Letzte Kontrolle vor einer Mail an eine private Adresse: Name ·
          // Vorgangsnummer unter dem Titel (Mockup P:1299).
          kopf={{ name: mitarbeiterName(data), vorgangsnummer: data.displayId }}
          fokusZiel={NACHFORDERUNG_FOKUSZIEL}
        />
      )}

      {/* Unterschriebenes Uebergabeprotokoll (Ausstattung & Zugaenge A4, S34)
          — direkt ueber der Liste, in der es nach dem Hochladen erscheint.
          Nur mit Bearbeitungsrecht (wie die Routen) und nur, wenn der Vorgang
          Ausgaben hat, die zurueckkommen, oder schon ein Protokoll traegt.
          Die Karte listet die hochgeladenen Protokolle mit „Entfernen …“
          (Review A4d: eine Fehlablage muss sich berichtigen lassen). */}
      {canEdit && (
        <ProtokollUpload
          onboardingId={onboardingId}
          protokoll={data.ausstattung?.protokoll}
          dokumente={data.documents.filter((d) => d.type === PROTOKOLL_UPLOAD_TYP)}
          onAktualisiert={onAktualisiert}
        />
      )}

      {/* Hochgeladene Dokumente — vor den Export gezogen: der am haeufigsten
          konsultierte Bereich, waehrend der Export der seltenste Vorgang ist. */}
      {data.documents.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-card py-12">
          <UploadCloudIcon className="mb-4 h-14 w-14 text-border" />
          <p className="mb-1 text-base font-medium text-foreground">Keine Dokumente hochgeladen</p>
          <p className="text-sm text-muted-foreground">
            Es wurden noch keine Dokumente zu diesem Vorgang hochgeladen.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {data.documents.length} Dokument{data.documents.length !== 1 ? "e" : ""} hochgeladen
            </p>
            <button
              onClick={downloadAll}
              className="inline-flex items-center gap-2 rounded-lg bg-credo-gruen px-4 py-2 text-sm font-medium text-white transition-all hover:bg-[#5a9420] active:scale-95"
            >
              <DownloadIcon className="h-4 w-4" />
              Alle herunterladen
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.documents.map((doc) => {
              const statusLabel = documentStatusLabel(doc.status);
              const typeColor = DOC_TYPE_COLORS[doc.type] || DOC_TYPE_COLORS.SONSTIGES;
              // Paket 4: Name einer frei benannten Unterlage (sonst stuende da
              // nur „Sonstiges") und die Herkunft aus einer Nachforderung samt
              // PDF-Hinweisen — beides fertig vom Server.
              const bezeichnung = doc.bezeichnung?.trim() || null;
              const herkunft = unterlagen?.dokumentHerkunft[doc.id] ?? null;

              return (
                <div
                  key={doc.id}
                  className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all hover:border-[#009AC6]/30 hover:shadow-md"
                  data-dokument={doc.id}
                >
                  <div className="mb-3 flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                      <DocumentIcon className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      {bezeichnung && (
                        <p className="truncate text-sm font-semibold text-foreground" title={bezeichnung} data-feld="bezeichnung">
                          {bezeichnung}
                        </p>
                      )}
                      <p
                        className={`truncate ${bezeichnung ? "text-xs text-muted-foreground" : "text-sm font-semibold text-foreground"}`}
                        title={doc.fileName}
                      >
                        {doc.fileName}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{formatBytes(doc.fileSize)}</p>
                    </div>
                  </div>

                  <div className="mb-3 flex flex-wrap gap-2">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${typeColor}`}>
                      {documentTypeLabel(doc.type)}
                    </span>
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusLabel.color}`}>
                      {statusLabel.label}
                    </span>
                  </div>

                  {herkunft && (
                    <p className="mb-3 text-[11px] text-muted-foreground" data-feld="herkunft">
                      {herkunft.text}
                      {herkunft.hinweise.length > 0 && (
                        <span className="ml-1 font-medium text-amber-800" data-hinweis="pdf">
                          ({herkunft.hinweise.join(", ")})
                        </span>
                      )}
                    </p>
                  )}

                  {/* Ablauf-Ampel — nur bei fristpflichtigen Nachweisen
                      (Aufenthaltstitel, Arbeitserlaubnis). Sie ist zugleich die
                      EINZIGE Stelle im Portal, an der `gueltigBis` geschrieben
                      werden kann, nachdem der Magic Link erloschen ist. */}
                  <AblaufAbzeichen
                    doc={doc}
                    onboardingId={onboardingId}
                    canEdit={canEdit}
                    onFristGeaendert={onFristGeaendert}
                  />

                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-muted-foreground">{formatDate(doc.uploadedAt)}</span>
                    <a
                      href={`/api/onboarding/${onboardingId}/documents/${doc.id}`}
                      download={doc.fileName}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-all hover:bg-credo-gruen/10 hover:text-credo-gruen"
                      title="Herunterladen"
                    >
                      <DownloadIcon className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PDF-Export (DMS) — ans Ende gerueckt und zu einer Schaltflaechenzeile
          verdichtet; der Gesamtakte-Export ist eine Routine am Vorgangsende. */}
      <OnboardingExportSection onboardingId={onboardingId} />
    </div>
  );
}
