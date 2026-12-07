"use client";

/**
 * Reiter „Fragebogen“ der Onboarding-Detailseite (Feinplan Onboarding 3.3,
 * Tag 4): die Abschnitte des Personalfragebogens als `Gruppe`/`Zeile`.
 *
 * - Oben die Gruppe „Fragebogen“ mit dem Stand der Spur und dem einen Knopf
 *   „Daten bearbeiten …“ (nur mit Bearbeitungsrecht auf aktuellem Stand).
 * - Die Erklärung des Arbeitnehmers steht weit oben: In einer
 *   Betriebsprüfung ist sie der Nachweis, dass die Person die Angaben
 *   bestätigt hat. Fehlt sie bei einem eingereichten Fragebogen (Altfall vor
 *   dem Festhalten von Zeitpunkt, Ort und Prüfsumme), sagt das ein Hinweis.
 * - Die RV-Fristen (`RvFristenCard`) und der Bearbeiten-Dialog sind
 *   unverändert eingebunden.
 *
 * Gebunden an die SPUR (`mitarbeiterAbgesendet`), nie an
 * `personalData.isComplete`: Im Altfall „Zeitstempel ohne isComplete“ stand
 * sonst „in Bearbeitung“, während Kopf, Leiste und Server „eingereicht“ sagen.
 * Datum und Uhrzeit in deutscher Zeit (`formatDatumDE`, `formatZeitpunktDE`).
 */

import { useState } from "react";
import { ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Gruppe, Zeile } from "@/components/ui/gruppe";
import { Hinweis } from "@/components/ui/hinweis";
import { Leerzustand } from "@/components/ui/leerzustand";
import { formatDatumDE, formatZeitpunktDE } from "@/lib/format";
import { formatProgress } from "@/lib/fragebogen-steps";
import { nach1970GeborenAnzeige } from "@/lib/masernschutz";
import { statusLabel } from "@/lib/minijob-status";
import { mitarbeiterAbgesendet } from "@/lib/onboarding-spuren";
import { EditPersonalDataModal } from "./edit-personal-data-modal";
import { formatBoolean, formatCurrency, formatNumber } from "./formate";
import { RvFristenCard } from "./rv-fristen-card";
import type { DetailData } from "./typen";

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
  rk: "Römisch-Katholisch",
  keine: "Keine / Konfessionslos",
  sonstige: "Sonstige",
};

/**
 * Antworten auf „Sind wir Ihr Haupt- oder Nebenarbeitgeber?“ (Schritt 6).
 *
 * Der interne Wert der dritten Option heißt historisch `"nein"`, in der Maske
 * steht dort aber „Weiß ich nicht“. Ohne diese Zuordnung stand hier der
 * Rohwert — die Sachbearbeitung las „nein“ und damit das Gegenteil dessen,
 * was die Person angeklickt hat. Den Wert NICHT umbenennen: In der Datenbank
 * stehen bereits Fragebogen mit `"nein"`. Dieselbe Tabelle steht in der
 * Zusammenfassung des Fragebogens (`src/app/fragebogen/[token]/steps/
 * step10-summary.tsx`) — beide zusammen ändern.
 */
const EMPLOYER_TYPE_LABELS: Record<string, string> = {
  hauptarbeitgeber: "Hauptarbeitgeber",
  nebenarbeitgeber: "Nebenarbeitgeber",
  nein: "Weiß ich nicht",
};

/** Wert aus einer Tabelle, sonst der Rohwert; leer bleibt leer („—“ setzt `Zeile`). */
function aus(tabelle: Record<string, string>, wert: string | null | undefined): string {
  return wert ? (tabelle[wert] ?? wert) : "";
}

export interface ReiterFragebogenProps {
  data: DetailData;
  /** „Daten bearbeiten …“ und die RV-Fristen: Bearbeitungsrecht auf aktuellem Stand. */
  darfBearbeiten: boolean;
  /** Die Seite wartet auf den neuen Stand: Knopf gesperrt, aber fokussierbar. */
  gesperrt: boolean;
  onGespeichert: () => void;
}

export function ReiterFragebogen({ data, darfBearbeiten, gesperrt, onGespeichert }: ReiterFragebogenProps) {
  const pd = data.personalData;
  const abgesendet = mitarbeiterAbgesendet(data);
  const [bearbeiten, setBearbeiten] = useState(false);

  if (!pd) {
    return (
      <Leerzustand symbol={ClipboardList} titel="Noch keine Angaben" mitFlaeche>
        Die Person hat den Fragebogen noch nicht begonnen.
      </Leerzustand>
    );
  }

  return (
    <div className="space-y-6">
      {bearbeiten && (
        <EditPersonalDataModal
          onboardingId={data.id}
          personalData={pd as unknown as Record<string, unknown>}
          onClose={() => setBearbeiten(false)}
          onSaved={onGespeichert}
        />
      )}

      <Gruppe
        titel="Fragebogen"
        aktion={
          darfBearbeiten ? (
            <Button
              variante="ghost"
              groesse="sm"
              aria-disabled={gesperrt || undefined}
              onClick={() => setBearbeiten(true)}
            >
              Daten bearbeiten …
            </Button>
          ) : undefined
        }
      >
        <Zeile label="Stand">
          {abgesendet
            ? data.submittedAt
              ? `Eingereicht am ${formatDatumDE(data.submittedAt)}`
              : "Eingereicht"
            : formatProgress(data.fragebogenFortschritt)}
        </Zeile>
      </Gruppe>

      {abgesendet &&
        (pd.erklaerungAccepted ? (
          <Gruppe titel="Erklärung des Arbeitnehmers" beschreibung="Ersetzt die handschriftliche Unterschrift.">
            <Zeile label="Bestätigt am">
              {[pd.erklaerungAcceptedAt ? formatZeitpunktDE(pd.erklaerungAcceptedAt) : "", pd.erklaerungOrt ? `in ${pd.erklaerungOrt}` : ""]
                .filter(Boolean)
                .join(" ")}
            </Zeile>
            <Zeile label="Fassung des Wortlauts">{pd.erklaerungVersion}</Zeile>
            <Zeile label="IP-Adresse">{pd.erklaerungIp}</Zeile>
            <Zeile label="Prüfsumme (SHA-256)">
              {pd.erklaerungPruefsumme ? <span className="font-mono text-xs">{pd.erklaerungPruefsumme}</span> : ""}
            </Zeile>
            {pd.erklaerungUserAgent && (
              <Zeile label="Browserkennung">
                <span className="text-xs font-normal">{pd.erklaerungUserAgent}</span>
              </Zeile>
            )}
            <Zeile className="text-xs text-ink-2">
              Die Prüfsumme bezieht sich auf die Angaben zum Zeitpunkt des Absendens. Wurden Felder danach über die
              Personalabteilung geändert, stimmt sie mit dem heutigen Stand nicht mehr überein — das ist gewollt und
              im Änderungsprotokoll nachvollziehbar.
            </Zeile>
          </Gruppe>
        ) : (
          <Hinweis ton="info" titel="Keine gespeicherte Erklärung">
            Der Fragebogen wurde eingereicht, bevor das Portal Zeitpunkt, Ort und Prüfsumme festgehalten hat. Ein
            Nachweis wird nicht rückwirkend erzeugt.
          </Hinweis>
        ))}

      <div className="grid gap-6 lg:grid-cols-2">
        <Gruppe titel="Persönliche Daten">
          <Zeile label="Anrede">{pd.salutation}</Zeile>
          <Zeile label="Titel">{pd.title}</Zeile>
          <Zeile label="Vorname">{pd.firstName}</Zeile>
          <Zeile label="Nachname">{pd.lastName}</Zeile>
          <Zeile label="Geburtsname">{pd.birthName}</Zeile>
          <Zeile label="Geburtsdatum">{formatDatumDE(pd.birthDate)}</Zeile>
          <Zeile label="Geburtsort">{pd.birthPlace}</Zeile>
          <Zeile label="Geburtsland">{pd.birthCountry}</Zeile>
          <Zeile label="Staatsangehörigkeit">{pd.nationality}</Zeile>
          <Zeile label="Familienstand">{aus(MARITAL_STATUS_LABELS, pd.maritalStatus)}</Zeile>
          <Zeile label="Schwerbehindert">{formatBoolean(pd.severelyDisabled)}</Zeile>
          {pd.severelyDisabled && (
            <Zeile label="Grad der Behinderung">{formatNumber(pd.disabilityDegree, "%")}</Zeile>
          )}
        </Gruppe>

        <div className="space-y-6">
          <Gruppe titel="Adresse und Kontakt">
            <Zeile label="Straße und Hausnummer">{[pd.street, pd.houseNumber].filter(Boolean).join(" ")}</Zeile>
            <Zeile label="PLZ und Ort">{[pd.zipCode, pd.city].filter(Boolean).join(" ")}</Zeile>
            <Zeile label="Land">{pd.country}</Zeile>
            <Zeile label="Telefon (Festnetz)">{pd.phone}</Zeile>
            <Zeile label="Mobilnummer">{pd.mobile}</Zeile>
            <Zeile label="Private E-Mail">{pd.emailPrivate}</Zeile>
          </Gruppe>

          <Gruppe titel="Bankverbindung">
            <Zeile label="Kontoinhaber">{pd.accountHolder}</Zeile>
            <Zeile label="IBAN">{pd.iban}</Zeile>
            <Zeile label="BIC">{pd.bic}</Zeile>
            <Zeile label="Bank">{pd.bankName}</Zeile>
          </Gruppe>
        </div>

        <Gruppe titel="Sozialversicherung">
          <Zeile label="SV-Nummer">{pd.socialSecurityNumber}</Zeile>
          <Zeile label="Krankenkasse">{pd.healthInsuranceName}</Zeile>
          <Zeile label="Versicherungsart">{aus(INSURANCE_TYPE_LABELS, pd.healthInsuranceType)}</Zeile>
          <Zeile label="Kinder vorhanden">{formatBoolean(pd.parentStatus)}</Zeile>
        </Gruppe>

        <Gruppe titel="Steuerliche Angaben">
          <Zeile label="Steuer-ID">{pd.taxId}</Zeile>
          <Zeile label="Steuerklasse">{aus(TAX_CLASS_LABELS, pd.taxClass)}</Zeile>
          <Zeile label="Jährlicher Freibetrag">{pd.taxAllowance != null ? formatCurrency(pd.taxAllowance) : ""}</Zeile>
          <Zeile label="Kinderfreibetrag">{pd.childAllowance != null ? formatCurrency(pd.childAllowance) : ""}</Zeile>
          <Zeile label="Konfession">{aus(RELIGION_LABELS, pd.religion)}</Zeile>
        </Gruppe>

        <Gruppe titel="Weitere Beschäftigung">
          <Zeile label="Status">{pd.beschaeftigungsStatus ? statusLabel(pd.beschaeftigungsStatus) : ""}</Zeile>
          {pd.beschaeftigungsStatusSonstige && <Zeile label="Und zwar">{pd.beschaeftigungsStatusSonstige}</Zeile>}
          <Zeile label="Bei der Agentur für Arbeit gemeldet">
            {formatBoolean(pd.alsArbeitsuchendGemeldet ?? null)}
          </Zeile>
          {pd.alsArbeitsuchendGemeldet && (
            <>
              <Zeile label="Agentur">{pd.agenturFuerArbeit}</Zeile>
              <Zeile label="Mit Leistungsbezug">{formatBoolean(pd.mitLeistungsbezug ?? null)}</Zeile>
            </>
          )}
          <Zeile label="Weitere Beschäftigungen">{formatBoolean(pd.hasOtherEmployment)}</Zeile>
          <Zeile label="Arbeitgebertyp">{aus(EMPLOYER_TYPE_LABELS, pd.employerType)}</Zeile>
          <Zeile label="Summe über der Geringfügigkeitsgrenze">
            {formatBoolean(pd.summeUeberGeringfuegigkeitsgrenze ?? null)}
          </Zeile>
          <Zeile label="Vorbeschäftigungen in diesem Jahr">
            {formatBoolean(pd.vorbeschaeftigungenVorhanden ?? null)}
          </Zeile>
          <Zeile label="Tätigkeit im Ausland">{formatBoolean(pd.auslandsbeschaeftigungVorhanden ?? null)}</Zeile>
          {/* Altfelder: seit AP 6 nicht mehr erhoben, nur bei alten Vorgängen. */}
          {pd.otherEmployerName && (
            <Zeile label="Anderer Arbeitgeber (frühere Erfassung)">{pd.otherEmployerName}</Zeile>
          )}
          {pd.otherWeeklyHours != null && (
            <Zeile label="Wochenstunden (frühere Erfassung)">{formatNumber(pd.otherWeeklyHours, "Std.")}</Zeile>
          )}
        </Gruppe>

        <Gruppe titel="Kinder">
          {pd.children && pd.children.length > 0 ? (
            pd.children.map((kind, i) => (
              <Zeile key={kind.id} label={`Kind ${i + 1}`}>
                {[
                  [kind.firstName, kind.lastName].filter(Boolean).join(" "),
                  kind.birthDate ? `geboren am ${formatDatumDE(kind.birthDate)}` : "",
                  `Kinderfreibetrag: ${kind.taxAllowance ? "ja" : "nein"}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Zeile>
            ))
          ) : (
            <Zeile className="text-ink-2">Keine Kinder angegeben.</Zeile>
          )}
        </Gruppe>

        <Gruppe titel="Bildungsabschluss">
          <Zeile label="Höchster Schulabschluss">{aus(SCHOOL_DEGREE_LABELS, pd.highestSchoolDegree)}</Zeile>
          <Zeile label="Höchster Berufsabschluss">{aus(PROF_DEGREE_LABELS, pd.highestProfessionalDegree)}</Zeile>
        </Gruppe>

        <Gruppe titel="Masernschutz">
          {/* Aus dem Geburtsdatum gerechnet, nicht aus der gleichnamigen Spalte:
              Die Spalte wird beim Verlassen von Schritt 9 eingefroren und
              veraltet, sobald jemand das Geburtsdatum danach korrigiert —
              Begründung in `nach1970GeborenAnzeige`. */}
          <Zeile label="Nach dem 31.12.1970 geboren">
            {formatBoolean(nach1970GeborenAnzeige(pd.birthDate, pd.bornAfter1971))}
          </Zeile>
          <Zeile label="Masernschutz nachgewiesen">{formatBoolean(pd.masernschutzProvided)}</Zeile>
        </Gruppe>

        <Gruppe titel="Datenschutz und Einwilligung">
          <Zeile label="DSGVO-Einwilligung">{formatBoolean(pd.dsgvoAccepted)}</Zeile>
          <Zeile label="Einwilligung erteilt am">{formatDatumDE(pd.dsgvoAcceptedAt)}</Zeile>
        </Gruppe>
      </div>

      {/* Rentenversicherung: Entscheidung der Person und der Arbeitgeberteil des
          Antrags (Eingang, Wirkung, Fristen) — eigene Karte, unverändert. */}
      <RvFristenCard
        onboardingId={data.id}
        canEdit={darfBearbeiten}
        istMinijob={data.questionnaireType === "MINIJOB"}
      />
    </div>
  );
}
