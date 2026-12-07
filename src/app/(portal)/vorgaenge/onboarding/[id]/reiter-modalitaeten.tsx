"use client";

/**
 * Reiter „Modalitäten“ der Onboarding-Detailseite (bis Tag 3 des Feinplans
 * „Vorgesetzter“; F7: Die Führungskraft ist eine Person, der Reiter zeigt ihr
 * Formular).
 *
 * Die Angaben der Führungskraft als Gruppen und Zeilen (`Gruppe`/`Zeile`),
 * darunter die Karte „Ausstattung & Zugänge“ (nur lesend, nur HR). Den Link
 * selbst kopiert und sendet man hier nicht mehr: Kopieren steht im Menü „…“,
 * Senden und Erneuern in „Jetzt dran“ bzw. in der Gruppe „Führungskraft“ der
 * Übersicht — eine Handlung, ein Ort (Feinplan 3.3).
 *
 * Datumsangaben über `formatDatumDE` (deutsche Zeit), sichtbare Texte mit
 * Umlauten (3.5: „Sachbezüge“ statt „Sachbezuege“).
 */

import { ClipboardList } from "lucide-react";
import { Gruppe, Zeile } from "@/components/ui/gruppe";
import { Leerzustand } from "@/components/ui/leerzustand";
import { ModalitaetenAusstattungKarte } from "@/components/ausstattung/modalitaeten-ausstattung-karte";
import { getBefristungSachgrundLabel, getBefristungsartLabel } from "@/lib/constants";
import { formatDatumDE } from "@/lib/format";
import { FELD_BEZEICHNUNGEN } from "@/lib/formular-fehler";
import { anteilText, kostenstellenAnzeige, summeText } from "@/lib/kostenstellen-anzeige";
import { vorgesetzteAbgesendet } from "@/lib/onboarding-spuren";
import { formatBoolean, formatCurrency, formatNumber } from "./formate";
import type { DetailData } from "./typen";

/** Hat die Führungskraft schon etwas eingetragen? Die Spur statt `isComplete` (Altfall). */
function hatAngaben(data: DetailData): boolean {
  const sd = data.supervisorData;
  if (!sd) return false;
  return vorgesetzteAbgesendet(data) || sd.currentStep > 0 || Boolean(sd.betriebsstaette);
}

export function ReiterModalitaeten({
  data,
  onZurCheckliste,
}: {
  data: DetailData;
  /** Verweis der Karte „Ausstattung & Zugänge“ auf den Reiter Checkliste. */
  onZurCheckliste: () => void;
}) {
  const sd = data.supervisorData;

  if (!sd || !hatAngaben(data)) {
    return (
      <Leerzustand mitFlaeche symbol={ClipboardList} titel="Noch keine Modalitäten">
        {data.supervisorToken
          ? "Die Führungskraft hat im Formular noch nichts eingetragen."
          : "Die Führungskraft bekommt das Formular mit dem Modalitäten-Link."}
      </Leerzustand>
    );
  }

  const eingereicht = vorgesetzteAbgesendet(data);

  return (
    <div className="space-y-6">
      <Gruppe
        titel="Stelle und Vertrag"
        beschreibung={
          eingereicht
            ? data.supervisorSubmittedAt
              ? `Eingereicht am ${formatDatumDE(data.supervisorSubmittedAt)}`
              : "Eingereicht"
            : "Noch nicht eingereicht – die Angaben können sich ändern."
        }
      >
        <Zeile label="Betriebsstätte">{sd.betriebsstaette}</Zeile>
        <Zeile label={FELD_BEZEICHNUNGEN.stellenbeschreibung}>{sd.stellenbeschreibung}</Zeile>
        <Zeile label="Vertragsbeginn">{formatDatumDE(sd.vertragsbeginn)}</Zeile>
        <Zeile label="Befristet">{formatBoolean(sd.befristet)}</Zeile>
        {sd.befristet && (
          <>
            <Zeile label="Art der Befristung">{getBefristungsartLabel(sd.befristungsart)}</Zeile>
            {sd.befristungsart === "ZWECK" ? (
              <>
                <Zeile label="Vertragsende">Zweckbefristung – kein festes Datum</Zeile>
                <Zeile label="Ende bei">{sd.befristungZweck}</Zeile>
                <Zeile label="Voraussichtliches Ende">
                  {sd.vertragsendeVoraussichtlich
                    ? `${formatDatumDE(sd.vertragsendeVoraussichtlich)} (unverbindlich)`
                    : null}
                </Zeile>
              </>
            ) : (
              <Zeile label="Vertragsende">{formatDatumDE(sd.vertragsende)}</Zeile>
            )}
            <Zeile label="Sachgrund der Befristung">{getBefristungSachgrundLabel(sd.befristungSachgrund)}</Zeile>
          </>
        )}
      </Gruppe>

      <Gruppe titel="Arbeitszeit und Arbeitgeber">
        <Zeile label="Vollzeit">{formatBoolean(sd.vollzeit)}</Zeile>
        <Zeile label="Wochenstunden">{formatNumber(sd.wochenstunden, "Std.")}</Zeile>
        <Zeile label="Tage pro Woche">{formatNumber(sd.tageProWoche)}</Zeile>
        <Zeile label="Hauptarbeitgeber-ID">{sd.hauptarbeitgeberId}</Zeile>
        <Zeile label="Stunden beim Hauptarbeitgeber">{formatNumber(sd.hauptarbeitgeberStunden, "Std.")}</Zeile>
        <Zeile label="Nebenarbeitgeber-ID">{sd.nebenarbeitgeberId}</Zeile>
        <Zeile label="Stunden beim Nebenarbeitgeber">{formatNumber(sd.nebenarbeitgeberStunden, "Std.")}</Zeile>
        <Zeile label="SV-pflichtig">{formatBoolean(sd.svPflichtig)}</Zeile>
        <Zeile label="Minijob">{formatBoolean(sd.minijob)}</Zeile>
        <Zeile label="Ehrenamt">{formatBoolean(sd.ehrenamt)}</Zeile>
      </Gruppe>

      <Gruppe titel="Vergütung">
        <Zeile label="Vergütungsmodell">{sd.verguetungsmodell}</Zeile>
        <Zeile label="Entgeltgruppe">{sd.entgeltgruppe}</Zeile>
        <Zeile label="Stufe">{sd.stufe}</Zeile>
        <Zeile label="Festgehalt">{formatCurrency(sd.festgehalt)}</Zeile>
        <Zeile label="Stundenlohn">{formatCurrency(sd.stundenlohn)}</Zeile>
        <Zeile label="Bemerkung zur Vergütung">{sd.bemerkungVerguetung}</Zeile>
        <Zeile label="Jahressonderzahlung">{formatBoolean(sd.jahressonderzahlung)}</Zeile>
        <Zeile label="Sonderzahlung">{formatNumber(sd.sonderzahlungProzent, "%")}</Zeile>
        <Zeile label="Sachbezüge">{formatBoolean(sd.sachbezuege)}</Zeile>
        <Zeile label="Sachbezüge Betrag">{formatCurrency(sd.sachbezuegeBetrag)}</Zeile>
        <Zeile label="Zulage">{formatBoolean(sd.zulage)}</Zeile>
        <Zeile label="Zulage Betrag">{formatCurrency(sd.zulageBetrag)}</Zeile>
      </Gruppe>

      <Gruppe titel="Weitere Angaben">
        <Zeile>
          <KostenstellenAufteilung sd={sd} />
        </Zeile>
        <Zeile label="Probezeit">{formatBoolean(sd.probezeit)}</Zeile>
        <Zeile label="Probezeit in Monaten">{formatNumber(sd.probezeitMonate, "Monate")}</Zeile>
        <Zeile label="Urlaubstage im Jahr">{formatNumber(sd.urlaubstageProJahr, "Tage")}</Zeile>
        <Zeile label="Masernschutz erforderlich">{formatBoolean(sd.masernschutzErforderlich)}</Zeile>
        <Zeile label="Masernschutz vor Arbeitsbeginn">{formatBoolean(sd.masernschutzVorArbeitsbeginn)}</Zeile>
        <Zeile label="Zeiterfassung">{formatBoolean(sd.zeiterfassung)}</Zeile>
        {sd.zusatzvereinbarungen && (
          <Zeile>
            <p className="text-ink-2">Zusatzvereinbarungen</p>
            <p className="mt-1 whitespace-pre-wrap">{sd.zusatzvereinbarungen}</p>
          </Zeile>
        )}
      </Gruppe>

      {/* Ausstattung & Zugaenge (Paket A2) — nur lesend, nur HR (ohne Uebersicht nichts). */}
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
 * Eigene, exportierte Komponente statt JSX mitten im Reiter: So laesst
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
                className={`text-xs font-medium ${aufteilung.summeStimmt ? "text-muted-foreground" : "text-critical"}`}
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
