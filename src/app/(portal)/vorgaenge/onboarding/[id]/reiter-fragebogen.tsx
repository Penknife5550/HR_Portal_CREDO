"use client";

/**
 * Reiter „Fragebogen-Daten“ der Onboarding-Detailseite.
 *
 * Aus `dashboard/[id]/detail-content.tsx` herausgeloest (UX-Umbau, Tag 0 des
 * Feinplans Onboarding, docs/module/ux-ui/onboarding-feinplan.md) — ohne
 * inhaltliche Aenderung.
 */

import { useState } from "react";
import { EditPersonalDataModal } from "./edit-personal-data-modal";
import { RvFristenCard } from "./rv-fristen-card";
import { nach1970GeborenAnzeige } from "@/lib/masernschutz";
import { statusLabel } from "@/lib/minijob-status";
import { formatProgress } from "@/lib/fragebogen-steps";
import { mitarbeiterAbgesendet } from "@/lib/onboarding-spuren";
import { FieldRow, SectionCard } from "./bausteine";
import { formatBoolean, formatCurrency, formatDate, formatDateTime, formatNumber } from "./formate";
import type { DetailData } from "./typen";

// =============================================
// Tab: Fragebogen-Daten (alle Antworten)
// =============================================

const MARITAL_STATUS_LABELS: Record<string, string> = {
  ledig: "Ledig",
  verheiratet: "Verheiratet",
  geschieden: "Geschieden",
  verwitwet: "Verwitwet",
  eingetragene_lebenspartnerschaft: "Eingetragene Lebenspartnerschaft",
};

const TAX_CLASS_LABELS: Record<string, string> = {
  I: "Steuerklasse I",
  II: "Steuerklasse II",
  III: "Steuerklasse III",
  IV: "Steuerklasse IV",
  V: "Steuerklasse V",
  VI: "Steuerklasse VI",
};

const INSURANCE_TYPE_LABELS: Record<string, string> = {
  gesetzlich: "Gesetzlich",
  privat: "Privat",
};

const SCHOOL_DEGREE_LABELS: Record<string, string> = {
  ohne_schulabschluss: "Ohne Schulabschluss",
  hauptschulabschluss: "Hauptschulabschluss",
  mittlere_reife: "Mittlere Reife / Realschulabschluss",
  abitur_fachabitur: "Abitur / Fachabitur",
  sonstiges: "Sonstiges",
};

const PROF_DEGREE_LABELS: Record<string, string> = {
  ohne_berufsausbildung: "Ohne Berufsausbildung",
  anerkannte_berufsausbildung: "Anerkannte Berufsausbildung",
  meister_techniker: "Meister / Techniker / Fachwirt",
  bachelor: "Bachelor",
  master_diplom: "Master / Diplom / Magister",
  promotion: "Promotion",
  sonstiges: "Sonstiges",
};

const RELIGION_LABELS: Record<string, string> = {
  ev: "Evangelisch",
  rk: "Roemisch-Katholisch",
  keine: "Keine / Konfessionslos",
  sonstige: "Sonstige",
};

/**
 * Antworten auf „Sind wir Ihr Haupt- oder Nebenarbeitgeber?" (Schritt 6).
 *
 * Der interne Wert der dritten Option heisst historisch `"nein"`, in der Maske
 * steht dort aber „Weiß ich nicht". Ohne diese Zuordnung stand hier der
 * Rohwert — die Sachbearbeitung las „nein" und damit das Gegenteil dessen,
 * was die Person angeklickt hat. Bitte den Wert NICHT umbenennen: In der
 * Datenbank stehen bereits Fragebogen mit `"nein"`, ein Umbenennen brauchte
 * eine Datenmigration und braechte nichts, was das Label hier nicht auch
 * loest. Dieselbe Tabelle steht in der Zusammenfassung des Fragebogens
 * (`src/app/fragebogen/[token]/steps/step10-summary.tsx`) — beide muessen
 * zusammen geaendert werden.
 */
const EMPLOYER_TYPE_LABELS: Record<string, string> = {
  hauptarbeitgeber: "Hauptarbeitgeber",
  nebenarbeitgeber: "Nebenarbeitgeber",
  nein: "Weiß ich nicht",
};

export function TabFragebogenDaten({
  data,
  onboardingId,
  canEdit,
  onSaved,
}: {
  data: DetailData;
  onboardingId: string;
  canEdit: boolean;
  onSaved: () => void;
}) {
  const pd = data.personalData;
  // Die Spur, nicht `personalData.isComplete`: Im Altfall „Zeitstempel ohne
  // isComplete" zeigte dieser Reiter „in Bearbeitung — Schritt 4 von 9" und
  // einen halben Balken, waehrend Kopf, Uebersicht und Server „eingereicht"
  // sagten.
  const abgesendet = mitarbeiterAbgesendet(data);
  const [showEdit, setShowEdit] = useState(false);

  if (!pd) {
    return (
      <div className="rounded-lg border border-border bg-card p-12 text-center">
        <p className="text-lg font-semibold text-foreground">Noch keine Daten vorhanden</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Der Mitarbeiter hat den Fragebogen noch nicht begonnen.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {showEdit && (
        <EditPersonalDataModal
          onboardingId={onboardingId}
          personalData={pd as unknown as Record<string, unknown>}
          onClose={() => setShowEdit(false)}
          onSaved={onSaved}
        />
      )}
      {/* =============================================
          Erklaerung des Arbeitnehmers (Unterschriftsersatz)
          =============================================
          Steht bewusst weit oben: In einer Betriebspruefung ist das der
          Nachweis, dass der Beschaeftigte die Angaben bestaetigt hat.
          Gebunden an die SPUR: Der Altfall-Hinweis weiter unten („eingereicht,
          bevor das Portal Zeitpunkt, Ort und Pruefsumme festgehalten hat") gilt
          genau fuer Vorgaenge mit Zeitstempel ohne `isComplete` — an
          `pd.isComplete` gebunden war er nie zu sehen. */}
      {abgesendet && (
        <div
          className={`rounded-lg border p-4 ${
            pd.erklaerungAccepted
              ? "border-green-200 bg-green-50"
              : "border-amber-200 bg-amber-50"
          }`}
        >
          <p className="text-sm font-semibold text-foreground">
            Erklärung des Arbeitnehmers
          </p>
          {pd.erklaerungAccepted ? (
            <>
              <p className="mt-1 text-xs text-muted-foreground">
                Bestätigt am{" "}
                {pd.erklaerungAcceptedAt
                  ? formatDateTime(pd.erklaerungAcceptedAt)
                  : "—"}
                {pd.erklaerungOrt ? ` in ${pd.erklaerungOrt}` : ""} — ersetzt die
                handschriftliche Unterschrift.
              </p>
              <dl className="mt-3 grid gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Fassung des Wortlauts</dt>
                  <dd className="font-medium text-foreground">
                    {pd.erklaerungVersion ?? "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">IP-Adresse</dt>
                  <dd className="font-medium text-foreground">
                    {pd.erklaerungIp ?? "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 sm:col-span-2">
                  <dt className="text-muted-foreground">Prüfsumme (SHA-256)</dt>
                  <dd
                    className="break-all font-mono text-[11px] font-medium text-foreground"
                    title={pd.erklaerungPruefsumme ?? undefined}
                  >
                    {pd.erklaerungPruefsumme ?? "—"}
                  </dd>
                </div>
                {pd.erklaerungUserAgent && (
                  <div className="flex justify-between gap-3 sm:col-span-2">
                    <dt className="shrink-0 text-muted-foreground">Browserkennung</dt>
                    <dd className="break-all text-right text-[11px] text-muted-foreground">
                      {pd.erklaerungUserAgent}
                    </dd>
                  </div>
                )}
              </dl>
              <p className="mt-3 text-[11px] text-muted-foreground">
                Die Prüfsumme bezieht sich auf die Angaben zum Zeitpunkt des
                Absendens. Wurden Felder danach über die Personalabteilung
                geändert, stimmt sie mit dem heutigen Stand nicht mehr überein —
                das ist gewollt und im Änderungsprotokoll nachvollziehbar.
              </p>
            </>
          ) : (
            <p className="mt-1 text-xs text-muted-foreground">
              Für diesen Vorgang liegt keine gespeicherte Erklärung vor. Der
              Fragebogen wurde eingereicht, bevor das Portal Zeitpunkt, Ort und
              Prüfsumme festgehalten hat. Ein Nachweis wird nicht rückwirkend
              erzeugt.
            </p>
          )}
        </div>
      )}

      {/* Fortschrittsanzeige */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">
              Fragebogen-Status: {abgesendet ? "Vollständig ausgefüllt" : `in Bearbeitung — ${formatProgress(data.fragebogenFortschritt)}`}
            </p>
            {pd.dsgvoAccepted && pd.dsgvoAcceptedAt && (
              <p className="mt-1 text-xs text-muted-foreground">
                DSGVO-Einwilligung erteilt am {formatDate(pd.dsgvoAcceptedAt)}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            {/* Dokument-Erzeugung (Fuehrungszeugnis/Masernschutz) ist in den Dokumente-Tab (Hub) umgezogen. */}
            {canEdit && (
              <button
                type="button"
                onClick={() => setShowEdit(true)}
                className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
              >
                Daten bearbeiten
              </button>
            )}
            <div className={`rounded-full px-3 py-1 text-xs font-semibold ${
              abgesendet ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
            }`}>
              {abgesendet ? "Komplett" : "In Bearbeitung"}
            </div>
          </div>
        </div>
        {/* Progress Bar */}
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-credo-gruen transition-all"
            style={{ width: `${abgesendet ? 100 : data.fragebogenFortschritt.prozent}%` }}
          />
        </div>
      </div>

      {/* Schritt 1: Persönliche Daten */}
      <SectionCard title="1. Persönliche Daten" icon="&#128100;">
        <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
          <FieldRow label="Anrede" value={pd.salutation || "\u2014"} />
          <FieldRow label="Titel" value={pd.title || "\u2014"} />
          <FieldRow label="Vorname" value={pd.firstName || "\u2014"} />
          <FieldRow label="Nachname" value={pd.lastName || "\u2014"} />
          <FieldRow label="Geburtsname" value={pd.birthName || "\u2014"} />
          <FieldRow label="Geburtsdatum" value={formatDate(pd.birthDate)} />
          <FieldRow label="Geburtsort" value={pd.birthPlace || "\u2014"} />
          <FieldRow label="Geburtsland" value={pd.birthCountry || "\u2014"} />
          <FieldRow label="Staatsangeh\u00f6rigkeit" value={pd.nationality || "\u2014"} />
          <FieldRow label="Familienstand" value={pd.maritalStatus ? (MARITAL_STATUS_LABELS[pd.maritalStatus] || pd.maritalStatus) : "\u2014"} />
          <FieldRow label="Schwerbehindert" value={formatBoolean(pd.severelyDisabled)} />
          {pd.severelyDisabled && <FieldRow label="Grad der Behinderung" value={formatNumber(pd.disabilityDegree, "%")} />}
        </div>
      </SectionCard>

      {/* Schritt 2: Adresse */}
      <SectionCard title="2. Adresse &amp; Kontakt" icon="&#127968;">
        <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
          <FieldRow label="Strasse" value={pd.street || "\u2014"} />
          <FieldRow label="Hausnummer" value={pd.houseNumber || "\u2014"} />
          <FieldRow label="PLZ" value={pd.zipCode || "\u2014"} />
          <FieldRow label="Ort" value={pd.city || "\u2014"} />
          <FieldRow label="Land" value={pd.country || "\u2014"} />
          <FieldRow label="Telefon (Festnetz)" value={pd.phone || "\u2014"} />
          <FieldRow label="Mobilnummer" value={pd.mobile || "\u2014"} />
          <FieldRow label="Private E-Mail" value={pd.emailPrivate || "\u2014"} />
        </div>
      </SectionCard>

      {/* Schritt 3: Bankverbindung */}
      <SectionCard title="3. Bankverbindung" icon="&#127974;">
        <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
          <FieldRow label="Kontoinhaber" value={pd.accountHolder || "\u2014"} />
          <FieldRow label="IBAN" value={pd.iban || "\u2014"} />
          <FieldRow label="BIC" value={pd.bic || "\u2014"} />
          <FieldRow label="Bankname" value={pd.bankName || "\u2014"} />
        </div>
      </SectionCard>

      {/* Schritt 4: Sozialversicherung */}
      <SectionCard title="4. Sozialversicherung" icon="&#128737;">
        <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
          <FieldRow label="SV-Nummer" value={pd.socialSecurityNumber || "\u2014"} />
          <FieldRow label="Krankenkasse" value={pd.healthInsuranceName || "\u2014"} />
          <FieldRow label="Versicherungsart" value={pd.healthInsuranceType ? (INSURANCE_TYPE_LABELS[pd.healthInsuranceType] || pd.healthInsuranceType) : "\u2014"} />
          <FieldRow label="Kinder vorhanden" value={formatBoolean(pd.parentStatus)} />
        </div>
      </SectionCard>

      {/* Schritt 5: Steuer */}
      <SectionCard title="5. Steuerliche Angaben" icon="&#128196;">
        <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
          <FieldRow label="Steuer-ID" value={pd.taxId || "\u2014"} />
          <FieldRow label="Steuerklasse" value={pd.taxClass ? (TAX_CLASS_LABELS[pd.taxClass] || pd.taxClass) : "\u2014"} />
          <FieldRow label="J\u00e4hrlicher Freibetrag" value={pd.taxAllowance != null ? formatCurrency(pd.taxAllowance) : "\u2014"} />
          <FieldRow label="Kinderfreibetrag" value={pd.childAllowance != null ? formatCurrency(pd.childAllowance) : "\u2014"} />
          <FieldRow label="Konfession" value={pd.religion ? (RELIGION_LABELS[pd.religion] || pd.religion) : "\u2014"} />
        </div>
      </SectionCard>

      {/* Schritt 6: Beschäftigung */}
      <SectionCard title="6. Weitere Beschäftigung" icon="&#128188;">
        <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
          <FieldRow label="Status" value={pd.beschaeftigungsStatus ? statusLabel(pd.beschaeftigungsStatus) : "\u2014"} />
          {pd.beschaeftigungsStatusSonstige && (
            <FieldRow label="Und zwar" value={pd.beschaeftigungsStatusSonstige} />
          )}
          <FieldRow label="Bei der Agentur für Arbeit gemeldet" value={formatBoolean(pd.alsArbeitsuchendGemeldet ?? null)} />
          {pd.alsArbeitsuchendGemeldet && (
            <>
              <FieldRow label="Agentur" value={pd.agenturFuerArbeit || "\u2014"} />
              <FieldRow label="Mit Leistungsbezug" value={formatBoolean(pd.mitLeistungsbezug ?? null)} />
            </>
          )}
          <FieldRow label="Weitere Beschäftigungen" value={formatBoolean(pd.hasOtherEmployment)} />
          <FieldRow label="Arbeitgebertyp" value={pd.employerType ? (EMPLOYER_TYPE_LABELS[pd.employerType] || pd.employerType) : "\u2014"} />
          <FieldRow label="Summe über der Geringfügigkeitsgrenze" value={formatBoolean(pd.summeUeberGeringfuegigkeitsgrenze ?? null)} />
          <FieldRow label="Vorbeschäftigungen in diesem Jahr" value={formatBoolean(pd.vorbeschaeftigungenVorhanden ?? null)} />
          <FieldRow label="Tätigkeit im Ausland" value={formatBoolean(pd.auslandsbeschaeftigungVorhanden ?? null)} />
          {/* Altfelder: seit AP 6 nicht mehr erhoben, erscheinen nur noch
              bei alten Vorgängen. */}
          {pd.otherEmployerName && (
            <FieldRow label="Anderer Arbeitgeber (frühere Erfassung)" value={pd.otherEmployerName} />
          )}
          {pd.otherWeeklyHours != null && (
            <FieldRow label="Wochenstunden (frühere Erfassung)" value={formatNumber(pd.otherWeeklyHours, "Std.")} />
          )}
        </div>
      </SectionCard>

      {/* Schritt 7: Kinder */}
      <SectionCard title="7. Kinder" icon="&#128118;">
        {pd.children && pd.children.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="pb-2 pr-4 text-xs font-semibold text-muted-foreground">Nr.</th>
                  <th className="pb-2 pr-4 text-xs font-semibold text-muted-foreground">Vorname</th>
                  <th className="pb-2 pr-4 text-xs font-semibold text-muted-foreground">Nachname</th>
                  <th className="pb-2 pr-4 text-xs font-semibold text-muted-foreground">Geburtsdatum</th>
                  <th className="pb-2 text-xs font-semibold text-muted-foreground">Kinderfreibetrag</th>
                </tr>
              </thead>
              <tbody>
                {pd.children.map((child, idx) => (
                  <tr key={child.id} className="border-b border-border/50">
                    <td className="py-2 pr-4 text-muted-foreground">{idx + 1}</td>
                    <td className="py-2 pr-4 font-medium text-foreground">{child.firstName}</td>
                    <td className="py-2 pr-4 text-foreground">{child.lastName || "\u2014"}</td>
                    <td className="py-2 pr-4 text-foreground">{formatDate(child.birthDate)}</td>
                    <td className="py-2 text-foreground">{child.taxAllowance ? "Ja" : "Nein"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Keine Kinder angegeben.</p>
        )}
      </SectionCard>

      {/* Schritt 8: Bildung */}
      <SectionCard title="8. Bildungsabschluss" icon="&#127891;">
        <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
          <FieldRow label="H\u00f6chster Schulabschluss" value={pd.highestSchoolDegree ? (SCHOOL_DEGREE_LABELS[pd.highestSchoolDegree] || pd.highestSchoolDegree) : "\u2014"} />
          <FieldRow label="H\u00f6chster Berufsabschluss" value={pd.highestProfessionalDegree ? (PROF_DEGREE_LABELS[pd.highestProfessionalDegree] || pd.highestProfessionalDegree) : "\u2014"} />
        </div>
      </SectionCard>

      {/* Schritt 9: Masernschutz */}
      <SectionCard title="9. Masernschutz" icon="&#128137;">
        <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
          {/* Aus dem Geburtsdatum gerechnet, nicht aus der gleichnamigen Spalte
              gelesen: Die Spalte wird beim Verlassen von Schritt 9 eingefroren
              und veraltet, sobald jemand das Geburtsdatum danach korrigiert —
              Begruendung in `nach1970GeborenAnzeige`. */}
          <FieldRow
            label="Nach dem 31.12.1970 geboren"
            value={formatBoolean(nach1970GeborenAnzeige(pd.birthDate, pd.bornAfter1971))}
          />
          <FieldRow label="Masernschutz nachgewiesen" value={formatBoolean(pd.masernschutzProvided)} />
        </div>
      </SectionCard>

      {/* Rentenversicherung: Entscheidung des Beschäftigten plus der
          Arbeitgeberteil des Antrags (Eingang, Wirkung, Fristen). Bewusst
          ohne Ziffer — die Nummern oben stammen aus der alten festen
          Schrittfolge, in der es diesen Schritt noch nicht gab. */}
      <RvFristenCard
        onboardingId={onboardingId}
        canEdit={canEdit}
        istMinijob={data.questionnaireType === "MINIJOB"}
      />

      {/* Schritt 10: DSGVO */}
      <SectionCard title="10. Datenschutz &amp; Einwilligung" icon="&#128274;">
        <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
          <FieldRow label="DSGVO-Einwilligung" value={formatBoolean(pd.dsgvoAccepted)} />
          <FieldRow label="Einwilligung erteilt am" value={formatDate(pd.dsgvoAcceptedAt)} />
        </div>
      </SectionCard>
    </div>
  );
}
