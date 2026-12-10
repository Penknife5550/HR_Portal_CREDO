/**
 * Tests: Onboarding-Routen der Abteilungsaufgaben (Paket 5)
 *
 *   GET/POST /api/onboarding/[id]/abteilungen
 *   GET      /api/onboarding/[id]                 (Zusatzfelder, 404 statt 403)
 *   GET      /api/onboarding/[id]/checklist       (gehaertet, kein POST mehr)
 *   PATCH    /api/onboarding/[id]/checklist/[itemId]
 *   POST     /api/modalitaeten/[token]            (Faelligkeiten und Ausstattungsaufgaben, KEIN Versand)
 *
 * Die Fachlogik (Rolle, Mandant, Status, Voraussetzung, Sperre, Versand,
 * Uebergaenge, Mails) steckt in src/lib/abteilungsaufgaben-onboarding.ts und
 * src/lib/abteilungsaufgaben-uebergaenge.ts und ist dort getestet
 * (src/__tests__/lib/abteilungsaufgaben-onboarding.test.ts). Hier geht es um
 * das, was die Routen SELBST tun: Session, Body-Lesen (leer / {} / kaputt),
 * Status und Body des Dienstes 1:1 weiterreichen, 500 bei Ausnahmen — und um
 * die Routen mit eigener Logik (Detailansicht, Checkliste, Modalitaeten).
 *
 * Die Dienstfunktionen sind jest.fn-Huellen um die ECHTEN Funktionen: Ein Test
 * kann sie fuer das reine Durchreichen ersetzen, die uebrigen laufen durch den
 * echten Dienst gegen die In-Memory-Datenbank
 * (src/__tests__/hilfen/abteilungs-fake-db.ts). Was die Routen darueber hinaus
 * an Prisma brauchen (`include` am Vorgang, Fragebogen-Vorlagen,
 * findUniqueOrThrow und supervisorData fuer die Abgabe), haengt DIESE Datei an
 * den Fake an.
 */

type MailErgebnis = { status: "SENT" | "FAILED" | "SKIPPED"; detail?: string; recipient?: string } | null;

const mockGetSession = jest.fn();
const mockValidateToken = jest.fn();
const mockTrigger = jest.fn(
  async (_event: string, payload: Record<string, unknown>): Promise<MailErgebnis> => ({
    status: "SENT",
    recipient: String(payload.email ?? "hr@example.org"),
  }),
);

jest.mock("@/lib/db", () => ({
  prisma: jest.requireActual("../hilfen/abteilungs-fake-db").fakePrisma,
}));
jest.mock("@/lib/auth", () => ({
  getSession: () => mockGetSession(),
  validateSupervisorToken: (token: string) => mockValidateToken(token),
}));
jest.mock("@/lib/webhooks", () => ({
  triggerWebhooks: (e: string, p: Record<string, unknown>) => mockTrigger(e, p),
}));
jest.mock("@/lib/n8n", () => ({ triggerN8nWebhook: jest.fn(async () => null) }));
jest.mock("@/lib/encryption", () => ({
  encrypt: (v: string) => v,
  decrypt: (v: string) => v,
  isEncryptionConfigured: () => false,
}));
jest.mock("@/lib/permissions", () => {
  const echt = jest.requireActual("@/lib/permissions");
  return { ...echt, canAccessProcess: jest.fn(echt.canAccessProcess) };
});
jest.mock("@/lib/abteilungsaufgaben-onboarding", () => {
  const echt = jest.requireActual("@/lib/abteilungsaufgaben-onboarding");
  return {
    ...echt,
    onboardingAbteilungsAktionAusfuehren: jest.fn(echt.onboardingAbteilungsAktionAusfuehren),
    onboardingAbteilungenLaden: jest.fn(echt.onboardingAbteilungenLaden),
    // Paket A3 (S12): Die Abgabe der Modalitaeten ruft das Nachholen (statt
    // nur `faelligkeitenSetzen`) — als Huelle, damit ein Test es scheitern
    // lassen kann.
    onboardingAusstattungNachholenIn: jest.fn(echt.onboardingAusstattungNachholenIn),
  };
});
jest.mock("@/lib/abteilungsaufgaben-uebergaenge", () => {
  const echt = jest.requireActual("@/lib/abteilungsaufgaben-uebergaenge");
  return {
    ...echt,
    onboardingAufgabeImPortalAendern: jest.fn(echt.onboardingAufgabeImPortalAendern),
  };
});

import { NextRequest } from "next/server";
import {
  db,
  dbLeeren,
  fakePrisma,
  naechsteId,
  neueAusstattungsZeile,
  neuerLink,
  neuerStellenHinweis,
  type Zeile,
} from "../hilfen/abteilungs-fake-db";
import * as abteilungenRoute from "@/app/api/onboarding/[id]/abteilungen/route";
import { GET as vorgangLaden } from "@/app/api/onboarding/[id]/route";
import * as checklisteRoute from "@/app/api/onboarding/[id]/checklist/route";
import { PATCH as punktAendern } from "@/app/api/onboarding/[id]/checklist/[itemId]/route";
import { POST as modalitaetenAbsenden } from "@/app/api/modalitaeten/[token]/route";
import {
  onboardingAbteilungenLaden,
  onboardingAbteilungsAktionAusfuehren,
  onboardingAusstattungNachholenIn,
} from "@/lib/abteilungsaufgaben-onboarding";
import { onboardingAufgabeImPortalAendern } from "@/lib/abteilungsaufgaben-uebergaenge";
import { canAccessProcess, type SessionPayload } from "@/lib/permissions";
import { MELDUNGEN } from "@/lib/abteilungsaufgaben";
import {
  AUSSTATTUNG_KATEGORIE,
  HINWEIS_AUFGABE_TITEL,
  ausstattungsFaelligkeit,
} from "@/lib/ausstattung";

const echtOnboarding = jest.requireActual<typeof import("@/lib/abteilungsaufgaben-onboarding")>(
  "@/lib/abteilungsaufgaben-onboarding",
);
const echtUebergaenge = jest.requireActual<typeof import("@/lib/abteilungsaufgaben-uebergaenge")>(
  "@/lib/abteilungsaufgaben-uebergaenge",
);
const echtRechte = jest.requireActual<typeof import("@/lib/permissions")>("@/lib/permissions");

const mockAktion = onboardingAbteilungsAktionAusfuehren as jest.Mock;
const mockLaden = onboardingAbteilungenLaden as jest.Mock;
const mockNachholen = onboardingAusstattungNachholenIn as jest.Mock;
const mockPortal = onboardingAufgabeImPortalAendern as jest.Mock;
const mockZugriff = canAccessProcess as jest.Mock;

type FakeTabelle = Record<string, jest.Mock>;
const fp = fakePrisma as unknown as Record<string, FakeTabelle>;

// =============================================
// Fake-Datenbank: was nur die Routen brauchen
// =============================================

const findUniqueMitSelect = fp.onboardingProcess.findUnique;

// GET /api/onboarding/[id] laedt den Vorgang mit `include` statt `select`.
fp.onboardingProcess.findUnique = jest.fn(
  async (args: { where: Zeile; select?: Zeile; include?: Record<string, unknown> }) => {
    if (!args.include) return findUniqueMitSelect(args);
    const v = db.onboardingVorgaenge.find((x) => x.id === args.where.id);
    if (!v) return null;
    return {
      ...structuredClone(v),
      checklistItems: db.onboardingAufgaben
        .filter((a) => a.onboardingId === v.id)
        .map((a) => ({ ...structuredClone(a), completedBy: null })),
      departmentLinks: db.links.filter((l) => l.onboardingId === v.id).map((l) => structuredClone(l)),
      documents: [],
      notes: [],
      invitedBy: null,
      reviewedBy: null,
      _count: { notes: 0 },
    };
  },
);

// statusAbgleichen (Abgabe der Modalitaeten) liest die Zeile in der Transaktion neu.
fp.onboardingProcess.findUniqueOrThrow = jest.fn(async ({ where }: { where: Zeile }) => {
  const v = db.onboardingVorgaenge.find((x) => x.id === where.id);
  if (!v) throw new Error("Onboarding-Vorgang fehlt");
  return structuredClone(v);
});

fp.supervisorData = {
  update: jest.fn(async ({ where, data }: { where: Zeile; data: Zeile }) => {
    const v = db.onboardingVorgaenge.find((x) => x.id === where.onboardingId);
    if (!v) throw new Error("Vorgang fehlt");
    v.supervisorData = { ...(v.supervisorData as Zeile), ...data };
    return structuredClone(v.supervisorData);
  }),
};

fp.formTemplate = {
  findMany: jest.fn(async () => []),
  findUnique: jest.fn(async () => null),
};

// GET /api/onboarding/[id] legt seit Paket 4 auch `unterlagen` ueber den Vorgang
// (unterlagenUebersichtLaden). Hier gibt es keine Nachforderungen; getestet ist
// die Uebersicht in unterlagen-hr-routen.test.ts und unterlagen-dienst.test.ts.
fp.unterlagenNachforderung = {
  findMany: jest.fn(async () => []),
};

// =============================================
// Testdaten
// =============================================

const BASIS = "https://hr.example.org";
const TAG = 86_400_000;
const BEGINN = new Date("2026-10-01T00:00:00.000Z");
const TOKEN = "modalitaeten-token-1234567890";

const HR: SessionPayload = {
  userId: "u-hr",
  email: "hr@example.org",
  role: "HR_SACHBEARBEITER",
  firstName: "Erika",
  lastName: "Sachbearbeiter",
};

/** Rolle ohne HR-Bearbeitung (darf lesen, nicht versenden). */
const VORGESETZTE: SessionPayload = {
  userId: "u-vg",
  email: "vg@example.org",
  role: "VORGESETZTER",
  firstName: "Volker",
  lastName: "Gesetzt",
};

/** Mandantenbeschraenkte Rolle OHNE Zuweisung zu org-1 — „fremder Mandant". */
const LEITUNG_FREMD: SessionPayload = {
  userId: "u-el",
  email: "el@example.org",
  role: "EINRICHTUNGSLEITUNG",
  firstName: "Egon",
  lastName: "Leitung",
};

function vorgang(teil: Zeile = {}): Zeile {
  return {
    id: "onb-1",
    displayId: "ONB-2026-031",
    organizationId: "org-1",
    questionnaireType: "STANDARD",
    formTemplateSnapshot: null,
    status: "SUPERVISOR_SUBMITTED",
    firstName: "Anna",
    lastName: "Beispiel",
    email: "anna.privat@example.org",
    token: "fb-token",
    submittedAt: new Date(Date.now() - 3 * TAG),
    supervisorToken: TOKEN,
    supervisorEmail: "a.leitung@example.org",
    supervisorSubmittedAt: new Date(Date.now() - 2 * TAG),
    personalData: { firstName: "Anna", lastName: "Beispiel", currentStep: 5, isComplete: true },
    supervisorData: {
      isComplete: true,
      vertragsbeginn: BEGINN,
      stellenbeschreibung: "Lehrkraft Sek. I",
      betriebsstaette: "Minden, Hauptstandort",
      kostenstellen: [],
    },
    organization: { id: "org-1", name: "FES Minden", mandantNumber: "01" },
    ...teil,
  };
}

function aufgabe(teil: Zeile = {}): Zeile {
  return {
    id: `i-${naechsteId()}`,
    onboardingId: "onb-1",
    templateItemId: null,
    title: "Benutzerkonto anlegen",
    category: "Vor Arbeitsbeginn",
    orderIndex: naechsteId(),
    description: null,
    assignee: "IT",
    relativeDueDays: null,
    isCompleted: false,
    completedAt: null,
    completedById: null,
    dueDate: null,
    notes: null,
    abteilungKommentar: null,
    abteilungKommentarAm: null,
    // Schemadefaults (Paket A3): Der Portal-PATCH filtert seit S15 auf
    // `entfaelltAm: null`, und die Fake-DB wertet `undefined` nicht als null.
    herkunft: null,
    eilt: false,
    entfaelltAm: null,
    ...teil,
  };
}

function konfig(teil: Zeile = {}): Zeile {
  return {
    departmentKey: "IT",
    departmentName: "IT-Abteilung",
    email: "it@example.org",
    organizationId: null,
    isActive: true,
    ...teil,
  };
}

function link(teil: Zeile = {}): Zeile {
  return neuerLink({
    onboardingId: "onb-1",
    departmentKey: "IT",
    departmentName: "IT-Abteilung",
    email: "it@example.org",
    token: "tok-it",
    expiresAt: new Date(Date.now() + 60 * TAG),
    sentAt: new Date(Date.now() - 5 * TAG),
    lastSentAt: new Date(Date.now() - 5 * TAG),
    lastSendStatus: "SENT",
    ...teil,
  });
}

let ipNummer = 0;
function neueIp(): string {
  ipNummer++;
  return `10.${(ipNummer >> 16) & 255}.${(ipNummer >> 8) & 255}.${ipNummer & 255}`;
}

function anfrage(
  url: string,
  method: string,
  opts: { body?: unknown; roh?: string; ip?: string; headers?: Record<string, string> } = {},
): NextRequest {
  const headers: Record<string, string> = { ...(opts.headers ?? {}) };
  if (opts.ip) headers["x-forwarded-for"] = opts.ip;
  let body: string | undefined;
  if (opts.roh !== undefined) {
    body = opts.roh;
  } else if (opts.body !== undefined) {
    body = JSON.stringify(opts.body);
    headers["Content-Type"] = "application/json";
  }
  return new NextRequest(url, { method, headers, ...(body !== undefined ? { body } : {}) });
}

const idParams = (id = "onb-1") => ({ params: Promise.resolve({ id }) });

const alteUmgebung = { ...process.env };

beforeEach(() => {
  jest.clearAllMocks();
  process.env.NEXT_PUBLIC_APP_URL = BASIS;
  dbLeeren();
  db.onboardingVorgaenge = [vorgang()];
  db.konfigs = [konfig()];
  mockGetSession.mockResolvedValue(HR);
  mockTrigger.mockImplementation(async (_e, p) => ({ status: "SENT", recipient: String(p.email ?? "hr@example.org") }));

  mockAktion.mockReset();
  mockAktion.mockImplementation(echtOnboarding.onboardingAbteilungsAktionAusfuehren);
  mockLaden.mockReset();
  mockLaden.mockImplementation(echtOnboarding.onboardingAbteilungenLaden);
  mockNachholen.mockReset();
  mockNachholen.mockImplementation(echtOnboarding.onboardingAusstattungNachholenIn);
  mockPortal.mockReset();
  mockPortal.mockImplementation(echtUebergaenge.onboardingAufgabeImPortalAendern);
  mockZugriff.mockReset();
  mockZugriff.mockImplementation(echtRechte.canAccessProcess);
});

afterAll(() => {
  process.env = alteUmgebung;
});

// =============================================
// POST /api/onboarding/[id]/abteilungen
// =============================================

describe("POST /api/onboarding/[id]/abteilungen", () => {
  const url = `${BASIS}/api/onboarding/onb-1/abteilungen`;
  const post = (opts: Parameters<typeof anfrage>[2] = {}) =>
    abteilungenRoute.POST(anfrage(url, "POST", opts), idParams());

  it("401 ohne Session, der Dienst laeuft nicht", async () => {
    mockGetSession.mockResolvedValue(null);
    const res = await post({ body: {} });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Nicht authentifiziert" });
    expect(mockAktion).not.toHaveBeenCalled();
  });

  it("leerer Body → Dienst mit rohBody undefined (das Schema dort antwortet 400, nicht „informieren“)", async () => {
    mockAktion.mockResolvedValue({ status: 201, body: { data: {}, meldung: "ok", hinweis: null } });
    await post();
    expect(mockAktion).toHaveBeenCalledWith({ onboardingId: "onb-1", rohBody: undefined, session: HR });
  });

  it("{} wird unveraendert durchgereicht", async () => {
    mockAktion.mockResolvedValue({ status: 201, body: {} });
    await post({ body: {} });
    expect(mockAktion).toHaveBeenCalledWith({ onboardingId: "onb-1", rohBody: {}, session: HR });
  });

  it("Aktion und Alias kommen unveraendert beim Dienst an", async () => {
    mockAktion.mockResolvedValue({ status: 201, body: {} });
    await post({ body: { aktion: "link-erneuern", departmentKey: "IT" } });
    await post({ body: { action: "remind", departmentKey: "IT" } });
    expect(mockAktion.mock.calls.map((c) => c[0].rohBody)).toEqual([
      { aktion: "link-erneuern", departmentKey: "IT" },
      { action: "remind", departmentKey: "IT" },
    ]);
  });

  it("kaputtes JSON → 400 „Ungültige Eingabe“, ohne Dienstaufruf (heisst NICHT informieren)", async () => {
    const res = await post({ roh: '{ "aktion": "link-erneu', headers: { "Content-Type": "application/json" } });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: MELDUNGEN.UNGUELTIGE_EINGABE });
    expect(mockAktion).not.toHaveBeenCalled();
    expect(mockTrigger).not.toHaveBeenCalled();
  });

  it.each([201, 409, 502])("reicht Status %i und Body des Dienstes 1:1 weiter", async (status) => {
    const body = {
      data: { aktion: "informieren", versendet: [], uebersprungen: [] },
      meldung: "Meldung",
      hinweis: "Hinweis",
      ...(status >= 400 ? { error: "Meldung" } : {}),
    };
    mockAktion.mockResolvedValue({ status, body });
    const res = await post({ body: {} });
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual(body);
  });

  it("500 bei einer Ausnahme im Dienst", async () => {
    const stumm = jest.spyOn(console, "error").mockImplementation(() => {});
    mockAktion.mockRejectedValue(new Error("DB weg"));
    const res = await post({ body: {} });
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "Interner Serverfehler" });
    stumm.mockRestore();
  });

  describe("mit dem echten Dienst", () => {
    beforeEach(() => {
      db.onboardingAufgaben = [aufgabe({ relativeDueDays: -7 })];
    });

    it("informiert die Abteilung und antwortet 201", async () => {
      const res = await post({ body: {} });
      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.data.versendet).toEqual([
        expect.objectContaining({ departmentKey: "IT", email: "it@example.org", status: "SENT" }),
      ]);
      expect(db.links).toHaveLength(1);
      expect(mockTrigger.mock.calls.map((c) => c[0])).toContain("onboarding-department-assigned");
    });

    it("409 mit Grund, solange die Modalitaeten fehlen — und ohne jede Mail", async () => {
      db.onboardingVorgaenge = [
        vorgang({ status: "IN_PROGRESS", supervisorSubmittedAt: null, supervisorData: { isComplete: false } }),
      ];
      const res = await post({ body: {} });
      expect(res.status).toBe(409);
      expect(await res.json()).toMatchObject({ grund: "MODALITAETEN_FEHLEN" });
      expect(mockTrigger).not.toHaveBeenCalled();
      expect(db.links).toHaveLength(0);
    });

    it("404 mit demselben Text bei unbekanntem und bei fremdem Mandanten", async () => {
      const unbekannt = await abteilungenRoute.POST(anfrage(url, "POST", { body: {} }), idParams("gibt-es-nicht"));
      expect(unbekannt.status).toBe(404);
      expect(await unbekannt.json()).toEqual({ error: MELDUNGEN.ONBOARDING_VORGANG_NICHT_GEFUNDEN });

      // Heute sind alle HR_EDIT_ROLES global; die Mandantenpruefung haelt,
      // falls sich das aendert — deshalb hier ueber canAccessProcess.
      mockZugriff.mockResolvedValue(false);
      const fremd = await post({ body: {} });
      expect(fremd.status).toBe(404);
      expect(await fremd.json()).toEqual({ error: MELDUNGEN.ONBOARDING_VORGANG_NICHT_GEFUNDEN });
      expect(db.links).toHaveLength(0);
    });

    it("403 fuer eine Rolle ohne HR-Bearbeitung", async () => {
      mockGetSession.mockResolvedValue(VORGESETZTE);
      const res = await post({ body: {} });
      expect(res.status).toBe(403);
      expect(await res.json()).toEqual({ error: "Keine Berechtigung" });
    });

    // Paket A3 (S12, Regel 6): Ist das Anlegen nach der Abgabe gescheitert,
    // holt die naechste Aktion der Karte es nach — VOR dem Versand, damit die
    // Mail die Aufgabe schon enthaelt.
    it("holt fehlende Ausstattungsaufgaben vor dem Versand nach — die Mail nennt sie schon", async () => {
      db.ausstattungZeilen = [
        neueAusstattungsZeile({
          id: "aus-ipad",
          onboardingId: "onb-1",
          positionId: "pos-ipad",
          departmentKey: "IT",
          art: "JA_NEIN",
          bezeichnung: "Dienst-iPad (Lernmittel)",
          aufgabeTitel: "Dienst-iPad (Lernmittel) bereitstellen",
          relativeDueDays: 30,
          quelle: "FUEHRUNGSKRAFT",
        }),
      ];

      const vorher = new Date();
      const res = await post({ body: {} });

      expect(res.status).toBe(201);
      const neu = db.onboardingAufgaben.filter((a) => a.herkunft === "AUSSTATTUNG");
      expect(neu).toHaveLength(1);
      // Vertragsbeginn + 30 Tage, nie vor heute (Regel 14; die Tests dieser
      // Datei rechnen mit der echten Uhr).
      const erwartet = ausstattungsFaelligkeit(BEGINN, 30, vorher)!;
      expect(neu[0]).toMatchObject({
        title: "Dienst-iPad (Lernmittel) bereitstellen",
        category: AUSSTATTUNG_KATEGORIE,
        assignee: "IT",
        dueDate: erwartet.dueDate,
        eilt: erwartet.eilt,
      });
      expect(db.ausstattungAufgaben).toEqual([
        expect.objectContaining({ ausstattungId: "aus-ipad", option: "", checklistItemId: neu[0].id }),
      ]);
      const [mail] = mockTrigger.mock.calls.filter((c) => c[0] === "onboarding-department-assigned").map((c) => c[1]);
      expect(String(mail.aufgabenliste)).toContain("Dienst-iPad (Lernmittel) bereitstellen");
      expect(mail.anzahl_aufgaben).toBe(2);
    });

    // Paket A3 (S17, Regel 10): „nachtrag“ kennt nur das Onboarding-Schema.
    it("„nachtrag“: im Onboarding eine gueltige Aktion — ohne Aenderungen 409 KEIN_NACHTRAG, nicht 400", async () => {
      db.links = [link()];
      const leer = await post({ body: { aktion: "nachtrag", departmentKey: "IT" } });
      expect(leer.status).toBe(409);
      expect((await leer.json()).data.uebersprungen).toEqual([
        expect.objectContaining({ departmentKey: "IT", grund: "KEIN_NACHTRAG" }),
      ]);

      db.ausstattungAenderungen = [
        { id: "aen-1", onboardingId: "onb-1", departmentKey: "IT", art: "NEU", titel: "Dienst-Laptop/PC bereitstellen", erfasstAm: new Date(), gesendetAm: null },
      ];
      const res = await post({ body: { aktion: "nachtrag", departmentKey: "IT" } });
      expect(res.status).toBe(201);
      expect((await res.json()).meldung).toBe("Nachtrag an IT-Abteilung gesendet. Der Link ist unverändert.");
      expect(db.ausstattungAenderungen[0].gesendetAm).toBeInstanceOf(Date);
    });

    // Paket A3 (S19, E-A20): „absage“ kennt nur das Onboarding-Schema, und nur bei EXPIRED.
    it("„absage“: laufender Vorgang 409 NICHT_ABGESAGT; abgelaufen eine Mail ohne Link je informierter Stelle", async () => {
      db.links = [link()];
      const laufend = await post({ body: { aktion: "absage" } });
      expect(laufend.status).toBe(409);
      expect(await laufend.json()).toEqual({ error: MELDUNGEN.ABSAGE_NUR_ABGELAUFEN, grund: "NICHT_ABGESAGT" });
      expect(mockTrigger).not.toHaveBeenCalled();

      db.onboardingVorgaenge = [vorgang({ status: "EXPIRED" })];
      const res = await post({ body: { aktion: "absage" } });
      expect(res.status).toBe(201);
      expect((await res.json()).meldung).toBe("Absage an 1 Stelle gesendet: IT-Abteilung.");
      const [p] = mockTrigger.mock.calls.filter((c) => c[0] === "onboarding-department-abgesagt").map((c) => c[1]);
      expect(p).toMatchObject({ email: "it@example.org", departmentKey: "IT" });
      expect(p).not.toHaveProperty("link");
      expect(db.links[0].abgesagtAm).toBeInstanceOf(Date);
    });
  });
});

// =============================================
// GET /api/onboarding/[id]/abteilungen
// =============================================

describe("GET /api/onboarding/[id]/abteilungen", () => {
  const get = (id = "onb-1") =>
    abteilungenRoute.GET(anfrage(`${BASIS}/api/onboarding/${id}/abteilungen`, "GET"), idParams(id));

  it("401 ohne Session", async () => {
    mockGetSession.mockResolvedValue(null);
    const res = await get();
    expect(res.status).toBe(401);
    expect(mockLaden).not.toHaveBeenCalled();
  });

  it.each([
    [403, { error: "Keine Berechtigung" }],
    [404, { error: MELDUNGEN.ONBOARDING_VORGANG_NICHT_GEFUNDEN }],
    [200, { abteilungen: { modul: "ONBOARDING" }, fuehrungskraft: { email: null, name: null, quelle: null } }],
  ])("reicht %i und den Body des Dienstes 1:1 weiter", async (status, body) => {
    mockLaden.mockResolvedValue({ status, body });
    const res = await get();
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual(body);
    expect(mockLaden).toHaveBeenCalledWith({ onboardingId: "onb-1", session: HR });
  });

  it("mit dem echten Dienst: Vorschau ohne zu schreiben", async () => {
    db.onboardingAufgaben = [aufgabe({ relativeDueDays: -7 })];
    const res = await get();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.abteilungen.modul).toBe("ONBOARDING");
    expect(body.abteilungen.zeilen).toEqual([
      expect.objectContaining({ departmentKey: "IT", departmentName: "IT-Abteilung" }),
    ]);
    expect(body.fuehrungskraft).toEqual({ email: "a.leitung@example.org", name: null, quelle: "VORGANG" });
    // Weder Links noch Faelligkeiten entstehen beim blossen Ansehen.
    expect(db.links).toHaveLength(0);
    expect(db.onboardingAufgaben[0].dueDate).toBeNull();
    expect(mockTrigger).not.toHaveBeenCalled();
  });
});

// =============================================
// GET /api/onboarding/[id]
// =============================================

describe("GET /api/onboarding/[id]", () => {
  const get = (id = "onb-1") =>
    vorgangLaden(anfrage(`${BASIS}/api/onboarding/${id}`, "GET"), idParams(id));

  beforeEach(() => {
    db.onboardingAufgaben = [aufgabe({ relativeDueDays: -7 })];
    db.links = [link()];
  });

  it("404 mit demselben Text bei fremdem Mandanten wie bei unbekanntem Vorgang (frueher 403)", async () => {
    const unbekannt = await get("gibt-es-nicht");
    expect(unbekannt.status).toBe(404);
    expect(await unbekannt.json()).toEqual({ error: MELDUNGEN.ONBOARDING_VORGANG_NICHT_GEFUNDEN });

    mockGetSession.mockResolvedValue(LEITUNG_FREMD);
    const fremd = await get();
    expect(fremd.status).toBe(404);
    expect(await fremd.json()).toEqual({ error: MELDUNGEN.ONBOARDING_VORGANG_NICHT_GEFUNDEN });
  });

  it("legt Abteilungsübersicht, Führungskraft, Link-URL und Fälligkeit über den Vorgang", async () => {
    const res = await get();
    expect(res.status).toBe(200);
    const body = await res.json();

    expect(body.abteilungen).toMatchObject({
      modul: "ONBOARDING",
      gesperrt: null,
      bezugsdatum: BEGINN.toISOString(),
      vorgangAbgeschlossen: false,
    });
    expect(body.fuehrungskraft).toEqual({ email: "a.leitung@example.org", name: null, quelle: "VORGANG" });
    expect(body.departmentLinks[0].url).toBe(`${BASIS}/onboarding-tasks/tok-it`);
    expect(body.departmentLinks[0].anzeige).toBeDefined();
    // Vorschau der Faelligkeit (Vertragsbeginn minus 7 Tage), noch nicht gespeichert.
    expect(body.checklistItems[0].faelligAm).toBe("2026-09-24T00:00:00.000Z");
    expect(body.checklistItems[0].erledigtVon).toBeDefined();
    expect(db.onboardingAufgaben[0].dueDate).toBeNull();
    // Die bisherigen Felder bleiben.
    expect(body.requiredDocuments).toBeDefined();
    expect(body.fragebogenFortschritt).toBeDefined();
  });

  // Befund 16.10.2026: Der Aufgaben-Link einer Abteilung ist ein Zugang OHNE
  // Anmeldung. Bis dahin ging er an alle PORTAL_ROLES — auch an
  // Einrichtungsleitung und Fuehrungskraft, die ihn nicht brauchen. Dieselbe
  // Schranke steht in /api/offboarding/[id]; `ohneLinkSchluessel` nimmt alle
  // drei Stellen (eigene Tests in lib/abteilungs-link-schluessel.test.ts).
  it.each(["EINRICHTUNGSLEITUNG", "VORGESETZTER"])("%s: kein Link-Schlüssel, der Stand bleibt", async (rolle) => {
    mockGetSession.mockResolvedValue({ ...LEITUNG_FREMD, role: rolle });
    // Der Mandantenzugriff ist hier nicht das Thema — die Rolle DARF den
    // Vorgang sehen, nur den Schluessel nicht.
    (canAccessProcess as jest.Mock).mockResolvedValueOnce(true);
    const res = await get();
    expect(res.status).toBe(200);
    const body = await res.json();

    const zeile = body.abteilungen.zeilen.find((z: Zeile) => z.departmentKey === "IT");
    expect(body.departmentLinks[0].url).toBeUndefined();
    expect(body.departmentLinks[0].token).toBeUndefined();
    expect(zeile?.link?.url).toBeUndefined();
    // Auch nicht in einem Feld, das wir nicht bedacht haben.
    expect(JSON.stringify(body)).not.toContain("tok-it");

    // Der Stand bleibt lesbar: Wer ist zuständig, wurde informiert, wie weit.
    expect(body.departmentLinks[0].departmentKey).toBe("IT");
    expect(body.departmentLinks[0].anzeige).toBeDefined();
    expect(zeile?.link?.id).toBe(body.departmentLinks[0].id);
    expect(body.abteilungen.modul).toBe("ONBOARDING");
  });

  it("HR behält den Link-Schlüssel", async () => {
    const body = await (await get()).json();
    expect(body.departmentLinks[0].url).toBe(`${BASIS}/onboarding-tasks/tok-it`);
    expect(body.abteilungen.zeilen.find((z: Zeile) => z.departmentKey === "IT")?.link?.url).toContain("tok-it");
  });

  it("legt „Ausstattung & Zugänge“ über den Vorgang — nur für HR (Paket A2, über die Fake-DB)", async () => {
    db.ausstattungZeilen = [
      {
        id: "aus-1",
        onboardingId: "onb-1",
        positionId: "pos-ipad",
        departmentKey: "IT",
        art: "JA_NEIN",
        angabeSchluessel: null,
        bezeichnung: "Dienst-iPad",
        sichtbarFuer: [],
        reihenfolge: 0,
        auswahl: [],
        angabe: null,
        bemerkung: "Mit Stift",
        bemerkungQuelle: "FUEHRUNGSKRAFT",
        quelle: "FUEHRUNGSKRAFT",
        erfasstVonId: null,
        gestrichenAm: null,
        createdAt: new Date(),
      },
    ];
    const body = await (await get()).json();
    expect(body.ausstattung).toMatchObject({ zustand: "BEARBEITBAR" });
    expect(body.ausstattung.gruppen[0]).toMatchObject({ departmentKey: "IT", stelleName: "IT-Abteilung" });
    expect(body.ausstattung.gruppen[0].zeilen[0].bemerkung.text).toBe("Mit Stift");

    // Vorgesetzte mit Zuweisung zur Einrichtung: darf den Vorgang sehen, die Ausstattung nicht
    db.zuweisungen = [{ userId: VORGESETZTE.userId, organizationId: "org-1" }];
    mockGetSession.mockResolvedValue(VORGESETZTE);
    const res = await get();
    expect(res.status).toBe(200);
    const fremd = await res.json();
    expect(fremd.ausstattung).toBeNull();
    expect(JSON.stringify(fremd)).not.toContain("Mit Stift");
  });

  it("meldet die fehlenden Modalitäten als Sperre und verschweigt das Bezugsdatum", async () => {
    db.onboardingVorgaenge = [
      vorgang({ status: "IN_PROGRESS", supervisorSubmittedAt: null, supervisorData: { isComplete: false } }),
    ];
    const body = await (await get()).json();
    expect(body.abteilungen.gesperrt).toMatchObject({ grund: "MODALITAETEN_FEHLEN" });
    expect(body.abteilungen.bezugsdatum).toBeNull();
    expect(body.checklistItems[0].faelligAm).toBeNull();
  });
});

// =============================================
// GET /api/onboarding/[id]/checklist
// =============================================

describe("GET /api/onboarding/[id]/checklist", () => {
  const get = (id = "onb-1") =>
    checklisteRoute.GET(anfrage(`${BASIS}/api/onboarding/${id}/checklist`, "GET"), idParams(id));

  it("hat keinen POST-Export mehr", () => {
    expect((checklisteRoute as Record<string, unknown>).POST).toBeUndefined();
  });

  it("401 ohne Session, 403 fuer eine Rolle ausserhalb des Portals", async () => {
    mockGetSession.mockResolvedValue(null);
    expect((await get()).status).toBe(401);

    mockGetSession.mockResolvedValue({ ...HR, role: "BEM_BEAUFTRAGTER" });
    const res = await get();
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "Keine Berechtigung" });
  });

  it("404 mit demselben Text bei unbekanntem und bei fremdem Mandanten", async () => {
    const unbekannt = await get("gibt-es-nicht");
    expect(unbekannt.status).toBe(404);
    expect(await unbekannt.json()).toEqual({ error: MELDUNGEN.ONBOARDING_VORGANG_NICHT_GEFUNDEN });

    mockGetSession.mockResolvedValue(LEITUNG_FREMD);
    const fremd = await get();
    expect(fremd.status).toBe(404);
    expect(await fremd.json()).toEqual({ error: MELDUNGEN.ONBOARDING_VORGANG_NICHT_GEFUNDEN });
  });

  it("liefert die Aufgaben wie bisher unter `data`", async () => {
    db.onboardingAufgaben = [aufgabe({ title: "Benutzerkonto anlegen" })];
    const res = await get();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toHaveLength(1);
    expect(body.data[0].title).toBe("Benutzerkonto anlegen");
  });
});

// =============================================
// PATCH /api/onboarding/[id]/checklist/[itemId]
// =============================================

describe("PATCH /api/onboarding/[id]/checklist/[itemId]", () => {
  const itemParams = (itemId: string, id = "onb-1") => ({ params: Promise.resolve({ id, itemId }) });
  const patch = (itemId: string, opts: Parameters<typeof anfrage>[2] = {}, id = "onb-1") =>
    punktAendern(anfrage(`${BASIS}/api/onboarding/${id}/checklist/${itemId}`, "PATCH", opts), itemParams(itemId, id));

  it("401 ohne Session, der Dienst laeuft nicht", async () => {
    mockGetSession.mockResolvedValue(null);
    const res = await patch("i-1", { body: { isCompleted: true } });
    expect(res.status).toBe(401);
    expect(mockPortal).not.toHaveBeenCalled();
  });

  it("kaputtes JSON → Dienst mit undefined (400, frueher 500)", async () => {
    mockPortal.mockResolvedValue({ status: 400, body: { error: MELDUNGEN.UNGUELTIGE_EINGABE } });
    const res = await patch("i-1", { roh: "{kaputt", headers: { "Content-Type": "application/json" } });
    expect(mockPortal).toHaveBeenCalledWith({
      onboardingId: "onb-1",
      itemId: "i-1",
      rohBody: undefined,
      session: HR,
    });
    expect(res.status).toBe(400);
  });

  it("500 bei einer Ausnahme im Dienst", async () => {
    const stumm = jest.spyOn(console, "error").mockImplementation(() => {});
    mockPortal.mockRejectedValue(new Error("DB weg"));
    const res = await patch("i-1", { body: { isCompleted: true } });
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "Interner Serverfehler" });
    stumm.mockRestore();
  });

  it("antwortet mit { item, progress } statt dem nackten Datensatz", async () => {
    const a = aufgabe({ title: "Benutzerkonto anlegen" });
    db.onboardingAufgaben = [a, aufgabe({ title: "Zugänge einrichten" })];
    db.users = [{ id: "u-hr", firstName: "Erika", lastName: "Sachbearbeiter" }];

    const res = await patch(a.id as string, { body: { isCompleted: true } });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.item).toMatchObject({ id: a.id, isCompleted: true });
    expect(body.item.erledigtVon).toMatchObject({ art: "PORTAL" });
    expect(body.progress).toEqual({ total: 2, completed: 1, allCompleted: false });
    // Das eigene Haekchen im Portal meldet im Onboarding niemandem etwas.
    expect(mockTrigger).not.toHaveBeenCalled();
  });

  // Paket A3 (S15; Regel 9, Regel 16, F2, Feinplan 1.11): Aufgaben mit
  // `herkunft` (Ausstattung, Hinweis) aendert im Portal nur HR, Zustaendigkeit
  // und Faelligkeit nur die Karte; eine entfallene Aufgabe laesst sich weder
  // abhaken noch wieder oeffnen.
  describe("Ausstattungs- und Hinweis-Aufgaben (S15)", () => {
    const SERVICE: SessionPayload = {
      userId: "u-svc",
      email: "n8n@example.org",
      role: "SERVICE",
      firstName: "n8n",
      lastName: "Schlüssel",
    };
    const ausstattung = (teil: Zeile = {}) =>
      aufgabe({
        title: "Dienst-iPad (Lernmittel) bereitstellen",
        category: AUSSTATTUNG_KATEGORIE,
        herkunft: "AUSSTATTUNG",
        orderIndex: -99_000,
        ...teil,
      });
    const hinweisAufgabe = (teil: Zeile = {}) =>
      aufgabe({ title: HINWEIS_AUFGABE_TITEL, category: AUSSTATTUNG_KATEGORIE, herkunft: "HINWEIS", ...teil });

    it.each([
      ["SERVICE", SERVICE],
      ["VORGESETZTER", VORGESETZTE],
      ["EINRICHTUNGSLEITUNG", LEITUNG_FREMD],
    ])("%s: Ausstattungsaufgabe → 403, eine Vorlagenaufgabe bleibt änderbar", async (_rolle, sitzung) => {
      const a = ausstattung();
      const vorlage = aufgabe({ title: "Benutzerkonto anlegen" });
      db.onboardingAufgaben = [a, vorlage];
      // Zugang zur Einrichtung — sonst endete es schon an der Mandantenpruefung (404).
      db.zuweisungen = [{ userId: sitzung.userId, organizationId: "org-1" }];
      mockGetSession.mockResolvedValue(sitzung);

      const res = await patch(a.id as string, { body: { isCompleted: true } });
      expect(res.status).toBe(403);
      expect(await res.json()).toEqual({ error: "Ausstattungsaufgaben bearbeitet nur die Personalabteilung." });
      expect(db.onboardingAufgaben[0]).toMatchObject({ isCompleted: false, completedById: null });

      const notiz = await patch(a.id as string, { body: { notes: "intern" } });
      expect(notiz.status).toBe(403);
      expect(db.onboardingAufgaben[0].notes).toBeNull();

      const ok = await patch(vorlage.id as string, { body: { isCompleted: true } });
      expect(ok.status).toBe(200);
      expect(db.onboardingAufgaben[1].isCompleted).toBe(true);
    });

    it.each([
      ["assignee", { assignee: "FACILITY" }],
      ["dueDate", { dueDate: "2026-09-30" }],
      ["dueDate: null", { dueDate: null }],
    ])("%s im Body → 409 (Ausstattungs- und Hinweis-Aufgabe), nichts geschrieben", async (_feld, body) => {
      const a = ausstattung({ dueDate: new Date("2026-09-26T00:00:00.000Z"), relativeDueDays: -5 });
      const h = hinweisAufgabe({ dueDate: new Date("2026-09-24T00:00:00.000Z"), relativeDueDays: -7 });
      db.onboardingAufgaben = [a, h];

      for (const item of [a, h]) {
        const res = await patch(item.id as string, { body: { ...body, isCompleted: true } });
        expect(res.status).toBe(409);
        expect(await res.json()).toEqual({
          error: "Zuständigkeit und Fälligkeit in der Karte ‚Ausstattung & Zugänge‘ ändern.",
        });
      }
      expect(db.onboardingAufgaben.map((x) => [x.assignee, x.isCompleted, x.relativeDueDays])).toEqual([
        ["IT", false, -5],
        ["IT", false, -7],
      ]);
      expect(db.audits).toEqual([]);
    });

    it("HR hakt eine Ausstattungsaufgabe ab und schreibt eine Notiz — wie jede Aufgabe", async () => {
      const a = ausstattung();
      db.onboardingAufgaben = [a];
      const res = await patch(a.id as string, { body: { isCompleted: true, notes: "liegt bereit" } });
      expect(res.status).toBe(200);
      expect(db.onboardingAufgaben[0]).toMatchObject({ isCompleted: true, completedById: "u-hr", notes: "liegt bereit" });
    });

    it.each([true, false])("entfallene Aufgabe: isCompleted %s → 409 AUFGABE_ENTFAELLT, nichts geschrieben", async (wert) => {
      const entfallen = new Date("2026-09-20T10:00:00.000Z");
      const a = ausstattung({ entfaelltAm: entfallen, isCompleted: true, completedAt: entfallen, completedById: "u-hr" });
      db.onboardingAufgaben = [a];

      const res = await patch(a.id as string, { body: { isCompleted: wert, notes: "egal" } });
      expect(res.status).toBe(409);
      expect(await res.json()).toEqual({ error: MELDUNGEN.AUFGABE_ENTFAELLT, grund: "AUFGABE_ENTFAELLT" });
      expect(db.onboardingAufgaben[0]).toMatchObject({ entfaelltAm: entfallen, isCompleted: true, notes: null });
      expect(db.audits).toEqual([]);
    });

    it("Wettlauf: HR streicht zwischen Lesen und Schreiben → 409, die Aufgabe bleibt entfallen", async () => {
      const a = ausstattung();
      db.onboardingAufgaben = [a];
      const echt = fp.checklistItem.findUnique.getMockImplementation() as (args: unknown) => Promise<Zeile | null>;
      // Der Lesestand vor der Transaktion ist noch offen; danach streicht die Karte.
      fp.checklistItem.findUnique.mockImplementationOnce(async (args: unknown) => {
        const stand = await echt(args);
        Object.assign(db.onboardingAufgaben[0], { entfaelltAm: new Date(), isCompleted: true, completedById: "u-andere" });
        return stand;
      });

      const res = await patch(a.id as string, { body: { isCompleted: true, notes: "zu spät" } });

      expect(res.status).toBe(409);
      expect(await res.json()).toMatchObject({ grund: "AUFGABE_ENTFAELLT" });
      expect(db.onboardingAufgaben[0]).toMatchObject({ isCompleted: true, completedById: "u-andere", notes: null });
      expect(db.onboardingAufgaben[0].entfaelltAm).toBeInstanceOf(Date);
    });

    it("progress zählt Entfallene weder im Zähler noch im Nenner (F2)", async () => {
      const entfallen = new Date("2026-09-20T10:00:00.000Z");
      const vorlage = aufgabe({ title: "Benutzerkonto anlegen" });
      db.onboardingAufgaben = [
        vorlage,
        aufgabe({ title: "Zugänge einrichten" }),
        ausstattung({ entfaelltAm: entfallen, isCompleted: true, completedAt: entfallen }),
        hinweisAufgabe({ entfaelltAm: entfallen, isCompleted: true, completedAt: entfallen }),
      ];

      const res = await patch(vorlage.id as string, { body: { isCompleted: true } });

      expect(res.status).toBe(200);
      expect((await res.json()).progress).toEqual({ total: 2, completed: 1, allCompleted: false });
    });

    it("Vorlagenaufgaben unverändert: Zuständigkeit und Fälligkeit bleiben im Portal änderbar", async () => {
      const vorlage = aufgabe({ title: "Benutzerkonto anlegen", relativeDueDays: -7 });
      db.onboardingAufgaben = [vorlage];
      db.konfigs = [konfig(), konfig({ departmentKey: "FACILITY", departmentName: "Facility", email: "fm@example.org" })];

      const res = await patch(vorlage.id as string, { body: { assignee: "FACILITY", dueDate: "2026-09-28" } });

      expect(res.status).toBe(200);
      expect(db.onboardingAufgaben[0]).toMatchObject({
        assignee: "FACILITY",
        dueDate: new Date("2026-09-28T00:00:00.000Z"),
      });
    });
  });
});

// =============================================
// POST /api/modalitaeten/[token] — Faelligkeiten, kein Versand
// =============================================

describe("POST /api/modalitaeten/[token]", () => {
  const tokenParams = { params: Promise.resolve({ token: TOKEN }) };
  const absenden = () =>
    modalitaetenAbsenden(
      anfrage(`${BASIS}/api/modalitaeten/${TOKEN}`, "POST", { ip: neueIp(), body: {} }),
      tokenParams,
    );

  beforeEach(() => {
    // Der Vorgang ist noch offen: Die Fuehrungskraft reicht jetzt erst ein.
    db.onboardingVorgaenge = [
      vorgang({
        status: "IN_PROGRESS",
        supervisorSubmittedAt: null,
        supervisorData: {
          isComplete: false,
          vertragsbeginn: BEGINN,
          stellenbeschreibung: "Lehrkraft Sek. I",
          betriebsstaette: "Minden, Hauptstandort",
          kostenstellen: [],
        },
      }),
    ];
    db.onboardingAufgaben = [
      aufgabe({ title: "Benutzerkonto anlegen", relativeDueDays: -7 }),
      aufgabe({ title: "Ohne Frist", relativeDueDays: null }),
      aufgabe({ title: "Von Hand gesetzt", relativeDueDays: -3, dueDate: new Date("2026-08-01T00:00:00.000Z") }),
    ];
    mockValidateToken.mockResolvedValue({
      valid: true,
      onboarding: {
        ...db.onboardingVorgaenge[0],
        supervisorData: db.onboardingVorgaenge[0].supervisorData,
      },
    });
  });

  it("rechnet die Fälligkeiten nach der Abgabe einmal aus — ohne jede Mail an Abteilungen", async () => {
    const res = await absenden();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ success: true });

    // Vertragsbeginn minus 7 Tage.
    expect((db.onboardingAufgaben[0].dueDate as Date).toISOString()).toBe("2026-09-24T00:00:00.000Z");
    // Ohne Tagesangabe bleibt die Aufgabe ohne Frist (und ohne Erinnerung).
    expect(db.onboardingAufgaben[1].dueDate).toBeNull();
    // Eine von Hand gesetzte Faelligkeit wird nie ueberschrieben.
    expect((db.onboardingAufgaben[2].dueDate as Date).toISOString()).toBe("2026-08-01T00:00:00.000Z");

    // Kein Versand: Abteilungen informiert nur HR per Knopf.
    expect(db.links).toHaveLength(0);
    expect(mockTrigger.mock.calls.map((c) => c[0])).not.toContain("onboarding-department-assigned");
  });

  // Paket A3 (S12): Aus der Wahl „Ausstattung & Zugänge" werden mit der Abgabe
  // die Aufgaben der Stellen — je Option eine, Hinweise als eigene Aufgabe —,
  // und zwar in derselben (zweiten) Transaktion wie die Faelligkeiten.
  it("legt mit der Abgabe die Aufgaben aus der Wahl an — je Option eine, ohne Mail", async () => {
    db.ausstattungZeilen = [
      neueAusstattungsZeile({
        id: "aus-schluessel",
        onboardingId: "onb-1",
        positionId: "pos-schluessel",
        departmentKey: "FACILITY",
        art: "AUSWAHL",
        bezeichnung: "Schlüssel",
        aufgabeTitel: "Schlüssel ausgeben",
        relativeDueDays: -7,
        auswahl: ["Haupteingang", "Lehrerzimmer"],
        quelle: "FUEHRUNGSKRAFT",
      }),
    ];
    db.stellenHinweise = [
      neuerStellenHinweis({ onboardingId: "onb-1", departmentKey: "IT", text: "Bitte Mac statt PC", quelle: "FUEHRUNGSKRAFT" }),
    ];

    const vorher = new Date();
    const res = await absenden();
    expect(res.status).toBe(200);

    const neu = db.onboardingAufgaben.filter((a) => a.herkunft != null);
    expect(neu.map((a) => a.title)).toEqual([
      "Schlüssel ausgeben: Haupteingang",
      "Schlüssel ausgeben: Lehrerzimmer",
      HINWEIS_AUFGABE_TITEL,
    ]);
    // Faelligkeit wie beim Anlegen (Regel 14): nie vor dem Tag der Abgabe.
    const erwartet = ausstattungsFaelligkeit(BEGINN, -7, vorher)!;
    for (const a of neu) {
      expect(a.dueDate).toEqual(erwartet.dueDate);
      expect(a.eilt).toBe(erwartet.eilt);
    }
    expect(db.stellenHinweise[0].checklistItemId).toBe(neu[2].id);
    // Kein Versand: Abteilungen informiert nur HR per Knopf.
    expect(db.links).toHaveLength(0);
    expect(mockTrigger.mock.calls.map((c) => c[0])).not.toContain("onboarding-department-assigned");
  });

  it("lässt einen Fehler beim Nachholen (Ausstattung und Fälligkeiten) die Abgabe nicht umwerfen", async () => {
    const stumm = jest.spyOn(console, "error").mockImplementation(() => {});
    mockNachholen.mockRejectedValue(new Error("Datenbank weg"));

    const res = await absenden();

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ success: true });
    // Die Abgabe selbst ist gespeichert.
    expect(db.onboardingVorgaenge[0].supervisorSubmittedAt).toBeInstanceOf(Date);
    expect(db.onboardingAufgaben[0].dueDate).toBeNull();
    stumm.mockRestore();
  });
});
