/**
 * CREDO HR-Portal – Onboarding: Kurzleiste „Sie sind hier“ im Reiter Dokumente
 *
 * Rein und client-sicher. Frueher standen hier auch die Schritte des
 * Steppers der HR-Uebersicht und die Spuren-Chips; beide sind mit der neuen
 * Detailseite entfallen (Prozessleiste aus `src/lib/prozess/onboarding.ts`,
 * Feinplan Onboarding 3.3). Die Kurzleiste ersetzt Tag 5 des Feinplans.
 *
 * Gelesen werden nur die Spuren-Funktionen (`src/lib/onboarding-spuren.ts`),
 * nie `personalData.isComplete` und nie der Status allein.
 */

import { checklistFortschritt } from "@/lib/ausstattung";
import type { FragebogenFortschritt } from "@/lib/fragebogen-steps";
import { mitarbeiterAbgesendet, vorgesetzteAbgesendet } from "@/lib/onboarding-spuren";

// =============================================
// Eingaben
// =============================================

/**
 * Was die Schritte vom Vorgang brauchen — eine EIGENE, enge Schnittstelle.
 *
 * Bewusst kein Import von `DetailData`: Das erspart den Zirkelbezug auf
 * `detail-content.tsx` und haelt die Tests bei den paar Feldern, um die es
 * geht. `DetailData` erfuellt sie strukturell.
 */
export interface SchritteStand {
  status: string;
  token: string;
  invitedAt: string;
  submittedAt: string | null;
  supervisorSubmittedAt: string | null;
  supervisorToken: string | null;
  supervisorEmail: string | null;
  supervisorTokenExpiresAt: string | null;
  /** Wann der Vorgesetzten-Link verschickt wurde (Spread aus GET /api/onboarding/[id]). */
  supervisorLinkSentAt: string | null;
  reviewedAt: string | null;
  completedAt: string | null;
  fragebogenFortschritt: FragebogenFortschritt;
  personalData: { isComplete: boolean; currentStep: number } | null;
  /**
   * `mitAusstattung` (Paket A2) entscheidet, ob das Formular der Fuehrungskraft
   * fuenf oder sechs Schritte hat — `modalitaetenFortschritt` liest es mit.
   * Fehlt es oder ist es `null`/`false`, bleibt es bei fuenf Schritten.
   */
  supervisorData: {
    isComplete: boolean;
    currentStep: number;
    mitAusstattung?: boolean | null;
  } | null;
  /** Nur die Anzahl wird gebraucht — ein Array erfuellt das. */
  documents: { length: number };
  checklistItems: {
    id: string;
    title: string;
    isCompleted: boolean;
    assignee: string | null;
    notes: string | null;
    /**
     * Von HR gestrichen (Ausstattung & Zugaenge, F2): zugleich `isCompleted`,
     * zaehlt aber weder im Zaehler noch im Nenner (`checklistFortschritt`).
     */
    entfaelltAm?: string | Date | null;
  }[];
}

// =============================================
// Kurzleiste „Sie sind hier" (Dokumente-Hub)
// =============================================

export interface Kurzschritt {
  label: string;
  done: boolean;
}

/**
 * Die sechs Stationen als Kurzleiste.
 *
 * `aktuell` ist eine MENGE, kein einzelner Index: Solange beide Spuren offen
 * sind, ist HR an zwei Stellen gleichzeitig. Frueher nahm die Leiste
 * `findIndex(s => !s.done)` und konnte immer nur eine Station hervorheben —
 * die Modalitaeten fielen unter den Tisch.
 */
export function onboardingKurzschritte(s: SchritteStand): {
  schritte: Kurzschritt[];
  aktuell: Set<number>;
} {
  const fbAb = mitarbeiterAbgesendet(s);
  const modAb = vorgesetzteAbgesendet(s);
  // Ohne entfallene Aufgaben (F2, `checklistFortschritt`) — wie der Stepper.
  const checklistAllDone = checklistFortschritt(s.checklistItems).alleErledigt;
  const istAbgeschlossen = s.status === "COMPLETED";
  const geprueft = s.status === "REVIEWED" || istAbgeschlossen;

  const schritte: Kurzschritt[] = [
    { label: "Einladung", done: true },
    { label: "Fragebogen", done: fbAb },
    { label: "Modalitäten", done: modAb },
    { label: "Prüfen", done: geprueft },
    { label: "Checkliste", done: checklistAllDone || istAbgeschlossen },
    { label: "Abschluss", done: istAbgeschlossen },
  ];

  const aktuell = new Set<number>();
  if (!fbAb && !modAb) {
    aktuell.add(1);
    aktuell.add(2);
  } else {
    const erste = schritte.findIndex((x) => !x.done);
    aktuell.add(erste === -1 ? schritte.length - 1 : erste);
  }

  return { schritte, aktuell };
}
