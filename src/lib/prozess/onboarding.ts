/**
 * Onboarding: vom Vorgang zum Prozess-Stand (UX-Umbau, Feinplan Onboarding)
 *
 * Rein und client-sicher: kein Prisma, kein `next/*`, keine Uhr im Innern
 * (jede Funktion nimmt `jetzt` entgegen). Hier steht, was die neue Detailseite
 * ueber einen Einstellungsvorgang SAGT — Schritte der Prozessleiste, „Jetzt
 * dran", Statuspille, Menue. Was der Vorgang DARF, entscheiden unveraendert die
 * Routen; ihre Regeln liegen rein in `onboarding-status-wechsel.ts`
 * (PATCH-Uebergaenge), `onboarding-spuren.ts` (Vorgesetzten-Link) und
 * `abteilungsaufgaben.ts` (Versandsperre), und der Test haelt beides
 * gegeneinander.
 *
 * Sechs Schritte: Einladung · Fragebogen ∥ Modalitäten · Prüfen · Checkliste ·
 * Abschluss.
 *
 * Sechs Regeln:
 *   1. DIE SPUREN SIND DIE EINZIGE WAHRHEIT. Gelesen werden
 *      `mitarbeiterAbgesendet`, `vorgesetzteAbgesendet`, `bereitZurPruefung`
 *      und `modalitaetenFortschritt` — nie `isComplete` direkt und nie ein
 *      Link-Status (CLAUDE.md, „Onboarding: zwei Spuren").
 *   2. PARALLEL HEISSEN NUR DIE BEIDEN SPUREN. Fragebogen und Modalitaeten
 *      nennen sich gegenseitig in `parallelZu`; Pruefen und Checkliste werden
 *      nie gleichzeitig aktiv.
 *   3. WER DRAN IST, sagen Pille, aktive Schritte und „Jetzt dran" aus EINER
 *      Lage (`lageVon`). Ohne Modalitaeten-Link oder mit abgelaufenem Link ist
 *      HR dran (der Link fehlt), sonst die Person, die Fuehrungskraft oder
 *      beide.
 *   4. ABSCHLUSS ERST NACH DER PRUEFUNG. Der Schritt „Abschluss" ist nur bei
 *      REVIEWED aktiv (und nur, wenn die Checkliste erledigt oder leer ist) —
 *      so, wie die Route COMPLETED erlaubt. Der alte Stepper wurde aktiv,
 *      sobald die Checkliste fertig war, auch vor der Pruefung, und bei leerer
 *      Checkliste nie (Feinplan, Befund 5).
 *   5. EIN VERGANGENER SCHRITT ist nur mit Beleg „erledigt" (Zeitstempel bzw.
 *      erledigte Checkliste), sonst „uebersprungen"; in einem abgesagten
 *      Vorgang „kommend" (die Leiste sagt dort „nicht erreicht").
 *   6. ANGEBOTEN WIRD NUR, WAS DIE ROLLE DARF. Anders als beim Vertragsende
 *      nimmt der Adapter die Rechte entgegen (`OnboardingRechte`): Pruefen und
 *      Abschliessen darf nur die Leitung (F2), und fuer die Sachbearbeitung
 *      steht dann ein eigener Satz da („Prüfen und Abschließen:
 *      Personalleitung") — das kann die Seite aus einem Schluessel allein nicht
 *      bilden.
 *
 * Feinplan: docs/module/ux-ui/onboarding-feinplan.md, Abschnitte 3.1, 3.2, 3.4.
 */

import type { AbteilungsZeile, VersandSperre } from "@/lib/abteilungsaufgaben";
import { checklistFortschritt } from "@/lib/ausstattung";
import { formatDatumDE } from "@/lib/format";
import { ablaufKalendertag, berlinerKalendertag, tageZwischen } from "@/lib/kalendertag";
import {
  bereitZurPruefung,
  darfMitarbeiterSchreiben,
  darfVorgesetzteSchreiben,
  mitarbeiterAbgesendet,
  vorgesetzteAbgesendet,
} from "@/lib/onboarding-spuren";
import type { JetztDran, ProzessSchritt, ProzessStand, SchrittStatus } from "@/lib/prozess/prozess-stand";
import type { PillenAngabe } from "@/lib/prozess/vertragsende";
import { modalitaetenFortschritt } from "@/lib/validations/supervisor-data";

// =============================================
// Eingabe
// =============================================

/**
 * Was der Adapter vom Vorgang braucht — eine eigene, enge Schnittstelle. Die
 * Antwort von `GET /api/onboarding/[id]` (`DetailData`) erfuellt sie
 * strukturell.
 */
export interface OnboardingStand {
  status: string;
  invitedAt: string;
  /**
   * Ablauf des Fragebogen-Links (Pflichtfeld am Vorgang). Danach weist
   * `validateMagicToken` den Link ab, und der Erinnerungslauf schreibt nicht
   * mehr. Einen neuen sendet HR ueber `POST /api/onboarding/[id]/fragebogen-link`
   * (F11).
   */
  tokenExpiresAt: string;
  submittedAt: string | null;
  supervisorSubmittedAt: string | null;
  supervisorToken: string | null;
  supervisorEmail: string | null;
  supervisorTokenExpiresAt: string | null;
  supervisorLinkSentAt: string | null;
  reviewedAt: string | null;
  completedAt: string | null;
  /** Letzte Erinnerung an die Person (Erinnerungslauf); fehlt in schmalen Antworten. */
  lastEmployeeReminderAt?: string | null;
  /** `titel` nennt den zuletzt erreichten Schritt, auch wenn `position` 0 ist (Vorlage geaendert). */
  fragebogenFortschritt: { position: number; total: number; titel?: string };
  personalData: { isComplete: boolean; currentStep: number } | null;
  supervisorData: {
    isComplete: boolean;
    currentStep: number;
    mitAusstattung?: boolean | null;
    /** Vertragsbeginn (`@db.Date`); auch ein zwischengespeicherter zaehlt hier als Anzeige. */
    vertragsbeginn?: string | null;
  } | null;
  checklistItems: ReadonlyArray<{ isCompleted: boolean; entfaelltAm?: string | Date | null }>;
  /** Abteilungsuebersicht (Paket 5); fehlt, solange die Route sie nicht liefert. */
  abteilungen?: {
    zeilen: ReadonlyArray<Pick<AbteilungsZeile, "anzeige"> & { link: { sentAt: string | null } | null }>;
    informierbar: number;
    gesperrt: VersandSperre | null;
  } | null;
  /** Nachforderung von Unterlagen (Paket 4) — gelesen wird nur, ob eine laeuft. */
  unterlagen?: { laufend: unknown } | null;
  /**
   * Fehlende Pflichtnachweise (Kasten „Offene Nachweise"). Rechnet die Seite
   * aus `nachweisLagen`; ohne Angabe nennt „Jetzt dran" keine Zahl.
   */
  offeneNachweise?: number;
}

/**
 * Was die angemeldete Rolle darf. Pflichtfelder: Ein vergessener Wert darf
 * nicht still „ja" heissen. Die Seite rechnet sie aus `permissions.ts`.
 */
export interface OnboardingRechte {
  /** `HR_EDIT_ROLES`: Links senden, Abteilungen informieren, absagen. */
  bearbeiten: boolean;
  /** `ADMIN_ROLES`: als geprueft markieren, abschliessen (F2). */
  pruefenUndAbschliessen: boolean;
  /** `EXPORT_ROLES`: CSV fuer LOGA. */
  exportieren: boolean;
}

/** Die Handlungen der Seite. Die Seite macht daraus Knoepfe und Menuepunkte. */
export type OnboardingAktion =
  | "modalitaeten-link-senden"
  | "modalitaeten-link-neu-senden"
  | "fragebogen-link-neu-senden"
  | "fragebogen-link-kopieren"
  | "modalitaeten-link-kopieren"
  | "pruefen"
  | "abteilungen-informieren"
  | "zur-checkliste"
  | "abschliessen"
  | "csv-export"
  | "absagen";

/** Welches Recht eine Handlung braucht (`null`: jede Rolle, die den Vorgang sieht). */
export const AKTION_RECHT: Record<OnboardingAktion, keyof OnboardingRechte | null> = {
  "modalitaeten-link-senden": "bearbeiten",
  "modalitaeten-link-neu-senden": "bearbeiten",
  "fragebogen-link-neu-senden": "bearbeiten",
  "fragebogen-link-kopieren": null,
  "modalitaeten-link-kopieren": null,
  pruefen: "pruefenUndAbschliessen",
  "abteilungen-informieren": "bearbeiten",
  "zur-checkliste": null,
  abschliessen: "pruefenUndAbschliessen",
  "csv-export": "exportieren",
  absagen: "bearbeiten",
};

/**
 * Die Reiter, die Schritte der Leiste oeffnen — die Ids aus `TABS` der Seite
 * (`vorgaenge/onboarding/[id]/typen.ts`; ein Test haelt beide gleich).
 */
export const ONBOARDING_SCHRITT_REITER = {
  fragebogen: "fragebogen",
  modalitaeten: "modalitaeten",
  pruefen: "dokumente",
  checkliste: "checkliste",
} as const;

// =============================================
// Lage
// =============================================

/** Woraus Schritte, „Jetzt dran", Menue und Pille gemeinsam lesen (Regel 3). */
export type OnboardingLage =
  /**
   * Fragebogen offen, sein Link abgelaufen: Die Person kann nicht mehr
   * antworten — HR ist dran und sendet einen neuen Link (F11). Vorrang vor allen anderen Spur-Lagen: Ohne Fragebogen kommt
   * der Vorgang nie zur Pruefung.
   */
  | "fragebogen-link-abgelaufen"
  /** Kein Modalitaeten-Link, Modalitaeten offen: HR sendet ihn. */
  | "link-fehlt"
  /** Link abgelaufen, Modalitaeten offen: HR sendet einen neuen. */
  | "link-abgelaufen"
  /** Gueltiger Link, beide Spuren offen. */
  | "beide-offen"
  /** Modalitaeten eingereicht, Fragebogen offen. */
  | "fragebogen-offen"
  /** Fragebogen eingereicht, gueltiger Link, Modalitaeten offen. */
  | "modalitaeten-offen"
  /** `bereitZurPruefung`. */
  | "pruefen"
  /** REVIEWED, Checkliste offen. */
  | "checkliste"
  /** REVIEWED, Checkliste erledigt oder leer. */
  | "abschluss"
  | "abgeschlossen"
  | "abgesagt";

/** Lagen vor der Pruefung — in ihnen laufen die beiden Spuren. */
const SPUR_LAGEN: readonly OnboardingLage[] = [
  "fragebogen-link-abgelaufen",
  "link-fehlt",
  "link-abgelaufen",
  "beide-offen",
  "fragebogen-offen",
  "modalitaeten-offen",
];

/** Ist die Checkliste fertig? Leer zaehlt als fertig (es gibt nichts abzuarbeiten). */
function checklisteFertig(stand: OnboardingStand): boolean {
  const f = checklistFortschritt(stand.checklistItems);
  return f.gesamt === 0 || f.alleErledigt;
}

/**
 * Ist der Fragebogen-Link tot? Dieselbe Regel wie `validateMagicToken`
 * (`tokenExpiresAt < jetzt`); ein unlesbares Datum zaehlt als abgelaufen.
 */
export function fragebogenLinkAbgelaufen(stand: Pick<OnboardingStand, "tokenExpiresAt">, jetzt: Date): boolean {
  const ablauf = new Date(stand.tokenExpiresAt);
  return Number.isNaN(ablauf.getTime()) || ablauf.getTime() < jetzt.getTime();
}

/**
 * Ist der Modalitaeten-Link tot (oder gibt es keinen)? Dieselbe Regel wie
 * `validateSupervisorToken`: Ein FEHLENDES Ablaufdatum zaehlt als abgelaufen
 * (wie beim Vertragsende). Bewusst nicht `vorgesetztenLinkAbgelaufen` aus
 * `onboarding-spuren.ts` — die wertet ein fehlendes Datum als gueltig und
 * bleibt fuer ihre bisherigen Aufrufer unveraendert.
 */
export function modalitaetenLinkAbgelaufen(
  stand: Pick<OnboardingStand, "supervisorToken" | "supervisorTokenExpiresAt">,
  jetzt: Date,
): boolean {
  if (!stand.supervisorToken) return false;
  if (!stand.supervisorTokenExpiresAt) return true;
  const ablauf = new Date(stand.supervisorTokenExpiresAt);
  return Number.isNaN(ablauf.getTime()) || ablauf.getTime() < jetzt.getTime();
}

export function onboardingLage(stand: OnboardingStand, jetzt: Date): OnboardingLage {
  switch (stand.status) {
    case "COMPLETED":
      return "abgeschlossen";
    case "EXPIRED":
      return "abgesagt";
    case "REVIEWED":
      return checklisteFertig(stand) ? "abschluss" : "checkliste";
  }
  // Ab hier ein Link-Status (oder ein unbekannter Wert — dann entscheiden die
  // Spuren allein, wie in `gesamtStatus`).
  if (bereitZurPruefung(stand)) return "pruefen";

  const fb = mitarbeiterAbgesendet(stand);
  const mod = vorgesetzteAbgesendet(stand);
  if (!fb && fragebogenLinkAbgelaufen(stand, jetzt)) return "fragebogen-link-abgelaufen";
  // fb && mod ergibt immer `bereitZurPruefung` (oben); hier fehlt mindestens eine Spur.
  if (!mod) {
    if (!stand.supervisorToken) return "link-fehlt";
    if (modalitaetenLinkAbgelaufen(stand, jetzt)) return "link-abgelaufen";
    return fb ? "modalitaeten-offen" : "beide-offen";
  }
  return "fragebogen-offen";
}

// =============================================
// Kataloge
// =============================================

/**
 * Lage → Text und Ton der Statuspille (Feinplan 3.4, F6).
 *
 * wait = wartet auf jemand anderen · info = HR ist dran · ok = erledigt ·
 * neutral = beendet ohne Ergebnis. EXPIRED heisst „Abgesagt" (E-A20: Der
 * Vorgang findet nicht statt); die Vorgangsliste behaelt bis U3 ihre Texte.
 */
export const ONBOARDING_PILLE: Record<OnboardingLage, PillenAngabe> = {
  "fragebogen-link-abgelaufen": { text: "Fragebogen-Link abgelaufen", ton: "info" },
  "link-fehlt": { text: "Modalitäten-Link offen", ton: "info" },
  "link-abgelaufen": { text: "Modalitäten-Link offen", ton: "info" },
  "beide-offen": { text: "Wartet auf Person und Führungskraft", ton: "wait" },
  "fragebogen-offen": { text: "Wartet auf Fragebogen", ton: "wait" },
  "modalitaeten-offen": { text: "Wartet auf Führungskraft", ton: "wait" },
  pruefen: { text: "Bereit zur Prüfung", ton: "info" },
  checkliste: { text: "Geprüft · Checkliste offen", ton: "info" },
  abschluss: { text: "Bereit zum Abschluss", ton: "info" },
  abgeschlossen: { text: "Abgeschlossen", ton: "ok" },
  abgesagt: { text: "Abgesagt", ton: "neutral" },
};

/** Satz fuer Rollen ohne `ADMIN_ROLES`, wo Pruefen oder Abschliessen dran ist (F2). */
export const NUR_LEITUNG_SATZ = "Prüfen und Abschließen: Personalleitung";

/** Ab so vielen Kalendertagen vor Dienstbeginn ist eine offene Spur dringlich (`wait`). */
export const DIENSTBEGINN_WARN_TAGE = 7;

// =============================================
// Texte
// =============================================

function anzahlText(n: number, eins: string, mehr: string): string {
  return `${n} ${n === 1 ? eins : mehr}`;
}

/** „heute", „morgen", „in 5 Tagen", „vor 3 Tagen" — Abstand zum Dienstbeginn. */
export function dienstbeginnTageText(tage: number): string {
  if (tage === 0) return "heute";
  if (tage === 1) return "morgen";
  if (tage > 1) return `in ${tage} Tagen`;
  return tage === -1 ? "vor 1 Tag" : `vor ${-tage} Tagen`;
}

function fragebogenText(stand: OnboardingStand): string {
  if (mitarbeiterAbgesendet(stand)) {
    const am = formatDatumDE(stand.submittedAt);
    return am ? `Fragebogen eingereicht am ${am}` : "Fragebogen eingereicht";
  }
  const { position, total, titel } = stand.fragebogenFortschritt;
  if (position > 0 && total > 0) return `Fragebogen ${position}/${total}`;
  // Position 0 trotz gespeichertem Schritt: Die Vorlage wurde geaendert, der
  // Schritt steht nicht mehr in der Strecke (`describeProgress`). Begonnen ist
  // der Fragebogen trotzdem — wie im Reiter Uebersicht mit dem Schrittitel.
  if ((stand.personalData?.currentStep ?? 0) > 0) {
    return titel ? `Fragebogen in Bearbeitung · ${titel}` : "Fragebogen in Bearbeitung";
  }
  return "Fragebogen noch nicht begonnen";
}

function modalitaetenText(stand: OnboardingStand): string {
  const f = modalitaetenFortschritt(stand.supervisorData);
  return f.begonnen ? `Modalitäten Schritt ${f.position} von ${f.total}` : "Modalitäten noch nicht begonnen";
}

/** „seit 12 Tagen eingeladen · zuletzt erinnert am 03.12.2026". */
function einladungText(stand: OnboardingStand, jetzt: Date): string | undefined {
  const eingeladen = new Date(stand.invitedAt);
  if (Number.isNaN(eingeladen.getTime())) return undefined;
  const tage = tageZwischen(berlinerKalendertag(eingeladen), berlinerKalendertag(jetzt));
  const seit = tage <= 0 ? "heute eingeladen" : tage === 1 ? "seit 1 Tag eingeladen" : `seit ${tage} Tagen eingeladen`;
  const erinnert = formatDatumDE(stand.lastEmployeeReminderAt);
  return erinnert ? `${seit} · zuletzt erinnert am ${erinnert}` : seit;
}

function mitNurLeitung(text: string | undefined, rechte: OnboardingRechte): string | undefined {
  if (rechte.pruefenUndAbschliessen) return text;
  return text ? `${text} · ${NUR_LEITUNG_SATZ}` : NUR_LEITUNG_SATZ;
}

// =============================================
// Schritte
// =============================================

function schritteBauen(stand: OnboardingStand, lage: OnboardingLage, jetzt: Date): ProzessSchritt[] {
  const fb = mitarbeiterAbgesendet(stand);
  const mod = vorgesetzteAbgesendet(stand);
  const inSpuren = SPUR_LAGEN.includes(lage);
  const abgesagt = lage === "abgesagt";
  const geprueft = stand.status === "REVIEWED" || stand.status === "COMPLETED";
  const fortschritt = checklistFortschritt(stand.checklistItems);
  const checkFertig = checklisteFertig(stand);
  const modF = modalitaetenFortschritt(stand.supervisorData);
  const { position, total } = stand.fragebogenFortschritt;
  // Pruefen-Beleg im abgesagten Vorgang: Er kann aus REVIEWED abgesagt worden sein.
  const wurdeGeprueft = geprueft || (abgesagt && Boolean(stand.reviewedAt));

  /** Vergangener Schritt ohne Beleg: im laufenden/abgeschlossenen Vorgang uebersprungen, im abgesagten nicht erreicht. */
  const ohneBeleg: SchrittStatus = abgesagt ? "kommend" : "uebersprungen";

  const fragebogenStatus: SchrittStatus = fb ? "erledigt" : inSpuren ? "aktiv" : ohneBeleg;
  // In der Lage „pruefen" fehlen Modalitaeten nur, wenn es keinen Link gibt
  // (ohne Link genuegt der Fragebogen) — der Schritt wurde uebersprungen.
  const modalitaetenStatus: SchrittStatus = mod ? "erledigt" : inSpuren ? "aktiv" : ohneBeleg;
  const pruefenStatus: SchrittStatus = wurdeGeprueft ? "erledigt" : lage === "pruefen" ? "aktiv" : "kommend";
  const checklisteStatus: SchrittStatus =
    lage === "checkliste"
      ? "aktiv"
      : lage === "abschluss"
        ? "erledigt"
        : lage === "abgeschlossen"
          ? checkFertig
            ? "erledigt"
            : "uebersprungen"
          : abgesagt && wurdeGeprueft && checkFertig
            ? "erledigt"
            : "kommend";
  // Abgesagt nach dem Abschluss (die Route erlaubt EXPIRED aus COMPLETED):
  // `completedAt` ist der Beleg, wie `reviewedAt` beim Pruefen.
  const wurdeAbgeschlossen = lage === "abgeschlossen" || (abgesagt && Boolean(stand.completedAt));
  const abschlussStatus: SchrittStatus = wurdeAbgeschlossen ? "erledigt" : lage === "abschluss" ? "aktiv" : "kommend";

  // HR ist an der Spur, deren Link fehlt oder abgelaufen ist — gelesen am
  // Link, nicht an der Lage: Ist der Fragebogen-Link tot, gilt die Lage
  // „fragebogen-link-abgelaufen", der Modalitaeten-Link kann trotzdem fehlen.
  const modLinkTot = !stand.supervisorToken || modalitaetenLinkAbgelaufen(stand, jetzt);
  const linkBeiHr = modalitaetenStatus === "aktiv" && modLinkTot;
  const fragebogenBeiHr = lage === "fragebogen-link-abgelaufen";
  const datumWenn = (status: SchrittStatus, wert: string | null | undefined) =>
    status === "erledigt" && wert ? wert : undefined;
  const offen = fortschritt.gesamt - fortschritt.erledigt;

  return [
    { key: "einladung", titel: "Einladung", status: "erledigt", zustaendig: "HR", datum: stand.invitedAt || undefined },
    {
      key: "fragebogen",
      titel: "Fragebogen",
      status: fragebogenStatus,
      zustaendig: fragebogenBeiHr ? "HR" : "Person",
      datum: datumWenn(fragebogenStatus, stand.submittedAt),
      fortschritt: !fb && position > 0 && total > 0 ? `${position}/${total}` : undefined,
      notiz: fragebogenBeiHr ? "Link abgelaufen" : undefined,
      reiter: ONBOARDING_SCHRITT_REITER.fragebogen,
      parallelZu: "modalitaeten",
    },
    {
      key: "modalitaeten",
      titel: "Modalitäten",
      status: modalitaetenStatus,
      zustaendig: linkBeiHr ? "HR" : "Führungskraft",
      datum: datumWenn(modalitaetenStatus, stand.supervisorSubmittedAt),
      fortschritt: !mod && stand.supervisorToken && modF.begonnen ? `${modF.position}/${modF.total}` : undefined,
      notiz:
        modalitaetenStatus === "erledigt"
          ? undefined
          : !stand.supervisorToken
            ? "kein Link"
            : modalitaetenLinkAbgelaufen(stand, jetzt)
              ? "Link abgelaufen"
              : undefined,
      reiter: ONBOARDING_SCHRITT_REITER.modalitaeten,
      parallelZu: "fragebogen",
    },
    {
      key: "pruefen",
      titel: "Prüfen",
      status: pruefenStatus,
      zustaendig: "HR",
      datum: datumWenn(pruefenStatus, stand.reviewedAt),
      reiter: ONBOARDING_SCHRITT_REITER.pruefen,
    },
    {
      key: "checkliste",
      titel: "Checkliste",
      status: checklisteStatus,
      zustaendig: "HR",
      fortschritt: fortschritt.gesamt > 0 ? `${fortschritt.erledigt}/${fortschritt.gesamt}` : undefined,
      notiz: checklisteStatus === "uebersprungen" && offen > 0 ? `${offen} offen` : undefined,
      reiter: ONBOARDING_SCHRITT_REITER.checkliste,
    },
    {
      key: "abschluss",
      titel: "Abschluss",
      status: abschlussStatus,
      zustaendig: "HR",
      datum: datumWenn(abschlussStatus, stand.completedAt),
    },
  ];
}

// =============================================
// Jetzt dran
// =============================================

/** Darf die Rolle diese Handlung? Sonst gibt es sie nicht (Regel 6). */
function erlaubt(aktion: OnboardingAktion, rechte: OnboardingRechte): boolean {
  const recht = AKTION_RECHT[aktion];
  return recht === null || rechte[recht];
}

function nurErlaubt(aktion: OnboardingAktion | undefined, rechte: OnboardingRechte): OnboardingAktion | undefined {
  return aktion && erlaubt(aktion, rechte) ? aktion : undefined;
}

/**
 * Frist und Dringlichkeit aus vorhandenen Regeln, keine neue Fristregel
 * (Feinplan 3.2): Waechter einer Abteilung (`waechterHinweis` setzt
 * `anzeige.hinweisTon = "rot"`) → critical; Dienstbeginn in weniger als
 * `DIENSTBEGINN_WARN_TAGE` Tagen bei offener Spur → wait.
 */
function fristVon(
  stand: OnboardingStand,
  lage: OnboardingLage,
  jetzt: Date,
): Pick<JetztDran, "frist" | "dringlichkeit"> {
  const waechter = (stand.abteilungen?.zeilen ?? []).some((z) => z.anzeige.hinweisTon === "rot");
  const beginn = ablaufKalendertag(stand.supervisorData?.vertragsbeginn ?? null);
  const frist = beginn
    ? (() => {
        const tage = tageZwischen(berlinerKalendertag(jetzt), beginn);
        return {
          text: `Dienstbeginn ${formatDatumDE(stand.supervisorData?.vertragsbeginn)} · ${dienstbeginnTageText(tage)}`,
          tage,
        };
      })()
    : null;

  if (waechter) return { ...(frist ? { frist: frist.text } : {}), dringlichkeit: "critical" };
  if (!frist) return {};
  const spurOffen = SPUR_LAGEN.includes(lage);
  if (spurOffen && frist.tage < DIENSTBEGINN_WARN_TAGE) return { frist: frist.text, dringlichkeit: "wait" };
  return { frist: frist.text };
}

function jetztDranBauen(
  stand: OnboardingStand,
  lage: OnboardingLage,
  rechte: OnboardingRechte,
  jetzt: Date,
): JetztDran<OnboardingAktion> | null {
  const frist = fristVon(stand, lage, jetzt);
  // Eine Handlung, die die Rolle nicht darf, gibt es nicht (Regel 6): Der Satz
  // bleibt, der Schluessel faellt weg.
  const mit = ({ aktion, nebenAktion, ...rest }: JetztDran<OnboardingAktion>): JetztDran<OnboardingAktion> => {
    const a = nurErlaubt(aktion, rechte);
    const n = nurErlaubt(nebenAktion, rechte);
    return { ...rest, ...(a ? { aktion: a } : {}), ...(n ? { nebenAktion: n } : {}), ...frist };
  };

  switch (lage) {
    case "fragebogen-link-abgelaufen": {
      const am = formatDatumDE(stand.tokenExpiresAt);
      // Neuer Link ueber `/fragebogen-link` (F11); gespeicherte Angaben bleiben.
      // Ohne Bearbeitungsrecht nur der Zustand: „neuen senden" waere ein
      // Auftrag, den die Rolle nicht ausfuehren kann (es gibt keinen Knopf).
      return mit({
        satz: rechte.bearbeiten ? "Fragebogen-Link ist abgelaufen – neuen senden" : "Fragebogen-Link ist abgelaufen",
        bei: "HR",
        unterzeile: `${fragebogenText(stand)}${am ? ` · abgelaufen am ${am}` : ""}`,
        aktion: "fragebogen-link-neu-senden",
      });
    }
    case "link-fehlt":
      return mit({
        satz: "Modalitäten-Link an die Führungskraft senden",
        bei: "HR",
        unterzeile: fragebogenText(stand),
        aktion: "modalitaeten-link-senden",
      });
    case "link-abgelaufen": {
      const am = formatDatumDE(stand.supervisorTokenExpiresAt);
      const an = stand.supervisorEmail ? ` an ${stand.supervisorEmail}` : "";
      return mit({
        satz: "Modalitäten-Link ist abgelaufen – neuen senden",
        bei: "HR",
        unterzeile: `Link${an} abgelaufen${am ? ` am ${am}` : ""} · ${fragebogenText(stand)}`,
        aktion: "modalitaeten-link-neu-senden",
      });
    }
    case "beide-offen":
      return mit({
        satz: "Wartet auf Fragebogen und Modalitäten",
        bei: "PERSON_UND_FUEHRUNGSKRAFT",
        unterzeile: `${fragebogenText(stand)} · ${modalitaetenText(stand)}`,
      });
    case "fragebogen-offen":
      return mit({
        satz: "Wartet auf den Fragebogen",
        bei: "PERSON",
        unterzeile: [fragebogenText(stand), einladungText(stand, jetzt)].filter(Boolean).join(" · "),
      });
    case "modalitaeten-offen": {
      const seit = formatDatumDE(stand.supervisorLinkSentAt);
      const link = stand.supervisorEmail
        ? `Link an ${stand.supervisorEmail}${seit ? ` seit ${seit}` : ""}`
        : seit
          ? `Link seit ${seit}`
          : "";
      return mit({
        satz: "Wartet auf die Modalitäten",
        bei: "FUEHRUNGSKRAFT",
        unterzeile: [link, modalitaetenText(stand)].filter(Boolean).join(" · "),
      });
    }
    case "pruefen": {
      const n = stand.offeneNachweise ?? 0;
      return mit({
        satz: "Angaben und Dokumente prüfen",
        bei: "HR",
        unterzeile: mitNurLeitung(
          n > 0 ? anzahlText(n, "offener Nachweis", "offene Nachweise") : undefined,
          rechte,
        ),
        aktion: "pruefen",
      });
    }
    case "checkliste": {
      const zeilen = stand.abteilungen?.zeilen ?? [];
      const nichtInformiert = zeilen.filter((z) => !z.link?.sentAt).length;
      const gesperrt = stand.abteilungen?.gesperrt ?? null;
      const stellen =
        zeilen.length === 0
          ? undefined
          : nichtInformiert > 0
            ? `${anzahlText(nichtInformiert, "Stelle", "Stellen")} noch nicht informiert`
            : "Alle Stellen informiert";
      const informieren = abteilungenInformierbar(stand) && erlaubt("abteilungen-informieren", rechte);
      return mit({
        satz: "Checkliste abarbeiten",
        bei: "HR",
        unterzeile: [stellen, gesperrt?.text].filter(Boolean).join(" · ") || undefined,
        aktion: informieren ? "abteilungen-informieren" : "zur-checkliste",
      });
    }
    case "abschluss":
      return mit({
        satz: "Vorgang abschließen",
        bei: "HR",
        unterzeile: mitNurLeitung(
          stand.unterlagen?.laufend ? "Eine laufende Nachforderung verhindert den Abschluss nicht." : undefined,
          rechte,
        ),
        aktion: "abschliessen",
      });
    default:
      return null;
  }
}

/**
 * Wuerde „Abteilungen informieren" jetzt jemanden anschreiben? Dieselben
 * Bedingungen wie `POST /api/onboarding/[id]/abteilungen` (kein Endstatus,
 * keine Versandsperre, mindestens eine informierbare Stelle).
 */
function abteilungenInformierbar(stand: OnboardingStand): boolean {
  if (stand.status === "COMPLETED" || stand.status === "EXPIRED") return false;
  const abt = stand.abteilungen;
  return Boolean(abt) && !abt!.gesperrt && abt!.informierbar > 0;
}

// =============================================
// Oeffentliche Funktionen
// =============================================

/** Der Stand der Prozessleiste fuer einen Einstellungsvorgang. */
export function onboardingProzessStand(
  stand: OnboardingStand,
  rechte: OnboardingRechte,
  jetzt: Date,
): ProzessStand<OnboardingAktion> {
  const lage = onboardingLage(stand, jetzt);
  return {
    modus: "schritte",
    schritte: schritteBauen(stand, lage, jetzt),
    jetztDran: jetztDranBauen(stand, lage, rechte, jetzt),
    ...(lage === "abgeschlossen" ? { ende: "abgeschlossen" as const } : {}),
    // „Abgesagt" wie die Statuspille (Logbuch Tag 2: Leiste und Pille sagten
    // „Abgebrochen" und „Abgesagt").
    ...(lage === "abgesagt" ? { ende: "abgesagt" as const } : {}),
  };
}

/**
 * Die Punkte des „…"-Menues: Handlungen, die Vorgang und Rolle zulassen, die
 * aber nicht der naechste Schritt sind. Handlungen aus „Jetzt dran" erscheinen
 * hier nicht noch einmal — jede Handlung hat genau einen Ort. „Vorgang als
 * abgesagt markieren …" steht am Ende (F3).
 */
export function onboardingMenue(
  stand: OnboardingStand,
  rechte: OnboardingRechte,
  jetzt: Date,
): OnboardingAktion[] {
  const lage = onboardingLage(stand, jetzt);
  const jetztDran = jetztDranBauen(stand, lage, rechte, jetzt);
  const laeuft = lage !== "abgeschlossen" && lage !== "abgesagt";
  const modLinkGueltig = Boolean(stand.supervisorToken) && !modalitaetenLinkAbgelaufen(stand, jetzt);

  const punkte: OnboardingAktion[] = [];
  // Kopieren nur, solange der Link etwas nuetzt: die Spur darf schreiben UND
  // der Link ist nicht abgelaufen (dieselben Regeln wie die oeffentlichen Gates).
  if (darfMitarbeiterSchreiben(stand) && !fragebogenLinkAbgelaufen(stand, jetzt)) punkte.push("fragebogen-link-kopieren");
  // Neuer Fragebogen-Link, solange `/fragebogen-link` ihn annimmt (F11): bei
  // abgelaufenem Link steht er in „Jetzt dran" (und faellt unten heraus), bei
  // gueltigem hier — etwa nach einer verlorenen Mail; der alte wird ungueltig.
  if (darfMitarbeiterSchreiben(stand)) punkte.push("fragebogen-link-neu-senden");
  if (modLinkGueltig && darfVorgesetzteSchreiben(stand)) punkte.push("modalitaeten-link-kopieren");
  // Senden bzw. neu senden, solange `/supervisor-link` es annimmt — aber nur,
  // wenn es keinen GUELTIGEN Link gibt: Mit gueltigem Link und derselben
  // Adresse verwendet die Route ihn wieder (keine Mail, kein neuer Token).
  // Einen Adresswechsel bietet die Gruppe „Führungskraft" im Reiter Übersicht
  // an (Feinplan 3.3: ein Ort fuer „Link senden/erneuern …").
  if (darfVorgesetzteSchreiben(stand) && !modLinkGueltig) {
    punkte.push(stand.supervisorToken ? "modalitaeten-link-neu-senden" : "modalitaeten-link-senden");
  }
  // Vor der Pruefung erreichbar wie heute (`aktionenAuchKommend`), aber im Menue.
  if (abteilungenInformierbar(stand)) punkte.push("abteilungen-informieren");
  // Abschliessen geht schon mit offener Checkliste (die Route verlangt nur
  // REVIEWED; offene Ausstattung fragt der Abschluss-Dialog nach).
  if (stand.status === "REVIEWED") punkte.push("abschliessen");
  // Ohne Bedingung wie auf der heutigen Seite; die Route prueft nur EXPORT_ROLES.
  punkte.push("csv-export");
  if (laeuft) punkte.push("absagen");

  const inJetztDran = new Set([jetztDran?.aktion, jetztDran?.nebenAktion]);
  return punkte.filter((aktion) => !inJetztDran.has(aktion) && erlaubt(aktion, rechte));
}

/**
 * Die EINE Statuspille des Seitenkopfs: aus der Lage, nicht aus dem Status
 * allein (Regel 3) — derselbe Status SUPERVISOR_PENDING heisst „Wartet auf
 * Führungskraft" mit gueltigem und „Modalitäten-Link offen" mit abgelaufenem
 * Link.
 */
export function onboardingPille(stand: OnboardingStand, jetzt: Date): PillenAngabe {
  return ONBOARDING_PILLE[onboardingLage(stand, jetzt)];
}
