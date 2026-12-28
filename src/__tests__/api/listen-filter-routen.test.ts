/**
 * Die fünf Vorgangslisten und ihre beiden CSV-Exporte lesen Einrichtung und
 * Zeitraum über `src/lib/listen-filter.ts` (Review vom 10.12.2026):
 *
 *  - `?organizationId=` einer fremden Einrichtung überschreibt den
 *    Mandantenfilter nicht mehr (vorher: `where.organizationId = …` NACH
 *    `orgFilter`), sondern ergibt eine leere Liste;
 *  - `?from=`/`?to=` gelten in Berliner Kalendertagen, Unlesbares = 400 statt
 *    500; Mutterschutz und Elternzeit lesen den Zeitraum jetzt überhaupt;
 *  - `GET /api/civil-service/export` gibt es (der Knopf „CSV“ führte auf 404).
 *
 * Die Onboarding-Liste (`GET /api/onboarding`) kennt keinen Zeitraum, hatte
 * aber dieselbe Lücke bei der Einrichtung — nachgezogen nach dem Review vom
 * 28.12.2026. Gerade sie lässt mit `PORTAL_ROLES` auch Einrichtungsleitung
 * und Vorgesetzte zu.
 */

const mockGetSession = jest.fn();
const mockOrgFilter = jest.fn();
const modell = () => ({ findMany: jest.fn(), count: jest.fn(), groupBy: jest.fn() });
const mockPrisma = {
  offboardingProcess: modell(),
  contractEndProcess: modell(),
  civilServiceProcess: modell(),
  mutterschutzProzess: modell(),
  elternzeitProzess: modell(),
  onboardingProcess: modell(),
  // Die Onboarding-Liste lädt dazu die Schritt-Konfiguration der Vorlagen.
  formTemplate: modell(),
};

jest.mock("@/lib/auth", () => ({ getSession: () => mockGetSession() }));
jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));
jest.mock("@/lib/webhooks", () => ({ triggerWebhooks: jest.fn() }));
jest.mock("@/lib/permissions", () => ({
  ...jest.requireActual("@/lib/permissions"),
  orgFilter: (...a: unknown[]) => mockOrgFilter(...a),
}));

import { NextRequest } from "next/server";
import { GET as offboarding } from "@/app/api/offboarding/route";
import { GET as offboardingExport } from "@/app/api/offboarding/export/route";
import { GET as vertragsende } from "@/app/api/contract-end/route";
import { GET as verbeamtung } from "@/app/api/civil-service/route";
import { GET as verbeamtungExport } from "@/app/api/civil-service/export/route";
import { GET as mutterschutz } from "@/app/api/mutterschutz/route";
import { GET as elternzeit } from "@/app/api/elternzeit/route";
import { GET as onboarding } from "@/app/api/onboarding/route";
import { ZEITRAUM_UNGUELTIG } from "@/lib/listen-filter";

const HR = { userId: "hr1", email: "hr@beispiel.invalid", role: "HR_SACHBEARBEITER", firstName: "H", lastName: "S" };
const ERLAUBT = { organizationId: { in: ["org-1"] } };

type Fall = [string, (r: NextRequest) => Promise<Response>, string, keyof typeof mockPrisma, string];
const ROUTEN: Fall[] = [
  ["Offboarding", offboarding, "/api/offboarding", "offboardingProcess", "createdAt"],
  ["Offboarding-Export", offboardingExport, "/api/offboarding/export", "offboardingProcess", "createdAt"],
  ["Vertragsende", vertragsende, "/api/contract-end", "contractEndProcess", "contractEndDate"],
  ["Verbeamtung", verbeamtung, "/api/civil-service", "civilServiceProcess", "createdAt"],
  ["Verbeamtung-Export", verbeamtungExport, "/api/civil-service/export", "civilServiceProcess", "createdAt"],
  ["Mutterschutz", mutterschutz, "/api/mutterschutz", "mutterschutzProzess", "createdAt"],
  ["Elternzeit", elternzeit, "/api/elternzeit", "elternzeitProzess", "createdAt"],
];

const aufruf = (get: Fall[1], pfad: string, query: string) => get(new NextRequest(`http://localhost:3000${pfad}${query}`));

beforeEach(() => {
  jest.clearAllMocks();
  mockGetSession.mockResolvedValue(HR);
  mockOrgFilter.mockResolvedValue(ERLAUBT);
  for (const m of Object.values(mockPrisma)) {
    m.findMany.mockResolvedValue([]);
    m.count.mockResolvedValue(0);
    m.groupBy.mockResolvedValue([]);
  }
});

describe.each(ROUTEN)("%s", (_name, get, pfad, modellName) => {
  const listenWhere = () => mockPrisma[modellName].findMany.mock.calls[0][0].where;

  it("fremde Einrichtung: leere Liste statt fremder Vorgänge", async () => {
    const res = await aufruf(get, pfad, "?organizationId=org-fremd");
    expect(res.status).toBe(200);
    expect(listenWhere().organizationId).toEqual({ in: [] });
  });

  it("erlaubte Einrichtung: engt ein", async () => {
    await aufruf(get, pfad, "?organizationId=org-1");
    expect(listenWhere().organizationId).toBe("org-1");
  });

  it("unlesbares Datum: 400, keine Abfrage", async () => {
    const res = await aufruf(get, pfad, "?from=abc");
    expect(res.status).toBe(400);
    const text = await res.text();
    expect(text).toContain(ZEITRAUM_UNGUELTIG);
    expect(mockPrisma[modellName].findMany).not.toHaveBeenCalled();
  });
});

describe.each(ROUTEN)("%s: Zeitraum", (_name, get, pfad, modellName, feld) => {
  it("in Berliner Kalendertagen, „bis“ schließt den ganzen Tag ein", async () => {
    await aufruf(get, pfad, "?from=2026-12-01&to=2026-12-10");
    expect(mockPrisma[modellName].findMany.mock.calls[0][0].where[feld]).toEqual({
      gte: new Date("2026-11-30T23:00:00.000Z"),
      lt: new Date("2026-12-10T23:00:00.000Z"),
    });
  });
});

describe("Onboarding", () => {
  const listenWhere = () => mockPrisma.onboardingProcess.findMany.mock.calls[0][0].where;
  const zaehlWhere = () => mockPrisma.onboardingProcess.count.mock.calls[0][0].where;

  it("fremde Einrichtung: leere Liste statt fremder Vorgänge, auch in der Gesamtzahl", async () => {
    mockGetSession.mockResolvedValue({ ...HR, role: "EINRICHTUNGSLEITUNG" });
    const res = await aufruf(onboarding, "/api/onboarding", "?organizationId=org-fremd");
    expect(res.status).toBe(200);
    expect(listenWhere().organizationId).toEqual({ in: [] });
    expect(zaehlWhere().organizationId).toEqual({ in: [] });
  });

  it("erlaubte Einrichtung: engt ein", async () => {
    await aufruf(onboarding, "/api/onboarding", "?organizationId=org-1");
    expect(listenWhere().organizationId).toBe("org-1");
  });

  it("ohne Auswahl: der Mandantenfilter unverändert", async () => {
    await aufruf(onboarding, "/api/onboarding", "");
    expect(listenWhere().organizationId).toEqual(ERLAUBT.organizationId);
  });

  it("ohne Mandantenbeschränkung: die gewählte Einrichtung", async () => {
    mockOrgFilter.mockResolvedValue({});
    await aufruf(onboarding, "/api/onboarding", "?organizationId=org-9");
    expect(listenWhere().organizationId).toBe("org-9");
  });
});

describe("Verbeamtung-Export", () => {
  it("nur HR_EDIT_ROLES", async () => {
    mockGetSession.mockResolvedValue({ ...HR, role: "EINRICHTUNGSLEITUNG" });
    expect((await aufruf(verbeamtungExport, "/api/civil-service/export", "")).status).toBe(403);
    mockGetSession.mockResolvedValue(null);
    expect((await aufruf(verbeamtungExport, "/api/civil-service/export", "")).status).toBe(401);
  });

  it("liefert eine CSV mit den Filtern der Liste und ohne Token oder Antragsdaten", async () => {
    mockPrisma.civilServiceProcess.findMany.mockResolvedValue([
      {
        displayId: "PSI-2026-T-001",
        employeeFirstName: "Erika",
        employeeLastName: "Beispiel",
        employeeEmail: "erika@beispiel.invalid",
        employeePersonalNr: null,
        type: "PROBE",
        status: "COMPLETED",
        currentStep: 11,
        targetStartDate: null,
        probationStartDate: new Date("2026-02-01T00:00:00.000Z"),
        probationEndDate: null,
        createdAt: new Date("2026-01-15T09:00:00.000Z"),
        completedAt: null,
        organization: { name: "Testschule", mandantNumber: "999" },
      },
    ]);
    const res = await aufruf(verbeamtungExport, "/api/civil-service/export", "?status=REJECTED,CANCELLED&search=Bei");
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/csv");
    expect(res.headers.get("Content-Disposition")).toMatch(/verbeamtung-export-\d{4}-\d{2}-\d{2}\.csv/);

    const abfrage = mockPrisma.civilServiceProcess.findMany.mock.calls[0][0];
    expect(abfrage.where).toMatchObject({ ...ERLAUBT, status: { in: ["REJECTED", "CANCELLED"] } });
    expect(abfrage.where.OR).toHaveLength(4);
    for (const geheim of ["applicationToken", "applicationData", "prerequisites", "stakeholders", "besoldungsgruppe"]) {
      expect(abfrage.select).not.toHaveProperty(geheim);
    }

    const [kopf, zeile] = (await res.text()).replace(/^﻿/, "").split("\n");
    expect(kopf.split(";")[0]).toBe("Vorgangs-ID");
    expect(zeile).toContain("PSI-2026-T-001");
    expect(zeile).toContain("Abgeschlossen");
    expect(zeile).toContain("PSI auf Probe");
    expect(zeile).toContain("01.02.2026");
  });
});
