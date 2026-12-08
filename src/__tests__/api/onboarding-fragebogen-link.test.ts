/**
 * Tests: Neuer Fragebogen-Link (POST /api/onboarding/[id]/fragebogen-link, F11)
 *
 *   1. Nur HR_EDIT_ROLES; unbekannter Vorgang = 404.
 *   2. Nur solange die Person schreiben darf — nach der Abgabe (auch Altfall
 *      `isComplete`) und bei jedem HR-Status 409, ohne Schreiben und ohne Mail.
 *   3. Neuer Token per bedingtem Update auf den gelesenen Token; trifft es
 *      nichts (Doppelklick, Abgabe dazwischen), 409 und keine Mail.
 *   4. Protokoll im selben Commit, ohne Token; Mail erst danach, an die
 *      hinterlegte Adresse, mit Merker `neuer_link`.
 *   5. Ein Fehlschlag der Mail rollt nichts zurueck (201 mit `mailVersand`).
 */

process.env.APP_URL = "http://localhost:3000";

const mockPrisma = {
  onboardingProcess: { findUnique: jest.fn(), updateMany: jest.fn() },
  auditLog: { create: jest.fn() },
  userOrgAssignment: { findUnique: jest.fn() },
  $transaction: jest.fn(),
};
const mockSession = jest.fn();
const mockWebhook = jest.fn();

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));
jest.mock("@/lib/auth", () => ({
  getSession: () => mockSession(),
  generateToken: () => "neuer-token",
  getTokenExpiryDate: () => new Date("2027-01-06T10:00:00Z"),
}));
jest.mock("@/lib/webhooks", () => ({
  triggerWebhooks: (...a: unknown[]) => mockWebhook(...a),
}));

import { POST } from "@/app/api/onboarding/[id]/fragebogen-link/route";
import { NextRequest } from "next/server";
import { MELDUNG_FRAGEBOGEN_LINK_GESPERRT, MELDUNG_GERADE_GEAENDERT } from "@/lib/onboarding-einladung";

const HR = { userId: "u1", email: "hr@credo.example", role: "HR_SACHBEARBEITER", firstName: "H", lastName: "R" };

function aufrufen() {
  const req = new NextRequest("http://localhost:3000/api/onboarding/ob1/fragebogen-link", { method: "POST" });
  return POST(req, { params: Promise.resolve({ id: "ob1" }) });
}

const GESTERN = new Date(Date.now() - 86_400_000);
const IN_EINER_WOCHE = new Date(Date.now() + 7 * 86_400_000);

function vorgang(teil: Record<string, unknown> = {}) {
  return {
    id: "ob1",
    displayId: "2026-GYM-014",
    organizationId: "org1",
    status: "IN_PROGRESS",
    email: "anna.privat@example.org",
    firstName: "Anna",
    lastName: "Alt",
    token: "alter-token",
    tokenExpiresAt: GESTERN,
    submittedAt: null,
    organization: { id: "org1", name: "FES Gymnasium", mandantNumber: "10" },
    personalData: { firstName: "Anna", lastName: "Neu", isComplete: false },
    ...teil,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockSession.mockResolvedValue(HR);
  mockPrisma.onboardingProcess.findUnique.mockResolvedValue(vorgang());
  mockPrisma.onboardingProcess.updateMany.mockResolvedValue({ count: 1 });
  mockPrisma.auditLog.create.mockResolvedValue({});
  mockPrisma.$transaction.mockImplementation(async (fn: (tx: unknown) => unknown) => fn(mockPrisma));
  mockWebhook.mockResolvedValue({ status: "SENT" });
});

function nichtsGeschrieben() {
  expect(mockPrisma.onboardingProcess.updateMany).not.toHaveBeenCalled();
  expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
  expect(mockWebhook).not.toHaveBeenCalled();
}

describe("Zugriff", () => {
  it("verlangt eine Anmeldung", async () => {
    mockSession.mockResolvedValue(null);
    expect((await aufrufen()).status).toBe(401);
    nichtsGeschrieben();
  });

  it.each(["EINRICHTUNGSLEITUNG", "VORGESETZTER", "SERVICE", "BEM_BEAUFTRAGTER"])("403 für %s", async (role) => {
    mockSession.mockResolvedValue({ ...HR, role });
    expect((await aufrufen()).status).toBe(403);
    nichtsGeschrieben();
  });

  it.each(["SUPER_ADMIN", "HR_LEITUNG", "HR_SACHBEARBEITER"])("%s darf", async (role) => {
    mockSession.mockResolvedValue({ ...HR, role });
    expect((await aufrufen()).status).toBe(201);
  });

  it("404 für einen unbekannten Vorgang", async () => {
    mockPrisma.onboardingProcess.findUnique.mockResolvedValue(null);
    const res = await aufrufen();
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Vorgang nicht gefunden" });
    nichtsGeschrieben();
  });
});

describe("Nur solange die Person schreiben darf", () => {
  it.each([
    ["abgesendet", { submittedAt: new Date(), status: "SUBMITTED" }],
    ["Altfall isComplete ohne Zeitstempel", { personalData: { firstName: null, lastName: null, isComplete: true } }],
    ["geprüft", { status: "REVIEWED" }],
    ["abgeschlossen", { status: "COMPLETED" }],
    ["abgesagt", { status: "EXPIRED" }],
  ])("409 %s — nichts geschrieben, keine Mail", async (_name, teil) => {
    mockPrisma.onboardingProcess.findUnique.mockResolvedValue(vorgang(teil));
    const res = await aufrufen();
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: MELDUNG_FRAGEBOGEN_LINK_GESPERRT });
    nichtsGeschrieben();
  });

  it("auch mit gültigem Link (Menü, etwa nach einer verlorenen Mail)", async () => {
    mockPrisma.onboardingProcess.findUnique.mockResolvedValue(vorgang({ tokenExpiresAt: IN_EINER_WOCHE }));
    expect((await aufrufen()).status).toBe(201);
    expect(mockPrisma.auditLog.create.mock.calls[0][0].data.details.warAbgelaufen).toBe(false);
  });
});

describe("Neuer Token", () => {
  it("bedingtes Update auf den gelesenen Token und die offene Spur", async () => {
    expect((await aufrufen()).status).toBe(201);
    const arg = mockPrisma.onboardingProcess.updateMany.mock.calls[0][0];
    expect(arg.where).toEqual({
      id: "ob1",
      token: "alter-token",
      submittedAt: null,
      status: { notIn: ["REVIEWED", "COMPLETED", "EXPIRED"] },
      NOT: { personalData: { is: { isComplete: true } } },
    });
    expect(arg.data.token).toBe("neuer-token");
    expect(arg.data.tokenExpiresAt).toEqual(new Date("2027-01-06T10:00:00Z"));
    expect(Object.keys(arg.data).sort()).toEqual(["token", "tokenExpiresAt"]);
  });

  it.each(["SENT", "SKIPPED"])("Erinnerung neu verankert NACH dem Versand bei %s, bedingt auf den neuen Token", async (status) => {
    mockWebhook.mockResolvedValue({ status });
    const vorher = Date.now();
    await aufrufen();
    expect(mockPrisma.onboardingProcess.updateMany).toHaveBeenCalledTimes(2);
    const arg = mockPrisma.onboardingProcess.updateMany.mock.calls[1][0];
    expect(arg.where).toEqual({ id: "ob1", token: "neuer-token" });
    expect(Object.keys(arg.data)).toEqual(["lastEmployeeReminderAt"]);
    expect(arg.data.lastEmployeeReminderAt.getTime()).toBeGreaterThanOrEqual(vorher);
    expect(mockPrisma.onboardingProcess.updateMany.mock.invocationCallOrder[1]).toBeGreaterThan(
      mockWebhook.mock.invocationCallOrder[0],
    );
  });

  it.each([["FAILED", { status: "FAILED" }], ["ohne Ergebnis", null]])(
    "bei %s bleibt der Merker – der Lauf stellt den neuen Link zu",
    async (_n, ergebnis) => {
      mockWebhook.mockResolvedValue(ergebnis);
      await aufrufen();
      expect(mockPrisma.onboardingProcess.updateMany).toHaveBeenCalledTimes(1);
    },
  );

  it("trifft das Update nichts (Doppelklick, Abgabe dazwischen): 409, kein Protokoll, keine Mail", async () => {
    mockPrisma.onboardingProcess.updateMany.mockResolvedValue({ count: 0 });
    const res = await aufrufen();
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: MELDUNG_GERADE_GEAENDERT });
    expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
    expect(mockWebhook).not.toHaveBeenCalled();
  });

  it("Protokoll im selben Commit, ohne Token und ohne Adresse", async () => {
    await aufrufen();
    const { data } = mockPrisma.auditLog.create.mock.calls[0][0];
    expect(data).toMatchObject({ onboardingId: "ob1", userId: "u1", action: "FRAGEBOGEN_LINK_NEU" });
    expect(data.details).toEqual({ warAbgelaufen: true, gueltigBis: "2027-01-06T10:00:00.000Z" });
    const text = JSON.stringify(data);
    expect(text).not.toContain("token\"");
    expect(text).not.toContain("alter-token");
    expect(text).not.toContain("neuer-token");
    expect(text).not.toContain("anna.privat");
  });
});

describe("Mail", () => {
  it("nach dem Commit, an die hinterlegte Adresse, mit neuem Link und Merker", async () => {
    await aufrufen();
    expect(mockWebhook).toHaveBeenCalledTimes(1);
    const [event, payload] = mockWebhook.mock.calls[0];
    expect(event).toBe("onboarding-created");
    expect(payload).toMatchObject({
      onboardingId: "ob1",
      email: "anna.privat@example.org",
      fragebogenLink: "http://localhost:3000/fragebogen/neuer-token",
      tokenExpiresAt: "2027-01-06T10:00:00.000Z",
      neuer_link: "ja",
      // korrigierter Name aus dem Fragebogen vor dem Namen am Vorgang
      vorname: "Anna",
      nachname: "Neu",
    });
    expect(mockWebhook.mock.invocationCallOrder[0]).toBeGreaterThan(
      mockPrisma.auditLog.create.mock.invocationCallOrder[0],
    );
  });

  it("Name vom Vorgang, wenn der Fragebogen keinen hat", async () => {
    mockPrisma.onboardingProcess.findUnique.mockResolvedValue(
      vorgang({ personalData: { firstName: null, lastName: "", isComplete: false } }),
    );
    await aufrufen();
    expect(mockWebhook.mock.calls[0][1]).toMatchObject({ vorname: "Anna", nachname: "Alt" });
  });

  it("Antwort meldet das Versandergebnis in der data-Hülle", async () => {
    const res = await aufrufen();
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({
      data: { tokenExpiresAt: "2027-01-06T10:00:00.000Z", mailVersand: "SENT" },
    });
  });

  it("scheitert der Merker nach dem Versand: trotzdem 201 mit Versandergebnis, kein 500", async () => {
    const fehler = jest.spyOn(console, "error").mockImplementation(() => {});
    mockPrisma.onboardingProcess.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockRejectedValueOnce(Object.assign(new Error("Verbindung weg"), { code: "P1001" }));
    const res = await aufrufen();
    expect(res.status).toBe(201);
    expect((await res.json()).data.mailVersand).toBe("SENT");
    expect(fehler).toHaveBeenCalledWith(expect.stringContaining("[fragebogen-link]"), "ob1", "P1001");
    fehler.mockRestore();
  });

  it("ein Fehlschlag der Mail rollt nichts zurück", async () => {
    mockWebhook.mockResolvedValue({ status: "FAILED" });
    const res = await aufrufen();
    expect(res.status).toBe(201);
    expect((await res.json()).data.mailVersand).toBe("FAILED");
    expect(mockPrisma.onboardingProcess.updateMany).toHaveBeenCalledTimes(1);
  });
});
