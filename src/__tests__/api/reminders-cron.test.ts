/**
 * Tests: Onboarding-Erinnerungen (POST /api/cron/reminders)
 *
 * Drei Fehler, die hier belegt behoben sind:
 *   1. Der Link in der Vorgesetzten-Erinnerung fuehrte auf /vorgesetzter/<token>
 *      — eine Seite, die es nicht gibt (404). Richtig ist /modalitaeten/<token>.
 *   2. Die Fuehrungskraft wurde nur bei Status SUPERVISOR_PENDING erinnert,
 *      also erst nach dem Fragebogen. Im parallelen Ablauf entsteht der Link
 *      oft frueher — sie bekam dann nie eine Erinnerung.
 *   3. Der Merker „zuletzt erinnert" wurde auch gesetzt, wenn die Mail gar
 *      nicht rausging. Jetzt bei SENT und SKIPPED (Vorlage aus — ein neuer
 *      Versuch aendert nichts, sonst liefe die Erinnerung samt Webhook
 *      taeglich), aber nicht bei FAILED (der naechste Lauf versucht es erneut).
 *
 * Dazu aus dem Review von Paket 1:
 *   4. Bestandslinks ohne `supervisorLinkSentAt` rechnen ab dem aus dem Ablauf
 *      zurueckgerechneten Erzeugungszeitpunkt, nicht ab der Einladung der
 *      Person — sonst kam gleich nach dem Deploy „seit 23 Tagen offen" zu
 *      einem zwei Tage alten Link.
 *   5. Ohne bekannten Namen steht in der Vorgesetzten-Erinnerung die neutrale
 *      Bezeichnung, nie die private E-Mail-Adresse der Person.
 *
 * Dazu aus Paket 5:
 *   6. Abschnitt 3 erinnert die Abteilungen eines Onboardings und meldet sein
 *      Ergebnis als `departmentReminders`. `total` bleibt Mitarbeiter +
 *      Vorgesetzte (n8n prueft diese Zahl). Der Dienst ist hier eine Huelle —
 *      seine Regeln stehen in src/__tests__/lib/abteilungsaufgaben-onboarding.test.ts;
 *      ungemockt liefe er gegen den schmalen Prisma-Mock dieser Datei und
 *      verbrauchte die `findMany`-Antworten der Abschnitte 1 und 2.
 *
 * Dazu aus Paket A3 (Ausstattung & Zugaenge, S12):
 *   7. Abschnitt 3a holt fehlende Ausstattungsaufgaben nach — VOR den
 *      Abteilungs-Erinnerungen — und meldet sein Ergebnis als `ausstattung`.
 *      Auch dieser Lauf ist hier eine Huelle (Regeln in
 *      src/__tests__/lib/ausstattung-lauf.test.ts); ein Fehler dort laesst die
 *      uebrigen Abschnitte stehen.
 *   8. (S18, E-A18) Abschnitt 4 schickt die Sammelmail „Ausstattung noch
 *      offen“ an HR — NACH den Abteilungs-Erinnerungen — und meldet sie im
 *      selben Feld als `ausstattung.sammelmail`; `ausstattung.errors` zaehlt
 *      die Ausnahmen beider Abschnitte. Auch hier eine Huelle.
 */

const mockPrisma = {
  onboardingProcess: { findMany: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
  auditLog: { create: jest.fn() },
  emailLog: { deleteMany: jest.fn() },
};
const mockTriggerWebhooks = jest.fn();
const mockAbteilungsErinnerungen = jest.fn();
const mockAusstattungLauf = jest.fn();
const mockSammelmailLauf = jest.fn();

// Anspruch, Sperre und Protokoll des Zeitplaners sind in zeitplaner-*.test.ts
// geprueft; hier zaehlt nur die Lauf-Funktion hinter der duennen Route.
jest.mock("@/lib/zeitplaner/ausfuehren", () => ({
  laufUeberRoute: (_schluessel: string, opts: unknown, funktion: (o: unknown) => unknown) => funktion(opts),
}));
jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));
jest.mock("@/lib/webhooks", () => ({ triggerWebhooks: mockTriggerWebhooks }));
jest.mock("@/lib/url", () => ({ getBaseUrl: () => "https://hr.example" }));
jest.mock("@/lib/abteilungsaufgaben-onboarding", () => ({
  onboardingErinnerungenSenden: (...a: unknown[]) => mockAbteilungsErinnerungen(...a),
}));
jest.mock("@/lib/ausstattung-lauf", () => ({
  ausstattungNachholenLauf: (...a: unknown[]) => mockAusstattungLauf(...a),
  ausstattungSammelmailLauf: (...a: unknown[]) => mockSammelmailLauf(...a),
  leeresNachholErgebnis: () => ({ nachgeholt: { vorgaenge: 0, aufgaben: 0 }, errors: 0 }),
  leeresSammelmailErgebnis: () => ({ sammelmail: { versendet: 0, nichtZugestellt: 0, uebersprungen: 0 }, errors: 0 }),
}));

import { POST } from "@/app/api/cron/reminders/route";
import { MITARBEITER_NEUTRAL } from "@/lib/onboarding-spuren";
import { NextRequest } from "next/server";

const SECRET = "test-cron-secret";
const TAG = 86_400_000;

function req(token: string | null = SECRET): NextRequest {
  return new NextRequest("http://localhost:3000/api/cron/reminders", {
    method: "POST",
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
}

function tageZurueck(n: number) {
  return new Date(Date.now() - n * TAG);
}

function tageVoraus(n: number) {
  return new Date(Date.now() + n * TAG);
}

function vgVorgang(teil: Record<string, unknown> = {}) {
  return {
    id: "ob1",
    displayId: "2026-GYM-014",
    status: "IN_PROGRESS",
    email: "anna.privat@example.org",
    firstName: "Anna",
    lastName: "Beispiel",
    invitedAt: tageZurueck(20),
    supervisorToken: "vg-token",
    supervisorEmail: "schulleitung@fes.example",
    supervisorSubmittedAt: null,
    supervisorLinkSentAt: tageZurueck(9),
    // 30 Tage Gueltigkeit ab dem Link vor 9 Tagen.
    supervisorTokenExpiresAt: tageVoraus(21),
    lastSupervisorReminderAt: null,
    organization: { name: "FES Gymnasium" },
    personalData: { firstName: null, lastName: null },
    supervisorData: { isComplete: false },
    ...teil,
  };
}

function maVorgang(teil: Record<string, unknown> = {}) {
  return {
    id: "ob2",
    displayId: "2026-GYM-015",
    status: "IN_PROGRESS",
    email: "bert@example.org",
    firstName: null,
    lastName: null,
    token: "ma-token",
    invitedAt: tageZurueck(10),
    organization: { name: "FES Gymnasium" },
    personalData: { firstName: "Bert", lastName: "Muster" },
    ...teil,
  };
}

/** Die WHERE-Bedingungen der beiden Abfragen: [Mitarbeitende, Vorgesetzte]. */
function abfragen() {
  return mockPrisma.onboardingProcess.findMany.mock.calls.map((c) => c[0].where);
}

beforeEach(() => {
  jest.clearAllMocks();
  process.env.CRON_SECRET = SECRET;
  mockPrisma.onboardingProcess.findMany.mockResolvedValue([]);
  mockPrisma.onboardingProcess.update.mockResolvedValue({});
  mockPrisma.onboardingProcess.updateMany.mockResolvedValue({ count: 1 });
  mockPrisma.auditLog.create.mockResolvedValue({});
  mockPrisma.emailLog.deleteMany.mockResolvedValue({ count: 0 });
  mockTriggerWebhooks.mockResolvedValue({ status: "SENT" });
  mockAbteilungsErinnerungen.mockResolvedValue({
    remindersProcessed: 0,
    errors: 0,
    details: [],
    uebersprungen: [],
  });
  mockAusstattungLauf.mockResolvedValue({ nachgeholt: { vorgaenge: 0, aufgaben: 0 }, errors: 0 });
  mockSammelmailLauf.mockResolvedValue({ sammelmail: { versendet: 0, nichtZugestellt: 0, uebersprungen: 0 }, errors: 0 });
});

/** `ausstattung` der Antwort ohne Befund (Abschnitte 3a und 4). */
const OHNE_SAMMELMAIL = { versendet: 0, nichtZugestellt: 0, uebersprungen: 0 };

describe("Zugriff", () => {
  it("verlangt das Cron-Geheimnis", async () => {
    expect((await POST(req("falsch"))).status).toBe(401);
    expect(mockPrisma.onboardingProcess.findMany).not.toHaveBeenCalled();
  });
});

describe("Mitarbeiter-Erinnerung", () => {
  it("erinnert nur, wenn der Fragebogen offen UND der Link noch gueltig ist", async () => {
    await POST(req());
    const [ma] = abfragen();
    expect(ma.submittedAt).toBeNull();
    expect(ma.status).toEqual({ in: ["INVITED", "IN_PROGRESS"] });
    // Frueher ging die Erinnerung auch mit einem toten Link hinaus.
    expect(ma.tokenExpiresAt.gt).toBeInstanceOf(Date);
    expect(ma.tokenExpiresAt.gt.getTime()).toBeGreaterThan(Date.now() - 60_000);
  });

  it("setzt den Merker und protokolliert nur bei tatsaechlich versendeter Mail", async () => {
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([maVorgang()])
      .mockResolvedValueOnce([]);

    const res = await POST(req());
    const daten = await res.json();

    expect(daten.employeeReminders).toBe(1);
    // Bedingt auf den gelesenen Token: Ein neuer Fragebogen-Link (F11)
    // dazwischen behaelt seinen eigenen Merker.
    expect(mockPrisma.onboardingProcess.updateMany).toHaveBeenCalledWith({
      where: { id: "ob2", token: maVorgang().token },
      data: { lastEmployeeReminderAt: expect.any(Date) },
    });
    expect(mockPrisma.auditLog.create.mock.calls[0][0].data.action).toBe(
      "EMPLOYEE_REMINDER_SENT",
    );
  });

  it("laesst den Merker bei FAILED stehen — der naechste Lauf versucht es erneut", async () => {
    mockTriggerWebhooks.mockResolvedValue({ status: "FAILED" });
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([maVorgang()])
      .mockResolvedValueOnce([]);

    const daten = await (await POST(req())).json();

    expect(daten.employeeReminders).toBe(0);
    expect(daten.notSent).toBe(1);
    expect(mockPrisma.onboardingProcess.updateMany).not.toHaveBeenCalled();
    expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
  });

  it("setzt den Merker bei SKIPPED (Vorlage deaktiviert), protokolliert aber keine Erinnerung", async () => {
    // Ohne Merker liefe die Erinnerung taeglich: triggerWebhooks feuert die
    // DB-Webhooks unabhaengig vom Mailergebnis, und jeder Lauf schriebe einen
    // SKIPPED-Eintrag ins Versandprotokoll.
    mockTriggerWebhooks.mockResolvedValue({ status: "SKIPPED", detail: "E-Mail-Vorlage ist deaktiviert" });
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([maVorgang()])
      .mockResolvedValueOnce([]);

    const daten = await (await POST(req())).json();

    expect(daten.employeeReminders).toBe(0);
    expect(daten.notSent).toBe(1);
    expect(mockPrisma.onboardingProcess.updateMany).toHaveBeenCalledWith({
      where: { id: "ob2", token: maVorgang().token },
      data: { lastEmployeeReminderAt: expect.any(Date) },
    });
    expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
  });

  it("laesst den Merker stehen, wenn der Dispatcher gar kein Ergebnis liefert", async () => {
    mockTriggerWebhooks.mockResolvedValue(null);
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([maVorgang()])
      .mockResolvedValueOnce([]);

    const daten = await (await POST(req())).json();

    expect(daten.notSent).toBe(1);
    expect(mockPrisma.onboardingProcess.updateMany).not.toHaveBeenCalled();
  });
});

describe("Vorgesetzten-Erinnerung", () => {
  it("erinnert unabhaengig vom Fragebogen — kein Status SUPERVISOR_PENDING mehr im Filter", async () => {
    await POST(req());
    const [, vg] = abfragen();
    expect(vg.status).toEqual({ notIn: ["REVIEWED", "COMPLETED", "EXPIRED"] });
    expect(vg.supervisorToken).toEqual({ not: null });
    expect(vg.supervisorEmail).toEqual({ not: null });
    expect(vg.supervisorSubmittedAt).toBeNull();
    expect(vg.supervisorTokenExpiresAt.gt).toBeInstanceOf(Date);
  });

  it("rechnet die 7 Tage ab letzter Erinnerung, sonst ab dem Link, sonst ab dem zurueckgerechneten Link", async () => {
    await POST(req());
    const [, vg] = abfragen();
    expect(vg.OR).toEqual([
      { lastSupervisorReminderAt: { lt: expect.any(Date) } },
      { lastSupervisorReminderAt: null, supervisorLinkSentAt: { lt: expect.any(Date) } },
      {
        lastSupervisorReminderAt: null,
        supervisorLinkSentAt: null,
        invitedAt: { lt: expect.any(Date) },
        supervisorTokenExpiresAt: { lt: expect.any(Date) },
      },
    ]);
  });

  it("Bestandslink ohne supervisorLinkSentAt: faellig erst, wenn Ablauf minus 30 Tage vor der 7-Tage-Schwelle liegt", async () => {
    const vorher = Date.now();
    await POST(req());
    const [, vg] = abfragen();
    const bestand = vg.OR[2];

    // Schwelle = jetzt - 7 Tage; Erzeugung < Schwelle, also Ablauf < Schwelle + 30 Tage = jetzt + 23 Tage.
    const grenze = bestand.supervisorTokenExpiresAt.lt.getTime();
    expect(grenze).toBeGreaterThanOrEqual(vorher + 23 * TAG - 60_000);
    expect(grenze).toBeLessThanOrEqual(Date.now() + 23 * TAG + 60_000);
  });

  it("richtet die Rueckrechnung nach MAGIC_LINK_EXPIRY_HOURS", async () => {
    const alt = process.env.MAGIC_LINK_EXPIRY_HOURS;
    process.env.MAGIC_LINK_EXPIRY_HOURS = "168"; // 7 Tage
    try {
      const vorher = Date.now();
      await POST(req());
      const [, vg] = abfragen();
      // Schwelle + 7 Tage = jetzt.
      const grenze = vg.OR[2].supervisorTokenExpiresAt.lt.getTime();
      expect(Math.abs(grenze - vorher)).toBeLessThan(60_000);
    } finally {
      if (alt === undefined) delete process.env.MAGIC_LINK_EXPIRY_HOURS;
      else process.env.MAGIC_LINK_EXPIRY_HOURS = alt;
    }
  });

  it("verlinkt auf /modalitaeten/ — nicht auf die 404-Seite /vorgesetzter/", async () => {
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([vgVorgang()]);

    await POST(req());

    const [ereignis, nutzlast] = mockTriggerWebhooks.mock.calls[0];
    expect(ereignis).toBe("supervisor-reminder");
    expect(nutzlast.modalitaetenLink).toBe("https://hr.example/modalitaeten/vg-token");
    expect(nutzlast.supervisor_link).toBe("https://hr.example/modalitaeten/vg-token");
    expect(JSON.stringify(nutzlast)).not.toContain("/vorgesetzter/");
  });

  it("zaehlt die offenen Tage ab dem Link, nicht ab der Einladung der Person", async () => {
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([vgVorgang()]);

    await POST(req());

    expect(mockTriggerWebhooks.mock.calls[0][1].tage_offen).toBe(9);
  });

  it("zaehlt bei einem Bestandslink die Tage ab dem zurueckgerechneten Link, nicht ab der Einladung", async () => {
    // Eingeladen vor 23 Tagen, Link vor 3 Tagen erzeugt (vor dem Deploy, also
    // ohne supervisorLinkSentAt): Ablauf in 27 Tagen.
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        vgVorgang({
          invitedAt: tageZurueck(23),
          supervisorLinkSentAt: null,
          supervisorTokenExpiresAt: tageVoraus(27),
          lastSupervisorReminderAt: tageZurueck(8),
        }),
      ]);

    await POST(req());

    expect(mockTriggerWebhooks.mock.calls[0][1].tage_offen).toBe(3);
  });

  it("rechnet nie vor die Einladung zurueck", async () => {
    // Die Gueltigkeit wurde seitdem verlaengert o. ae.: Die Rueckrechnung
    // laege vor der Einladung — dann gilt die Einladung.
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        vgVorgang({
          invitedAt: tageZurueck(10),
          supervisorLinkSentAt: null,
          supervisorTokenExpiresAt: tageVoraus(5),
          lastSupervisorReminderAt: tageZurueck(8),
        }),
      ]);

    await POST(req());

    expect(mockTriggerWebhooks.mock.calls[0][1].tage_offen).toBe(10);
  });

  it("nimmt den Namen am Vorgang, solange der Fragebogen noch keinen hat", async () => {
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([vgVorgang()]);

    await POST(req());

    expect(mockTriggerWebhooks.mock.calls[0][1].mitarbeiter_name).toBe("Anna Beispiel");
  });

  it("nennt ohne bekannten Namen die neutrale Bezeichnung — nie die private Adresse der Person", async () => {
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        vgVorgang({ firstName: null, lastName: null, personalData: null }),
      ]);

    await POST(req());

    const nutzlast = mockTriggerWebhooks.mock.calls[0][1];
    expect(nutzlast.mitarbeiter_name).toBe(MITARBEITER_NEUTRAL);
    expect(nutzlast.mitarbeiter_name).not.toContain("@");
    // Auch sonst nirgends in der Nutzlast (Webhooks bekommen sie ganz).
    expect(JSON.stringify(nutzlast)).not.toContain("anna.privat@example.org");
  });

  it("setzt den Merker bei FAILED nicht", async () => {
    mockTriggerWebhooks.mockResolvedValue({ status: "FAILED" });
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([vgVorgang()]);

    const daten = await (await POST(req())).json();

    expect(daten.supervisorReminders).toBe(0);
    expect(daten.notSent).toBe(1);
    expect(mockPrisma.onboardingProcess.update).not.toHaveBeenCalled();
  });

  it("setzt den Merker bei SKIPPED, ohne eine Erinnerung zu protokollieren", async () => {
    mockTriggerWebhooks.mockResolvedValue({ status: "SKIPPED" });
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([vgVorgang()]);

    const daten = await (await POST(req())).json();

    expect(daten.supervisorReminders).toBe(0);
    expect(daten.notSent).toBe(1);
    expect(mockPrisma.onboardingProcess.update).toHaveBeenCalledWith({
      where: { id: "ob1" },
      data: { lastSupervisorReminderAt: expect.any(Date) },
    });
    expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
  });

  it("setzt Merker und Protokoll bei versendeter Mail", async () => {
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([vgVorgang()]);

    const daten = await (await POST(req())).json();

    expect(daten.supervisorReminders).toBe(1);
    expect(mockPrisma.onboardingProcess.update).toHaveBeenCalledWith({
      where: { id: "ob1" },
      data: { lastSupervisorReminderAt: expect.any(Date) },
    });
    expect(mockPrisma.auditLog.create.mock.calls[0][0].data.action).toBe(
      "SUPERVISOR_REMINDER_SENT",
    );
  });

  it("ueberspringt den Altfall mit abgesendeten Modalitaeten ohne Zeitstempel", async () => {
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([vgVorgang({ supervisorData: { isComplete: true } })]);

    await POST(req());

    expect(mockTriggerWebhooks).not.toHaveBeenCalled();
  });
});

// =============================================
// Abschnitt 3: Abteilungs-Erinnerungen (Paket 5)
// =============================================

describe("Abteilungs-Erinnerungen im Onboarding", () => {
  it("meldet das Ergebnis als departmentReminders, ohne `total` zu verändern", async () => {
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([maVorgang()])
      .mockResolvedValueOnce([vgVorgang()]);
    mockAbteilungsErinnerungen.mockResolvedValue({
      remindersProcessed: 2,
      errors: 0,
      details: [
        {
          onboardingId: "ob3",
          displayId: "ONB-2026-031",
          departmentKey: "IT",
          departmentName: "IT-Abteilung",
          email: "it@example.org",
          level: "WARNING",
          overdueItems: 1,
          upcomingItems: 2,
          status: "SENT",
        },
      ],
      uebersprungen: [],
    });

    const daten = await (await POST(req())).json();

    expect(mockAbteilungsErinnerungen).toHaveBeenCalledWith(expect.any(Date));
    expect(daten.departmentReminders.remindersProcessed).toBe(2);
    expect(daten.departmentReminders.details[0]).toMatchObject({ departmentKey: "IT", status: "SENT" });
    // n8n prueft `total` seit Langem gegen die beiden Onboarding-Spuren —
    // die Abteilungen zaehlen dort bewusst NICHT mit.
    expect(daten.total).toBe(2);
    expect(daten.employeeReminders).toBe(1);
    expect(daten.supervisorReminders).toBe(1);
  });

  it("lässt einen Fehler in Abschnitt 3 die Abschnitte 1 und 2 nicht entwerten", async () => {
    const stumm = jest.spyOn(console, "error").mockImplementation(() => {});
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([maVorgang()])
      .mockResolvedValueOnce([vgVorgang()]);
    mockAbteilungsErinnerungen.mockRejectedValue(new Error("Datenbank weg"));

    const res = await POST(req());
    const daten = await res.json();

    expect(res.status).toBe(200);
    expect(daten.success).toBe(true);
    expect(daten.employeeReminders).toBe(1);
    expect(daten.supervisorReminders).toBe(1);
    expect(daten.departmentReminders).toEqual({
      remindersProcessed: 0,
      errors: 1,
      details: [],
      uebersprungen: [],
    });
    // Abschnitt 3a lief davor und bleibt verbucht, Abschnitt 4 laeuft trotzdem.
    expect(daten.ausstattung).toEqual({ nachgeholt: { vorgaenge: 0, aufgaben: 0 }, sammelmail: OHNE_SAMMELMAIL, errors: 0 });
    expect(mockSammelmailLauf).toHaveBeenCalled();
    // Das Versandprotokoll raeumt seit 09/2026 der Lauf „Wartung“ auf, nicht dieser.
    expect(mockPrisma.emailLog.deleteMany).not.toHaveBeenCalled();
    stumm.mockRestore();
  });
});

// =============================================
// Abschnitt 3a: Ausstattung & Zugaenge nachholen (Paket A3)
// =============================================

describe("Ausstattung nachholen (Abschnitt 3a)", () => {
  it("meldet das Ergebnis als `ausstattung` — vor den Abteilungs-Erinnerungen, ohne `total` zu veraendern", async () => {
    mockAusstattungLauf.mockResolvedValue({ nachgeholt: { vorgaenge: 2, aufgaben: 5 }, errors: 0 });

    const daten = await (await POST(req())).json();

    expect(mockAusstattungLauf).toHaveBeenCalledWith(expect.any(Date));
    expect(daten.ausstattung).toEqual({ nachgeholt: { vorgaenge: 2, aufgaben: 5 }, sammelmail: OHNE_SAMMELMAIL, errors: 0 });
    expect(daten.total).toBe(0);
    // Erst nachholen, dann erinnern: Eine heute angelegte Aufgabe steht schon
    // in der Erinnerung.
    expect(mockAusstattungLauf.mock.invocationCallOrder[0]).toBeLessThan(
      mockAbteilungsErinnerungen.mock.invocationCallOrder[0],
    );
  });

  it("ein Fehler in Abschnitt 3a zaehlt als Fehler und laesst die uebrigen Abschnitte stehen", async () => {
    const stumm = jest.spyOn(console, "error").mockImplementation(() => {});
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([maVorgang()])
      .mockResolvedValueOnce([vgVorgang()]);
    mockAusstattungLauf.mockRejectedValue(new Error("Datenbank weg"));

    const res = await POST(req());
    const daten = await res.json();

    expect(res.status).toBe(200);
    expect(daten.employeeReminders).toBe(1);
    expect(daten.supervisorReminders).toBe(1);
    expect(daten.ausstattung).toEqual({ nachgeholt: { vorgaenge: 0, aufgaben: 0 }, sammelmail: OHNE_SAMMELMAIL, errors: 1 });
    expect(mockAbteilungsErinnerungen).toHaveBeenCalled();
    expect(mockSammelmailLauf).toHaveBeenCalled();
    stumm.mockRestore();
  });
});

// =============================================
// Abschnitt 4: Sammelmail „Ausstattung noch offen“ an HR (Paket A3, S18)
// =============================================

describe("Sammelmail Ausstattung (Abschnitt 4)", () => {
  it("meldet ihr Ergebnis in `ausstattung.sammelmail` — nach den Abteilungs-Erinnerungen, ohne `total` zu veraendern", async () => {
    mockAusstattungLauf.mockResolvedValue({ nachgeholt: { vorgaenge: 1, aufgaben: 2 }, errors: 1 });
    mockSammelmailLauf.mockResolvedValue({ sammelmail: { versendet: 2, nichtZugestellt: 1, uebersprungen: 1 }, errors: 1 });

    const daten = await (await POST(req())).json();

    expect(mockSammelmailLauf).toHaveBeenCalledWith(expect.any(Date));
    // Derselbe Zeitpunkt wie das Nachholen.
    expect(mockSammelmailLauf.mock.calls[0][0]).toEqual(mockAusstattungLauf.mock.calls[0][0]);
    expect(daten.ausstattung).toEqual({
      nachgeholt: { vorgaenge: 1, aufgaben: 2 },
      sammelmail: { versendet: 2, nichtZugestellt: 1, uebersprungen: 1 },
      // Ausnahmen beider Abschnitte zusammen.
      errors: 2,
    });
    expect(daten.total).toBe(0);
    // Was eine Stelle heute noch abhakt, steht nicht mehr in der Sammelmail.
    expect(mockAbteilungsErinnerungen.mock.invocationCallOrder[0]).toBeLessThan(
      mockSammelmailLauf.mock.invocationCallOrder[0],
    );
  });

  it("ein Fehler in Abschnitt 4 zaehlt als Fehler und laesst die uebrigen Abschnitte stehen", async () => {
    const stumm = jest.spyOn(console, "error").mockImplementation(() => {});
    mockPrisma.onboardingProcess.findMany
      .mockResolvedValueOnce([maVorgang()])
      .mockResolvedValueOnce([vgVorgang()]);
    mockAusstattungLauf.mockResolvedValue({ nachgeholt: { vorgaenge: 1, aufgaben: 1 }, errors: 0 });
    mockSammelmailLauf.mockRejectedValue(new Error("Datenbank weg"));

    const res = await POST(req());
    const daten = await res.json();

    expect(res.status).toBe(200);
    expect(daten.employeeReminders).toBe(1);
    expect(daten.supervisorReminders).toBe(1);
    expect(daten.ausstattung).toEqual({ nachgeholt: { vorgaenge: 1, aufgaben: 1 }, sammelmail: OHNE_SAMMELMAIL, errors: 1 });
    // Geloggt nur die Kennung, nie der Fehlertext.
    expect(JSON.stringify(stumm.mock.calls)).not.toContain("Datenbank weg");
    stumm.mockRestore();
  });
});
