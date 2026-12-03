"use client";

/**
 * Step 10: Zusammenfassung + Dokumenten-Upload + Erklärung + DSGVO + Signatur
 *
 * Zeigt alle eingegebenen Daten zur Pruefung,
 * ermoeglicht Dokumenten-Upload, fordert Erklärung
 * des Arbeitnehmers und DSGVO-Zustimmung.
 */

import { useState } from "react";
import { DocumentUpload } from "./document-upload";
import { SchrittFuss } from "@/components/oeffentlich/schritt-fuss";
import { Button } from "@/components/ui/button";
import { BestaetigungsDialog } from "@/components/ui/dialog";
import { Gruppe, Zeile } from "@/components/ui/gruppe";
import { Hinweis } from "@/components/ui/hinweis";
import type { FragebogenStepKey } from "@/lib/fragebogen-steps";
import { FieldConfigHelper } from "@/lib/field-definitions";
import { formatVerantwortlicheStelle } from "@/lib/dsgvo";
import { AKTUELLE_ERKLAERUNG } from "@/lib/erklaerung-arbeitnehmer";
import {
  NACHREICHEN_FOLGEN_HINWEIS,
  RV_BEFREIUNG_HINWEIS,
  documentTypeLabel,
} from "@/lib/required-documents";
import { nach1970GeborenAnzeige } from "@/lib/masernschutz";
import { rvEntscheidungLabel } from "@/lib/minijob-rentenversicherung";
import { statusLabel } from "@/lib/minijob-status";
import {
  ART_LABELS,
  BESCHAEFTIGUNGS_KATEGORIEN,
  KATEGORIE_LABELS,
} from "@/lib/validations/beschaeftigungs-angaben";

/** Eine Zeile aus den drei Tabellen des Beschaeftigungs-Schritts. */
interface BeschaeftigungEntry {
  kategorie: string;
  beginn?: string | null;
  ende?: string | null;
  art?: string | null;
  arbeitgeberName?: string | null;
  entgeltUeberGrenze?: boolean | null;
  arbeitstage?: number | null;
  beiArbeitsagentur?: boolean | null;
}

interface ChildEntry {
  firstName: string;
  lastName?: string;
  birthDate: string;
  taxAllowance: boolean;
}

interface StepProps {
  data: Record<string, unknown>;
  allData: Record<string, unknown>;
  onBack: () => void;
  saving: boolean;
  onSubmit: (erklaerung: { ort: string; version: string }) => void;
  organization: {
    name: string;
    mandantNumber: string;
    type: string;
    dsgvoVerantwortlicheName?: string | null;
    dsgvoVerantwortlicheStrasse?: string | null;
    dsgvoVerantwortlichePlz?: string | null;
    dsgvoVerantwortlicheOrt?: string | null;
  };
  token?: string;
  fieldConfig?: FieldConfigHelper;
  requiredDocuments?: string[];
  /** Ist beim Mandanten eine Betriebsnummer hinterlegt? */
  antragErzeugbar?: boolean;
  /**
   * Sprung zu dem Schritt, der einen Abschnitt erfasst („Ändern"). Liefert
   * `undefined`, wenn der Schritt in dieser Vorlage nicht vorkommt — dann
   * gibt es keinen Knopf.
   */
  aendernFuer?: (schluessel: FragebogenStepKey) => (() => void) | undefined;
}

// Hilfs-Labels
const SALUTATION_LABELS: Record<string, string> = {
  Herr: "Herr",
  Frau: "Frau",
};

const MARITAL_LABELS: Record<string, string> = {
  ledig: "Ledig",
  verheiratet: "Verheiratet",
  geschieden: "Geschieden",
  verwitwet: "Verwitwet",
  getrennt_lebend: "Getrennt lebend",
  eingetragene_partnerschaft: "Eingetragene Lebenspartnerschaft",
};

const TAX_CLASS_LABELS: Record<string, string> = {
  I: "I",
  II: "II",
  III: "III",
  IV: "IV",
  V: "V",
  VI: "VI",
};

const INSURANCE_LABELS: Record<string, string> = {
  gesetzlich: "Gesetzlich",
  privat: "Privat",
};

const RELIGION_LABELS: Record<string, string> = {
  ev: "Evangelisch",
  rk: "Roemisch-Katholisch",
  ak: "Altkatholisch",
  lt: "Evangelisch-Lutherisch",
  rf: "Evangelisch-Reformiert",
  fr: "Französisch-Reformiert",
  fg: "Freie Religionsgemeinschaft",
  keine: "Keine",
  sonstige: "Sonstige",
};

/**
 * Antworten auf „Sind wir Ihr Haupt- oder Nebenarbeitgeber?" (Schritt 6).
 *
 * Der interne Wert der dritten Option heisst historisch `"nein"`, in der Maske
 * steht dort aber „Weiß ich nicht" — auf eine Entweder-oder-Frage ist „Nein"
 * gar keine Antwort. Bitte den Wert NICHT umbenennen: In der Datenbank stehen
 * bereits Fragebogen mit `"nein"`, ein Umbenennen brauchte also eine
 * Datenmigration und braechte nichts, was das Label hier nicht auch loest.
 */
const EMPLOYER_TYPE_LABELS: Record<string, string> = {
  hauptarbeitgeber: "Ja, Hauptarbeitgeber",
  nebenarbeitgeber: "Ja, Nebenarbeitgeber",
  nein: "Weiß ich nicht",
};

const SCHOOL_DEGREE_LABELS: Record<string, string> = {
  ohne_schulabschluss: "Ohne Schulabschluss",
  hauptschulabschluss: "Haupt-/Volksschulabschluss",
  mittlere_reife: "Mittlere Reife / gleichwertiger Abschluss",
  abitur_fachabitur: "Abitur / Fachabitur",
  sonstiges: "Sonstiges / nicht bekannt",
};

const PROFESSIONAL_DEGREE_LABELS: Record<string, string> = {
  ohne_berufsausbildung: "Ohne berufliche Ausbildung",
  anerkannte_berufsausbildung: "Abschluss einer anerkannten Berufsausbildung",
  meister_techniker_fachschule:
    "Meister-/Techniker- oder gleichwertige Fachschulausbildung",
  bachelor: "Bachelor",
  diplom_magister_master_staatsexamen: "Diplom/Magister/Master/Staatsexamen",
  promotion: "Promotion",
};

/**
 * Ein Abschnitt der Zusammenfassung als Gruppe (U5b). „Ändern" fuehrt zum
 * Schritt, der ihn erfasst; der Name des Knopfs nennt den Abschnitt, sonst
 * hoerte ein Screenreader zehnmal dasselbe „Ändern".
 */
function SummarySection({
  title,
  aendern,
  children,
}: {
  title: string;
  aendern?: () => void;
  children: React.ReactNode;
}) {
  return (
    <Gruppe
      titel={title}
      aktion={
        aendern ? (
          <Button variante="ghost" groesse="sm" onClick={aendern} aria-label={`${title} ändern`}>
            Ändern
          </Button>
        ) : undefined
      }
    >
      {children}
    </Gruppe>
  );
}

/**
 * Wurde in diesem Abschnitt ueberhaupt etwas erfasst?
 *
 * Nicht jeder Schritt wird jedem Beschaeftigten gestellt: Die Vorlage schaltet
 * Schritte ab (bei MINIJOB zum Beispiel den Masernschutz), und dann gibt es zu
 * dessen Fragen keine Antwort — nicht die Antwort "Nein". Ein Abschnitt ohne
 * eine einzige Angabe wird deshalb gar nicht erst gezeigt. Eine leere Karte
 * ausgerechnet auf der Seite, auf der die Person die Richtigkeit ihrer Angaben
 * verbindlich erklaert, wirft nur die Frage auf, was dort fehlt.
 *
 * `false` und `0` zaehlen als Angabe — beides sind Antworten, keine Luecken.
 * Leer sind `undefined`, `null`, der leere String und das leere Array.
 */
function hatAngaben(...werte: unknown[]): boolean {
  return werte.some((wert) => {
    if (wert === undefined || wert === null || wert === "") return false;
    if (Array.isArray(wert)) return wert.length > 0;
    return true;
  });
}

function SummaryRow({
  label,
  value,
}: {
  label: string;
  value: string | React.ReactNode;
}) {
  if (!value || value === "—") return null;
  return <Zeile label={label}>{value}</Zeile>;
}

export function Step10Summary({
  allData,
  onBack,
  saving,
  onSubmit,
  organization,
  token,
  requiredDocuments,
  antragErzeugbar = true,
  aendernFuer,
}: StepProps) {
  const [dsgvoAccepted, setDsgvoAccepted] = useState(false);
  const [erklaerungAccepted, setErklaerungAccepted] = useState(false);
  const [erklaerungOrt, setErklaerungOrt] = useState("");
  const [dsgvoError, setDsgvoError] = useState("");
  /**
   * Eigener Zustand fuer fehlende Dokumente — bewusst nicht `dsgvoError`.
   *
   * Der wird ueber Teilzeichenketten zurueckgesetzt („Ort", „Erklärung",
   * „Datenschutz"). Eine Dokumentenmeldung, die eines dieser Woerter enthaelt,
   * verschwaende beim naechsten Haken lautlos.
   */
  const [fehlendeDokumente, setFehlendeDokumente] = useState<string[]>([]);
  /**
   * Die nachreichbaren Pflichten, die noch OFFEN sind — gemeldet von der
   * Upload-Karte.
   *
   * Bewusst kein eigener Aufruf von `nachreichbarePflichtDokumente` daneben:
   * Der wuesste nur, was nachgereicht werden DARF, nicht was noch fehlt. Und
   * eine zweite Abfrage der Dokumentenliste liefe der Karte hinterher — der
   * Bestand ist deren lokaler Zustand, und wer gerade hochgeladen hat, laese
   * hier sonst weiter, die Unterlage fehle.
   *
   * Sperrt nichts. Der sperrende Weg ist `fehlendeDokumente` daneben.
   */
  const [offeneNachreichbare, setOffeneNachreichbare] = useState<string[]>([]);
  const [dokumenteFehler, setDokumenteFehler] = useState("");
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const d = allData;
  const children = (d.children as ChildEntry[]) || [];
  const beschaeftigungen =
    (d.beschaeftigungsAngaben as BeschaeftigungEntry[]) || [];

  /**
   * Die vier Angaben, aus denen die bedingten Pflichten ueberhaupt erst
   * entstehen. Sie gehen an die Upload-Karte, und nur dorthin: Sie wertet die
   * Regeln aus, und der Ausblick weiter unten erfaehrt sein Ergebnis ueber
   * `onNachzureichenChange` zurueck — mit dem Bestand verrechnet, den nur sie
   * kennt. Eine zweite Auswertung hier haette denselben Kasten mit Unterlagen
   * gefuellt, die laengst hochgeladen sind.
   *
   * Sie hier zu vergessen ist teurer, als es aussieht: `DocumentUpload` nimmt
   * alle vier als OPTIONALE Props, ein fehlender Wert ist also `undefined` und
   * jede Bedingung faellt still auf „nicht pflichtig". Weil
   * `effektivePflichtDokumente` die regelbasierten Typen zuvor ausnahmslos aus
   * der Vorlagenliste wirft, koennen sie auch ueber die Vorlagen-Konfiguration
   * nicht zurueckkommen: Aufenthaltstitel, Arbeitserlaubnis und PKV-Nachweis
   * entstuenden nie, und der Masernschutz — der vor der Umstellung noch ueber
   * `required` durchkam — verschwaende. TypeScript schweigt dazu, weil optional
   * genau das bedeutet. Deshalb steht hier ein Kommentar und in
   * src/__tests__/components/fragebogen-schritt10.test.tsx eine Probe, die die
   * vier Pflichten am gerenderten Schritt nachweist.
   */
  const geburtsdatum = d.birthDate;
  const aufenthaltstitelErforderlich =
    (d.aufenthaltstitelErforderlich as boolean | null | undefined) ?? null;
  const healthInsuranceType = (d.healthInsuranceType as string | null) ?? null;
  const rvEntscheidung = (d.rvEntscheidung as string) ?? null;

  /**
   * Was der Masernschutz-Abschnitt unten ZEIGT — gerechnet, nicht abgelesen.
   *
   * `bornAfter1971` haelt den Stand beim Verlassen von Schritt 9 fest und wird
   * danach nie wieder angefasst. Die Schrittleiste macht den Sprung zurueck zu
   * Schritt 1 aber zum bequemen Regelweg: Zahlendreher 1990 eingetragen,
   * Schritt 9 durchlaufen, zurueck zu Schritt 1, auf 1965 korrigiert, weiter
   * nach Schritt 10 — und der eingefrorene Wert widerspricht dem Geburtsdatum,
   * das eine Zeile weiter oben in derselben Uebersicht steht. Die Pflichtliste
   * darunter rechnet ohnehin live (`masernschutzPflichtig`), also stuende hier
   * ein "Ja" ueber einer Liste ohne Masernschutz-Nachweis — ausgerechnet auf
   * der Seite, auf der die Person die Richtigkeit ihrer Angaben verbindlich
   * erklaert. Dieselbe Funktion benutzen HR-Ansicht und Personalakte-PDF.
   */
  const nach1970Geboren = nach1970GeborenAnzeige(
    geburtsdatum,
    d.bornAfter1971 as boolean | null | undefined,
  );

  /**
   * Was vor dem Absenden noch fehlt — steht neben dem gesperrten Knopf.
   * Fehlende Pflichtunterlagen sperren hier bewusst NICHT: Der Klick nennt sie
   * einzeln (bei der Rentenbefreiung mit eigenem Hinweis), und die Upload-Karte
   * zeigt sie ohnehin.
   */
  const offen: string[] = [];
  if (erklaerungOrt.trim().length < 2) offen.push("Ort");
  if (!erklaerungAccepted) offen.push("Erklärung bestätigen");
  if (!dsgvoAccepted) offen.push("Datenschutz zustimmen");
  const sperrGrund = offen.length > 0 ? `Noch offen: ${offen.join(", ")}` : null;

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (erklaerungOrt.trim().length < 2) {
      // Wortlaut bewusst ohne "Erklärung": Die Fehleranzeige wird ueber
      // Teilzeichenketten zurueckgesetzt, sonst raeumte das Haken-Setzen diese
      // Meldung mit weg.
      setDsgvoError("Bitte geben Sie den Ort an. Er gehört zur Unterschrift.");
      return;
    }
    if (!erklaerungAccepted) {
      setDsgvoError("Bitte bestätigen Sie die Erklärung des Arbeitnehmers.");
      return;
    }
    if (!dsgvoAccepted) {
      setDsgvoError(
        "Bitte stimmen Sie der Datenschutzerklärung zu, um den Fragebogen abzuschicken."
      );
      return;
    }

    // Nur Hoeflichkeit: Verbindlich prueft der Server gegen den Datenbankstand.
    // In einem zweiten Tab kann ein Dokument geloescht worden sein, waehrend
    // hier abgeschickt wird.
    if (fehlendeDokumente.length > 0) {
      const nurRv =
        fehlendeDokumente.length === 1 && fehlendeDokumente[0] === "RV_BEFREIUNG";
      setDokumenteFehler(
        nurRv
          ? RV_BEFREIUNG_HINWEIS
          : "Bitte laden Sie zuerst die fehlenden Pflichtunterlagen hoch: " +
              fehlendeDokumente.map((t) => documentTypeLabel(t)).join(", ") +
              "."
      );
      setDsgvoError("");
      return;
    }

    setDokumenteFehler("");
    setDsgvoError("");
    setShowConfirmDialog(true);
  };

  const formatDate = (dateStr: unknown): string => {
    if (!dateStr || typeof dateStr !== "string") return "—";
    try {
      return new Date(dateStr).toLocaleDateString("de-DE");
    } catch {
      return String(dateStr);
    }
  };

  const str = (val: unknown): string => {
    if (!val) return "—";
    return String(val);
  };

  /**
   * Ja/Nein — aber "—", solange die Frage unbeantwortet ist.
   *
   * Nicht `wert ? "Ja" : "Nein"`: Die Fragen des Beschaeftigungs-Schritts sind
   * dreiwertig. Ein noch nicht angeklicktes Feld als "Nein" auszuweisen, waere
   * eine Angabe, die der Mitarbeiter nie gemacht hat — und genau die soll er
   * hier ja pruefen.
   */
  const jaNein = (val: unknown): string => {
    if (val === true) return "Ja";
    if (val === false) return "Nein";
    return "—";
  };

  /**
   * Zahlenangabe — anders als `str` faellt die 0 hier nicht heraus.
   *
   * `str` prueft auf Wahrheitswert und liefert fuer 0 ein "—", worauf
   * `SummaryRow` die ganze Zeile verschluckt. Ein Freibetrag von 0 EUR oder ein
   * Grad der Behinderung von 0 ist aber eine Angabe, die die Person hier
   * wiederfinden und pruefen koennen muss.
   */
  const zahl = (val: unknown): string => {
    if (typeof val === "number") return Number.isFinite(val) ? String(val) : "—";
    if (typeof val === "string" && val.trim() !== "") return val;
    return "—";
  };

  /** Eine Beschaeftigungszeile als ein lesbarer Satzteil. */
  const beschreibeZeile = (z: BeschaeftigungEntry): string => {
    const teile: string[] = [];
    if (z.ende) {
      teile.push(`${formatDate(z.beginn)} – ${formatDate(z.ende)}`);
    } else {
      teile.push(`seit ${formatDate(z.beginn)}`);
    }
    if (z.art) teile.push(ART_LABELS[z.art] || z.art);
    if (typeof z.arbeitstage === "number") {
      teile.push(`${z.arbeitstage} Arbeitstage`);
    }
    if (z.entgeltUeberGrenze === true) teile.push("Entgelt über der Grenze");
    if (z.entgeltUeberGrenze === false) teile.push("Entgelt unter der Grenze");
    if (z.beiArbeitsagentur) teile.push("Meldung bei der Agentur für Arbeit");
    if (z.arbeitgeberName) teile.push(z.arbeitgeberName);
    return teile.join(" · ");
  };

  return (
    <form onSubmit={handleFinalSubmit} className="space-y-5">
      <Hinweis ton="info" titel="Bitte prüfen Sie Ihre Angaben">
        Mit „Ändern“ kommen Sie zum jeweiligen Schritt. Nach dem Absenden können
        Änderungen nur noch über die Personalabteilung vorgenommen werden.
      </Hinweis>

      {/* Einrichtung */}
      <SummarySection title="Einrichtung">
        <SummaryRow label="Einrichtung" value={organization.name} />
        <SummaryRow label="Mandantennummer" value={organization.mandantNumber} />
      </SummarySection>

      {/* Step 1: Persönliche Angaben */}
      <SummarySection title="Persönliche Angaben" aendern={aendernFuer?.("personal")}>
        <SummaryRow
          label="Anrede"
          value={SALUTATION_LABELS[str(d.salutation)] || str(d.salutation)}
        />
        {!!d.title && <SummaryRow label="Titel" value={str(d.title)} />}
        <SummaryRow label="Vorname" value={str(d.firstName)} />
        <SummaryRow label="Nachname" value={str(d.lastName)} />
        {!!d.birthName && (
          <SummaryRow label="Geburtsname" value={str(d.birthName)} />
        )}
        <SummaryRow label="Geburtsdatum" value={formatDate(d.birthDate)} />
        <SummaryRow label="Geburtsort" value={str(d.birthPlace)} />
        <SummaryRow label="Geburtsland" value={str(d.birthCountry)} />
        <SummaryRow
          label="Staatsangehörigkeit"
          value={str(d.nationality)}
        />
        <SummaryRow
          label="Familienstand"
          value={
            MARITAL_LABELS[str(d.maritalStatus)] || str(d.maritalStatus)
          }
        />
        {!!d.severelyDisabled && (
          <SummaryRow
            label="Schwerbehinderung"
            value={`Ja, GdB ${zahl(d.disabilityDegree)}`}
          />
        )}
      </SummarySection>

      {/* Step 2: Adresse
          Ohne `country`: Die Spalte steht in prisma/schema.prisma auf
          `@default("Deutschland")` und ist damit von Anfang an belegt. Sie
          wuerde jeden Abschnitt „belegt" nennen, auch einen, in dem nie
          jemand etwas eingetragen hat. */}
      {hatAngaben(
        d.street,
        d.houseNumber,
        d.zipCode,
        d.city,
        d.phone,
        d.mobile,
        d.emailPrivate
      ) && (
        <SummarySection title="Adresse & Kontakt" aendern={aendernFuer?.("address")}>
          <SummaryRow
            label="Strasse"
            value={`${str(d.street)} ${str(d.houseNumber)}`}
          />
          <SummaryRow
            label="PLZ / Ort"
            value={`${str(d.zipCode)} ${str(d.city)}`}
          />
          <SummaryRow label="Land" value={str(d.country)} />
          {!!d.phone && <SummaryRow label="Telefon" value={str(d.phone)} />}
          {!!d.mobile && <SummaryRow label="Mobil" value={str(d.mobile)} />}
          {!!d.emailPrivate && (
            <SummaryRow label="Private E-Mail" value={str(d.emailPrivate)} />
          )}
        </SummarySection>
      )}

      {/* Step 3: Bank */}
      {hatAngaben(d.iban, d.bic, d.bankName, d.accountHolder) && (
        <SummarySection title="Bankverbindung" aendern={aendernFuer?.("bank")}>
          <SummaryRow label="IBAN" value={str(d.iban)} />
          {!!d.bic && <SummaryRow label="BIC" value={str(d.bic)} />}
          {!!d.bankName && <SummaryRow label="Bank" value={str(d.bankName)} />}
          {!!d.accountHolder && (
            <SummaryRow label="Kontoinhaber" value={str(d.accountHolder)} />
          )}
        </SummarySection>
      )}

      {/* Step 4: Sozialversicherung */}
      {hatAngaben(
        d.socialSecurityNumber,
        d.healthInsuranceType,
        d.healthInsuranceName,
        d.parentStatus,
        // Das Altfeld zaehlt nur, wenn es TRUE ist: Die Spalte traegt in
        // prisma/schema.prisma ein `@default(false)` und ist damit ab dem
        // Anlegen des Datensatzes belegt. Als "false" waere sie eine
        // Konstante und kein Anzeichen dafuer, dass jemand gefragt wurde.
        d.minijobRvBefreiung === true || undefined
      ) && (
        <SummarySection title="Sozialversicherung" aendern={aendernFuer?.("social")}>
          {!!d.socialSecurityNumber && (
            <SummaryRow label="SV-Nummer" value={str(d.socialSecurityNumber)} />
          )}
          <SummaryRow
            label="Versicherungsart"
            value={
              INSURANCE_LABELS[str(d.healthInsuranceType)] ||
              str(d.healthInsuranceType)
            }
          />
          <SummaryRow
            label="Krankenkasse"
            value={str(d.healthInsuranceName)}
          />
          {/* `jaNein` statt `d.parentStatus ? "Ja" : "Nein"`: Wurde der Schritt
              gar nicht durchlaufen, ist die Elterneigenschaft unbeantwortet —
              ein hier gedrucktes "Nein" waere eine Angabe, die niemand gemacht
              hat. Die Elterneigenschaft entscheidet ueber den Zuschlag zur
              Pflegeversicherung. */}
          <SummaryRow
            label="Elterneigenschaft"
            value={jaNein(d.parentStatus)}
          />
          {/* Nur noch fuer Altvorgaenge: Wer Schritt 11 durchlaufen hat, sieht
              seine Entscheidung dort — zwei Antworten auf dieselbe Frage
              waeren ein Widerspruch in der eigenen Akte. */}
          {!d.rvEntscheidung && d.minijobRvBefreiung === true && (
            <SummaryRow
              label="RV-Befreiung (Minijob, frühere Erfassung)"
              value="Ja"
            />
          )}
        </SummarySection>
      )}

      {/* Step 5: Steuer */}
      {hatAngaben(
        d.taxId,
        d.taxClass,
        d.taxAllowance,
        d.childAllowance,
        d.religion
      ) && (
        <SummarySection title="Steuer" aendern={aendernFuer?.("tax")}>
          <SummaryRow label="Steuer-ID" value={str(d.taxId)} />
          <SummaryRow
            label="Steuerklasse"
            value={TAX_CLASS_LABELS[str(d.taxClass)] || str(d.taxClass)}
          />
          {/* Auf `!!` und `str` verzichtet: Beide werfen die 0 weg. Ein
              Freibetrag von 0 EUR ist aber eine bewusste Eintragung — und der
              einzige Ort, an dem die Person sie noch pruefen kann, ist diese
              Seite. */}
          <SummaryRow
            label="Freibetrag"
            value={
              zahl(d.taxAllowance) === "—" ? "—" : `${zahl(d.taxAllowance)} EUR`
            }
          />
          <SummaryRow
            label="Kinderfreibetrag"
            value={zahl(d.childAllowance)}
          />
          <SummaryRow
            label="Religion"
            value={RELIGION_LABELS[str(d.religion)] || str(d.religion)}
          />
        </SummarySection>
      )}

      {/* Step 6: Weitere Beschäftigung
          Die drei Grundfragen (`alsArbeitsuchendGemeldet`,
          `vorbeschaeftigungenVorhanden`, `auslandsbeschaeftigungVorhanden`)
          sind `Boolean?` ohne Vorgabe und werden von Schritt 6 immer
          mitgeschickt — sie sagen genau, ob der Schritt gelaufen ist. */}
      {hatAngaben(
        d.beschaeftigungsStatus,
        d.beschaeftigungsStatusSonstige,
        d.alsArbeitsuchendGemeldet,
        d.agenturFuerArbeit,
        d.mitLeistungsbezug,
        d.employerType,
        d.summeUeberGeringfuegigkeitsgrenze,
        d.vorbeschaeftigungenVorhanden,
        d.auslandsbeschaeftigungVorhanden,
        d.otherEmployerName,
        d.otherWeeklyHours,
        // Wie beim Altfeld oben: `hasOtherEmployment` traegt ein
        // `@default(false)` und zaehlt deshalb nur als TRUE.
        d.hasOtherEmployment === true || undefined
      ) && (
        <SummarySection title="Weitere Beschäftigung" aendern={aendernFuer?.("employment")}>
          <SummaryRow
            label="Status"
            value={
              d.beschaeftigungsStatus
                ? statusLabel(d.beschaeftigungsStatus as string)
                : "—"
            }
          />
          <SummaryRow
            label="Und zwar"
            value={str(d.beschaeftigungsStatusSonstige)}
          />
          <SummaryRow
            label="Bei der Agentur für Arbeit gemeldet"
            value={jaNein(d.alsArbeitsuchendGemeldet)}
          />
          <SummaryRow label="Agentur" value={str(d.agenturFuerArbeit)} />
          <SummaryRow
            label="Mit Leistungsbezug"
            value={jaNein(d.mitLeistungsbezug)}
          />
          <SummaryRow
            label="Weitere Beschäftigungen"
            value={jaNein(d.hasOtherEmployment)}
          />
          <SummaryRow
            label="Haupt-/Nebenarbeitgeber"
            value={
              EMPLOYER_TYPE_LABELS[str(d.employerType)] || str(d.employerType)
            }
          />
          <SummaryRow
            label="Summe über der Geringfügigkeitsgrenze"
            value={jaNein(d.summeUeberGeringfuegigkeitsgrenze)}
          />
          <SummaryRow
            label="Vorbeschäftigungen in diesem Jahr"
            value={jaNein(d.vorbeschaeftigungenVorhanden)}
          />
          <SummaryRow
            label="Tätigkeit im Ausland"
            value={jaNein(d.auslandsbeschaeftigungVorhanden)}
          />
          {/* Altfelder: seit AP 6 nicht mehr erhoben — die Tabelle „Weitere
              Beschäftigung“ hat sie abgeloest. Sie erscheinen nur noch, wenn ein
              alter Vorgang sie mitbringt; sonst blendet SummaryRow sie aus. */}
          <SummaryRow
            label="Arbeitgeber (frühere Erfassung)"
            value={str(d.otherEmployerName)}
          />
          <SummaryRow
            label="Wochenstunden (frühere Erfassung)"
            value={
              zahl(d.otherWeeklyHours) === "—"
                ? "—"
                : `${zahl(d.otherWeeklyHours)} Std.`
            }
          />
        </SummarySection>
      )}

      {/* Die drei Tabellen aus Abschnitt 4 der Checkliste. Nur zeigen, was
          wirklich eingetragen wurde — ein leerer Block sagt nichts. */}
      {beschaeftigungen.length > 0 && (
        <SummarySection title="Angegebene Beschäftigungen" aendern={aendernFuer?.("employment")}>
          {BESCHAEFTIGUNGS_KATEGORIEN.flatMap((kategorie) =>
            beschaeftigungen
              .filter((z) => z.kategorie === kategorie)
              .map((z, i) => (
                <SummaryRow
                  key={`${kategorie}-${i}`}
                  label={`${KATEGORIE_LABELS[kategorie]}, Eintrag ${i + 1}`}
                  value={beschreibeZeile(z)}
                />
              ))
          )}
        </SummarySection>
      )}

      {/* Step 7: Kinder — erfasst wird er innerhalb der Sozialversicherung,
          und `parentStatus` ist dort die Frage, die den Kinder-Block
          aufschliesst. Ist sie unbeantwortet, wurde nach Kindern nie gefragt;
          dann waere "Keine Kinder eingetragen." keine Zusammenfassung, sondern
          eine erfundene Auskunft. */}
      {hatAngaben(d.parentStatus, children) && (
        <SummarySection title="Kinder" aendern={aendernFuer?.("social")}>
          {children.length === 0 ? (
            <Zeile>Keine Kinder eingetragen.</Zeile>
          ) : (
            children.map((child, i) => (
              <SummaryRow
                key={i}
                label={`Kind ${i + 1}`}
                value={`${child.firstName} ${child.lastName || ""} (${formatDate(child.birthDate)})${child.taxAllowance ? " [KFB]" : ""}`}
              />
            ))
          )}
        </SummarySection>
      )}

      {/* Step 8: Bildung & Beruf */}
      {hatAngaben(d.highestSchoolDegree, d.highestProfessionalDegree) && (
        <SummarySection title="Bildung & Beruf" aendern={aendernFuer?.("education")}>
          <SummaryRow
            label="Höchster Schulabschluss"
            value={
              SCHOOL_DEGREE_LABELS[str(d.highestSchoolDegree)] ||
              str(d.highestSchoolDegree)
            }
          />
          <SummaryRow
            label="Höchste Berufsausbildung"
            value={
              PROFESSIONAL_DEGREE_LABELS[str(d.highestProfessionalDegree)] ||
              str(d.highestProfessionalDegree)
            }
          />
        </SummarySection>
      )}

      {/* Step 9: Masernschutz — bei der Vorlage MINIJOB ist der Schritt
          abgeschaltet, die Frage wird nie gestellt. Der Abschnitt behauptete
          trotzdem "Nach 1970 geboren: Nein" — und zwar auf der Seite, auf der
          die Person die Richtigkeit ihrer Angaben verbindlich erklaert.

          OB der Abschnitt erscheint, haengt weiterhin an den GESPEICHERTEN
          Angaben: Sie sind die einzige Spur davon, dass Schritt 9 ueberhaupt
          gelaufen ist. WAS er zeigt, kommt dagegen aus dem Geburtsdatum
          (`nach1970Geboren`, siehe oben) — sonst haenge auch die Nachweiszeile
          weiter am Altwert. */}
      {hatAngaben(d.bornAfter1971, d.masernschutzProvided) && (
        <SummarySection title="Masernschutz" aendern={aendernFuer?.("masern")}>
          <SummaryRow
            label="Nach dem 31.12.1970 geboren"
            value={jaNein(nach1970Geboren)}
          />
          {nach1970Geboren === true && (
            <SummaryRow
              label="Masernschutz vorhanden"
              value={jaNein(d.masernschutzProvided)}
            />
          )}
        </SummarySection>
      )}

      {/* Rentenversicherung — bewusst ohne Ziffer im Titel: Die Nummern oben
          stammen aus der alten festen Schrittfolge, in der es diesen Schritt
          noch nicht gab. Eine erfundene Nummer waere irrefuehrender als keine. */}
      {!!d.rvEntscheidung && (
        <SummarySection title="Rentenversicherung" aendern={aendernFuer?.("rente")}>
          <SummaryRow
            label="Entscheidung"
            value={rvEntscheidungLabel(d.rvEntscheidung as string)}
          />
          {d.rvMerkblattGelesen === true && (
            <SummaryRow label="Hinweise zur Rente gelesen" value="Ja" />
          )}
          {d.rvBindungBestaetigt === true && (
            <SummaryRow label="Bindungswirkung bestätigt" value="Ja" />
          )}
        </SummarySection>
      )}

      {/* ============================================= */}
      {/* Dokumenten-Upload */}
      {/* ============================================= */}
      {token && (
        <DocumentUpload
          token={token}
          hasChildren={children.length > 0}
          anzahlKinder={children.length}
          requiredDocuments={requiredDocuments}
          rvEntscheidung={rvEntscheidung}
          // Die vier Rohwerte, aus denen die bedingten Pflichten entstehen.
          // Bewusst roh und nicht als fertiger Wahrheitswert: Die Regeln liegen
          // in masernschutz.ts und required-documents.ts, und der Server ruft
          // beim Absenden dieselben Funktionen mit denselben Eingaben auf.
          geburtsdatum={geburtsdatum}
          organisationstyp={organization.type}
          aufenthaltstitelErforderlich={aufenthaltstitelErforderlich}
          healthInsuranceType={healthInsuranceType}
          antragErzeugbar={antragErzeugbar}
          onMissingChange={(missing) => {
            setFehlendeDokumente(missing);
            if (missing.length === 0) setDokumenteFehler("");
          }}
          // Der zweite Rueckkanal — er speist nur den Ausblick unten und darf
          // nichts sperren. Deshalb landet er auch nicht in
          // `fehlendeDokumente`, an dem `handleFinalSubmit` haengt.
          onNachzureichenChange={setOffeneNachreichbare}
        />
      )}

      {/* ============================================= */}
      {/* Nachreichbare Pflichten — der Ausblick vor der Abgabe */}
      {/* ============================================= */}
      {/* Der Kasten steht zwischen Upload und Erklaerung, also genau da, wo die
          Person von den Unterlagen zur verbindlichen Abgabe wechselt. Er
          wiederholt die Hinweistexte NICHT (die stehen oben an der jeweiligen
          Unterlage), sondern beantwortet die eine Frage, die die Upload-Karte
          offenlaesst: „Und wenn ich eine davon jetzt nicht habe?"

          Gezeigt wird nur, was WIRKLICH noch offen ist. Eine Aufzaehlung aller
          nachreichbaren Pflichten stuende auch dann noch da, wenn die Person
          gerade alles hochgeladen hat — und liesse sie unmittelbar vor der
          verbindlichen Abgabe glauben, sie habe etwas vergessen. Ist nichts
          mehr offen, verschwindet der Kasten. */}
      {token && offeneNachreichbare.length > 0 && (
        <Hinweis ton="wait" titel="Diese Nachweise fehlen noch – Sie dürfen sie nachreichen">
          <ul className="mb-2 ml-5 list-disc space-y-0.5">
            {offeneNachreichbare.map((typ) => (
              <li key={typ}>{documentTypeLabel(typ)}</li>
            ))}
          </ul>
          <p className="text-xs leading-relaxed">{NACHREICHEN_FOLGEN_HINWEIS}</p>
        </Hinweis>
      )}

      {/* ============================================= */}
      {/* Erklärung des Arbeitnehmers */}
      {/* ============================================= */}
      <div className="rounded-lg border-2 border-primary/30 bg-muted p-5">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-foreground">
          <svg
            className="h-5 w-5 text-primary"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
            />
          </svg>
          Erklärung des Arbeitnehmers
        </h3>
        <div className="mb-4 rounded-lg bg-card p-4 text-xs leading-relaxed text-foreground">
          {AKTUELLE_ERKLAERUNG.abschnitte.map((abschnitt, i) => (
            <div key={i} className="mb-3 last:mb-0">
              <p>{abschnitt.text}</p>
              {abschnitt.punkte && (
                <ul className="ml-4 mt-1 list-disc space-y-1 text-muted-foreground">
                  {abschnitt.punkte.map((punkt) => (
                    <li key={punkt}>{punkt}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>

        {/* Ort — wie auf dem Papierformular "Ort, Datum". Das Datum setzt der
            Server beim Absenden, damit es nicht manipulierbar ist. */}
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="erklaerungOrt"
              className="mb-1 block text-xs font-semibold text-foreground"
            >
              Ort <span className="text-destructive">*</span>
            </label>
            <input
              id="erklaerungOrt"
              type="text"
              value={erklaerungOrt}
              onChange={(e) => {
                setErklaerungOrt(e.target.value);
                if (dsgvoError.includes("Ort")) setDsgvoError("");
              }}
              maxLength={100}
              placeholder="z.B. Minden"
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div>
            <span className="mb-1 block text-xs font-semibold text-foreground">
              Datum
            </span>
            <p className="rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted-foreground">
              wird beim Absenden gesetzt
            </p>
          </div>
        </div>

        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={erklaerungAccepted}
            onChange={(e) => {
              setErklaerungAccepted(e.target.checked);
              if (e.target.checked && dsgvoError.includes("Erklärung"))
                setDsgvoError("");
            }}
            className="mt-0.5 h-5 w-5 rounded border-border text-primary focus:ring-primary"
          />
          <div>
            <span className="text-sm font-medium text-foreground">
              {AKTUELLE_ERKLAERUNG.bestaetigung}{" "}
              <span className="text-destructive">*</span>
            </span>
            <p className="text-xs text-muted-foreground">
              {AKTUELLE_ERKLAERUNG.unterschriftsersatz}
            </p>
          </div>
        </label>
      </div>

      {/* ============================================= */}
      {/* DSGVO */}
      {/* ============================================= */}
      <div className="rounded-lg border-2 border-primary/30 bg-muted p-5">
        <h3 className="mb-3 text-sm font-bold text-foreground">
          Datenschutzerklaerung und Einwilligung
        </h3>
        <div className="mb-4 max-h-40 overflow-y-auto rounded-lg bg-card p-4 text-xs leading-relaxed text-muted-foreground">
          <p className="mb-2">
            Ich erklaere mich damit einverstanden, dass meine im Rahmen dieses
            Personalfragebogens erhobenen personenbezogenen Daten zum Zwecke der
            Begruendung, Durchfuehrung und Beendigung des Arbeitsverhaeltnisses
            verarbeitet werden.
          </p>
          <p className="mb-2">
            Die Daten werden ausschliesslich für personalverwaltungsrelevante
            Zwecke verwendet und an die zustaendigen Stellen (Lohnbuchhaltung,
            Sozialversicherungstraeger, Finanzamt) weitergeleitet, soweit dies
            gesetzlich vorgeschrieben oder für die Durchfuehrung des
            Arbeitsverhaeltnisses erforderlich ist.
          </p>
          <p className="mb-2">
            Die Rechtsgrundlage für die Verarbeitung ist Art. 6 Abs. 1 lit. b
            DSGVO (Vertragserfuellung) sowie Art. 88 DSGVO i.V.m. §26 BDSG
            (Beschäftigtendatenschutz).
          </p>
          <p className="mb-2">
            Verantwortliche Stelle: {formatVerantwortlicheStelle(organization)}.
            Bei Fragen zum Datenschutz wenden Sie sich bitte an die
            Personalabteilung.
          </p>
          <p>
            Sie haben das Recht auf Auskunft, Berichtigung, Loeschung und
            Einschränkung der Verarbeitung Ihrer Daten gemäß Art. 15-18
            DSGVO.
          </p>
        </div>

        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={dsgvoAccepted}
            onChange={(e) => {
              setDsgvoAccepted(e.target.checked);
              if (e.target.checked && dsgvoError.includes("Datenschutz"))
                setDsgvoError("");
            }}
            className="mt-0.5 h-5 w-5 rounded border-border text-primary focus:ring-primary"
          />
          <div>
            <span className="text-sm font-medium text-foreground">
              Ich habe die Datenschutzerklaerung gelesen und stimme der
              Verarbeitung meiner Daten zu.{" "}
              <span className="text-destructive">*</span>
            </span>
            <p className="text-xs text-muted-foreground">
              Mit dem Absenden bestätigen Sie die Richtigkeit Ihrer Angaben.
            </p>
          </div>
        </label>
        {dokumenteFehler && (
          <p className="mt-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
            {dokumenteFehler}
          </p>
        )}
        {dsgvoError && (
          <p className="mt-2 text-xs text-destructive">{dsgvoError}</p>
        )}
      </div>

      <SchrittFuss
        onZurueck={onBack}
        laedt={saving}
        weiterText="Verbindlich absenden"
        sperrGrund={sperrGrund}
      />

      <BestaetigungsDialog
        offen={showConfirmDialog}
        onAbbrechen={() => setShowConfirmDialog(false)}
        onBestaetigen={() => {
          setShowConfirmDialog(false);
          onSubmit({
            ort: erklaerungOrt.trim(),
            version: AKTUELLE_ERKLAERUNG.version,
          });
        }}
        titel="Fragebogen absenden?"
        bestaetigenText="Jetzt absenden"
        abbrechenText="Noch einmal prüfen"
        gesperrt={saving}
        laeuftText="Wird gesendet …"
      >
        Danach können Änderungen nur noch über die Personalabteilung vorgenommen werden.
      </BestaetigungsDialog>
    </form>
  );
}
