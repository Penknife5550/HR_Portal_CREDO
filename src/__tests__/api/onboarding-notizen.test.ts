/**
 * Tests: Notizen eines Einstellungsvorgangs (GET|POST /api/onboarding/[id]/notes)
 *
 * Frueher prueften beide Wege nur die Sitzung: Der n8n-Schluessel (SERVICE)
 * las die Notizen jeder Einstellung, und eine Einrichtungsleitung erreichte
 * fremde Mandanten. Jetzt nur PORTAL_ROLES und `canAccessProcess`; unbekannt
 * und fremd = dieselbe 404 (Feinplan Onboarding F9, 04.12.2026).
 */

const mockPrisma = {
  onboardingProcess: { findUnique: jest.fn() },
  onboardingNote: { findMany: jest.fn(), create: jest.fn() },
  auditLog: { create: jest.fn() },
  userOrgAssignment: { findUnique: jest.fn() },
};
const mockSession = jest.fn();

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));
jest.mock("@/lib/auth", () => ({ getSession: () => mockSession() }));

import { GET, POST } from "@/app/api/onboarding/[id]/notes/route";
import { NextRequest } from "next/server";

const HR = { userId: "u1", email: "hr@credo.example", role: "HR_SACHBEARBEITER", firstName: "H", lastName: "R" };
const PARAMS = { params: Promise.resolve({ id: "ob1" }) };
const URL = "http://localhost:3000/api/onboarding/ob1/notes";

function lesen() {
  return GET(new NextRequest(URL), PARAMS);
}
function schreiben(body: unknown = { content: "Rückruf vereinbart" }) {
  return POST(
    new NextRequest(URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
    PARAMS,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockSession.mockResolvedValue(HR);
  mockPrisma.onboardingProcess.findUnique.mockResolvedValue({ id: "ob1", organizationId: "org1" });
  mockPrisma.onboardingNote.findMany.mockResolvedValue([]);
  mockPrisma.onboardingNote.create.mockResolvedValue({ id: "n1" });
  mockPrisma.auditLog.create.mockResolvedValue({});
  mockPrisma.userOrgAssignment.findUnique.mockResolvedValue(null);
});

describe.each([
  ["GET", lesen],
  ["POST", () => schreiben()],
])("%s", (_name, aufruf) => {
  it("401 ohne Sitzung", async () => {
    mockSession.mockResolvedValue(null);
    expect((await aufruf()).status).toBe(401);
  });

  it("403 für den n8n-Schlüssel (SERVICE) — ohne Datenbankzugriff", async () => {
    mockSession.mockResolvedValue({ ...HR, role: "SERVICE" });
    expect((await aufruf()).status).toBe(403);
    expect(mockPrisma.onboardingProcess.findUnique).not.toHaveBeenCalled();
    expect(mockPrisma.onboardingNote.findMany).not.toHaveBeenCalled();
    expect(mockPrisma.onboardingNote.create).not.toHaveBeenCalled();
  });

  it("fremder Mandant: dieselbe 404 wie ein unbekannter Vorgang, nichts gelesen oder geschrieben", async () => {
    mockSession.mockResolvedValue({ ...HR, role: "EINRICHTUNGSLEITUNG" });
    const fremd = await aufruf();
    mockPrisma.onboardingProcess.findUnique.mockResolvedValue(null);
    mockSession.mockResolvedValue(HR);
    const unbekannt = await aufruf();
    expect(fremd.status).toBe(404);
    expect(unbekannt.status).toBe(404);
    expect(await fremd.json()).toEqual(await unbekannt.json());
    expect(mockPrisma.onboardingNote.findMany).not.toHaveBeenCalled();
    expect(mockPrisma.onboardingNote.create).not.toHaveBeenCalled();
  });

  it("zugewiesene Einrichtungsleitung kommt durch", async () => {
    mockSession.mockResolvedValue({ ...HR, role: "EINRICHTUNGSLEITUNG" });
    mockPrisma.userOrgAssignment.findUnique.mockResolvedValue({ userId: "u1", organizationId: "org1" });
    expect((await aufruf()).status).toBeLessThan(300);
  });

  it("HR kommt durch", async () => {
    expect((await aufruf()).status).toBeLessThan(300);
  });
});

it("POST ohne Inhalt: 400 vor jedem Lesen", async () => {
  expect((await schreiben({ content: "  " })).status).toBe(400);
  expect(mockPrisma.onboardingProcess.findUnique).not.toHaveBeenCalled();
});
