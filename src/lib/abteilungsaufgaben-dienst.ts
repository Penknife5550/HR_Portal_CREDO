/**
 * CREDO HR-Portal – Abteilungsaufgaben: Versand, Uebersicht, Erinnerungen,
 * Fristen, Fuehrungskraft (Datenbankteil, nur Server)
 *
 * Die Regeln selbst stehen rein und getestet in src/lib/abteilungsaufgaben.ts.
 * Hier werden sie auf einen Vorgang angewandt — im Offboarding (Paket 1b) und,
 * ueber denselben Versandkern, im Onboarding (Paket 5,
 * src/lib/abteilungsaufgaben-onboarding.ts). Die Uebergaenge beim Abhaken
 * (Link der Abteilung und Portal) stehen in
 * src/lib/abteilungsaufgaben-uebergaenge.ts.
 *
 * Wer ruft was (Offboarding):
 *   POST /api/offboarding/[id]/department-links → abteilungsAktionAusfuehren
 *   GET  /api/offboarding/[id]                  → abteilungsUebersichtLaden
 *   PATCH /api/offboarding/[id]                 → letztenArbeitstagSperren,
 *                                                 faelligkeitenVerschieben,
 *                                                 fuehrungskraftAdresseFreigegeben
 *   POST /api/offboarding                       → fuehrungskraftAdresseFreigegeben
 *   POST /api/cron/offboarding-reminders        → erinnerungenSenden
 *   POST /api/offboarding/[id]/einstellung      → versandSperreNehmen(offboardingVersandBereich)
 *                                                 (A4, G26; src/lib/offboarding-ausgaben.ts)
 *
 * Empfaenger im Offboarding (seit A4, G12): der Arbeitsort am Austritt, sonst
 * die Einrichtung (`empfaengerEinrichtung`) — in Versand, Erinnerung,
 * Uebersicht und Karte; Mandant und Mailfeld `einrichtung` bleiben
 * `organizationId`. Seit S29 (G14) nennt die Uebersicht je Stelle die
 * Aufgaben, die nach der Information dazukamen (`nachInfoNeuZaehlen`:
 * Ruecknahme- und Sperraufgaben aus „Einstellung zuordnen …“) — einen
 * Nachtrag gibt es im Offboarding nicht, „Erneut senden“ nimmt sie mit.
 *
 * MODULKERN (Paket 5). Was je Modul verschieden ist, steckt in einem
 * `VersandModul` (Vorgang, Fuehrungskraft, gemeinsame Mailfelder, Zusatzfelder
 * je Schluessel) und in MODUL_KONFIG (Ereignisnamen, Link-Adresse, Protokoll).
 * Aufgaben laedt `aufgabenLaden` je Modul und bildet die Zustaendigkeit auf
 * `assigneeDepartment` ab (Onboarding: ChecklistItem.assignee). Links liegen
 * fuer beide Module in derselben Tabelle (offboardingId ODER onboardingId,
 * `LinkBereich` in -uebergaenge.ts). Der eigentliche Versand (informieren,
 * erneut senden, erinnern, Link erneuern, taeglicher Lauf) ist EIN Code fuer
 * beide Module. Nur im Onboarding (Ausstattung & Zugaenge, Paket A3) kommt
 * „Nachtrag senden“ dazu (Regel 10): eine Zuweisungsmail im Modus NACHTRAG
 * mit gleichem Token; die offene Aenderungsliste der Stelle
 * (`VersandModul.nachtraegeLaden`) geht in JEDE Zuweisungsmail mit und wird
 * bei SENT als gesendet markiert (F7). Im Offboarding fehlen Lader, Felder
 * und Aktion ganz. Ebenso nur im Onboarding: die Absage nach EXPIRED (E-A20,
 * `absage`) — eine Mail ohne Link an jede informierte Stelle (an die Adresse,
 * die informiert wurde, F16: `absageEmpfaenger`) mit ihren erledigten
 * Aufgaben (F17) und — seit A4 (G10) — den Stuecken, die sie laut Portal
 * noch ausgegeben hat (`VersandModul.absageAusgabenLaden`), einmal je Stelle
 * (`abgesagtAm`, F13, nur bei SENT).
 *
 * Ablauf eines Versands je Abteilung (Nachweis nur nach echtem Versand):
 *   1. Link anlegen bzw. anpassen (Token nur beim Anlegen oder bei
 *      ausdruecklicher Erneuerung), Gueltigkeit ggf. verlaengern.
 *   2. Mail ueber triggerWebhooks — NACH dem Schreiben des Links, damit die
 *      Mail nie einen Token enthaelt, den es nicht gibt.
 *   3. Ergebnis am Link festhalten: SENT/WEBHOOK setzen sentAt (einmal) und
 *      lastSentAt (WEBHOOK nur im Offboarding, siehe webhookAktiv),
 *      FAILED/SKIPPED nur lastSendStatus/-Detail — mit NEUEM Token
 *      zusaetzlich sentAt = null (der neue Link ist nie angekommen). Laeuft die
 *      Anfrage in einen Proxy-Timeout, steht der Stand trotzdem je Link in der
 *      Datenbank und die Karte zeigt ihn beim naechsten Laden.
 *
 * Doppelversand-Sperre: prozesslokal je Vorgang (wie laufendeVersendungen im
 * Dokumentenpaket) — fuer die HR-Aktionen UND den taeglichen Lauf — plus eine
 * Sperrzeit von 10 Minuten je Link fuer Erinnern und Erneut senden. Beides
 * traegt nur, solange das Portal als EIN Container laeuft; beim waagerechten
 * Skalieren durch eine gemeinsame Ablage ersetzen.
 */

import crypto from "crypto";
import type { OffboardingDepartmentLink, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { triggerWebhooks } from "@/lib/webhooks";
import { webhooksGesperrt } from "@/lib/ereignis-liste";
import { abteilungsAufgabenLink, offboardingMailFelder } from "@/lib/offboarding-mail";
import { onboardingAufgabenLink } from "@/lib/onboarding-abteilung-mail";
import { canAccessProcess, HR_EDIT_ROLES, type SessionPayload } from "@/lib/permissions";
import { ladeErlaubteDomains, empfaengerFreigegeben } from "@/lib/empfaenger-allowlist";
import {
  ABTEILUNGS_AUDIT,
  MELDUNGEN,
  absageEmpfaenger,
  absageInformiert,
  absageOffen,
  abteilungsReihenfolge,
  abteilungsZeilenBauen,
  adresseGleich,
  aufgabenlisteMailFelder,
  berichtMeldung,
  eiltDeckeln,
  empfaengerAufloesen,
  empfaengerEinrichtung,
  erinnerungsMerkerSetzen,
  erinnerungsStufe,
  erledigteListeMailFelder,
  erledigtVonBestimmen,
  faelligkeitVerschoben,
  grundText,
  gueltigBis,
  httpStatusAusBericht,
  istFuehrungskraft,
  istLinkAbteilung,
  linkAnzeige,
  meldungNachweisFehlt,
  nachInfoNeuZaehlen,
  nachtragAnzahl,
  sperrzeitBis,
  stufeBerechnen,
  stufenMailFelder,
  verlaengerungNoetig,
  versandEntscheidung,
  versandStatusAusErgebnis,
  type AbteilungsAktion,
  type AbteilungsKonfig,
  type AbteilungsModul,
  type AbteilungsUebersichtDaten,
  type Anzeige,
  type BerichtEintrag,
  type DienstAntwort,
  type Empfaenger,
  type ErinnerungsStufe,
  type ErledigtVon,
  type Fuehrungskraft,
  type FuehrungskraftDaten,
  type FuehrungskraftQuelle,
  type Grund,
  type LinkVersandErgebnis,
  type StufenBerechnung,
  type VersandBericht,
} from "@/lib/abteilungsaufgaben";
import { abteilungsAktionSchema, type AbteilungsAktionInput } from "@/lib/validations/abteilungsaufgaben";
import {
  KEINE_ANGABEN,
  LEERER_NACHTRAG,
  angabenMailFelder,
  nachtragMailFelder,
  type AngabenFuerStelle,
} from "@/lib/ausstattung";
import {
  ausstattungZuAufgabenLaden,
  bemerkungFuerStelle,
  type AusstattungZuAufgabe,
  type OffeneAenderungen,
} from "@/lib/ausstattung-daten";
import {
  auditBezug,
  linkBereichWhere,
  linkEindeutig,
  linksSperren,
  type LinkBereich,
} from "@/lib/abteilungsaufgaben-uebergaenge";
import { ausgabenListeMailFelder, type MailStueck } from "@/lib/ausgaben";

// =============================================
// Konstanten
// =============================================

/** Status, in denen der Vorgang keine Abteilungen mehr anschreibt. */
export const OFFBOARDING_ENDSTATUS = ["COMPLETED", "CANCELLED"] as const;

export function vorgangBeendet(status: string): boolean {
  return (OFFBOARDING_ENDSTATUS as readonly string[]).includes(status);
}

/**
 * Absage an die informierten Stellen (Onboarding, E-A20). Laeuft ueber
 * triggerWebhooks, steht aber in EVENTS_OHNE_WEBHOOK (F18): nur Mail, nie ein
 * Webhook — die Payload nennt erledigte Aufgaben und die Person.
 */
export const ONBOARDING_ABSAGE_EVENT = "onboarding-department-abgesagt";

/** Was je Modul fest ist (Ereignisse, Link-Adresse, Protokoll, Log). */
interface ModulKonfig {
  /**
   * `abgesagt` nur im Onboarding (Absage nach EXPIRED, E-A20); im Offboarding
   * `null` — dort gibt es die Aktion nicht (das Schema kennt sie nicht).
   */
  events: { zugewiesen: string; erinnerung: string; abgesagt: string | null };
  linkUrl: (token: string) => string;
  /**
   * `token` im Payload von *-department-assigned: Im Offboarding lesen
   * Webhook-Abnehmer das Feld seit jeher (bleibt). Im Onboarding nicht — der
   * Link genuegt (Datensparsamkeit, Entwurf Paket 5).
   */
  tokenImPayload: boolean;
  auditErinnertCron: string;
  logPraefix: string;
}

const MODUL_KONFIG: Record<AbteilungsModul, ModulKonfig> = {
  OFFBOARDING: {
    events: { zugewiesen: "offboarding-department-assigned", erinnerung: "offboarding-reminder", abgesagt: null },
    linkUrl: abteilungsAufgabenLink,
    tokenImPayload: true,
    auditErinnertCron: ABTEILUNGS_AUDIT.ERINNERT_CRON,
    logPraefix: "[Offboarding-Reminders]",
  },
  ONBOARDING: {
    events: {
      zugewiesen: "onboarding-department-assigned",
      erinnerung: "onboarding-department-reminder",
      abgesagt: ONBOARDING_ABSAGE_EVENT,
    },
    linkUrl: onboardingAufgabenLink,
    tokenImPayload: false,
    auditErinnertCron: ABTEILUNGS_AUDIT.ERINNERT_CRON_ONBOARDING,
    logPraefix: "[Onboarding-Abteilungs-Erinnerungen]",
  },
};

/** Link-Adresse eines Tokens im jeweiligen Modul (Mail und „Link kopieren"). */
export function modulLinkUrl(modul: AbteilungsModul, token: string): string {
  return MODUL_KONFIG[modul].linkUrl(token);
}

/**
 * Felder des Vorgangs, die Versand und Mails brauchen. `arbeitsortId` (A4,
 * G12): Empfaenger der Aufgaben ist der Arbeitsort am Austritt, sonst die
 * Einrichtung (`empfaengerEinrichtung`); das Mailfeld `einrichtung` und der
 * Mandant bleiben `organizationId`.
 */
const VORGANG_AUSWAHL = {
  id: true,
  displayId: true,
  organizationId: true,
  arbeitsortId: true,
  status: true,
  employeeFirstName: true,
  employeeLastName: true,
  lastWorkingDay: true,
  supervisorEmail: true,
  supervisorName: true,
  organization: { select: { name: true, mandantNumber: true } },
  zeugnisBewertung: { select: { supervisorEmail: true, supervisorName: true } },
  contractEnd: { select: { supervisorEmail: true } },
} satisfies Prisma.OffboardingProcessSelect;

type VorgangFuerVersand = Prisma.OffboardingProcessGetPayload<{ select: typeof VORGANG_AUSWAHL }>;

const AUFGABEN_AUSWAHL = {
  id: true,
  title: true,
  category: true,
  orderIndex: true,
  dueDate: true,
  isCompleted: true,
  assigneeDepartment: true,
  description: true,
} satisfies Prisma.OffboardingChecklistItemSelect;

const ONBOARDING_AUFGABEN_AUSWAHL = {
  id: true,
  title: true,
  category: true,
  orderIndex: true,
  dueDate: true,
  isCompleted: true,
  assignee: true,
  description: true,
  // Ausstattung & Zugaenge (Paket A3): Herkunft, „Eilt“ (Regel 14) und
  // „entfällt“ (F2) — die Spalten gibt es nur im Onboarding.
  herkunft: true,
  eilt: true,
  entfaelltAm: true,
} satisfies Prisma.ChecklistItemSelect;

/** Eine Aufgabe fuer den Versand — Zustaendigkeit in beiden Modulen als `assigneeDepartment`. */
export interface AufgabeFuerVersand {
  id: string;
  title: string;
  category: string;
  orderIndex: number;
  dueDate: Date | null;
  isCompleted: boolean;
  assigneeDepartment: string | null;
  description: string | null;
  /**
   * Nur im Onboarding (Paket A3): `null` = Vorlage, sonst "AUSSTATTUNG" oder
   * "HINWEIS". Im Offboarding fehlen die vier Felder ganz.
   */
  herkunft?: string | null;
  /** Frist auf heute angehoben (Regel 14): „(eilt)“ in der Liste, `eiltDeckeln`. */
  eilt?: boolean;
  /** Gestrichen bzw. abgewaehlt (F2) — zaehlt als erledigt, steht in keiner Liste. */
  entfaellt?: boolean;
  /** Bemerkung zur Position mit Beschriftung nach Herkunft (Regel 8). */
  bemerkung?: { text: string; label: string } | null;
}

/**
 * Aufgaben eines Vorgangs (sortiert nach der Reihenfolge der Vorlage; die Kategorie entscheidet nur bei Gleichstand). Im
 * Onboarding heisst die Spalte `assignee` — sie wird hier auf
 * `assigneeDepartment` abgebildet, damit Versand und Regeln nur einen Namen
 * kennen.
 *
 * Im Onboarding dazu Herkunft, „Eilt“ und „entfällt“ und — nur, wenn
 * Aufgaben aus „Ausstattung & Zugänge“ dabei sind — die Bemerkungen ueber
 * `ausstattungZuAufgabenLaden`. Ohne solche Aufgaben fragt sie die
 * Ausstattungstabellen nicht ab.
 */
export async function aufgabenLaden(
  modul: AbteilungsModul,
  vorgangId: string,
  nurOffen = false,
): Promise<AufgabeFuerVersand[]> {
  const orderBy = [{ orderIndex: "asc" as const }, { category: "asc" as const }];
  const offen = nurOffen ? { isCompleted: false } : {};
  if (modul === "OFFBOARDING") {
    return prisma.offboardingChecklistItem.findMany({
      where: { offboardingId: vorgangId, ...offen },
      select: AUFGABEN_AUSWAHL,
      orderBy,
    });
  }
  const zeilen = await prisma.checklistItem.findMany({
    where: { onboardingId: vorgangId, ...offen },
    select: ONBOARDING_AUFGABEN_AUSWAHL,
    orderBy,
  });
  const ausAusstattung = zeilen.filter((z) => z.herkunft != null).map((z) => z.id);
  const zuordnung =
    ausAusstattung.length > 0
      ? await ausstattungZuAufgabenLaden(prisma, ausAusstattung)
      : new Map<string, AusstattungZuAufgabe>();
  return zeilen.map(({ assignee, herkunft, eilt, entfaelltAm, ...rest }) => ({
    ...rest,
    assigneeDepartment: assignee,
    herkunft: herkunft ?? null,
    eilt: eilt === true,
    entfaellt: entfaelltAm != null,
    // Nur fuer die Stelle der Zeile (Regel 8) — eine nach einem Stellenwechsel
    // zurueckgebliebene entfallene Aufgabe traegt sie nicht weiter.
    bemerkung: bemerkungFuerStelle(zuordnung.get(rest.id), assignee),
  }));
}

// =============================================
// Fuehrungskraft
// =============================================

export interface FuehrungskraftQuellen {
  supervisorEmail?: string | null;
  supervisorName?: string | null;
  zeugnisBewertung?: { supervisorEmail: string | null; supervisorName: string | null } | null;
  contractEnd?: { supervisorEmail: string | null } | null;
}

// Die Typen stehen in der reinen Datei (die Oberflaeche braucht sie) und
// werden hier fuer die bisherigen Importe weitergereicht.
export type { Fuehrungskraft, FuehrungskraftQuelle };

/**
 * Wer ist die Fuehrungskraft dieses Austritts? In dieser Reihenfolge:
 *   1. im Vorgang hinterlegt (Neuer Austritt / Tab Übersicht / Vertragsende)
 *   2. aus der Zeugnis-Bewertung desselben Austritts
 *   3. aus dem Vertragsende, aus dem der Austritt entstand (Altbestand vor 1b)
 * Der Name folgt der Quelle der Adresse. Ohne Adresse: alles null.
 */
export function fuehrungskraftErmitteln(v: FuehrungskraftQuellen): Fuehrungskraft {
  const eigene = v.supervisorEmail?.trim();
  if (eigene) return { email: eigene, name: v.supervisorName?.trim() || null, quelle: "VORGANG" };
  const zeugnis = v.zeugnisBewertung?.supervisorEmail?.trim();
  if (zeugnis) {
    return { email: zeugnis, name: v.zeugnisBewertung?.supervisorName?.trim() || null, quelle: "ZEUGNIS" };
  }
  const vertragsende = v.contractEnd?.supervisorEmail?.trim();
  if (vertragsende) return { email: vertragsende, name: null, quelle: "VERTRAGSENDE" };
  return { email: null, name: null, quelle: null };
}

/**
 * Darf an diese Adresse der Fuehrungskraft geschrieben werden?
 *
 * Dieselbe Freigabeliste wie das Dokumentenpaket (Einstellungen → SMTP,
 * src/lib/empfaenger-allowlist.ts): leere Liste = keine Einschraenkung.
 * Adressen, die das Portal schon kennt (bisheriger Wert im Vorgang, Zeugnis-
 * Bewertung, Vertragsende), sind immer erlaubt — die Pruefung gilt der FREI
 * EINGETIPPTEN Adresse. Aufrufer: POST /api/offboarding und PATCH
 * /api/offboarding/[id], seit der Durchsicht 09/2026 auch POST /api/onboarding
 * (Anlage mit Fuehrungskraft) und POST /api/onboarding/[id]/supervisor-link,
 * seit 10/2026 POST /api/offboarding/[id]/zeugnis-bewertung (deren Adresse
 * ist Quelle „ZEUGNIS" in `fuehrungskraftErmitteln`) — jeweils VOR dem
 * Speichern und vor jeder Mail; nein = 409 mit
 * MELDUNGEN.FUEHRUNGSKRAFT_NICHT_FREIGEGEBEN.
 */
export async function fuehrungskraftAdresseFreigegeben(
  email: string,
  bekannteAdressen: ReadonlyArray<string | null | undefined> = [],
): Promise<boolean> {
  if (bekannteAdressen.some((b) => !!b && adresseGleich(b, email))) return true;
  const domains = await ladeErlaubteDomains();
  return empfaengerFreigegeben({ empfaenger: email, empfaengerVorgang: "", domains });
}

// =============================================
// Kleine Helfer
// =============================================

/**
 * Ist fuer das Ereignis ein aktiver Webhook eingetragen? Grundlage der
 * WEBHOOK-Regel (`versandStatusAusErgebnis`): SKIPPED wegen deaktivierter
 * Portal-Vorlage zaehlt dann als zugestellt.
 *
 * Ereignisse aus EVENTS_OHNE_WEBHOOK liefern sofort `false`, ohne Abfrage
 * (E-A16, Feinplan F1): triggerWebhooks ruft fuer sie keinen Webhook auf, ein
 * dort eingetragener Webhook uebernimmt also nichts. Das betrifft die
 * Onboarding-Ereignisse — die WEBHOOK-Regel gilt damit nur noch im
 * Offboarding, und im Onboarding bleibt ein SKIPPED wegen deaktivierter
 * Vorlage sichtbar „nicht versendet" (`sentAt` bleibt null, keine Erinnerung
 * an einen Link, den nie jemand bekommen hat).
 */
async function webhookAktiv(event: string): Promise<boolean> {
  if (webhooksGesperrt(event)) return false;
  try {
    return (await prisma.webhookConfig.count({ where: { event, isActive: true } })) > 0;
  } catch {
    return false;
  }
}

/** Alle Eintraege aus Einstellungen → Abteilungen (auch deaktivierte). */
export async function konfigsLaden(): Promise<AbteilungsKonfig[]> {
  return prisma.departmentConfig.findMany({
    select: { departmentKey: true, departmentName: true, email: true, organizationId: true, isActive: true },
  });
}

/** Protokoll nach dem Versand — ein Fehler hier darf den Versand nicht ungeschehen melden. */
async function protokollieren(
  modul: VersandModul,
  userId: string | null,
  action: string,
  details: Record<string, unknown>,
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        ...auditBezug(modul),
        action,
        details: details as Prisma.InputJsonValue,
      },
    });
  } catch (err) {
    console.error(
      `[Abteilungsaufgaben] Protokolleintrag ${action} fuer ${modul.vorgangId} fehlgeschlagen — der Versand ist trotzdem erfolgt:`,
      err instanceof Error ? err.message : err,
    );
  }
}

// =============================================
// Versandkontext
// =============================================

/**
 * Was der Versandkern von einem Vorgang braucht — je Modul gebaut
 * (offboardingVersandModul hier, onboardingVersandModul in
 * abteilungsaufgaben-onboarding.ts). Ist zugleich der `LinkBereich`
 * (modul + vorgangId) fuer die Link-Tabelle.
 */
export interface VersandModul extends LinkBereich {
  displayId: string;
  /**
   * Einrichtung, an der die Empfaenger aufgeloest werden (empfaengerFuer):
   * in BEIDEN Modulen der Arbeitsort, sonst die Einrichtung des Vorgangs
   * (`empfaengerEinrichtung`; Onboarding E-A10, Offboarding seit A4 G12 —
   * dort setzt ihn nur die Zuordnung einer Einstellung derselben Einrichtung,
   * solange keine Stelle informiert ist). NIE fuer eine Zugriffspruefung —
   * der Mandant ist immer die Einrichtung des Vorgangs (canAccessProcess mit
   * dessen organizationId).
   */
  organizationId: string;
  fuehrungskraft: FuehrungskraftDaten;
  /** Gemeinsamer Teil JEDES Payloads (offboardingMailFelder bzw. onboardingAbteilungsMailFelder). */
  mailFelder: Record<string, unknown>;
  /**
   * Zusatzfelder der Zuweisungsmail je Schluessel. Offboarding: keine.
   * Onboarding: zusatzWerte (Datensparsamkeit; nicht erlaubte Felder fehlen ganz).
   */
  zusatzFelder: (departmentKey: string) => Record<string, unknown>;
  /**
   * Nur Onboarding (Ausstattung & Zugaenge, Regel 7): laedt Angaben und
   * Hinweis je Stelle (`angabenJeStelleLaden`) fuer den Infokasten der
   * Zuweisungsmail. Fehlt der Lader (Offboarding), fehlen `angaben` und
   * `angaben_html` im Payload GANZ — die Offboarding-Payload bleibt Byte fuer
   * Byte gleich. Im Onboarding stehen beide immer da ("" ohne Angaben).
   */
  angabenLaden?: () => Promise<ReadonlyMap<string, AngabenFuerStelle>>;
  /**
   * Nur Onboarding (Ausstattung & Zugaenge, Regel 10): laedt die offene
   * Aenderungsliste je Stelle (`offeneAenderungenLaden`). Fehlt der Lader
   * (Offboarding), fehlen `nachtrag*` und `hat_offene_aufgaben` im Payload
   * GANZ, und die Aktion `nachtrag` gibt es nicht. Im Onboarding nimmt JEDE
   * Zuweisungsmail die offenen Eintraege ihrer Stelle mit (F7).
   */
  nachtraegeLaden?: () => Promise<ReadonlyMap<string, OffeneAenderungen>>;
  /**
   * Nur Onboarding (Ausstattung & Zugaenge, Stufe 2 – A4, G10): laedt die noch
   * ausgegebenen Stuecke (AUSGEGEBEN, VERBLEIBT) je ausgebender Stelle
   * (`aktiveAusgabenJeStelleLaden`) fuer die Absage-Mail. Gelesen nur von der
   * Aktion `absage` und nur, wenn eine Stelle noch eine Absage bekommt. Die
   * Felder `ausgaben_liste*`/`hat_ausgaben` stehen in der Absage immer (ohne
   * Stueck bzw. ohne Lader ""); die Absage gibt es nur im Onboarding.
   */
  absageAusgabenLaden?: () => Promise<ReadonlyMap<string, ReadonlyArray<AbsageStueck>>>;
}

/** Ein Stueck der Absage-Liste (`ausgabenListeMailFelder`). */
export type AbsageStueck = MailStueck & { bezeichnung: string };

/**
 * Der Bereich eines Austritts fuer Link-Tabelle und Versandsperre
 * (`versandSperreNehmen`). Die schreibenden Aktionen am Austritt aus
 * src/lib/offboarding-ausgaben.ts (Einstellung zuordnen, loesen …) nehmen
 * damit DIESELBE Sperre wie „Abteilungen informieren“ und der taegliche Lauf
 * (A4, G26) — sonst pruefte die Zuordnung „keine Stelle informiert“, waehrend
 * gerade an die Stellen der alten Einrichtung geschrieben wird.
 */
export function offboardingVersandBereich(offboardingId: string): LinkBereich {
  return { modul: "OFFBOARDING", vorgangId: offboardingId };
}

function offboardingVersandModul(vorgang: VorgangFuerVersand): VersandModul {
  return {
    ...offboardingVersandBereich(vorgang.id),
    displayId: vorgang.displayId,
    // A4 (G12): Arbeitsort am Austritt, sonst die Einrichtung.
    organizationId: empfaengerEinrichtung(vorgang),
    fuehrungskraft: fuehrungskraftErmitteln(vorgang),
    mailFelder: offboardingMailFelder(vorgang),
    zusatzFelder: () => ({}),
  };
}

export interface VersandKontext {
  modul: VersandModul;
  aufgaben: AufgabeFuerVersand[];
  links: Map<string, OffboardingDepartmentLink>;
  konfigs: AbteilungsKonfig[];
  webhook: { zugewiesen: boolean; erinnerung: boolean };
  jetzt: Date;
  /**
   * Abteilungen, an die eine Mail hinausging, deren Ergebnis aber nicht am
   * Link gespeichert werden konnte (Datenbankfehler NACH dem Versand). Die
   * Antwort warnt davor, erneut zu senden (Muster Dokumentenpaket: SENT mit
   * lauter Warnung statt 500, das zum Doppelversand verleitete).
   */
  warnungen: string[];
  /**
   * Angaben und Hinweis je Stelle fuer die Zuweisungsmail (nur Onboarding,
   * `VersandModul.angabenLaden`). Fehlt im Offboarding und im taeglichen
   * Lauf (der verschickt nur Erinnerungen, und die tragen keine Angaben).
   */
  angaben?: ReadonlyMap<string, AngabenFuerStelle>;
  /**
   * Offene Aenderungsliste je Stelle (nur Onboarding, `VersandModul.nachtraegeLaden`),
   * gelesen beim Laden des Kontexts — unter der Versandsperre, die auch die
   * HR-Karte nimmt (F6). Fehlt im Offboarding und im taeglichen Lauf.
   */
  nachtraege?: ReadonlyMap<string, OffeneAenderungen>;
}

/** Aufgaben, Links, Einstellungen und Webhook-Stand eines Vorgangs laden. */
export async function versandKontextLaden(modul: VersandModul, jetzt: Date): Promise<VersandKontext> {
  const events = MODUL_KONFIG[modul.modul].events;
  const [aufgaben, links, konfigs, zugewiesen, erinnerung, angaben, nachtraege] = await Promise.all([
    aufgabenLaden(modul.modul, modul.vorgangId),
    prisma.offboardingDepartmentLink.findMany({ where: linkBereichWhere(modul) }),
    konfigsLaden(),
    webhookAktiv(events.zugewiesen),
    webhookAktiv(events.erinnerung),
    modul.angabenLaden ? modul.angabenLaden() : Promise.resolve(undefined),
    modul.nachtraegeLaden ? modul.nachtraegeLaden() : Promise.resolve(undefined),
  ]);
  return {
    modul,
    aufgaben,
    links: new Map(links.map((l) => [l.departmentKey, l])),
    konfigs,
    webhook: { zugewiesen, erinnerung },
    jetzt,
    warnungen: [],
    ...(angaben ? { angaben } : {}),
    ...(nachtraege ? { nachtraege } : {}),
  };
}

function aufgabenVon(ctx: VersandKontext, key: string): AufgabeFuerVersand[] {
  return ctx.aufgaben.filter((a) => a.assigneeDepartment === key);
}

function offeneVon(ctx: VersandKontext, key: string): AufgabeFuerVersand[] {
  return aufgabenVon(ctx, key).filter((a) => !a.isCompleted);
}

function empfaengerFuer(ctx: VersandKontext, key: string): Empfaenger {
  return empfaengerAufloesen({
    departmentKey: key,
    organizationId: ctx.modul.organizationId,
    konfigs: ctx.konfigs,
    fuehrungskraft: ctx.modul.fuehrungskraft,
  });
}

function uebersprungen(
  key: string,
  name: string,
  email: string | null,
  grund: Grund,
  detail?: string | null,
  neuerLink?: boolean,
): BerichtEintrag {
  return {
    departmentKey: key,
    departmentName: name,
    email,
    grund,
    ...(detail ? { detail } : {}),
    ...(neuerLink ? { neuerLink: true } : {}),
  };
}

function eintragAusErgebnis(
  link: OffboardingDepartmentLink,
  v: LinkVersandErgebnis,
  neuerLink: boolean,
): BerichtEintrag {
  if (v.erfolgreich) {
    return {
      departmentKey: link.departmentKey,
      departmentName: link.departmentName,
      email: link.email,
      status: v.status === "WEBHOOK" ? "WEBHOOK" : "SENT",
      ...(neuerLink ? { neuerLink: true } : {}),
    };
  }
  return uebersprungen(
    link.departmentKey,
    link.departmentName,
    link.email,
    v.status === "FAILED" ? "MAIL_FEHLGESCHLAGEN" : "MAIL_NICHT_VERSENDET",
    v.detail,
    neuerLink,
  );
}

/**
 * Ergebnis eines ERFOLGREICHEN Versands am Link speichern. Die Mail ist dann
 * schon hinaus — scheitert jetzt die Datenbank, wird daraus kein 500 (HR
 * klickte erneut, die Abteilung bekaeme dieselbe Mail doppelt), sondern ein
 * lauter Logeintrag und eine Warnung in der Antwort (ctx.warnungen). Der
 * Stand im Speicher (`imSpeicher`) wird trotzdem fortgeschrieben, damit
 * Bericht und Protokoll den Versand zeigen. Muster: Dokumentenpaket, Regel 3.
 */
async function ergebnisSpeichern(
  ctx: VersandKontext,
  link: OffboardingDepartmentLink,
  daten: Prisma.OffboardingDepartmentLinkUpdateInput,
  imSpeicher: OffboardingDepartmentLink,
): Promise<OffboardingDepartmentLink> {
  try {
    return await prisma.offboardingDepartmentLink.update({ where: { id: link.id }, data: daten });
  } catch (err) {
    console.error(
      `[Abteilungsaufgaben] Mail an ${link.departmentName} (${ctx.modul.displayId}) ist versendet, das Ergebnis konnte aber nicht gespeichert werden:`,
      err instanceof Error ? err.message : err,
    );
    ctx.warnungen.push(link.departmentName);
    return imSpeicher;
  }
}

// =============================================
// Mail "Aufgaben zugewiesen" (Erstmail, Erneut, neuer Link)
// =============================================

/**
 * Art der Zuweisungsmail:
 *   ERSTMAIL    erster Versand an die Stelle (auch nach einem nie zugestellten Link)
 *   ERNEUT      „Erneut senden“, gleicher Link
 *   NEUER_LINK  neuer Token (Link erneuern, Adresswechsel)
 *   NACHTRAG    „Nachtrag senden“ (nur Onboarding, Regel 10): gleicher Token,
 *               Gueltigkeit ggf. verlaengert, `lastSentAt` neu, `sentAt` bleibt;
 *               die Liste nennt NUR die offenen Aufgaben — ohne offene keine
 *               (auch „nur Entfällt“ geht hinaus)
 */
type ZuweisungsModus = "ERSTMAIL" | "ERNEUT" | "NEUER_LINK" | "NACHTRAG";

/**
 * Payload von *-department-assigned. Alle bisherigen Offboarding-Felder bleiben
 * (Webhook-Abnehmer lesen sie, offboarding-mail.ts), neu sind Aufgabenliste,
 * link, erneut_gesendet, neuer_link und ist_fuehrungskraft; im Onboarding
 * dazu die erlaubten Zusatzfelder des Schluessels und KEIN `token`.
 * `taskCount` = Anzahl der Aufgaben in der Liste (offene; ohne offene alle
 * nicht entfallenen, beim Nachtrag dann 0).
 * `neuer_link` = "ja", wenn ein frueher zugestellter Link nicht mehr gilt
 * (siehe `alterLinkUngueltig` in zuweisungSenden).
 *
 * Ausstattung & Zugaenge (Paket A3): Bemerkung und „(eilt)“ kommen ueber die
 * Aufgabenliste (AufgabeFuerVersand traegt sie im Onboarding). `angaben` und
 * `angaben_html` (Regel 7) NUR, wenn der Kontext sie geladen hat
 * (`ctx.angaben`, Onboarding) — dann immer, notfalls als "". Ebenso
 * `nachtrag`, `nachtrag_liste`, `nachtrag_liste_html` (Regel 10, F7) und der
 * Merker `hat_offene_aufgaben` NUR mit `ctx.nachtraege` (Onboarding). Im
 * Offboarding fehlen alle diese Schluessel ganz (offboarding-mails.test.ts:
 * echte Payload = Katalogbeispiel).
 */
function zuweisungsPayload(
  ctx: VersandKontext,
  link: OffboardingDepartmentLink,
  liste: ReadonlyArray<AufgabeFuerVersand>,
  modus: ZuweisungsModus,
  alterLinkUngueltig: boolean,
  hatOffene: boolean,
): Record<string, unknown> {
  const konfig = MODUL_KONFIG[ctx.modul.modul];
  const url = konfig.linkUrl(link.token);
  return {
    ...ctx.modul.mailFelder,
    departmentKey: link.departmentKey,
    departmentName: link.departmentName,
    abteilung: link.departmentName,
    email: link.email,
    expiresAt: link.expiresAt.toISOString(),
    taskCount: liste.length,
    ...(konfig.tokenImPayload ? { token: link.token } : {}),
    magicLink: url,
    link: url,
    ...aufgabenlisteMailFelder(liste),
    erneut_gesendet: modus === "ERNEUT" ? "ja" : "",
    neuer_link: alterLinkUngueltig ? "ja" : "",
    ist_fuehrungskraft: istFuehrungskraft(link.departmentKey) ? "ja" : "",
    ...ctx.modul.zusatzFelder(link.departmentKey),
    ...(ctx.angaben ? angabenMailFelder(ctx.angaben.get(link.departmentKey) ?? KEINE_ANGABEN) : {}),
    ...(ctx.nachtraege
      ? {
          ...nachtragMailFelder(ctx.nachtraege.get(link.departmentKey)?.liste ?? LEERER_NACHTRAG),
          hat_offene_aufgaben: hatOffene ? "ja" : "",
        }
      : {}),
  };
}

/**
 * F7: Nach SENT einer Zuweisungsmail die Eintraege der Aenderungsliste als
 * gesendet markieren, die die Mail trug — genau die beim Laden des Kontexts
 * gelesenen IDs (`ctx.nachtraege`), bedingt auf `gesendetAm: null`. Ein
 * spaeter geschriebener Eintrag bleibt offen. Die Mail ist dann schon
 * hinaus: Scheitert die Datenbank, gibt es eine Warnung (wie
 * `ergebnisSpeichern`), nie eine 500 — die Karte boete sonst denselben
 * Nachtrag noch einmal an, und HR klickte erneut.
 */
async function nachtragAlsGesendetMarkieren(ctx: VersandKontext, link: OffboardingDepartmentLink): Promise<void> {
  const ids = ctx.nachtraege?.get(link.departmentKey)?.ids ?? [];
  if (ids.length === 0) return;
  try {
    await prisma.onboardingAusstattungAenderung.updateMany({
      where: { id: { in: ids }, gesendetAm: null },
      data: { gesendetAm: ctx.jetzt },
    });
  } catch (err) {
    console.error(
      `[Abteilungsaufgaben] Nachtrag an ${link.departmentName} (${ctx.modul.displayId}) ist versendet, die Änderungsliste konnte aber nicht als gesendet markiert werden:`,
      err instanceof Error ? err.message : err,
    );
    if (!ctx.warnungen.includes(link.departmentName)) ctx.warnungen.push(link.departmentName);
  }
}

async function zuweisungSenden(
  ctx: VersandKontext,
  key: string,
  empfaenger: Extract<Empfaenger, { ok: true }>,
  modus: ZuweisungsModus,
): Promise<{ eintrag: BerichtEintrag; v: LinkVersandErgebnis; link: OffboardingDepartmentLink }> {
  const offene = offeneVon(ctx, key);
  // Rueckfall ohne offene Aufgaben (z. B. „Link erneuern“ einer fast fertigen
  // Stelle): alle Aufgaben der Stelle — aber nie entfallene (F2): Sie sind nur
  // formal „erledigt“, die Stelle soll sie nicht als Aufgabe lesen. Beim
  // Nachtrag nie: Er nennt nur, was offen ist, und ohne offene Aufgaben nur
  // die Aenderungen („Entfällt: …“).
  const liste =
    offene.length > 0 || modus === "NACHTRAG"
      ? offene
      : aufgabenVon(ctx, key).filter((a) => a.entfaellt !== true);
  const bis = gueltigBis(ctx.jetzt, offene.map((a) => a.dueDate));
  const vorhanden = ctx.links.get(key) ?? null;
  // Gilt ein frueher zugestellter Link nicht mehr? Bei NEUER_LINK sowieso.
  // Ausserdem nach einem gescheiterten "Link erneuern": Dort steht sentAt
  // wieder auf null, lastSentAt aber noch auf dem frueheren Versand — die
  // Abteilung hat eine aeltere Mail, deren Link inzwischen "Ungültiger Link"
  // meldet. Die naechste Mail ("Erneut senden" oder "Abteilungen informieren")
  // schickt den noch nie zugestellten neuen Token und sagt das dazu, statt
  // wie eine Erstmail auszusehen. (sentAt null UND lastSentAt gesetzt gibt es
  // nur nach diesem Fehlschlag — der Fehlerzweig unten sorgt dafuer.)
  const alterLinkUngueltig =
    modus === "NEUER_LINK" || (!!vorhanden && !vorhanden.sentAt && !!vorhanden.lastSentAt);

  let link: OffboardingDepartmentLink;
  if (!vorhanden) {
    // upsert statt create: Zwei Aufrufe in derselben Millisekunde haelt schon
    // die Sperre je Vorgang ab; das upsert ist das Netz darunter (unique
    // Vorgang+departmentKey je Modul) und vergibt KEINEN zweiten Token. Gesetzt
    // wird GENAU EINE der beiden Vorgangsspalten (linkBereichWhere).
    link = await prisma.offboardingDepartmentLink.upsert({
      where: linkEindeutig(ctx.modul, key),
      create: {
        ...linkBereichWhere(ctx.modul),
        departmentKey: key,
        departmentName: empfaenger.departmentName,
        email: empfaenger.email,
        token: crypto.randomUUID(),
        expiresAt: bis,
      },
      update: {},
    });
  } else if (modus === "NEUER_LINK") {
    // Neuer Token: Der alte Link ist ab jetzt tot. Oeffnungszaehler gehoeren
    // zum alten Link und beginnen neu.
    link = await prisma.offboardingDepartmentLink.update({
      where: { id: vorhanden.id },
      data: {
        token: crypto.randomUUID(),
        expiresAt: bis,
        email: empfaenger.email,
        departmentName: empfaenger.departmentName,
        firstOpenedAt: null,
        lastOpenedAt: null,
        openCount: 0,
      },
    });
  } else {
    // ERSTMAIL an einen vorhandenen (nie zugestellten) Link, ERNEUT und
    // NACHTRAG: gleicher Token, Gueltigkeit nur verlaengern.
    link = await prisma.offboardingDepartmentLink.update({
      where: { id: vorhanden.id },
      data: {
        email: empfaenger.email,
        departmentName: empfaenger.departmentName,
        ...(verlaengerungNoetig(vorhanden.expiresAt, bis) ? { expiresAt: bis } : {}),
      },
    });
  }

  const ergebnis = await triggerWebhooks(
    MODUL_KONFIG[ctx.modul.modul].events.zugewiesen,
    zuweisungsPayload(ctx, link, liste, modus, alterLinkUngueltig, offene.length > 0),
  );
  const v = versandStatusAusErgebnis(ergebnis, ctx.webhook.zugewiesen);

  // Scheitert die Mail mit einem NEUEN Token, ist der gueltige Link nie
  // angekommen — der alte ist aber schon tot. sentAt zurueck auf null: Die Zeile
  // wird rot ("Versand fehlgeschlagen"), "Erneut senden" schickt eine Erstmail
  // (nicht "Der Link ist unverändert"), und der Cron erinnert nicht mit einem
  // Link, den niemand hat. Geht die Mail durch, bleibt sentAt (erster Versand).
  if (v.erfolgreich) {
    const erfolg = {
      sentAt: link.sentAt ?? ctx.jetzt,
      lastSentAt: ctx.jetzt,
      lastSendStatus: v.status,
      lastSendDetail: v.detail,
      zugestelltAn: v.zugestelltAn,
    };
    link = await ergebnisSpeichern(ctx, link, erfolg, { ...link, ...erfolg });
    // F7: Die Mail trug die offenen Aenderungen der Stelle — genau diese sind
    // jetzt gesendet (nur Onboarding; ohne `ctx.nachtraege` nichts zu tun).
    await nachtragAlsGesendetMarkieren(ctx, link);
  } else {
    // Nichts ist hinausgegangen: Ein Fehler hier darf die Anfrage abbrechen
    // (500) — ein zweiter Versuch schickt keine Mail doppelt.
    // Mit NEUEM Token: sentAt null (s. o.), lastSentAt haelt fest, DASS schon
    // einmal ein Link zugestellt wurde — bei Bestandslinks von vor Paket 1b
    // stand dort noch nichts, dann gilt sentAt. Daran erkennt der naechste
    // Versand, dass er den Hinweis "neuer Link" braucht (alterLinkUngueltig).
    link = await prisma.offboardingDepartmentLink.update({
      where: { id: link.id },
      data: {
        lastSendStatus: v.status,
        lastSendDetail: v.detail,
        ...(modus === "NEUER_LINK" ? { sentAt: null, lastSentAt: link.lastSentAt ?? link.sentAt } : {}),
      },
    });
  }
  ctx.links.set(key, link);

  return { eintrag: eintragAusErgebnis(link, v, modus === "NEUER_LINK"), v, link };
}

// =============================================
// Mail "Erinnerung"
// =============================================

/**
 * Payload von *-department-reminder (Knopf und Lauf gleich). Bemerkung und
 * „(eilt)“ stehen im Onboarding automatisch in der Aufgabenliste; Angaben
 * bewusst nicht (nur die Zuweisungsmail traegt sie).
 */
function erinnerungsPayload(
  ctx: VersandKontext,
  link: OffboardingDepartmentLink,
  offene: ReadonlyArray<AufgabeFuerVersand>,
  stufe: StufenBerechnung,
  level: ErinnerungsStufe,
): Record<string, unknown> {
  const url = MODUL_KONFIG[ctx.modul.modul].linkUrl(link.token);
  return {
    ...ctx.modul.mailFelder,
    departmentKey: link.departmentKey,
    departmentName: link.departmentName,
    abteilung: link.departmentName,
    email: link.email,
    reminderCount: link.reminderCount + 1,
    expiresAt: link.expiresAt.toISOString(),
    magicLink: url,
    link: url,
    ...stufenMailFelder(stufe, level),
    ...aufgabenlisteMailFelder(offene),
    ist_fuehrungskraft: istFuehrungskraft(link.departmentKey) ? "ja" : "",
  };
}

/**
 * Eine Erinnerung an eine informierte Abteilung (Knopf oder Cron). Der Link
 * wird vorher mit GLEICHEM Token verlaengert, wenn er vor dem neu berechneten
 * "gültig bis" abliefe. Merker lastReminderAt/reminderCount bei SENT, WEBHOOK
 * und SKIPPED, nicht bei FAILED.
 */
async function erinnerungSenden(
  ctx: VersandKontext,
  link: OffboardingDepartmentLink,
  stufe: StufenBerechnung,
  level: ErinnerungsStufe,
): Promise<{ eintrag: BerichtEintrag; v: LinkVersandErgebnis; link: OffboardingDepartmentLink }> {
  const offene = offeneVon(ctx, link.departmentKey);
  const bis = gueltigBis(ctx.jetzt, offene.map((a) => a.dueDate));
  let aktuell = link;
  if (verlaengerungNoetig(link.expiresAt, bis)) {
    aktuell = await prisma.offboardingDepartmentLink.update({ where: { id: link.id }, data: { expiresAt: bis } });
  }

  const ergebnis = await triggerWebhooks(
    MODUL_KONFIG[ctx.modul.modul].events.erinnerung,
    erinnerungsPayload(ctx, aktuell, offene, stufe, level),
  );
  const v = versandStatusAusErgebnis(ergebnis, ctx.webhook.erinnerung);

  const merker = erinnerungsMerkerSetzen(v.status);
  const stand = {
    lastSendStatus: v.status,
    lastSendDetail: v.detail,
    ...(v.status === "SENT" ? { zugestelltAn: v.zugestelltAn } : {}),
  };
  if (v.erfolgreich) {
    aktuell = await ergebnisSpeichern(
      ctx,
      aktuell,
      { ...stand, ...(merker ? { lastReminderAt: ctx.jetzt, reminderCount: { increment: 1 } } : {}) },
      {
        ...aktuell,
        ...stand,
        ...(merker ? { lastReminderAt: ctx.jetzt, reminderCount: aktuell.reminderCount + 1 } : {}),
      },
    );
  } else {
    aktuell = await prisma.offboardingDepartmentLink.update({
      where: { id: aktuell.id },
      data: { ...stand, ...(merker ? { lastReminderAt: ctx.jetzt, reminderCount: { increment: 1 } } : {}) },
    });
  }
  ctx.links.set(aktuell.departmentKey, aktuell);
  return { eintrag: eintragAusErgebnis(aktuell, v, false), v, link: aktuell };
}

// =============================================
// Aktionen (beide Module)
// =============================================

/**
 * Laufende Aktionen je Vorgang. Die Oberflaeche sperrt ihre Knoepfe, aber zwei
 * parallele Aufrufe schrieben sonst zweimal an dieselben Abteilungen. BEWUSST
 * prozesslokal (ein Container), siehe Dateikopf. Schluessel "MODUL:vorgangId".
 */
const laufendeAbteilungsVersendungen = new Set<string>();

function versandSperreSchluessel(b: LinkBereich): string {
  return `${b.modul}:${b.vorgangId}`;
}

/**
 * Sperre je Vorgang nehmen — `false`, wenn schon ein Versand laeuft. Gilt fuer
 * die HR-Aktionen UND den taeglichen Lauf: Sonst erinnerte der Lauf mit einem
 * Token, den "Link erneuern" gerade ersetzt hat, oder eine Abteilung bekaeme
 * zwei Erinnerungen, weil HR waehrend des Laufs "Erinnern" klickt.
 */
export function versandSperreNehmen(b: LinkBereich): boolean {
  const sperre = versandSperreSchluessel(b);
  if (laufendeAbteilungsVersendungen.has(sperre)) return false;
  laufendeAbteilungsVersendungen.add(sperre);
  return true;
}

export function versandSperreFreigeben(b: LinkBereich): void {
  laufendeAbteilungsVersendungen.delete(versandSperreSchluessel(b));
}

async function informieren(ctx: VersandKontext, userId: string): Promise<VersandBericht> {
  const bericht: VersandBericht = { aktion: "informieren", versendet: [], uebersprungen: [] };
  let versucht = false;
  const schluessel = abteilungsReihenfolge(
    ctx.aufgaben.map((a) => a.assigneeDepartment ?? "").filter(istLinkAbteilung),
  );
  for (const key of schluessel) {
    const offene = offeneVon(ctx, key);
    const link = ctx.links.get(key) ?? null;
    const empfaenger = empfaengerFuer(ctx, key);
    const entscheidung = versandEntscheidung({ offeneAufgaben: offene.length, link, empfaenger });
    const name = link?.departmentName || empfaenger.departmentName;
    if (!entscheidung.senden) {
      bericht.uebersprungen.push(
        uebersprungen(key, name, link?.email ?? (empfaenger.ok ? empfaenger.email : null), entscheidung.grund),
      );
      continue;
    }
    if (!empfaenger.ok) continue; // von versandEntscheidung schon abgefangen; hilft nur dem Typ
    const { eintrag } = await zuweisungSenden(ctx, key, empfaenger, "ERSTMAIL");
    (eintrag.status ? bericht.versendet : bericht.uebersprungen).push(eintrag);
    versucht = true;
  }
  // Protokoll nur, wenn wirklich eine Mail versucht wurde — ein Klick, bei dem
  // alle schon informiert waren, ist kein "Abteilungen informiert".
  if (versucht) {
    await protokollieren(ctx.modul, userId, ABTEILUNGS_AUDIT.INFORMIERT, {
      versendet: bericht.versendet.map((e) => ({ departmentKey: e.departmentKey, email: e.email, status: e.status })),
      uebersprungen: bericht.uebersprungen.map((e) => ({ departmentKey: e.departmentKey, grund: e.grund })),
    });
  }
  return bericht;
}

/** Gemeinsame Vorpruefung fuer Erneut senden und Erinnern. */
function einzelPruefung(
  ctx: VersandKontext,
  key: string,
  aktion: AbteilungsAktion,
): { link: OffboardingDepartmentLink; empfaenger: Extract<Empfaenger, { ok: true }> } | BerichtEintrag {
  const link = ctx.links.get(key) ?? null;
  const empfaenger = empfaengerFuer(ctx, key);
  const name = link?.departmentName || empfaenger.departmentName;
  const email = link?.email ?? (empfaenger.ok ? empfaenger.email : null);

  if (!link || (aktion === "erinnern" && !link.sentAt)) {
    return uebersprungen(key, name, email, "NICHT_INFORMIERT");
  }
  // Auch fuer "Link erneuern": Die neue Mail heisst "Aufgaben zugewiesen" —
  // bei einer fertigen Abteilung listete sie nur laengst erledigte Aufgaben
  // (oder, wenn alle umgehaengt sind, gar keine). Die Karte bietet die Aktion
  // dort nicht an (abteilungsZeilenBauen); das hier ist das Netz darunter.
  if (link.allTasksComplete || offeneVon(ctx, key).length === 0) {
    return uebersprungen(key, name, email, "ALLES_ERLEDIGT");
  }
  // Die Sperrzeit gilt nicht fuer "Link erneuern" — das ist eine bewusste
  // Entscheidung mit Rueckfrage, etwa weil ein Link in falsche Haende geriet.
  if (aktion !== "link-erneuern" && sperrzeitBis(link, ctx.jetzt)) {
    return uebersprungen(key, name, email, "SPERRZEIT");
  }
  if (!empfaenger.ok) return uebersprungen(key, name, email, empfaenger.grund);
  return { link, empfaenger };
}

async function erneutSenden(ctx: VersandKontext, key: string, userId: string): Promise<VersandBericht> {
  const bericht: VersandBericht = { aktion: "erneut-senden", versendet: [], uebersprungen: [] };
  const pruefung = einzelPruefung(ctx, key, "erneut-senden");
  if (!("link" in pruefung)) {
    bericht.uebersprungen.push(pruefung);
    return bericht;
  }
  const { link, empfaenger } = pruefung;
  // Nie zugestellt → fuer die Empfaengerin ist es die erste Mail. Zugestellt
  // und Adresse geaendert → neuer Token, damit die alte Adresse nichts mehr sieht.
  const adresseNeu = !!link.sentAt && !adresseGleich(link.email, empfaenger.email);
  const modus: ZuweisungsModus = !link.sentAt ? "ERSTMAIL" : adresseNeu ? "NEUER_LINK" : "ERNEUT";
  const alteAdresse = link.email;
  const { eintrag, v } = await zuweisungSenden(ctx, key, empfaenger, modus);
  (eintrag.status ? bericht.versendet : bericht.uebersprungen).push(eintrag);

  if (adresseNeu) {
    await protokollieren(ctx.modul, userId, ABTEILUNGS_AUDIT.LINK_ERNEUERT, {
      departmentKey: key,
      grund: "ADRESSE_GEAENDERT",
      ausloeser: "erneut-senden",
      emailAlt: alteAdresse,
      emailNeu: empfaenger.email,
      status: v.status,
    });
  }
  await protokollieren(ctx.modul, userId, ABTEILUNGS_AUDIT.ERNEUT_GESENDET, {
    departmentKey: key,
    email: empfaenger.email,
    status: v.status,
    neuerLink: adresseNeu,
  });
  return bericht;
}

async function erinnern(ctx: VersandKontext, key: string, userId: string): Promise<VersandBericht> {
  const bericht: VersandBericht = { aktion: "erinnern", versendet: [], uebersprungen: [] };
  const pruefung = einzelPruefung(ctx, key, "erinnern");
  if (!("link" in pruefung)) {
    bericht.uebersprungen.push(pruefung);
    return bericht;
  }
  const { link, empfaenger } = pruefung;

  // Adresse geaendert: Die neue Adresse hat die Erstmail nie bekommen. Statt
  // einer "Erinnerung" geht an sie die Zuweisung mit NEUEM Link (ausdrueckliche
  // HR-Aktion, deshalb hier erlaubt — der Cron tut das nie).
  if (!adresseGleich(link.email, empfaenger.email)) {
    const alteAdresse = link.email;
    const { eintrag, v } = await zuweisungSenden(ctx, key, empfaenger, "NEUER_LINK");
    (eintrag.status ? bericht.versendet : bericht.uebersprungen).push(eintrag);
    await protokollieren(ctx.modul, userId, ABTEILUNGS_AUDIT.LINK_ERNEUERT, {
      departmentKey: key,
      grund: "ADRESSE_GEAENDERT",
      ausloeser: "erinnern",
      emailAlt: alteAdresse,
      emailNeu: empfaenger.email,
      status: v.status,
    });
    return bericht;
  }

  // Der Knopf ist eine ausdrueckliche HR-Aktion: Stufe wie im Cron berechnet,
  // aber ohne Mindestabstand und ohne 30-Tage-Ende (nur die Sperrzeit gilt).
  // Wie im Cron: die erste Erinnerung mit einer eilenden Ausstattungsaufgabe
  // ist hoechstens WARNING (Regel 14, eiltDeckeln).
  const offene = offeneVon(ctx, key);
  const stufe = stufeBerechnen(offene, ctx.jetzt);
  const level: ErinnerungsStufe = eiltDeckeln(stufe.level, offene, link.reminderCount) ?? "INFO";
  const { eintrag, v, link: aktuell } = await erinnerungSenden(ctx, link, stufe, level);
  (eintrag.status ? bericht.versendet : bericht.uebersprungen).push(eintrag);
  await protokollieren(ctx.modul, userId, ABTEILUNGS_AUDIT.ERINNERT_KNOPF, {
    departmentKey: key,
    email: aktuell.email,
    level,
    status: v.status,
    reminderCount: aktuell.reminderCount,
  });
  return bericht;
}

async function linkErneuern(ctx: VersandKontext, key: string, userId: string): Promise<VersandBericht> {
  const bericht: VersandBericht = { aktion: "link-erneuern", versendet: [], uebersprungen: [] };
  const pruefung = einzelPruefung(ctx, key, "link-erneuern");
  if (!("link" in pruefung)) {
    bericht.uebersprungen.push(pruefung);
    return bericht;
  }
  const { link, empfaenger } = pruefung;
  const alteAdresse = link.email;
  const { eintrag, v } = await zuweisungSenden(ctx, key, empfaenger, "NEUER_LINK");
  (eintrag.status ? bericht.versendet : bericht.uebersprungen).push(eintrag);
  await protokollieren(ctx.modul, userId, ABTEILUNGS_AUDIT.LINK_ERNEUERT, {
    departmentKey: key,
    grund: "HR",
    ausloeser: "link-erneuern",
    emailAlt: alteAdresse,
    emailNeu: empfaenger.email,
    status: v.status,
  });
  return bericht;
}

/**
 * Vorpruefung „Nachtrag senden“ (Regel 10, nur Onboarding), in dieser
 * Reihenfolge:
 *   - kein Link oder kein `sentAt`  → NICHT_INFORMIERT (HR nimmt dann
 *     „Erneut senden“, das die Eintraege nach F7 mitnimmt)
 *   - leere (zusammengefasste) Liste → KEIN_NACHTRAG
 *   - Sperrzeit (10 Minuten)        → SPERRZEIT
 *   - kein Empfaenger               → dessen Grund
 * Offene Aufgaben sind NICHT noetig: Auch „nur Entfällt“ und eine schon
 * fertige Stelle bekommen den Nachtrag. Dieselbe Bedingung zeigt die Karte
 * (`abteilungsZeilenBauen`, Aktion `nachtrag`).
 */
function nachtragPruefung(
  ctx: VersandKontext,
  key: string,
): { link: OffboardingDepartmentLink; empfaenger: Extract<Empfaenger, { ok: true }> } | BerichtEintrag {
  const link = ctx.links.get(key) ?? null;
  const empfaenger = empfaengerFuer(ctx, key);
  const name = link?.departmentName || empfaenger.departmentName;
  const email = link?.email ?? (empfaenger.ok ? empfaenger.email : null);

  if (!link || !link.sentAt) return uebersprungen(key, name, email, "NICHT_INFORMIERT");
  if (nachtragAnzahl(ctx.nachtraege?.get(key)?.liste) === 0) return uebersprungen(key, name, email, "KEIN_NACHTRAG");
  if (sperrzeitBis(link, ctx.jetzt)) return uebersprungen(key, name, email, "SPERRZEIT");
  if (!empfaenger.ok) return uebersprungen(key, name, email, empfaenger.grund);
  return { link, empfaenger };
}

/**
 * „Nachtrag senden“ (Regel 10, E-A7): eine Zuweisungsmail im Modus NACHTRAG an
 * EINE Stelle — gleicher Token, die offenen Aufgaben und die Aenderungen seit
 * der letzten Mail. Hat sich die Adresse der Stelle seitdem geaendert, geht
 * sie wie bei „Erneut senden“ mit NEUEM Link an die neue Adresse (der Inhalt
 * ist derselbe). Bei SENT werden genau die gelesenen Eintraege als gesendet
 * markiert (`nachtragAlsGesendetMarkieren`, F7).
 *
 * Protokoll DEPARTMENT_NACHTRAG_SENT nur mit Anzahlen je Art, nie Titeln (dazu
 * bei neuer Adresse DEPARTMENT_LINK_RENEWED wie bei „Erneut senden“).
 */
async function nachtrag(ctx: VersandKontext, key: string, userId: string): Promise<VersandBericht> {
  const bericht: VersandBericht = { aktion: "nachtrag", versendet: [], uebersprungen: [] };
  const pruefung = nachtragPruefung(ctx, key);
  if (!("link" in pruefung)) {
    bericht.uebersprungen.push(pruefung);
    return bericht;
  }
  const { link, empfaenger } = pruefung;
  const liste = ctx.nachtraege?.get(key)?.liste ?? LEERER_NACHTRAG;
  const adresseNeu = !adresseGleich(link.email, empfaenger.email);
  const alteAdresse = link.email;
  const { eintrag, v } = await zuweisungSenden(ctx, key, empfaenger, adresseNeu ? "NEUER_LINK" : "NACHTRAG");
  (eintrag.status ? bericht.versendet : bericht.uebersprungen).push(eintrag);

  if (adresseNeu) {
    await protokollieren(ctx.modul, userId, ABTEILUNGS_AUDIT.LINK_ERNEUERT, {
      departmentKey: key,
      grund: "ADRESSE_GEAENDERT",
      ausloeser: "nachtrag",
      emailAlt: alteAdresse,
      emailNeu: empfaenger.email,
      status: v.status,
    });
  }
  await protokollieren(ctx.modul, userId, ABTEILUNGS_AUDIT.NACHTRAG_GESENDET, {
    departmentKey: key,
    email: empfaenger.email,
    status: v.status,
    neuerLink: adresseNeu,
    neu: liste.neu.length,
    geaendert: liste.geaendert.length,
    entfaellt: liste.entfaellt.length,
  });
  return bericht;
}

/**
 * Payload von onboarding-department-abgesagt (E-A20): gemeinsame Mailfelder
 * des Vorgangs, die Stelle (wie am Link), die Adresse, an die informiert wurde
 * (F16, `absageEmpfaenger`), und ihre schon erledigten Aufgaben (F17). BEWUSST
 * OHNE Link-Felder (`link`, `magicLink`, `token`, `expiresAt`): Der Vorgang
 * ist abgelaufen, der Link antwortet ohnehin 410 — und eine Absage braucht
 * keinen Zugang.
 *
 * Seit A4 (G10) dazu die noch ausgegebenen Stuecke DIESER Stelle
 * (`ausgaben_liste` roh fuer den Textteil, `ausgaben_liste_html` maskiert,
 * Merker `hat_ausgaben` "ja"/"") samt Kennung — damit die Stelle weiss, was
 * zurueckzunehmen bzw. zu sperren ist. Neue Aufgaben gibt es dafuer nicht:
 * Der Link antwortet 410, die Ruecknahme vermerkt HR in der Karte. Das
 * Ereignis ist webhookfrei (EVENTS_OHNE_WEBHOOK), die Listen stehen nie im
 * Betreff (`betreffOhne`).
 */
function absagePayload(
  ctx: VersandKontext,
  link: OffboardingDepartmentLink,
  erledigte: ReadonlyArray<AufgabeFuerVersand>,
  email: string,
  ausgaben: ReadonlyArray<AbsageStueck>,
): Record<string, unknown> {
  return {
    ...ctx.modul.mailFelder,
    departmentKey: link.departmentKey,
    departmentName: link.departmentName,
    abteilung: link.departmentName,
    email,
    ...erledigteListeMailFelder(erledigte),
    ...ausgabenListeMailFelder(ausgaben),
    ist_fuehrungskraft: istFuehrungskraft(link.departmentKey) ? "ja" : "",
  };
}

/**
 * „Stellen über die Absage informieren…“ (E-A20, nur Onboarding, nur bei
 * EXPIRED — das prueft der Adapter vorher): eine Mail an JEDE Stelle, die je
 * eine Aufgaben-Mail bekommen hat (`sentAt ?? lastSentAt`) und noch keine
 * Absage (`abgesagtAm`, F13).
 *   - Empfaenger ist die Adresse, die informiert wurde (F16,
 *     `absageEmpfaenger`): `link.email`, solange die letzte zugestellte Mail
 *     an sie ging, sonst `zugestelltAn` — nach einem Adresswechsel mit
 *     gescheiterter Mail steht in `link.email` eine Adresse, die nie etwas
 *     bekam. Nie die heute in Einstellungen → Abteilungen aufgeloeste. Bericht
 *     und Protokoll nennen dieselbe Adresse.
 *   - Die Mail nennt alle erledigten, nicht entfallenen Aufgaben der Stelle,
 *     aus der Vorlage wie aus der Ausstattung (F17) — zum Zurueckbauen —,
 *     seit A4 (G10) dazu die noch ausgegebenen Stuecke der Stelle samt
 *     Kennung (`VersandModul.absageAusgabenLaden`, EINE Abfrage, nur wenn
 *     eine Stelle noch eine Absage bekommt).
 *   - `abgesagtAm` NUR bei SENT (`ergebnisSpeichern`: scheitert die Datenbank
 *     danach, Warnung statt 500). FAILED und SKIPPED lassen einen neuen Versuch
 *     zu; eine WEBHOOK-Zustellung gibt es nicht (EVENTS_OHNE_WEBHOOK).
 *   - Eine Stelle mit Absage steht als BEREITS_ABGESAGT im Bericht: Der zweite
 *     Klick schickt nichts (409).
 *   - Token, Link und Erinnerungsstand bleiben unberuehrt.
 * Protokoll DEPARTMENT_ABSAGE_SENT nur, wenn eine Mail versucht wurde — mit
 * Schluessel, Adresse, Status und Anzahl der erledigten Aufgaben, nie Titeln.
 */
async function absage(ctx: VersandKontext, userId: string): Promise<VersandBericht> {
  const event = MODUL_KONFIG[ctx.modul.modul].events.abgesagt;
  if (!event) throw new Error("Die Absage an die Stellen gibt es nur im Onboarding.");
  const bericht: VersandBericht = { aktion: "absage", versendet: [], uebersprungen: [] };
  const informiert = [...ctx.links.values()].filter(absageInformiert);
  const reihenfolge = abteilungsReihenfolge(informiert.map((l) => l.departmentKey));
  const rang = (key: string) => {
    const i = reihenfolge.indexOf(key);
    return i < 0 ? reihenfolge.length : i;
  };
  const erledigtJeStelle = new Map<string, number>();
  let versucht = false;
  // A4 (G10): die noch ausgegebenen Stuecke je Stelle — nur, wenn noch eine
  // Stelle eine Absage bekommt (der zweite Klick fragt nichts ab).
  const ausgabenJeStelle =
    ctx.modul.absageAusgabenLaden && informiert.some(absageOffen)
      ? await ctx.modul.absageAusgabenLaden()
      : new Map<string, ReadonlyArray<AbsageStueck>>();

  for (const link of informiert.sort((a, b) => rang(a.departmentKey) - rang(b.departmentKey))) {
    const key = link.departmentKey;
    const empfaenger = absageEmpfaenger(link);
    if (!absageOffen(link)) {
      bericht.uebersprungen.push(uebersprungen(key, link.departmentName, empfaenger, "BEREITS_ABGESAGT"));
      continue;
    }
    const erledigte = aufgabenVon(ctx, key).filter((a) => a.isCompleted && a.entfaellt !== true);
    erledigtJeStelle.set(key, erledigte.length);
    const ergebnis = await triggerWebhooks(
      event,
      absagePayload(ctx, link, erledigte, empfaenger, ausgabenJeStelle.get(key) ?? []),
    );
    // Kein Webhook kann zustellen (EVENTS_OHNE_WEBHOOK): SKIPPED bleibt SKIPPED.
    const v = versandStatusAusErgebnis(ergebnis, false);
    versucht = true;
    let aktuell = link;
    if (v.erfolgreich) {
      aktuell = await ergebnisSpeichern(ctx, link, { abgesagtAm: ctx.jetzt }, { ...link, abgesagtAm: ctx.jetzt });
      ctx.links.set(key, aktuell);
    }
    // Bericht und Protokoll mit der Adresse, an die die Absage ging (nur hier, nie am Link gespeichert).
    const eintrag = eintragAusErgebnis({ ...aktuell, email: empfaenger }, v, false);
    (eintrag.status ? bericht.versendet : bericht.uebersprungen).push(eintrag);
  }

  if (versucht) {
    await protokollieren(ctx.modul, userId, ABTEILUNGS_AUDIT.ABSAGE_GESENDET, {
      versendet: bericht.versendet.map((e) => ({
        departmentKey: e.departmentKey,
        email: e.email,
        status: e.status,
        erledigt: erledigtJeStelle.get(e.departmentKey) ?? 0,
      })),
      uebersprungen: bericht.uebersprungen.map((e) => ({ departmentKey: e.departmentKey, grund: e.grund })),
    });
  }
  return bericht;
}

/** Die Aktion ausfuehren — ein Zweig je Aktion, `never` meldet eine vergessene. */
async function aktionAusfuehren(
  ctx: VersandKontext,
  aktion: AbteilungsAktionInput,
  userId: string,
): Promise<VersandBericht> {
  switch (aktion.aktion) {
    case "informieren":
      return informieren(ctx, userId);
    case "erneut-senden":
      return erneutSenden(ctx, aktion.departmentKey, userId);
    case "erinnern":
      return erinnern(ctx, aktion.departmentKey, userId);
    case "link-erneuern":
      return linkErneuern(ctx, aktion.departmentKey, userId);
    case "nachtrag":
      return nachtrag(ctx, aktion.departmentKey, userId);
    case "absage":
      return absage(ctx, userId);
    default: {
      // Frueher stand hier ein verschachtelter Ternary: Eine neue Aktion
      // fiel still in „Link erneuern“ und bekam einen NEUEN Token.
      const unbekannt: never = aktion;
      throw new Error(`Unbekannte Aktion: ${JSON.stringify(unbekannt)}`);
    }
  }
}

/**
 * Fuehrt eine (schon validierte) Aktion mit geladenem Kontext aus und baut die
 * Antwort (Versandbericht, Status, Meldung). Aufrufer halten die Sperre je
 * Vorgang und haben Rolle, Mandant, Status und (Onboarding) Voraussetzung
 * vorher geprueft.
 */
export async function aktionMitKontextAusfuehren(
  ctx: VersandKontext,
  aktion: AbteilungsAktionInput,
  userId: string,
): Promise<DienstAntwort> {
  const bericht = await aktionAusfuehren(ctx, aktion, userId);
  const status = httpStatusAusBericht(bericht);
  const { meldung, hinweis } = berichtMeldung(bericht);
  // Versendet, aber nicht gespeichert: Die Warnung steht VOR dem uebrigen
  // Hinweis — sie entscheidet, ob HR gleich noch einmal klickt.
  const warnung = ctx.warnungen.length > 0 ? meldungNachweisFehlt(ctx.warnungen) : null;
  const hinweisGesamt = [warnung, hinweis].filter((t): t is string => !!t).join(" ") || null;
  return {
    status,
    body: { data: bericht, meldung, hinweis: hinweisGesamt, ...(status >= 400 ? { error: meldung } : {}) },
  };
}

/**
 * POST /api/offboarding/[id]/department-links.
 *
 * `rohBody`: das geparste JSON oder `undefined` bei leerem Body (→ 400; nur `{}`
 * heisst informieren, abteilungsAktionSchema).
 * Kaputtes JSON faengt die Route vorher ab (400 "Ungültige Eingabe").
 *
 * Antworten:
 *   403 { error: "Keine Berechtigung" }                      Rolle nicht HR_EDIT_ROLES
 *   400 { error }                                            Aktion/Schluessel ungueltig
 *   404 { error: "Offboarding-Vorgang nicht gefunden" }      unbekannt ODER fremder Mandant
 *   409 { error, grund: "VORGANG_ABGESCHLOSSEN" }            COMPLETED/CANCELLED
 *   409 { error: "Der Versand läuft bereits." }              Sperre je Vorgang
 *   201 | 409 | 502 { data: VersandBericht, meldung, hinweis, error? }
 *       (httpStatusAusBericht; `error` = meldung nur bei 409/502)
 */
export async function abteilungsAktionAusfuehren(opts: {
  offboardingId: string;
  rohBody: unknown;
  session: SessionPayload;
  jetzt?: Date;
}): Promise<DienstAntwort> {
  const jetzt = opts.jetzt ?? new Date();
  if (!HR_EDIT_ROLES.includes(opts.session.role)) {
    return { status: 403, body: { error: "Keine Berechtigung" } };
  }
  const parsed = abteilungsAktionSchema.safeParse(opts.rohBody);
  if (!parsed.success) {
    return { status: 400, body: { error: parsed.error.errors[0]?.message ?? MELDUNGEN.UNGUELTIGE_EINGABE } };
  }
  const aktion = parsed.data;

  const vorgang = await prisma.offboardingProcess.findUnique({
    where: { id: opts.offboardingId },
    select: VORGANG_AUSWAHL,
  });
  if (!vorgang || !(await canAccessProcess(opts.session, vorgang.organizationId))) {
    return { status: 404, body: { error: MELDUNGEN.VORGANG_NICHT_GEFUNDEN } };
  }
  if (vorgangBeendet(vorgang.status)) {
    return {
      status: 409,
      body: {
        error: vorgang.status === "CANCELLED" ? MELDUNGEN.HR_VORGANG_ABGEBROCHEN : MELDUNGEN.HR_VORGANG_ABGESCHLOSSEN,
        grund: "VORGANG_ABGESCHLOSSEN",
      },
    };
  }

  const modul = offboardingVersandModul(vorgang);
  if (!versandSperreNehmen(modul)) {
    return { status: 409, body: { error: MELDUNGEN.VERSAND_LAEUFT } };
  }
  try {
    const ctx = await versandKontextLaden(modul, jetzt);
    return await aktionMitKontextAusfuehren(ctx, aktion, opts.session.userId);
  } finally {
    // Genau eine Freigabestelle — kein Rueckgabepfad darf die Sperre stehen lassen.
    versandSperreFreigeben(modul);
  }
}

// =============================================
// Uebersicht fuer GET /api/offboarding/[id]
// =============================================

export interface UebersichtVorgang extends FuehrungskraftQuellen {
  id: string;
  organizationId: string;
  /** Arbeitsort am Austritt (A4, G12): Empfaenger der Karte; fehlt bzw. null = Einrichtung. */
  arbeitsortId?: string | null;
  status: string;
  lastWorkingDay: Date;
  checklistItems: ReadonlyArray<{
    id?: string;
    title?: string;
    description?: string | null;
    assigneeDepartment: string | null;
    isCompleted: boolean;
    dueDate: Date | null;
    completedById: string | null;
    /**
     * A4 (G14): Anlage der Aufgabe – fuer „n Aufgaben nach der Information
     * hinzugekommen“ (`nachInfoNeuZaehlen`); fehlt = zaehlt nie als neu.
     */
    createdAt?: Date | null;
  }>;
  departmentLinks: ReadonlyArray<OffboardingDepartmentLink>;
}

export interface AbteilungsUebersicht<I, L> {
  /** Die Link-Zeilen wie bisher, dazu `url` (vom Server, APP_URL) und `anzeige`. */
  departmentLinks: Array<L & { url: string; anzeige: Anzeige }>;
  /** Die Aufgaben wie bisher, dazu `erledigtVon` (Portal + Name bzw. Link + Abteilung). */
  checklistItems: Array<I & { erledigtVon: ErledigtVon }>;
  /** Quelle der Karte (Form fuer beide Module gleich, AbteilungsUebersichtDaten). */
  abteilungen: AbteilungsUebersichtDaten;
  fuehrungskraft: Fuehrungskraft;
}

/** Namen der Benutzer, die im Portal abgehakt haben (fuer erledigtVon). */
export async function benutzerNamenLaden(
  completedByIds: ReadonlyArray<string | null | undefined>,
): Promise<Record<string, string>> {
  const ids = [...new Set(completedByIds.filter((id): id is string => !!id))];
  if (ids.length === 0) return {};
  const benutzer = await prisma.user.findMany({
    where: { id: { in: ids } },
    select: { id: true, firstName: true, lastName: true },
  });
  return Object.fromEntries(benutzer.map((b) => [b.id, `${b.firstName} ${b.lastName}`.trim()]));
}

/**
 * Reichert den Vorgang fuer die Detailseite an. Der Aufrufer laedt den Vorgang
 * mit `checklistItems`, `departmentLinks`, `supervisorEmail/Name`,
 * `zeugnisBewertung { supervisorEmail, supervisorName }` und
 * `contractEnd { supervisorEmail }` und spreizt das Ergebnis darueber:
 * `{ ...vorgang, ...(await abteilungsUebersichtLaden(vorgang)) }`.
 */
export async function abteilungsUebersichtLaden<
  I extends UebersichtVorgang["checklistItems"][number],
  L extends OffboardingDepartmentLink,
>(
  vorgang: Omit<UebersichtVorgang, "checklistItems" | "departmentLinks"> & {
    checklistItems: ReadonlyArray<I>;
    departmentLinks: ReadonlyArray<L>;
  },
  jetzt: Date = new Date(),
): Promise<AbteilungsUebersicht<I, L>> {
  const [konfigs, benutzerNamen] = await Promise.all([
    konfigsLaden(),
    benutzerNamenLaden(vorgang.checklistItems.map((i) => i.completedById)),
  ]);

  const fuehrungskraft = fuehrungskraftErmitteln(vorgang);
  const abgeschlossen = vorgangBeendet(vorgang.status);
  const { zeilen, informierbar, niemandInformiert, unbekannteZustaendigkeiten } = abteilungsZeilenBauen({
    aufgaben: vorgang.checklistItems,
    links: vorgang.departmentLinks,
    konfigs,
    // A4 (G12): dieselbe Einrichtung wie beim Versand (Arbeitsort, sonst Einrichtung).
    organizationId: empfaengerEinrichtung(vorgang),
    fuehrungskraft,
    vorgangAbgeschlossen: abgeschlossen,
    linkUrl: abteilungsAufgabenLink,
    jetzt,
    // A4 (G14): Ruecknahme- und Sperraufgaben aus „Einstellung zuordnen …“
    // kommen nach der Information dazu – kein Nachtrag im Offboarding, die
    // Zeile sagt „… bitte „Erneut senden““ (gleicher Token).
    nachInfoNeu: nachInfoNeuZaehlen(vorgang.checklistItems, vorgang.departmentLinks),
  });

  const abteilungsNamen = Object.fromEntries(zeilen.map((z) => [z.departmentKey, z.departmentName]));

  return {
    departmentLinks: vorgang.departmentLinks.map((l) => ({
      ...l,
      url: abteilungsAufgabenLink(l.token),
      anzeige: linkAnzeige(l, jetzt),
    })),
    checklistItems: vorgang.checklistItems.map((i) => ({
      ...i,
      erledigtVon: erledigtVonBestimmen(i, { benutzer: benutzerNamen, abteilungen: abteilungsNamen }),
    })),
    abteilungen: {
      modul: "OFFBOARDING",
      zeilen,
      informierbar,
      niemandInformiert,
      vorgangAbgeschlossen: abgeschlossen,
      vorgangAbgebrochen: vorgang.status === "CANCELLED",
      bezugsdatum: vorgang.lastWorkingDay.toISOString(),
      gesperrt: null,
      unbekannteZustaendigkeiten,
    },
    fuehrungskraft,
  };
}

// =============================================
// Taeglicher Lauf (beide Module)
// =============================================

export interface CronDetail {
  /** Gesetzt im Offboarding (Paket 1b). */
  offboardingId?: string;
  /** Gesetzt im Onboarding (Paket 5). */
  onboardingId?: string;
  displayId: string;
  departmentKey: string;
  departmentName: string;
  email: string;
  level: ErinnerungsStufe;
  overdueItems: number;
  upcomingItems: number;
  /** SENT | WEBHOOK | SKIPPED | FAILED */
  status: string;
}

export interface CronUebersprungen {
  offboardingId?: string;
  onboardingId?: string;
  displayId: string;
  departmentKey: string;
  grund: Grund;
  detail: string;
}

export interface CronErgebnis {
  /** Erinnerungen, die hinausgingen (SENT oder an Webhook uebergeben). */
  remindersProcessed: number;
  /** Ausnahmen je Link (der Lauf macht trotzdem weiter). */
  errors: number;
  /** Jeder Versandversuch mit Ergebnis. */
  details: CronDetail[];
  /** Faellig, aber bewusst nicht versendet (Adresse geaendert, keine Adresse …). */
  uebersprungen: CronUebersprungen[];
}

/** Vorgangs-ID unter dem Namen des Moduls (fuer Cron-Ergebnis). */
function vorgangIdFeld(b: LinkBereich): { offboardingId: string } | { onboardingId: string } {
  return linkBereichWhere(b);
}

/**
 * Erinnert die informierten Abteilungen EINES Vorgangs, deren Stufe heute
 * faellig ist — nur unter der Sperre je Vorgang und mit FRISCH geladenem
 * Kontext aufrufen (ctx.aufgaben = offene Aufgaben, ctx.links = informierte,
 * offene Links). Gemeinsam fuer beide Module.
 */
export async function kontextErinnern(ctx: VersandKontext, ergebnis: CronErgebnis): Promise<void> {
  const { jetzt, modul } = ctx;
  const konfig = MODUL_KONFIG[modul.modul];
  for (const link of [...ctx.links.values()]) {
    try {
      const entscheidung = erinnerungsStufe(link, offeneVon(ctx, link.departmentKey), jetzt);
      if (!entscheidung.erinnern) continue;

      const empfaenger = empfaengerFuer(ctx, link.departmentKey);
      const problem: Grund | null = !empfaenger.ok
        ? empfaenger.grund
        : !adresseGleich(link.email, empfaenger.email)
          ? "ADRESSE_GEAENDERT"
          : null;
      if (problem) {
        const text = grundText(problem);
        // Nur schreiben, wenn sich der Vermerk aendert — sonst stuende jeden
        // Tag derselbe Eintrag neu am Link.
        if (link.lastSendStatus !== "SKIPPED" || link.lastSendDetail !== text) {
          await prisma.offboardingDepartmentLink.update({
            where: { id: link.id },
            data: { lastSendStatus: "SKIPPED", lastSendDetail: text },
          });
        }
        ergebnis.uebersprungen.push({
          ...vorgangIdFeld(modul),
          displayId: modul.displayId,
          departmentKey: link.departmentKey,
          grund: problem,
          detail: text,
        });
        continue;
      }

      const { stufe } = entscheidung;
      const warnungenVorher = ctx.warnungen.length;
      const { v, link: aktuell } = await erinnerungSenden(ctx, link, stufe, stufe.level);
      await protokollieren(modul, null, konfig.auditErinnertCron, {
        level: stufe.level,
        departmentKey: aktuell.departmentKey,
        departmentName: aktuell.departmentName,
        email: aktuell.email,
        overdueItems: stufe.overdueItems,
        upcomingItems: stufe.upcomingItems,
        reminderCount: aktuell.reminderCount,
        status: v.status,
      });
      if (v.erfolgreich) ergebnis.remindersProcessed++;
      // Versendet, aber der Merker ist nicht gespeichert (Datenbankfehler nach
      // dem Versand): zaehlt als Fehler, damit der Lauf in n8n auffaellt —
      // morgen koennte dieselbe Erinnerung noch einmal hinausgehen.
      if (ctx.warnungen.length > warnungenVorher) ergebnis.errors++;
      ergebnis.details.push({
        ...vorgangIdFeld(modul),
        displayId: modul.displayId,
        departmentKey: aktuell.departmentKey,
        departmentName: aktuell.departmentName,
        email: aktuell.email,
        level: stufe.level,
        overdueItems: stufe.overdueItems,
        upcomingItems: stufe.upcomingItems,
        status: v.status,
      });
    } catch (err) {
      console.error(
        `${konfig.logPraefix} Fehler bei ${modul.displayId} / ${link.departmentKey}:`,
        err instanceof Error ? err.message : err,
      );
      ergebnis.errors++;
    }
  }
}

/**
 * Laeuft ueber die Kandidaten eines Moduls: je Vorgang Sperre nehmen, frisch
 * laden (`laden` liefert null, wenn der Vorgang weg oder beendet ist),
 * erinnern, Sperre freigeben. Laeuft gerade eine HR-Aktion fuer den Vorgang,
 * bleibt er heute aus (die Aktion schreibt ohnehin an; eine faellige
 * Erinnerung holt der naechste Lauf nach).
 */
export interface ErinnerungsLaufStand {
  konfigs: AbteilungsKonfig[];
  erinnerungsWebhook: boolean;
  jetzt: Date;
}

export async function erinnerungsLauf(
  modul: AbteilungsModul,
  kandidaten: ReadonlyArray<{ id: string; displayId: string | null }>,
  laden: (vorgangId: string, lauf: ErinnerungsLaufStand) => Promise<VersandKontext | null>,
  jetzt: Date,
): Promise<CronErgebnis> {
  const ergebnis: CronErgebnis = { remindersProcessed: 0, errors: 0, details: [], uebersprungen: [] };
  if (kandidaten.length === 0) return ergebnis;
  const konfig = MODUL_KONFIG[modul];
  const [konfigs, erinnerungsWebhook] = await Promise.all([konfigsLaden(), webhookAktiv(konfig.events.erinnerung)]);

  for (const kandidat of kandidaten) {
    const bereich: LinkBereich = { modul, vorgangId: kandidat.id };
    const name = kandidat.displayId || kandidat.id.substring(0, 8);
    if (!versandSperreNehmen(bereich)) {
      console.info(
        `${konfig.logPraefix} ${name} uebersprungen: Fuer den Vorgang laeuft gerade ein Versand aus dem Portal.`,
      );
      continue;
    }
    try {
      const ctx = await laden(kandidat.id, { konfigs, erinnerungsWebhook, jetzt });
      if (ctx) await kontextErinnern(ctx, ergebnis);
    } catch (err) {
      console.error(`${konfig.logPraefix} Fehler bei ${name}:`, err instanceof Error ? err.message : err);
      ergebnis.errors++;
    } finally {
      versandSperreFreigeben(bereich);
    }
  }
  return ergebnis;
}

/**
 * POST /api/cron/offboarding-reminders.
 *
 * Erinnert alle informierten Abteilungen mit offenen Aufgaben, deren Stufe
 * heute faellig ist (erinnerungsStufe). Nie an nicht informierte Links, nie
 * bei COMPLETED/CANCELLED, nie laenger als 30 Tage nach der spaetesten
 * offenen Faelligkeit.
 *
 * Die Adresse wird bei jedem Lauf neu aufgeloest. Weicht sie von der des Links
 * ab, erzeugt der Lauf NIE still einen neuen Link — er ueberspringt mit
 * "Adresse geändert, bitte Link erneuern" und vermerkt das am Link (die Karte
 * zeigt es). Merkerregel: SENT/WEBHOOK/SKIPPED ja, FAILED nein.
 *
 * Je Vorgang nimmt der Lauf dieselbe Sperre wie die HR-Aktionen und liest
 * Vorgang, Links und Aufgaben erst DANN frisch.
 */
export async function erinnerungenSenden(jetzt: Date = new Date()): Promise<CronErgebnis> {
  // Nur die Kandidaten — den Stand liest der Lauf unter der Sperre.
  const kandidaten = await prisma.offboardingProcess.findMany({
    where: {
      status: { notIn: [...OFFBOARDING_ENDSTATUS] },
      departmentLinks: { some: { sentAt: { not: null }, allTasksComplete: false } },
    },
    select: { id: true, displayId: true },
  });
  return erinnerungsLauf("OFFBOARDING", kandidaten, offboardingErinnerungsKontext, jetzt);
}

/**
 * Frischer Kontext eines Offboarding-Vorgangs fuer den Lauf: nur informierte,
 * offene Links und offene Aufgaben. Frisch lesen: Der Lauf kann dauern, und
 * HR kann bis eben "Link erneuern", "Erneut senden" oder "Erinnern" gewaehlt
 * haben. Mit dem Stand vom Beginn des Laufs ginge eine Erinnerung mit einem
 * toten Token hinaus, oder ein SKIPPED "Adresse geändert" ueberschriebe ein
 * frisches SENT.
 */
async function offboardingErinnerungsKontext(
  offboardingId: string,
  lauf: ErinnerungsLaufStand,
): Promise<VersandKontext | null> {
  const [vorgang, departmentLinks, aufgaben] = await Promise.all([
    prisma.offboardingProcess.findUnique({ where: { id: offboardingId }, select: VORGANG_AUSWAHL }),
    prisma.offboardingDepartmentLink.findMany({
      where: { offboardingId, sentAt: { not: null }, allTasksComplete: false },
    }),
    aufgabenLaden("OFFBOARDING", offboardingId, true),
  ]);
  if (!vorgang || vorgangBeendet(vorgang.status)) return null;
  return {
    modul: offboardingVersandModul(vorgang),
    aufgaben,
    links: new Map(departmentLinks.map((l) => [l.departmentKey, l])),
    konfigs: lauf.konfigs,
    webhook: { zugewiesen: false, erinnerung: lauf.erinnerungsWebhook },
    jetzt: lauf.jetzt,
    warnungen: [],
  };
}

// =============================================
// Neuer letzter Arbeitstag (PATCH /api/offboarding/[id])
// =============================================

/**
 * Sperrt die Zeile des Vorgangs bis zum Ende der Transaktion (UPDATE auf
 * updatedAt, wie linksSperren) und liest DANACH den gespeicherten letzten
 * Arbeitstag. `null`, wenn es den Vorgang nicht (mehr) gibt.
 *
 * Warum nicht den Wert von vor der Transaktion nehmen: Kommen zwei PATCHes mit
 * demselben neuen Tag gleichzeitig (Doppel-Enter, zwei HR-Konten), laesen
 * beide noch den alten Tag — der zweite verschoebe die schon verschobenen
 * Faelligkeiten ein zweites Mal (+60 statt +30 Tage, still und dauerhaft). So
 * wartet der zweite an der Sperre, liest den neuen Tag und verschiebt um 0.
 */
export async function letztenArbeitstagSperren(
  tx: Prisma.TransactionClient,
  offboardingId: string,
): Promise<Date | null> {
  const gesperrt = await tx.offboardingProcess.updateMany({
    where: { id: offboardingId },
    data: { updatedAt: new Date() },
  });
  if (gesperrt.count === 0) return null;
  const stand = await tx.offboardingProcess.findUnique({
    where: { id: offboardingId },
    select: { lastWorkingDay: true },
  });
  return stand?.lastWorkingDay ?? null;
}

/**
 * Verschiebt die Faelligkeiten aller OFFENEN Aufgaben um dieselbe Spanne wie
 * den letzten Arbeitstag und verlaengert danach Links, deren Gueltigkeit vor
 * dem neuen "gültig bis" endete (gleicher Token) — nur bei laufendem Vorgang.
 * Erledigte Aufgaben bleiben.
 *
 * In DERSELBEN Transaktion wie das Speichern des neuen Tages aufrufen, `alt`
 * dort unter der Sperre lesen (letztenArbeitstagSperren):
 *   await prisma.$transaction(async (tx) => {
 *     const alt = await letztenArbeitstagSperren(tx, id);
 *     await tx.offboardingProcess.update({ … lastWorkingDay: neu … });
 *     const f = await faelligkeitenVerschieben(tx, id, alt, neu);
 *     // f.verschoben ins AuditLog (details.faelligkeitenVerschoben)
 *   });
 */
export async function faelligkeitenVerschieben(
  tx: Prisma.TransactionClient,
  offboardingId: string,
  alt: Date,
  neu: Date,
  jetzt: Date = new Date(),
): Promise<{ verschoben: number; verlaengert: number }> {
  if (Number.isNaN(alt.getTime()) || Number.isNaN(neu.getTime())) {
    // Die Route prueft das Datum vorher (400); hier nur das Netz, damit nie
    // "Invalid Date" in die Faelligkeiten geschrieben wird.
    throw new Error("faelligkeitenVerschieben: ungueltiges Datum");
  }
  if (alt.getTime() === neu.getTime()) return { verschoben: 0, verlaengert: 0 };

  // Sperr-Reihenfolge wie beim Abhaken (abteilungsaufgaben-uebergaenge.ts):
  // ERST alle Links des Vorgangs, DANN die Aufgaben. Andersherum koennte ein
  // gleichzeitiges Abhaken ueber den Link (sperrt Link, dann Aufgabe) mit
  // diesem Lauf verklemmen.
  const alleLinks = await tx.offboardingDepartmentLink.findMany({
    where: { offboardingId },
    select: { departmentKey: true },
  });
  await linksSperren(
    tx,
    offboardingId,
    alleLinks.map((l) => l.departmentKey),
  );

  const offene = await tx.offboardingChecklistItem.findMany({
    where: { offboardingId, isCompleted: false, dueDate: { not: null } },
    select: { id: true, dueDate: true, assigneeDepartment: true },
  });
  const neueFaelligkeiten = new Map<string, Date[]>();
  for (const aufgabe of offene) {
    const faellig = faelligkeitVerschoben(aufgabe.dueDate as Date, alt, neu);
    await tx.offboardingChecklistItem.update({ where: { id: aufgabe.id }, data: { dueDate: faellig } });
    if (aufgabe.assigneeDepartment) {
      const liste = neueFaelligkeiten.get(aufgabe.assigneeDepartment) ?? [];
      liste.push(faellig);
      neueFaelligkeiten.set(aufgabe.assigneeDepartment, liste);
    }
  }

  // Nur Links der Abteilungen, deren Faelligkeiten sich verschoben haben —
  // und nur bei laufendem Vorgang. Nach Abschluss zeigt der Link nur noch eine
  // Lese-Seite mit Name, Vorgangsnummer und Aufgaben (ohne Anmeldung); sie
  // darf nicht allein durch ein korrigiertes Datum laenger offen bleiben. Der
  // Status wird in DERSELBEN Transaktion gelesen, also nach einem Statuswechsel
  // im selben PATCH.
  const stand = await tx.offboardingProcess.findUnique({
    where: { id: offboardingId },
    select: { status: true },
  });
  let verlaengert = 0;
  const betroffen = stand && !vorgangBeendet(stand.status) ? [...neueFaelligkeiten.keys()] : [];
  const links =
    betroffen.length > 0
      ? await tx.offboardingDepartmentLink.findMany({
          where: { offboardingId, allTasksComplete: false, departmentKey: { in: betroffen } },
          select: { id: true, departmentKey: true, expiresAt: true },
        })
      : [];
  for (const link of links) {
    const bis = gueltigBis(jetzt, neueFaelligkeiten.get(link.departmentKey) ?? []);
    if (verlaengerungNoetig(link.expiresAt, bis)) {
      await tx.offboardingDepartmentLink.update({ where: { id: link.id }, data: { expiresAt: bis } });
      verlaengert++;
    }
  }
  return { verschoben: offene.length, verlaengert };
}
