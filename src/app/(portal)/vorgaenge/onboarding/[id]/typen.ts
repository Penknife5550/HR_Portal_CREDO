/**
 * Typen, Reiter und kleine reine Helfer der Onboarding-Detailseite.
 *
 * Aus `dashboard/[id]/detail-content.tsx` herausgeloest (UX-Umbau, Tag 0 des
 * Feinplans Onboarding, docs/module/ux-ui/onboarding-feinplan.md) — ohne
 * inhaltliche Aenderung.
 */

import type { OnboardingAktion, OnboardingRechte } from "@/lib/prozess/onboarding";
import type { AbteilungsUebersichtDaten, ErledigtVon, Fuehrungskraft } from "@/lib/abteilungsaufgaben";
import type { UnterlagenUebersicht } from "@/lib/unterlagen";
import type { FragebogenFortschritt } from "@/lib/fragebogen-steps";
import type { AusstattungsUebersicht } from "@/lib/ausstattung";

// =============================================
// Types
// =============================================

export interface User {
  userId: string;
  email: string;
  role: string;
  firstName: string;
  lastName: string;
}

export interface DocumentData {
  id: string;
  type: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  status: string;
  uploadedAt: string;
  /**
   * Ablauf eines befristeten Nachweises als ISO-Zeichenkette; `null`, wenn
   * keiner erfasst ist. Wird NIE mit formatDate() angezeigt: Die Spalte ist
   * `@db.Date`, kommt also als Mitternacht UTC herein — `toLocaleDateString()`
   * rechnet in die Ortszeit des Browsers und macht daraus westlich von
   * Greenwich den Vortag. Die Anzeige kommt deshalb ausschliesslich aus
   * `ablaufAmpel()` (src/lib/dokument-fristen.ts).
   */
  gueltigBis: string | null;
  /**
   * Ausdruecklich unbefristeter Nachweis (Paket 4, Z1; `Document.unbefristet`).
   * Kasten und Warnbalken reichen es an `nachweisLagen` weiter: Eine
   * unbefristete Art verdraengt jedes datierte Dokument derselben Art.
   * Optional, weil aeltere Antworten das Feld nicht tragen.
   */
  unbefristet?: boolean;
  /**
   * Name einer frei benannten Unterlage, die als SONSTIGES uebernommen wurde
   * (Paket 4, EP-6; `Document.bezeichnung`), etwa „Unterschriebener
   * RV-Antrag". Sonst null bzw. fehlend.
   */
  bezeichnung?: string | null;
}

/**
 * Was die Frist-Route (PATCH /api/onboarding/[id]/documents/[docId]) nach
 * einer Aenderung zurueckmeldet.
 */
export interface FristAenderung {
  gueltigBis: string | null;
  /**
   * Der Status NACH der Aenderung, sofern die Antwort ihn traegt. Eine
   * korrigierte, nicht abgelaufene Frist nimmt EXPIRED zurueck (UPLOADED);
   * fehlt das Feld, bleibt der bisherige Status stehen.
   */
  status?: string;
  /**
   * Das Kennzeichen „unbefristet" NACH der Aenderung (Paket 4, Z1), sofern die
   * Antwort es traegt. Ein gesetztes Datum nimmt es zurueck.
   */
  unbefristet?: boolean;
}

/**
 * Eine bestaetigte Fristaenderung in die geladene Dokumentliste uebernehmen —
 * Datum, Status und das Kennzeichen „unbefristet". Frueher nur das Datum: Nach
 * einer Korrektur stand bis zum Neuladen das Abzeichen „Abgelaufen" neben der
 * gruenen Ampel, obwohl der Server den Status laengst zurueckgenommen hatte.
 * Rein und exportiert fuer den Test.
 */
export function fristAenderungUebernehmen<
  T extends { id: string; gueltigBis: string | null; status: string },
>(dokumente: T[], docId: string, aenderung: FristAenderung): T[] {
  return dokumente.map((d) =>
    d.id === docId
      ? {
          ...d,
          gueltigBis: aenderung.gueltigBis,
          ...(aenderung.status ? { status: aenderung.status } : {}),
          ...(typeof aenderung.unbefristet === "boolean" ? { unbefristet: aenderung.unbefristet } : {}),
        }
      : d
  );
}

export interface ChecklistItemData {
  id: string;
  title: string;
  category: string;
  orderIndex: number;
  isCompleted: boolean;
  completedAt: string | null;
  completedBy: { firstName: string; lastName: string } | null;
  dueDate: string | null;
  /**
   * Zustaendigkeit als SCHLUESSEL („IT", „VORGESETZTER") seit Paket 5 — nie
   * roh anzeigen, sondern ueber den Namen aus `abteilungen.zeilen` bzw.
   * `abteilungLabel()`. Altbestand kann noch Freitext tragen.
   */
  assignee: string | null;
  notes: string | null;
  /** Hinweis aus der Vorlage; steht auch auf der Link-Seite und in der Mail. */
  description?: string | null;
  /** Kopie von `defaultDueDays` — Grundlage von `faelligAm`. */
  relativeDueDays?: number | null;
  /** Rueckmeldung der Abteilung ueber ihren Link. */
  abteilungKommentar?: string | null;
  abteilungKommentarAm?: string | null;
  /** Wer abgehakt hat (Portal-Benutzer oder Abteilung per Link). */
  erledigtVon?: ErledigtVon;
  /**
   * Faelligkeit (ISO): die gespeicherte, sonst die aus Vertragsbeginn und
   * `relativeDueDays` berechnete Vorschau. Kommt fertig vom Server.
   */
  faelligAm?: string | null;
  /**
   * Ausstattung & Zugaenge (Paket A3): `null` = aus der Checklisten-Vorlage,
   * sonst "AUSSTATTUNG" bzw. "HINWEIS". Die Detailroute laedt die Punkte per
   * `include`, die Spalten kommen ohne Routenaenderung mit.
   */
  herkunft?: string | null;
  /** Frist auf den Tag des Versands angehoben (Regel 14). */
  eilt?: boolean;
  /**
   * Von HR gestrichen (F2): Die Aufgabe ist zugleich `isCompleted`, zaehlt
   * aber NIRGENDS (`checklistFortschritt`) und laesst sich nicht abhaken.
   */
  entfaelltAm?: string | null;
}

export interface NoteData {
  id: string;
  content: string;
  createdAt: string;
  createdBy: { firstName: string; lastName: string };
}

export interface DetailData {
  id: string;
  /** Serverseitig gegen die Vorlage dieses Vorgangs berechnet. */
  fragebogenFortschritt: FragebogenFortschritt;
  /**
   * Die Pflicht-Dokumenttypen der Vorlage dieses Fragebogentyps, wie sie auch
   * das Absenden auswertet. Ausgangspunkt fuer den Kasten „Offene Nachweise" —
   * die bedingten Pflichten kommen erst in `effektivePflichtDokumente` dazu.
   */
  requiredDocuments: string[];
  displayId: string | null;
  email: string;
  firstName: string | null;
  lastName: string | null;
  status: string;
  questionnaireType: string;
  token: string;
  supervisorToken: string | null;
  supervisorEmail: string | null;
  /**
   * Ablauf des Vorgesetzten-Links (per Spread aus GET /api/onboarding/[id]).
   * Ist er vorbei, bietet die Karte „Vorgesetzten-Link" einen neuen an — sonst
   * sperrte `bereitZurPruefung` den Vorgang dauerhaft (wartet auf Modalitaeten,
   * die mit dem toten Link niemand mehr absenden kann).
   */
  supervisorTokenExpiresAt: string | null;
  /**
   * Ablauf des Fragebogen-Links (Pflichtfeld am Vorgang, per Spread aus GET
   * /api/onboarding/[id]). Danach weist `validateMagicToken` den Link ab;
   * der Adapter der Prozessleiste liest es (`src/lib/prozess/onboarding.ts`).
   */
  tokenExpiresAt: string;
  /** Letzte Erinnerung an die Person (Erinnerungslauf), per Spread. */
  lastEmployeeReminderAt?: string | null;
  invitedAt: string;
  submittedAt: string | null;
  /**
   * Zeitpunkt, zu dem die Fuehrungskraft die Modalitaeten abgesendet hat — die
   * zweite Spur neben `submittedAt` (src/lib/onboarding-spuren.ts). Kommt per
   * Spread aus GET /api/onboarding/[id].
   */
  supervisorSubmittedAt: string | null;
  /**
   * Die drei folgenden Felder kommen seit jeher per Spread aus
   * GET /api/onboarding/[id] (prisma/schema.prisma), waren hier aber nie
   * deklariert — deshalb zeigte der Abschluss-Schritt das Datum der
   * Fragebogen-Abgabe statt des Abschlusses.
   */
  reviewedAt: string | null;
  completedAt: string | null;
  /** Wann der Vorgesetzten-Link verschickt wurde (Anker der Erinnerung). */
  supervisorLinkSentAt: string | null;
  starterPacketSentAt: string | null;
  starterPacketSentCount: number;
  organization: {
    id: string;
    name: string;
    mandantNumber: string;
    betriebsnummer?: string | null;
    /**
     * `OrganizationType` — entscheidet ueber die Masernschutzpflicht
     * (Gemeinschaftseinrichtung ja/nein, siehe `src/lib/masernschutz.ts`).
     */
    type?: string | null;
  };
  /**
   * Arbeitsort (E-A10, per Spread aus GET /api/onboarding/[id]): die
   * Einrichtung, an der die Person arbeitet, wenn das nicht der Arbeitgeber
   * ist. `null` = wie Einrichtung. Bestimmt die Empfaenger der Aufgaben fuer
   * Abteilungen; der Mandant bleibt `organization`.
   */
  arbeitsortId: string | null;
  arbeitsort: { id: string; name: string; type: string } | null;
  personalData: {
    firstName: string | null;
    lastName: string | null;
    isComplete: boolean;
    currentStep: number;
    /** Entscheidung aus Schritt 11 — steuert, welcher Antrag erzeugt wird. */
    rvEntscheidung?: string | null;
    // Schritt 6 seit AP 5/6 — Status und Grundfragen zu weiteren Beschaeftigungen.
    beschaeftigungsStatus?: string | null;
    beschaeftigungsStatusSonstige?: string | null;
    alsArbeitsuchendGemeldet?: boolean | null;
    agenturFuerArbeit?: string | null;
    mitLeistungsbezug?: boolean | null;
    summeUeberGeringfuegigkeitsgrenze?: boolean | null;
    vorbeschaeftigungenVorhanden?: boolean | null;
    auslandsbeschaeftigungVorhanden?: boolean | null;
    // Persönliche Angaben
    salutation: string | null;
    title: string | null;
    birthName: string | null;
    birthDate: string | null;
    birthPlace: string | null;
    birthCountry: string | null;
    nationality: string | null;
    /**
     * Selbstauskunft aus Schritt 1. `null` heisst „noch nicht beantwortet" und
     * erzeugt KEINE Pflicht — siehe `PflichtEingaben` in required-documents.ts.
     */
    aufenthaltstitelErforderlich?: boolean | null;
    maritalStatus: string | null;
    severelyDisabled: boolean | null;
    disabilityDegree: number | null;
    // Adresse
    street: string | null;
    houseNumber: string | null;
    zipCode: string | null;
    city: string | null;
    country: string | null;
    phone: string | null;
    mobile: string | null;
    emailPrivate: string | null;
    // Bankverbindung
    iban: string | null;
    bic: string | null;
    bankName: string | null;
    accountHolder: string | null;
    // Sozialversicherung
    socialSecurityNumber: string | null;
    healthInsuranceName: string | null;
    healthInsuranceType: string | null;
    parentStatus: boolean | null;
    // Steuer
    taxId: string | null;
    taxClass: string | null;
    taxAllowance: number | null;
    childAllowance: number | null;
    religion: string | null;
    // Bildung
    highestSchoolDegree: string | null;
    highestProfessionalDegree: string | null;
    // Sonstiges
    hasOtherEmployment: boolean | null;
    otherEmployerName: string | null;
    otherWeeklyHours: number | null;
    employerType: string | null;
    hasMinijob: boolean | null;
    minijobRvBefreiung: boolean | null;
    // Masernschutz
    bornAfter1971: boolean | null;
    masernschutzProvided: boolean | null;
    // DSGVO
    dsgvoAccepted: boolean | null;
    dsgvoAcceptedAt: string | null;
    // Wahrheitsversicherung (Unterschriftsersatz)
    erklaerungAccepted: boolean | null;
    erklaerungAcceptedAt: string | null;
    erklaerungOrt: string | null;
    erklaerungIp: string | null;
    erklaerungUserAgent: string | null;
    erklaerungVersion: string | null;
    erklaerungPruefsumme: string | null;
    // Kinder
    children: {
      id: string;
      firstName: string;
      lastName: string | null;
      birthDate: string;
      taxAllowance: boolean;
    }[];
  } | null;
  supervisorData: {
    isComplete: boolean;
    currentStep: number;
    /**
     * Merker „Schritt Ausstattung & Zugänge im Formular" (Paket A2). Fortschritt
     * und Schrittzahl nur ueber `modalitaetenFortschritt`, das ihn liest;
     * `null`/fehlend = fuenf Schritte wie bisher.
     */
    mitAusstattung?: boolean | null;
    betriebsstaette: string | null;
    stellenbeschreibung: string | null;
    vertragsbeginn: string | null;
    befristet: boolean | null;
    befristungsart: string | null;
    vertragsende: string | null;
    befristungZweck: string | null;
    vertragsendeVoraussichtlich: string | null;
    befristungSachgrund: string | null;
    vollzeit: boolean | null;
    wochenstunden: number | null;
    tageProWoche: number | null;
    hauptarbeitgeberId: string | null;
    hauptarbeitgeberStunden: number | null;
    nebenarbeitgeberId: string | null;
    nebenarbeitgeberStunden: number | null;
    svPflichtig: boolean | null;
    minijob: boolean | null;
    ehrenamt: boolean | null;
    /**
     * Bestandsfelder. Ab KOSTENSTELLEN_AUFTEILUNG_V1 nur noch Lesequelle und
     * ausschliesslich Rueckfall, solange `kostenstellen` leer ist — die Maske
     * befuellt sie nicht mehr. Wer hier wieder direkt anzeigt, zeigt bei einem
     * geaenderten Bestandsvorgang die ALTE Kostenstelle an.
     */
    kostenstelle: string | null;
    kostenstelleAnteil: number | null;
    /** Die gepflegte Aufteilung; kommt aus dem `include` in /api/onboarding/[id]. */
    kostenstellen: { bezeichnung: string; anteil: number }[];
    kostenstellenBemerkung: string | null;
    probezeit: boolean | null;
    probezeitMonate: number | null;
    verguetungsmodell: string | null;
    entgeltgruppe: string | null;
    stufe: string | null;
    festgehalt: number | null;
    stundenlohn: number | null;
    bemerkungVerguetung: string | null;
    jahressonderzahlung: boolean | null;
    sonderzahlungProzent: number | null;
    sachbezuege: boolean | null;
    sachbezuegeBetrag: number | null;
    zulage: boolean | null;
    zulageBetrag: number | null;
    urlaubstageProJahr: number | null;
    masernschutzErforderlich: boolean | null;
    masernschutzVorArbeitsbeginn: boolean | null;
    zeiterfassung: boolean | null;
    zusatzvereinbarungen: string | null;
  } | null;
  documents: DocumentData[];
  checklistItems: ChecklistItemData[];
  notes: NoteData[];
  _count: { notes: number };
  /**
   * Karte „Aufgaben für Abteilungen" (Paket 5) — fehlt, solange die Route sie
   * nicht liefert (Bestandsstand, anderer Zweig).
   */
  abteilungen?: AbteilungsUebersichtDaten;
  /** Wirksame Fuehrungskraft des Vorgangs (Adresse aus den Modalitaeten). */
  fuehrungskraft?: Fuehrungskraft;
  /**
   * „Unterlagen nachfordern" (Paket 4) — fertig aus `unterlagenUebersichtLaden`
   * (src/lib/unterlagen.ts, `uebersichtBauen`). Karte, Kasten „Offene
   * Nachweise", Warnbalken, Reiter-Pille, Mini-Karte und Dokumentenliste lesen
   * nur hieraus; `loadData(true)` aktualisiert alle zugleich. Fehlt, solange
   * die Route es nicht liefert.
   */
  unterlagen?: UnterlagenUebersicht;
  /**
   * „Ausstattung & Zugänge“ (Paket A2) — fertig aus `ausstattungUebersichtLaden`
   * (src/lib/ausstattung.ts, `ausstattungsUebersichtBauen`). Nur fuer
   * HR_EDIT_ROLES, sonst `null` (Regel 16). Fehlt, solange die Route es nicht
   * liefert.
   */
  ausstattung?: AusstattungsUebersicht | null;
}

// =============================================
// Reiter
// =============================================

/**
 * Die Reiter der Detailseite (Feinplan Onboarding 3.3, F7). `id` ist der Wert
 * in der Adresse (`?tab=`), deutsch wie beim Vertragsende; `aliase` sind die
 * Namen, die frueher galten (Lesezeichen, `portalLink` aelterer Mails:
 * `?tab=dokumente`, die englischen Ids der alten Seite). „Vorgesetzter“ heisst
 * jetzt „Modalitäten“, „Fragebogen-Daten“ „Fragebogen“.
 *
 * Die Schritte der Prozessleiste oeffnen Reiter ueber
 * `ONBOARDING_SCHRITT_REITER` (`src/lib/prozess/onboarding.ts`) — ein Test
 * haelt beide gleich.
 */
export const TABS = [
  { id: "uebersicht", label: "Übersicht", aliase: ["overview"] },
  { id: "fragebogen", label: "Fragebogen", aliase: ["questionnaire", "fragebogen-daten"] },
  { id: "modalitaeten", label: "Modalitäten", aliase: ["supervisor", "vorgesetzter"] },
  { id: "dokumente", label: "Dokumente", aliase: ["documents"] },
  { id: "checkliste", label: "Checkliste", aliase: ["checklist"] },
  // Mailprotokoll des Vorgangs (nur HR_EDIT_ROLES, wie die Route).
  { id: "e-mails", label: "E-Mails", aliase: ["mails", "emails"] },
] as const;

export type TabId = (typeof TABS)[number]["id"];

/**
 * `?tab=` → Reiter: die Id oder ein frueherer Name, beides aus `TABS`
 * abgeleitet. Eine Map statt eines Objekts: `?tab=constructor` darf nicht auf
 * `Object.prototype` treffen.
 */
const REITER_AUS_SUCHE: ReadonlyMap<string, TabId> = new Map<string, TabId>(
  TABS.flatMap((t): [string, TabId][] => [[t.id, t.id], ...t.aliase.map((a): [string, TabId] => [a, t.id])]),
);

/**
 * Der Reiter aus `?tab=…` (die Suche der Adresse, mit oder ohne „?"), sonst
 * `null` — dann bleibt es bei „Übersicht". Unbekannte Werte werden ignoriert,
 * nie als Fehler gezeigt. „E-Mails“ nur mit Bearbeitungsrecht (der Reiter
 * fehlt sonst; die Route antwortet ohnehin 403).
 *
 * Gesetzt wird der Parameter etwa von `portalLink` der HR-Mails zu
 * „Unterlagen nachfordern" (`?tab=dokumente`) und vom Sammelmail-Link der
 * Ausstattung (`?tab=checkliste`).
 */
export function reiterAusSuche(suche: string, darfBearbeiten = true): TabId | null {
  const wert = new URLSearchParams(suche).get("tab");
  if (!wert) return null;
  const reiter = REITER_AUS_SUCHE.get(wert.trim().toLowerCase()) ?? null;
  if (reiter === "e-mails" && !darfBearbeiten) return null;
  return reiter;
}

/**
 * Handlungsschluessel des Adapters (`OnboardingAktion`) → Text des Knopfs bzw.
 * Menuepunkts. Was einen Dialog oeffnet, endet auf „…“ (Regel des
 * Seitenkopfs). Die Musterseite der Prozessleiste liest dieselbe Tabelle.
 */
/**
 * Rechte der Seite: die des Adapters und dazu `abhaken` (`CHECKLIST_ROLES`,
 * wie `PATCH …/checklist/[itemId]`) — der Adapter kennt die Checkliste nicht.
 */
export interface SeitenRechte extends OnboardingRechte {
  abhaken: boolean;
}

export const AKTION_TEXT: Record<OnboardingAktion, string> = {
  "modalitaeten-link-senden": "Modalitäten-Link senden …",
  "modalitaeten-link-neu-senden": "Neuen Modalitäten-Link senden …",
  "fragebogen-link-neu-senden": "Neuen Fragebogen-Link senden …",
  "fragebogen-link-kopieren": "Fragebogen-Link kopieren",
  "modalitaeten-link-kopieren": "Modalitäten-Link kopieren",
  pruefen: "Als geprüft markieren …",
  "abteilungen-informieren": "Abteilungen informieren …",
  "zur-checkliste": "Zur Checkliste",
  abschliessen: "Vorgang abschließen …",
  "csv-export": "CSV für LOGA",
  absagen: "Vorgang als abgesagt markieren …",
};
