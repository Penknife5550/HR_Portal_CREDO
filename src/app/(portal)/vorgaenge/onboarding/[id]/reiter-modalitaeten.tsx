"use client";

/**
 * Reiter „Vorgesetzter“ (Einstellungsmodalitaeten) der Onboarding-Detailseite.
 *
 * Aus `dashboard/[id]/detail-content.tsx` herausgeloest (UX-Umbau, Tag 0 des
 * Feinplans Onboarding, docs/module/ux-ui/onboarding-feinplan.md) — ohne
 * inhaltliche Aenderung.
 */

import Link from "next/link";
import { CopyButton } from "@/components/copy-button";
import { getBefristungSachgrundLabel, getBefristungsartLabel } from "@/lib/constants";
import { FELD_BEZEICHNUNGEN } from "@/lib/formular-fehler";
import { vorgesetzteAbgesendet, vorgesetztenLinkAbgelaufen } from "@/lib/onboarding-spuren";
import { anteilText, kostenstellenAnzeige, summeText } from "@/lib/kostenstellen-anzeige";
import { ModalitaetenAusstattungKarte } from "@/components/ausstattung/modalitaeten-ausstattung-karte";
import { Card, FieldRow } from "./bausteine";
import { formatBoolean, formatCurrency, formatDate, formatNumber } from "./formate";
import { LinkIcon } from "./symbole";
import type { DetailData } from "./typen";

// =============================================
// Tab 4: Vorgesetzter (Einstellungsmodalitaeten)
// =============================================

/**
 * Leiste mit dem Modalitaeten-Link im Reiter „Vorgesetzter".
 *
 * Ist der Link abgelaufen (und die Modalitaeten noch offen), steht statt
 * „Kopieren" der Hinweis, wo ein neuer entsteht: Ein abgelaufener Link hilft
 * der Fuehrungskraft nicht mehr, und ohne neuen Link bleibt die Pruefung
 * gesperrt (`bereitZurPruefung`).
 */
function ModalitaetenLinkLeiste({
  link,
  abgelaufenAm,
}: {
  link: string;
  abgelaufenAm: string | null;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-[#009AC6]/30 bg-[#009AC6]/5 p-4">
      <LinkIcon className="h-5 w-5 text-[#009AC6]" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">Modalitaeten-Formular</p>
        <p className="truncate text-xs text-muted-foreground">{link}</p>
        {abgelaufenAm && (
          <p className="mt-1 text-xs text-destructive">
            Link abgelaufen am {abgelaufenAm}. Einen neuen Link erzeugen Sie im Reiter
            „Übersicht“ unter „Vorgesetzten-Link“.
          </p>
        )}
      </div>
      {!abgelaufenAm && <CopyButton text={link} label="Link kopieren" />}
    </div>
  );
}

/**
 * Reiter „Vorgesetzter“. Exportiert fuer den Verdrahtungstest der fuenften
 * Karte „Ausstattung & Zugänge“ (modalitaeten-ausstattung-karte.test.tsx).
 */
export function TabSupervisor({
  data,
  appUrl,
  onZurCheckliste,
}: {
  data: DetailData;
  appUrl: string;
  /** Verweis der Karte „Ausstattung & Zugänge“ auf den Reiter Checkliste. */
  onZurCheckliste: () => void;
}) {
  const sd = data.supervisorData;
  const modalitaetenLink = data.supervisorToken ? `${appUrl}/modalitaeten/${data.supervisorToken}` : null;
  const abgelaufenAm =
    !vorgesetzteAbgesendet(data) && vorgesetztenLinkAbgelaufen(data)
      ? formatDate(data.supervisorTokenExpiresAt)
      : null;

  // Die Spur statt `sd.isComplete` — sonst zeigte der Altfall „Zeitstempel ohne
  // isComplete" hier „Noch keine Daten", obwohl die Modalitaeten vorliegen.
  if (!sd || (!vorgesetzteAbgesendet(data) && sd.currentStep === 0 && !sd.betriebsstaette)) {
    return (
      <div className="space-y-4">
        {modalitaetenLink && (
          <ModalitaetenLinkLeiste link={modalitaetenLink} abgelaufenAm={abgelaufenAm} />
        )}
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-card py-16">
          <svg className="mb-4 h-16 w-16 text-border" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <p className="mb-1 text-base font-medium text-foreground">Noch keine Daten</p>
          <p className="text-sm text-muted-foreground">
            Der Vorgesetzte hat noch keine Daten eingegeben.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Link bar */}
      {modalitaetenLink && (
        <ModalitaetenLinkLeiste link={modalitaetenLink} abgelaufenAm={abgelaufenAm} />
      )}

      {/* Sektion 1: Stelle & Vertrag */}
      <Card title="Stelle & Vertrag">
        <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
          <FieldRow label="Betriebsstätte" value={sd.betriebsstaette} />
          <FieldRow label={FELD_BEZEICHNUNGEN.stellenbeschreibung} value={sd.stellenbeschreibung} />
          <FieldRow label="Vertragsbeginn" value={formatDate(sd.vertragsbeginn)} />
          <FieldRow label="Befristet" value={formatBoolean(sd.befristet)} />
          {sd.befristet && (
            <>
              <FieldRow label="Art der Befristung" value={getBefristungsartLabel(sd.befristungsart)} />
              {sd.befristungsart === "ZWECK" ? (
                <>
                  <FieldRow label="Vertragsende" value="Zweckbefristung – kein festes Datum" />
                  <FieldRow label="Ende bei" value={sd.befristungZweck} />
                  <FieldRow
                    label="Voraussichtliches Ende"
                    value={sd.vertragsendeVoraussichtlich ? `${formatDate(sd.vertragsendeVoraussichtlich)} (unverbindlich)` : null}
                  />
                </>
              ) : (
                <FieldRow label="Vertragsende" value={formatDate(sd.vertragsende)} />
              )}
              <FieldRow label="Befristung Sachgrund" value={getBefristungSachgrundLabel(sd.befristungSachgrund)} />
            </>
          )}
        </div>
      </Card>

      {/* Sektion 2: Arbeitszeit & Arbeitgeber */}
      <Card title="Arbeitszeit & Arbeitgeber">
        <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
          <FieldRow label="Vollzeit" value={formatBoolean(sd.vollzeit)} />
          <FieldRow label="Wochenstunden" value={formatNumber(sd.wochenstunden, "Std.")} />
          <FieldRow label="Tage pro Woche" value={formatNumber(sd.tageProWoche)} />
          <FieldRow label="Hauptarbeitgeber-ID" value={sd.hauptarbeitgeberId} />
          <FieldRow label="Hauptarbeitgeber Std." value={formatNumber(sd.hauptarbeitgeberStunden, "Std.")} />
          <FieldRow label="Nebenarbeitgeber-ID" value={sd.nebenarbeitgeberId} />
          <FieldRow label="Nebenarbeitgeber Std." value={formatNumber(sd.nebenarbeitgeberStunden, "Std.")} />
          <FieldRow label="SV-pflichtig" value={formatBoolean(sd.svPflichtig)} />
          <FieldRow label="Minijob" value={formatBoolean(sd.minijob)} />
          <FieldRow label="Ehrenamt" value={formatBoolean(sd.ehrenamt)} />
        </div>
      </Card>

      {/* Sektion 3: Vergütung */}
      <Card title="Vergütung">
        <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
          <FieldRow label="Vergütungsmodell" value={sd.verguetungsmodell} />
          <FieldRow label="Entgeltgruppe" value={sd.entgeltgruppe} />
          <FieldRow label="Stufe" value={sd.stufe} />
          <FieldRow label="Festgehalt" value={formatCurrency(sd.festgehalt)} />
          <FieldRow label="Stundenlohn" value={formatCurrency(sd.stundenlohn)} />
          <FieldRow label="Bemerkung Vergütung" value={sd.bemerkungVerguetung} />
          <FieldRow label="Jahressonderzahlung" value={formatBoolean(sd.jahressonderzahlung)} />
          <FieldRow label="Sonderzahlung %" value={formatNumber(sd.sonderzahlungProzent, "%")} />
          <FieldRow label="Sachbezuege" value={formatBoolean(sd.sachbezuege)} />
          <FieldRow label="Sachbezuege Betrag" value={formatCurrency(sd.sachbezuegeBetrag)} />
          <FieldRow label="Zulage" value={formatBoolean(sd.zulage)} />
          <FieldRow label="Zulage Betrag" value={formatCurrency(sd.zulageBetrag)} />
        </div>
      </Card>

      {/* Sektion 4: Weitere Angaben */}
      <Card title="Weitere Angaben">
        <KostenstellenAufteilung sd={sd} />
        <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
          <FieldRow label="Probezeit" value={formatBoolean(sd.probezeit)} />
          <FieldRow label="Probezeit Monate" value={formatNumber(sd.probezeitMonate, "Monate")} />
          <FieldRow label="Urlaubstage/Jahr" value={formatNumber(sd.urlaubstageProJahr, "Tage")} />
          <FieldRow label="Masernschutz erforderlich" value={formatBoolean(sd.masernschutzErforderlich)} />
          <FieldRow label="Masernschutz vor Arbeitsbeginn" value={formatBoolean(sd.masernschutzVorArbeitsbeginn)} />
          <FieldRow label="Zeiterfassung" value={formatBoolean(sd.zeiterfassung)} />
        </div>
        {sd.zusatzvereinbarungen && (
          <div className="mt-4 border-t border-border pt-3">
            <p className="mb-1 text-xs font-medium text-muted-foreground">Zusatzvereinbarungen</p>
            <p className="whitespace-pre-wrap text-sm text-foreground">{sd.zusatzvereinbarungen}</p>
          </div>
        )}
      </Card>

      {/* Sektion 5: Ausstattung & Zugaenge (Paket A2) — nur lesend, nur HR */}
      <ModalitaetenAusstattungKarte uebersicht={data.ausstattung} onZurCheckliste={onZurCheckliste} />
    </div>
  );
}

/**
 * Die Kostenstellen-Aufteilung in der Vorgangsansicht.
 *
 * Hier stand bis zur Durchsicht 09/2026 ein blosses
 * `<FieldRow label="Kostenstelle" value={sd.kostenstelle} />`. Das las die
 * Alt-Spalte, die die Maske seit KOSTENSTELLEN_AUFTEILUNG_V1 nicht mehr
 * befuellt: Bei einem neuen Vorgang stand dort ein Gedankenstrich, bei einem
 * geaenderten Bestandsvorgang die laengst ersetzte alte Kostenstelle — und
 * genau die gab HR dann an die Lohnbuchhaltung weiter.
 *
 * Eigene, exportierte Komponente statt JSX mitten in TabSupervisor: So laesst
 * sich die Anzeige pruefen, ohne die ganze Detailseite mit Router, Sitzung und
 * Nachladen aufzubauen (src/__tests__/components/kostenstellen-aufteilung.test.tsx).
 */
export function KostenstellenAufteilung({
  sd,
}: {
  sd: DetailData["supervisorData"];
}) {
  const aufteilung = kostenstellenAnzeige(sd);

  return (
    <div className="mb-4">
      <p className="mb-1 text-xs font-medium text-muted-foreground">
        Kostenstellen-Aufteilung
      </p>
      {aufteilung.zeilen.length === 0 ? (
        <p className="text-sm text-foreground">{"—"}</p>
      ) : (
        <>
          <ul className="divide-y divide-border rounded-lg border border-border">
            {aufteilung.zeilen.map((zeile, index) => (
              <li
                key={`${zeile.bezeichnung}-${index}`}
                className="flex items-baseline justify-between gap-3 px-3 py-1.5"
              >
                <span className="text-sm text-foreground">{zeile.bezeichnung}</span>
                <span className="text-sm font-medium text-foreground">
                  {anteilText(zeile.anteil)}
                </span>
              </li>
            ))}
            <li className="flex items-baseline justify-between gap-3 px-3 py-1.5">
              <span className="text-xs text-muted-foreground">Summe</span>
              <span
                className={`text-xs font-medium ${aufteilung.summeStimmt ? "text-muted-foreground" : "text-credo-rot"}`}
              >
                {summeText(aufteilung.summe)}
                {aufteilung.summeStimmt ? "" : " – ergibt nicht 100 %"}
              </span>
            </li>
          </ul>
          {aufteilung.ausBestand && (
            <p className="mt-1 text-xs text-muted-foreground">
              Übernommen aus dem alten Einzelfeld – im Modalitäten-Formular noch
              nicht aufgeteilt.
            </p>
          )}
        </>
      )}
      {aufteilung.bemerkung && (
        <div className="mt-2">
          <p className="mb-0.5 text-xs font-medium text-muted-foreground">
            Bemerkung zur Aufteilung
          </p>
          <p className="whitespace-pre-wrap text-sm text-foreground">
            {aufteilung.bemerkung}
          </p>
        </div>
      )}
    </div>
  );
}
