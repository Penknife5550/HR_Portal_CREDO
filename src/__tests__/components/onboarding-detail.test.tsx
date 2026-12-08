/**
 * @jest-environment jsdom
 */

/**
 * Neue Detailseite Onboarding (Feinplan Onboarding 3.3, Tag 3): Kopf, Leiste,
 * Hinweise, Reiter und die Dialoge der Handlungen.
 *
 * Geprüft wird die Verdrahtung, nicht die Regeln: Welche Handlung in welcher
 * Lage angeboten wird, steht in `prozess-onboarding.test.ts`; hier, dass die
 * Seite genau diese Handlungen zeigt (nur mit Recht), dass jeder Dialog
 * DENSELBEN Aufruf schickt wie `onboardingAufruf`, dass `?tab=` mit alten und
 * neuen Namen trägt und dass es genau eine `h1` gibt.
 *
 * Die Reiter Fragebogen, Dokumente und Checkliste sind noch die bestehenden
 * Komponenten (Tag 4/5) und haben eigene Tests — hier Attrappen.
 */
import "@testing-library/jest-dom";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { OnboardingDetailAnsicht } from "@/app/(portal)/vorgaenge/onboarding/[id]/detail";
import { onboardingAufruf, type AufrufArt } from "@/app/(portal)/vorgaenge/onboarding/[id]/aufrufe";
import { AKTION_TEXT, type DetailData, type SeitenRechte } from "@/app/(portal)/vorgaenge/onboarding/[id]/typen";
import { toast } from "@/components/ui/toast";
import { vorgangPfad } from "@/lib/adressen";
import { NUR_LEITUNG_SATZ, onboardingPille } from "@/lib/prozess/onboarding";
import { uebersichtBauen } from "@/lib/unterlagen";
import { axeVerstoesse } from "../hilfen/axe";
import { onboardingRechte } from "../hilfen/onboarding-rechte";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn() }),
  usePathname: () => "/vorgaenge/onboarding/onb-1",
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

jest.mock("@/components/ui/toast", () => ({ toast: { ok: jest.fn(), fehler: jest.fn(), hinweis: jest.fn() } }));

// Noch die bestehenden Reiter (eigene Tests). Ihre h3 steht unter einer h2.
jest.mock("@/app/(portal)/vorgaenge/onboarding/[id]/reiter-fragebogen", () => ({
  ReiterFragebogen: () => <h2>Attrappe Fragebogen</h2>,
}));
jest.mock("@/app/(portal)/vorgaenge/onboarding/[id]/reiter-dokumente", () => ({
  TabDocuments: () => <h3>Attrappe Dokumente</h3>,
}));
jest.mock("@/app/(portal)/vorgaenge/onboarding/[id]/reiter-checkliste", () => ({
  ReiterCheckliste: ({
    abteilungenDialogOffen,
    editingNoteId,
    setEditingNoteId,
    darfAbteilungsAktionen,
    darfAusstattungBearbeiten,
    onAbteilungsAktion,
  }: {
    abteilungenDialogOffen: boolean;
    editingNoteId: string | null;
    setEditingNoteId: (id: string | null) => void;
    darfAbteilungsAktionen: boolean;
    darfAusstattungBearbeiten: boolean;
    onAbteilungsAktion: (aktion: string, departmentKey?: string) => Promise<unknown>;
  }) => (
    <div>
      <h2>Attrappe Checkliste</h2>
      <p data-karten-recht={`${darfAbteilungsAktionen}/${darfAusstattungBearbeiten}`} />
      <button type="button" onClick={() => void onAbteilungsAktion("erinnern", "IT")}>
        Karte: Erinnern
      </button>
      {abteilungenDialogOffen && <p>Dialog Abteilungen offen</p>}
      <button type="button" onClick={() => setEditingNoteId("c1")}>
        Notiz öffnen
      </button>
      <p data-notiz-offen={editingNoteId ?? ""} />
    </div>
  ),
}));
jest.mock("@/components/vorgangs-mails/mail-protokoll", () => ({
  MailProtokoll: () => <h3>Attrappe Mailprotokoll</h3>,
}));

const toastOk = toast.ok as jest.Mock;
const toastFehler = toast.fehler as jest.Mock;

jest.setTimeout(30_000);

/** 07.12.2026, 11:00 Uhr deutscher Zeit. */
const JETZT = new Date("2026-12-07T10:00:00.000Z");

beforeEach(() => {
  jest.useFakeTimers({
    now: JETZT,
    doNotFake: [
      "hrtime",
      "nextTick",
      "performance",
      "queueMicrotask",
      "requestAnimationFrame",
      "cancelAnimationFrame",
      "requestIdleCallback",
      "cancelIdleCallback",
      "setImmediate",
      "clearImmediate",
      "setInterval",
      "clearInterval",
      "setTimeout",
      "clearTimeout",
    ],
  });
});

afterEach(() => {
  jest.useRealTimers();
});

// ---------------------------------------------
// Vorgang und Server
// ---------------------------------------------

const ID = "onb-1";
const NAME = "Anna Beispiel";

function vorgang(teil: Record<string, unknown> = {}): DetailData {
  return {
    id: ID,
    displayId: "2027-GYM-003",
    email: "anna.beispiel@example.org",
    firstName: "Anna",
    lastName: "Beispiel",
    status: "INVITED",
    questionnaireType: "STANDARD",
    token: "tok-fb",
    tokenExpiresAt: "2026-12-30T12:00:00.000Z",
    invitedAt: "2026-12-01T12:00:00.000Z",
    submittedAt: null,
    supervisorSubmittedAt: null,
    supervisorToken: null,
    supervisorEmail: null,
    supervisorTokenExpiresAt: null,
    supervisorLinkSentAt: null,
    reviewedAt: null,
    completedAt: null,
    starterPacketSentAt: null,
    starterPacketSentCount: 0,
    organization: { id: "org-gym", name: "FES Gymnasium", mandantNumber: "10", type: "GYMNASIUM" },
    arbeitsortId: null,
    arbeitsort: null,
    fragebogenFortschritt: { position: 0, total: 9, titel: "Noch nicht begonnen", prozent: 0 },
    requiredDocuments: [],
    personalData: null,
    supervisorData: null,
    documents: [],
    checklistItems: [],
    notes: [],
    _count: { notes: 0 },
    ...teil,
  } as unknown as DetailData;
}

const LINK = {
  supervisorToken: "tok-sv",
  supervisorEmail: "leitung@example.org",
  supervisorTokenExpiresAt: "2026-12-20T12:00:00.000Z",
  supervisorLinkSentAt: "2026-12-01T12:05:00.000Z",
};
const FRAGEBOGEN_AB = {
  submittedAt: "2026-12-03T12:00:00.000Z",
  personalData: { firstName: "Anna", lastName: "Beispiel", isComplete: true, currentStep: 9, children: [] },
  fragebogenFortschritt: { position: 9, total: 9, titel: "Abschluss", prozent: 100 },
};
const MODALITAETEN_AB = {
  supervisorSubmittedAt: "2026-12-04T12:00:00.000Z",
  supervisorData: { isComplete: true, currentStep: 4, vertragsbeginn: "2027-01-15" },
};
const BEREIT = { status: "SUPERVISOR_SUBMITTED", ...LINK, ...FRAGEBOGEN_AB, ...MODALITAETEN_AB };

type Antwort = { status: number; body: unknown };
const server = {
  vorgang: vorgang(),
  ladeAntwort: null as Antwort | null,
  /** Haelt das Laden des Vorgangs an, bis das Versprechen erfuellt ist. */
  ladeSperre: null as Promise<void> | null,
  antworten: new Map<string, Antwort>(),
  aufrufe: [] as { url: string; method: string; body?: string }[],
};
const VORGANG_URL = `/api/onboarding/${ID}`;
const ladeAufrufe = () => server.aufrufe.filter((a) => a.method === "GET" && a.url === VORGANG_URL);
const schreibAufrufe = () => server.aufrufe.filter((a) => a.method !== "GET");
const fetchVorher = global.fetch;

beforeEach(() => {
  server.vorgang = vorgang();
  server.ladeAntwort = null;
  server.ladeSperre = null;
  server.antworten = new Map();
  server.aufrufe = [];
  toastOk.mockReset();
  toastFehler.mockReset();
  window.history.replaceState(null, "", "/");
  global.fetch = jest.fn(async (eingabe: RequestInfo | URL, init?: RequestInit) => {
    const url = String(eingabe);
    const method = init?.method ?? "GET";
    server.aufrufe.push({ url, method, body: typeof init?.body === "string" ? init.body : undefined });
    if (method === "GET" && url === VORGANG_URL && server.ladeSperre) await server.ladeSperre;
    const antwort =
      method === "GET" && url === VORGANG_URL
        ? (server.ladeAntwort ?? { status: 200, body: server.vorgang })
        : (server.antworten.get(`${method} ${url}`) ?? { status: 500, body: { error: `Keine Antwort: ${method} ${url}` } });
    const body = JSON.parse(JSON.stringify(antwort.body ?? null));
    return { ok: antwort.status >= 200 && antwort.status < 300, status: antwort.status, json: async () => body } as Response;
  }) as typeof fetch;
});

afterAll(() => {
  global.fetch = fetchVorher;
});

// ---------------------------------------------
// Hilfen
// ---------------------------------------------

const LEITUNG = onboardingRechte("HR_LEITUNG");

async function seite(
  teil: Record<string, unknown> = {},
  { rechte = LEITUNG, tab }: { rechte?: SeitenRechte; tab?: string } = {},
) {
  server.vorgang = vorgang(teil);
  window.history.replaceState(null, "", vorgangPfad("onboarding", ID, tab));
  const ergebnis = render(<OnboardingDetailAnsicht vorgangId={ID} rechte={rechte} />);
  await screen.findByRole("heading", { level: 1, name: NAME });
  return ergebnis;
}

const jetztDran = () => document.querySelector<HTMLElement>("[data-jetzt-dran]");
function handlungenInJetztDran(): string[] {
  const kasten = jetztDran();
  return kasten ? Array.from(kasten.querySelectorAll("button, a")).map((e) => e.textContent ?? "") : [];
}

async function menueOeffnen() {
  const knopf = screen.getByRole("button", { name: "Weitere Aktionen" });
  act(() => knopf.focus());
  fireEvent.keyDown(knopf, { key: "Enter" });
  await screen.findByRole("menu");
  return knopf;
}

async function menuePunkte(): Promise<string[]> {
  await menueOeffnen();
  const punkte = screen.getAllByRole("menuitem").map((p) => p.textContent ?? "");
  fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  return punkte;
}

/** Radix waehlt einen Reiter schon bei `mousedown`. */
function klick(element: HTMLElement) {
  fireEvent.mouseDown(element);
  act(() => element.focus());
  fireEvent.mouseUp(element);
  fireEvent.click(element);
}

const reiterGewaehlt = () =>
  screen.getAllByRole("tab").find((r) => r.getAttribute("aria-selected") === "true")?.textContent;

// =============================================
// Kopf, Leiste, Reiter
// =============================================

describe("Kopf und Reiter", () => {
  it("genau eine h1 (der Name), Pfad, Unterzeile mit Nummer und Dienstbeginn, eine Pille", async () => {
    await seite({ ...BEREIT, arbeitsort: { id: "org-gs", name: "FES Grundschule", type: "GRUNDSCHULE" } });
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const header = document.querySelector("main header") as HTMLElement;
    expect(within(header).getByRole("navigation", { name: "Pfad" }).textContent).toContain("Onboarding");
    expect(header.textContent).toContain(
      "FES Gymnasium · Arbeitsort FES Grundschule · 2027-GYM-003 · Dienstbeginn 15.01.2027",
    );
    const pille = onboardingPille(vorgang(BEREIT) as never, JETZT);
    expect(header.textContent).toContain(pille.text);
  });

  it("Reiter mit deutschen Namen; „Vorgesetzter“ heißt „Modalitäten“", async () => {
    await seite();
    expect(screen.getAllByRole("tab").map((r) => r.textContent)).toEqual([
      "Übersicht",
      "Fragebogen",
      "Modalitäten",
      "Dokumente",
      "Checkliste",
      "E-Mails",
    ]);
  });

  it.each([
    ["vorgesetzter", "Modalitäten"],
    ["supervisor", "Modalitäten"],
    ["checklist", "Checkliste"],
    ["dokumente", "Dokumente"],
    ["unbekannt", "Übersicht"],
  ])("?tab=%s öffnet „%s“", async (tab, name) => {
    await seite({}, { tab });
    expect(reiterGewaehlt()).toBe(name);
  });

  it("Reiter Dokumente: eine h2 vor den h3 der Karten (heading-order)", async () => {
    await seite({}, { tab: "dokumente" });
    expect(screen.getByRole("heading", { level: 2, name: "Dokumente" })).toHaveClass("sr-only");
  });

  it("ein Reiterwechsel schreibt den deutschen Namen in die Adresse", async () => {
    await seite();
    klick(screen.getByRole("tab", { name: "Modalitäten" }));
    expect(window.location.search).toBe("?tab=modalitaeten");
    klick(screen.getByRole("tab", { name: "Übersicht" }));
    expect(window.location.search).toBe("");
  });

  it("ohne Bearbeitungsrecht: keine Knöpfe in „Jetzt dran“, kein Reiter E-Mails, im Menü nur Kopieren und Export", async () => {
    await seite({}, { rechte: onboardingRechte("EINRICHTUNGSLEITUNG"), tab: "mails" });
    expect(handlungenInJetztDran()).toEqual([]);
    expect(screen.queryByRole("tab", { name: "E-Mails" })).toBeNull();
    expect(reiterGewaehlt()).toBe("Übersicht");
    expect(await menuePunkte()).toEqual([
      AKTION_TEXT["fragebogen-link-kopieren"],
      AKTION_TEXT["csv-export"],
      "JSON exportieren",
    ]);
  });

  it("„JSON exportieren“ lädt eine Datei (`<a download>`), statt die Antwort als Seite zu öffnen", async () => {
    const geklickt: { href: string; download: string }[] = [];
    const klickVorher = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
      geklickt.push({ href: this.getAttribute("href") ?? "", download: this.getAttribute("download") ?? "fehlt" });
    };
    try {
      await seite({}, { rechte: onboardingRechte("EINRICHTUNGSLEITUNG") });
      await menueOeffnen();
      const punkt = screen.getByRole("menuitem", { name: "JSON exportieren" });
      expect(punkt.tagName).not.toBe("A");
      fireEvent.click(punkt);
      await waitFor(() => expect(geklickt).toHaveLength(1));
      expect(geklickt[0]).toEqual({ href: `/api/onboarding/${ID}/export?format=json`, download: "" });
      expect(document.querySelector("a[download]")).toBeNull();
    } finally {
      HTMLAnchorElement.prototype.click = klickVorher;
    }
  });

  it("ohne Bearbeitungsrecht: Links kopieren bleibt (wie auf der alten Seite)", async () => {
    const schreiben = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText: schreiben } });
    await seite({ status: "IN_PROGRESS", ...LINK }, { rechte: onboardingRechte("EINRICHTUNGSLEITUNG") });
    await menueOeffnen();
    expect(screen.getAllByRole("menuitem").map((p) => p.textContent)).toEqual(
      expect.arrayContaining([AKTION_TEXT["fragebogen-link-kopieren"], AKTION_TEXT["modalitaeten-link-kopieren"]]),
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("menuitem", { name: AKTION_TEXT["modalitaeten-link-kopieren"] }));
    });
    await waitFor(() => expect(schreiben).toHaveBeenCalledWith(`${window.location.origin}/modalitaeten/tok-sv`));
  });

  it("Hinweis-Knopf „Zu den Dokumenten“: Reiter wechselt, der Knopf behält den Fokus", async () => {
    await seite({ status: "IN_PROGRESS", ...LINK, unterlagen: { kurzstand: "Frist verstrichen", pille: { text: "Frist verstrichen", farbe: "rot" } } });
    const knopf = screen.getByRole("button", { name: "Zu den Dokumenten" });
    act(() => knopf.focus());
    fireEvent.click(knopf);
    await waitFor(() => expect(reiterGewaehlt()).toBe("Dokumente"));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Zu den Dokumenten" }));
  });

  it("ein offener Notizeditor schließt mit dem Reiter (sonst zöge er beim Zurückkehren den Fokus)", async () => {
    await seite({}, { tab: "checkliste" });
    fireEvent.click(screen.getByRole("button", { name: "Notiz öffnen" }));
    expect(document.querySelector("[data-notiz-offen]")).toHaveAttribute("data-notiz-offen", "c1");
    klick(screen.getByRole("tab", { name: "Übersicht" }));
    klick(screen.getByRole("tab", { name: "Checkliste" }));
    expect(document.querySelector("[data-notiz-offen]")).toHaveAttribute("data-notiz-offen", "");
  });

  it("Ladefehler: Hinweis mit Weg zur Liste, „Onboarding“ als h1 nur für Screenreader", async () => {
    server.ladeAntwort = { status: 404, body: { error: "Vorgang nicht gefunden" } };
    render(<OnboardingDetailAnsicht vorgangId={ID} rechte={LEITUNG} />);
    expect(await screen.findByText("Vorgang konnte nicht geladen werden")).toBeInTheDocument();
    expect(screen.getByText("Vorgang nicht gefunden")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Onboarding");
  });

  it("abgesagt: Leiste endet mit „Abgesagt“, kein „Jetzt dran“", async () => {
    await seite({ status: "EXPIRED", ...LINK });
    expect(document.querySelector('[data-ende="abgesagt"]')).toHaveTextContent("Abgesagt");
    expect(jetztDran()).toBeNull();
  });
});

// =============================================
// Nachweise als Hinweise (Tag 5)
// =============================================

describe("Nachweise: Hinweise über allen Reitern", () => {
  const UNTERLAGEN = uebersichtBauen({
    modul: "ONBOARDING",
    nachforderungen: [],
    verfuegbar: { ok: true },
    vorgangEingestellt: false,
    darfAktionen: true,
    dateiUrl: (id) => `/api/onboarding/${ID}/unterlagen/dateien/${id}`,
    apiBasis: `/api/onboarding/${ID}/unterlagen`,
    dialog: null,
    jetzt: new Date("2026-12-07T10:00:00.000Z"),
  });
  const TITEL_ABGELAUFEN = {
    ...BEREIT,
    documents: [{ id: "d-at", type: "AUFENTHALTSTITEL", gueltigBis: "2020-01-01T00:00:00.000Z", status: "APPROVED" }],
    unterlagen: UNTERLAGEN,
  };
  const hinweis = () => document.querySelector<HTMLElement>('[data-kasten="nachweis-fristen"]')!;

  it("abgelaufener Titel: kritischer Hinweis vor den Reitern, genau ein Knopf, der in die Dokumente führt", async () => {
    await seite(TITEL_ABGELAUFEN);
    expect(hinweis()).toHaveAttribute("data-ton", "critical");
    expect(within(hinweis()).getByRole("heading", { name: "Nachweis abgelaufen" })).toBeInTheDocument();
    const knoepfe = within(hinweis()).getAllByRole("button");
    expect(knoepfe.map((k) => k.textContent)).toEqual(["Verlängerten Nachweis anfordern …"]);
    // Vor der Reiterleiste: gilt für den ganzen Vorgang.
    const leiste = screen.getByRole("tablist");
    expect(hinweis().compareDocumentPosition(leiste) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(knoepfe[0]);
    await waitFor(() => expect(reiterGewaehlt()).toMatch(/^Dokumente/));
  });

  it("Personengruppe lesbar in der Übersicht, nicht als Rohwert", async () => {
    await seite({ questionnaireType: "ERZIEHER" });
    expect(screen.getByText("Personengruppe").parentElement).toHaveTextContent("Kita-Personal");
  });

  it("ohne Bearbeitungsrecht: nur „Zu den Dokumenten“", async () => {
    await seite(TITEL_ABGELAUFEN, { rechte: onboardingRechte("EINRICHTUNGSLEITUNG") });
    expect(within(hinweis()).getAllByRole("button").map((k) => k.textContent)).toEqual(["Zu den Dokumenten"]);
  });

  it("neuer Stand nicht geladen: der Knopf bleibt, ist aber gesperrt; der Satz bleibt der für HR", async () => {
    await seite(TITEL_ABGELAUFEN);
    await ausloesen({ knopf: AKTION_TEXT.pruefen });
    const dialog = await screen.findByRole("alertdialog", { name: "Angaben geprüft?" });
    const aufruf = onboardingAufruf("pruefen", ID);
    server.antworten.set(`${aufruf.method} ${aufruf.url}`, { status: 200, body: {} });
    server.ladeAntwort = { status: 500, body: { error: "Serverfehler" } };
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("button", { name: "Als geprüft markieren" }));
    });
    await screen.findByRole("button", { name: "Neu laden" });
    const knopf = within(hinweis()).getByRole("button", { name: "Verlängerten Nachweis anfordern …" });
    expect(knopf).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(knopf);
    expect(reiterGewaehlt()).not.toMatch(/^Dokumente/);
    expect(hinweis()).toHaveTextContent("Fordern Sie den verlängerten Nachweis bei der Person an");
    expect(hinweis()).not.toHaveTextContent("Die Personalabteilung kann");
  });
});

// =============================================
// Handlungen und Dialoge
// =============================================

interface DialogFall {
  fall: string;
  teil: Record<string, unknown>;
  rechte?: SeitenRechte;
  ausloeser: { knopf: string } | { menue: string };
  titel: string;
  eingabe?: (dialog: HTMLElement) => void;
  bestaetigen: string;
  art: AufrufArt;
  werte?: { supervisorEmail?: string };
  antwort: Antwort;
  meldung: { ok?: string; fehler?: RegExp };
}

const DIALOGE: DialogFall[] = [
  {
    fall: "Modalitäten-Link senden (Jetzt dran)",
    teil: {},
    ausloeser: { knopf: AKTION_TEXT["modalitaeten-link-senden"] },
    titel: "Modalitäten-Link an die Führungskraft senden",
    eingabe: (dialog) =>
      fireEvent.change(within(dialog).getByLabelText("E-Mail der Führungskraft"), {
        target: { value: " leitung@example.org " },
      }),
    bestaetigen: "Link senden",
    art: "modalitaeten-link",
    werte: { supervisorEmail: "leitung@example.org" },
    antwort: { status: 201, body: { supervisorEmail: "leitung@example.org", mailVersand: "SENT" } },
    meldung: { ok: "Modalitäten-Link an leitung@example.org gesendet." },
  },
  {
    fall: "Modalitäten-Link: Mail nicht versendet → Meldung bleibt stehen und nennt den Ausweg",
    teil: {},
    ausloeser: { knopf: AKTION_TEXT["modalitaeten-link-senden"] },
    titel: "Modalitäten-Link an die Führungskraft senden",
    eingabe: (dialog) =>
      fireEvent.change(within(dialog).getByLabelText("E-Mail der Führungskraft"), {
        target: { value: "leitung@example.org" },
      }),
    bestaetigen: "Link senden",
    art: "modalitaeten-link",
    werte: { supervisorEmail: "leitung@example.org" },
    antwort: { status: 201, body: { supervisorEmail: "leitung@example.org", mailVersand: "FAILED" } },
    meldung: { fehler: /erstellt, aber die E-Mail wurde nicht versendet.*selbst weitergeben/ },
  },
  {
    fall: "Als geprüft markieren (Jetzt dran, Personalleitung)",
    teil: BEREIT,
    ausloeser: { knopf: AKTION_TEXT.pruefen },
    titel: "Angaben geprüft?",
    bestaetigen: "Als geprüft markieren",
    art: "pruefen",
    antwort: { status: 200, body: { id: ID, status: "REVIEWED" } },
    meldung: { ok: "Vorgang als geprüft markiert." },
  },
  {
    fall: "Vorgang als abgesagt markieren (Menü)",
    teil: { status: "IN_PROGRESS", ...LINK },
    ausloeser: { menue: AKTION_TEXT.absagen },
    titel: "Vorgang als abgesagt markieren?",
    bestaetigen: "Als abgesagt markieren",
    art: "absagen",
    antwort: { status: 200, body: { id: ID, status: "EXPIRED" } },
    meldung: { ok: "Vorgang als abgesagt markiert." },
  },
  {
    fall: "Neuer Fragebogen-Link (Menü), Mail nicht versendet",
    teil: { status: "IN_PROGRESS", ...LINK },
    ausloeser: { menue: AKTION_TEXT["fragebogen-link-neu-senden"] },
    titel: "Neuen Fragebogen-Link senden?",
    bestaetigen: "Neuen Link senden",
    art: "fragebogen-link",
    antwort: { status: 201, body: { data: { tokenExpiresAt: "2027-01-06T10:00:00.000Z", mailVersand: "SKIPPED" } } },
    meldung: { fehler: /Neuer Fragebogen-Link erstellt.*selbst weitergeben/ },
  },
];

async function ausloesen(ausloeser: DialogFall["ausloeser"]) {
  if ("knopf" in ausloeser) {
    const knopf = within(jetztDran()!).getByRole("button", { name: ausloeser.knopf });
    act(() => knopf.focus());
    fireEvent.click(knopf);
    return;
  }
  await menueOeffnen();
  fireEvent.click(screen.getByRole("menuitem", { name: ausloeser.menue }));
}

describe("Dialoge senden denselben Aufruf wie `onboardingAufruf`", () => {
  it.each(DIALOGE.map((f) => [f.fall, f] as const))("%s", async (_name, fall) => {
    await seite(fall.teil, { rechte: fall.rechte ?? LEITUNG });
    await ausloesen(fall.ausloeser);
    // Nur der erste Modalitaeten-Link ist ein Formular; alles andere fragt zurueck.
    const rolle = fall.titel === "Modalitäten-Link an die Führungskraft senden" ? "dialog" : "alertdialog";
    const dialog = await screen.findByRole(rolle, { name: fall.titel });
    fall.eingabe?.(dialog);
    expect(schreibAufrufe()).toEqual([]);

    const aufruf = onboardingAufruf(fall.art, ID, fall.werte);
    server.antworten.set(`${aufruf.method} ${aufruf.url}`, fall.antwort);
    const geladenVorher = ladeAufrufe().length;
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("button", { name: fall.bestaetigen }));
    });

    expect(schreibAufrufe()).toEqual([
      { url: aufruf.url, method: aufruf.method, body: aufruf.body ? JSON.stringify(aufruf.body) : undefined },
    ]);
    await waitFor(() => expect(screen.queryByRole(rolle)).toBeNull());
    await waitFor(() => expect(ladeAufrufe().length).toBeGreaterThan(geladenVorher));
    if (fall.meldung.ok) expect(toastOk).toHaveBeenCalledWith(fall.meldung.ok);
    if (fall.meldung.fehler) expect(toastFehler).toHaveBeenCalledWith(expect.stringMatching(fall.meldung.fehler));
  });

  it("ein Fehler der Route bleibt im Dialog, nichts wird neu geladen", async () => {
    await seite(BEREIT);
    await ausloesen({ knopf: AKTION_TEXT.pruefen });
    const dialog = await screen.findByRole("alertdialog", { name: "Angaben geprüft?" });
    const aufruf = onboardingAufruf("pruefen", ID);
    server.antworten.set(`${aufruf.method} ${aufruf.url}`, { status: 409, body: { error: "Der Fragebogen fehlt noch." } });
    const geladenVorher = ladeAufrufe().length;
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("button", { name: "Als geprüft markieren" }));
    });
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Der Fragebogen fehlt noch.");
    expect(ladeAufrufe().length).toBe(geladenVorher);
  });

  it("Sachbearbeitung: kein „Als geprüft markieren …“, stattdessen der Satz", async () => {
    await seite(BEREIT, { rechte: onboardingRechte("HR_SACHBEARBEITER") });
    expect(handlungenInJetztDran()).not.toContain(AKTION_TEXT.pruefen);
    expect(jetztDran()).toHaveTextContent(NUR_LEITUNG_SATZ);
  });

  it("Karten der Checkliste: gesperrt, solange der neue Stand lädt, und ohne aktuellen Stand nur lesend", async () => {
    await seite(BEREIT);
    const toastHinweis = toast.hinweis as jest.Mock;
    toastHinweis.mockClear();
    await ausloesen({ knopf: AKTION_TEXT.pruefen });
    const dialog = await screen.findByRole("alertdialog", { name: "Angaben geprüft?" });
    const aufruf = onboardingAufruf("pruefen", ID);
    server.antworten.set(`${aufruf.method} ${aufruf.url}`, { status: 200, body: {} });
    let freigeben = () => {};
    server.ladeSperre = new Promise<void>((r) => (freigeben = r));
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("button", { name: "Als geprüft markieren" }));
    });
    klick(screen.getByRole("tab", { name: /^Checkliste/ }));
    const vorher = schreibAufrufe().length;
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Karte: Erinnern" }));
    });
    expect(toastHinweis).toHaveBeenCalledWith("Bitte kurz warten – der neue Stand wird geladen.");
    expect(schreibAufrufe().length).toBe(vorher);

    // Scheitert das Laden, sind die Karten nur noch lesend (wie Knöpfe und Menü).
    server.ladeAntwort = { status: 500, body: { error: "Serverfehler" } };
    await act(async () => {
      freigeben();
    });
    await screen.findByRole("button", { name: "Neu laden" });
    expect(document.querySelector("[data-karten-recht]")).toHaveAttribute("data-karten-recht", "false/false");
  });

  it("„Abteilungen informieren …“ wechselt in die Checkliste und öffnet dort den Dialog", async () => {
    await seite({ status: "REVIEWED", ...LINK, ...FRAGEBOGEN_AB, ...MODALITAETEN_AB, reviewedAt: "2026-12-05T08:00:00.000Z",
      checklistItems: [{ id: "c1", title: "Konto", category: "IT", orderIndex: 0, isCompleted: false }],
      abteilungen: { zeilen: [], informierbar: 1, gesperrt: null, absage: null } });
    // Ob „Jetzt dran“ oder Menue, entscheidet der Adapter (jede Handlung ein Ort).
    const text = AKTION_TEXT["abteilungen-informieren"];
    await ausloesen(handlungenInJetztDran().includes(text) ? { knopf: text } : { menue: text });
    await waitFor(() => expect(reiterGewaehlt()).toBe("Checkliste"));
    expect(screen.getByText("Dialog Abteilungen offen")).toBeInTheDocument();
  });

  it("Fragebogen-Link kopieren: Zwischenablage und Meldung", async () => {
    const schreiben = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText: schreiben } });
    await seite({ status: "IN_PROGRESS", ...LINK });
    await menueOeffnen();
    await act(async () => {
      fireEvent.click(screen.getByRole("menuitem", { name: AKTION_TEXT["fragebogen-link-kopieren"] }));
    });
    await waitFor(() => expect(schreiben).toHaveBeenCalledWith(`${window.location.origin}/fragebogen/tok-fb`));
    expect(toastOk).toHaveBeenCalledWith("Fragebogen-Link kopiert.");
  });
});

it("axe: keine Verstöße auf der geladenen Seite", async () => {
  const { container } = await seite(BEREIT);
  expect(await axeVerstoesse(container)).toEqual([]);
});
