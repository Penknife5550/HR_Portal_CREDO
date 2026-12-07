/**
 * Die Schritte der HR-Uebersicht (Onboarding, Paket 2).
 *
 * Geprueft wird die REINE Datei `vorgaenge/onboarding/[id]/uebersicht-schritte.ts`, nicht
 * ein Render von `TabOverview`: Die fuenf Konstellationen sind Datenfaelle, und
 * ueber einen Render gepruefte Datenfaelle machen jeden unbeteiligten Umbau in
 * der 3400-Zeilen-Datei zum Testbruch.
 *
 * Die Kernaussage aller Faelle: DIE MODALITAETEN-SPUR HAENGT NICHT AM
 * FRAGEBOGEN. Frueher stand ihr Schritt auf „upcoming" und trug keinen Knopf,
 * solange der Fragebogen offen war — obwohl die Route beides laengst erlaubt.
 */
import {
  onboardingKurzschritte,
  type SchritteStand,
} from "@/app/(portal)/vorgaenge/onboarding/[id]/uebersicht-schritte";

function stand(teil: Partial<SchritteStand> = {}): SchritteStand {
  return {
    status: "IN_PROGRESS",
    token: "tok-fb",
    invitedAt: "2026-09-08T12:00:00.000Z",
    submittedAt: null,
    supervisorSubmittedAt: null,
    supervisorToken: null,
    supervisorEmail: null,
    supervisorTokenExpiresAt: null,
    supervisorLinkSentAt: null,
    reviewedAt: null,
    completedAt: null,
    fragebogenFortschritt: {
      position: 4,
      total: 9,
      titel: "Sozialversicherung",
      prozent: 44,
    },
    personalData: { isComplete: false, currentStep: 4 },
    supervisorData: null,
    documents: { length: 0 },
    checklistItems: [],
    ...teil,
  };
}

// =============================================
// „Sie sind hier"
// =============================================

describe("onboardingKurzschritte", () => {
  it("beide Spuren offen: ZWEI aktuelle Stationen", () => {
    const { schritte: stationen, aktuell } = onboardingKurzschritte(stand());
    expect(stationen.map((x) => x.label)).toEqual([
      "Einladung",
      "Fragebogen",
      "Modalitäten",
      "Prüfen",
      "Checkliste",
      "Abschluss",
    ]);
    expect([...aktuell].sort()).toEqual([1, 2]);
  });

  it("eine Spur fertig: nur die erste offene Station", () => {
    const { aktuell } = onboardingKurzschritte(
      stand({
        submittedAt: "2026-09-19T12:00:00.000Z",
        personalData: { isComplete: true, currentStep: 9 },
        supervisorToken: "tok-sv",
      }),
    );
    expect([...aktuell]).toEqual([2]);
  });

  it("abgeschlossen: die letzte Station", () => {
    const { schritte: stationen, aktuell } = onboardingKurzschritte(
      stand({
        status: "COMPLETED",
        submittedAt: "2026-09-19T12:00:00.000Z",
        personalData: { isComplete: true, currentStep: 9 },
        supervisorSubmittedAt: "2026-09-18T12:00:00.000Z",
        supervisorData: { isComplete: true, currentStep: 5 },
        checklistItems: [
          { id: "c1", title: "Konto", isCompleted: true, assignee: null, notes: null },
        ],
      }),
    );
    expect(stationen.every((x) => x.done)).toBe(true);
    expect([...aktuell]).toEqual([5]);
  });

  it("Station „Checkliste“ ohne entfallene Aufgaben (F2): erledigt + entfallen = fertig, nur entfallen = nicht", () => {
    const basis = {
      status: "REVIEWED",
      submittedAt: "2026-09-19T12:00:00.000Z",
      personalData: { isComplete: true, currentStep: 9 },
      supervisorSubmittedAt: "2026-09-18T12:00:00.000Z",
      supervisorData: { isComplete: true, currentStep: 5 },
    };
    const weg = { id: "w", title: "Parkplatz", isCompleted: true, assignee: null, notes: null, entfaelltAm: "2026-09-20T08:00:00.000Z" };
    const mitErledigter = onboardingKurzschritte(
      stand({ ...basis, checklistItems: [{ id: "c1", title: "Konto", isCompleted: true, assignee: null, notes: null }, weg] }),
    );
    expect(mitErledigter.schritte[4]).toEqual({ label: "Checkliste", done: true });
    const nurEntfallen = onboardingKurzschritte(stand({ ...basis, checklistItems: [weg] }));
    expect(nurEntfallen.schritte[4]).toEqual({ label: "Checkliste", done: false });
    expect([...nurEntfallen.aktuell]).toEqual([4]);
  });
});

// =============================================
// Paket A2: Merker `mitAusstattung` (sechs statt fuenf Schritte)
