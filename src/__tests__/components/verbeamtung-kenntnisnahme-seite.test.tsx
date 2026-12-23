/**
 * @jest-environment jsdom
 */

/**
 * Oeffentliche Seite „Kenntnisnahme der Beurteilung" der Verbeamtung
 * (/civil-service-acknowledgement/[token]): Die Lehrkraft sieht ihre
 * eingereichte dienstliche Beurteilung, kann eine Gegenaeusserung abgeben
 * (§ 92 Abs. 1 Satz 6 LBG NRW) und quittiert die Bekanntgabe.
 *
 * Gerendert wird die echte Seite (page.tsx) samt Formular; nur Netz, Router
 * und next/image sind ersetzt. Der Test beschreibt das Verhalten VOR dem
 * Umbau auf die Bausteine (U5d.4) und muss danach unveraendert gelten — er
 * prueft deshalb nur, was Nutzer und Schnittstelle sehen: sichtbare Texte,
 * Namen der Bedienelemente, Adresse, Methode und Body jedes Aufrufs. Werte
 * der Eckdaten findet er ueber ihre Beschriftung (`wertZu`), Noten ueber
 * ihre Stelle im Text der Seite (`zwischen`), Datumsangaben als regulaeren
 * Ausdruck mit und ohne fuehrende Null. Die Uhrzeit des Unterrichtsbesuchs
 * prueft er bewusst nicht: Heute rechnet die Seite in der Zeitzone des
 * Browsers (Jest: UTC), nach dem Umbau in deutscher Zeit.
 *
 *  1. Laden: GET auf die Adresse des Tokens; Ladezustand; Zustaende aus
 *     `LINK_TEXTE` je Statuscode (auch ohne JSON-Koerper, 200 mit
 *     unlesbarem Koerper = Netz); „Erneut versuchen" laedt neu; eine schon
 *     quittierte Beurteilung zeigt gleich die Fertig-Ansicht.
 *  2. Ansicht: Kopf, Eckdaten, Bewertungen (sortiert, Skala samt Vorrang
 *     und Vorgabe, nur mit Kategorien), Gesamturteil, Beurteilungsgespraech;
 *     Referenz statt Beurteilung; Verifikations-Code.
 *  3. Rechtstexte: Rechtsgrundlage (§ 92 LBG NRW), Gegenaeusserungsrecht,
 *     Quittierung, Datenschutzsatz — Wort fuer Wort.
 *  4. Quittieren: Sperre ohne Haken, Name des Knopfs je Gegenaeusserung,
 *     POST mit `acknowledged` und getrimmter Gegenaeusserung, Fertig-Ansicht
 *     ohne Formular und Hochrollen, Doppelklick-Sperre; die Antwort des
 *     Erfolgs liest die Seite nicht.
 *  5. Fehler beim Quittieren: Text des Servers bzw. feste Saetze, die Seite
 *     bleibt im Formular; der Fehler bleibt bis zum naechsten Absenden.
 *  6. Struktur (darf beim Umbau nachziehen): Workflow-Status als Liste —
 *     seit U5d.4 der Stand in Worten (F12, `beurteilungStandText`).
 *  7. Bausteine und Barrierefreiheit (U5d.4).
 *
 * Fokus: Die Seite setzt heute nirgends den Fokus (weder nach einem Fehler
 * noch nach dem Quittieren) — deshalb prueft der Test keinen.
 */
import "@testing-library/jest-dom";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import CivilServiceAcknowledgementPage, {
  type AcknowledgementData,
  type AckTemplateSnapshot,
} from "@/app/civil-service-acknowledgement/[token]/page";
import { LINK_TEXTE, linkGrund, type LinkGrund } from "@/lib/oeffentliche-links";
import { BUTTON_FARBEN } from "@/components/ui/button";
import { axeVerstoesse } from "../hilfen/axe";

// React 19 verlangt diese Marke, bevor act() Zustandsaenderungen einsammeln darf.
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TOKEN = "ack-token-1";
const BASIS = `/api/civil-service-acknowledgement/${TOKEN}`;

jest.mock("next/navigation", () => ({ useParams: () => ({ token: "ack-token-1" }) }));
jest.mock("next/image", () => ({ __esModule: true, default: () => null }));

// jsdom kennt kein scrollTo; nach dem Quittieren rollt die Seite nach oben.
window.scrollTo = jest.fn() as unknown as typeof window.scrollTo;

// =============================================
// Testdaten (fiktiv)
// =============================================

/** Kategorien und Kriterien bewusst NICHT in Anzeigereihenfolge (orderIndex). */
const SNAPSHOT: AckTemplateSnapshot = {
  templateId: "tpl-1",
  name: "BRL NRW (Test)",
  version: 1,
  scaleType: "BRL_1_5",
  categories: [
    {
      id: "kat-2",
      name: "Erziehung und Beratung",
      weight: 1,
      orderIndex: 1,
      legalReference: null,
      criteria: [{ id: "kr-3", name: "Beratung von Eltern", description: null, weight: 1, orderIndex: 0 }],
    },
    {
      id: "kat-1",
      name: "Unterricht oder Ausbildung",
      description: "Beschreibung der Kategorie, die die Seite nicht zeigt.",
      weight: 1,
      orderIndex: 0,
      legalReference: "BRL Nr. 6.1 Merkmal 1",
      criteria: [
        { id: "kr-2", name: "Sicherung der Lernergebnisse", description: "Ergebnisse festhalten", weight: 1, orderIndex: 1 },
        { id: "kr-1", name: "Unterrichtsplanung", description: "Ziele und Aufbau der Stunde", weight: 1, orderIndex: 0 },
      ],
    },
  ],
};

const BEGRUENDUNG = "Die Lehrkraft plant ihren Unterricht sorgfältig.\nSie fördert die Lernenden gezielt.";

function daten(teil: Partial<AcknowledgementData> = {}): AcknowledgementData {
  return {
    id: "ass-1",
    assessmentNumber: 2,
    assessmentType: "BEURTEILUNG",
    recipientName: "Dr. Klara Muster",
    recipientEmail: "schulleitung@beispiel.invalid",
    templateSnapshot: SNAPSHOT,
    scaleType: "BRL_1_5",
    ratingsData: { "kr-1": 4, "kr-2": 3 },
    referenceData: null,
    gemeindeReferenz: null,
    overallGrade: 3.5,
    meetsRequirementsManual: true,
    overallReasoning: BEGRUENDUNG,
    scheduledDate: "2026-11-03T10:30:00.000Z",
    announcedAt: "2026-10-20T08:00:00.000Z",
    fach: "Mathematik",
    klasse: "8b",
    vertrauenslehrkraft: "Otto Beispielmann",
    unbiasedConfirmed: true,
    unbiasedConfirmedAt: "2026-10-21T08:00:00.000Z",
    postReviewAt: null,
    postReviewNotes: null,
    beurteilungsgespraechAt: "2026-11-10T13:00:00.000Z",
    beurteilungsgespraechNotes: "Gespräch in ruhiger Atmosphäre geführt.",
    submittedAt: "2026-11-20T12:00:00.000Z",
    releasedToEmployeeAt: "2026-11-25T09:00:00.000Z",
    acknowledgedByEmployeeAt: null,
    rebuttalText: null,
    rebuttalAt: null,
    archivedAt: null,
    verifyToken: "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
    employee: { name: "Lena Beispiel", organizationName: "Gesamtschule Testhausen" },
    ...teil,
  };
}

// =============================================
// Netz
// =============================================

interface Anfrage {
  url: string;
  method: string;
  json: unknown;
}

interface Antwort {
  status: number;
  body: unknown;
}

/** Koerper, dessen `json()` scheitert (kein JSON). */
const KEIN_JSON = Symbol("kein JSON");

/** Wirft etwas, das kein `Error` ist. */
class Wurf {
  constructor(public wert: unknown) {}
}

type Ergebnis = Antwort | Error | Wurf | undefined;

let anfragen: Anfrage[];
let geladen: AcknowledgementData;
let sonderfall: ((a: Anfrage) => Ergebnis | Promise<Ergebnis>) | null;

function standardAntwort(a: Anfrage): Antwort {
  if (a.url !== BASIS) return { status: 500, body: { error: "unerwartet" } };
  if (a.method === "GET") return { status: 200, body: { data: geladen } };
  if (a.method === "POST") {
    return {
      status: 200,
      body: { data: { success: true, acknowledgedAt: "2026-12-01T09:00:00.000Z", hasRebuttal: false } },
    };
  }
  return { status: 500, body: { error: "unerwartet" } };
}

beforeEach(() => {
  anfragen = [];
  geladen = daten();
  sonderfall = null;
  (window.scrollTo as jest.Mock).mockClear();
  global.fetch = jest.fn(async (url: string, init?: RequestInit) => {
    const a: Anfrage = {
      url: String(url),
      method: init?.method ?? "GET",
      json: typeof init?.body === "string" ? JSON.parse(init.body) : null,
    };
    anfragen.push(a);
    const antwort = (await sonderfall?.(a)) ?? standardAntwort(a);
    if (antwort instanceof Error) throw antwort;
    if (antwort instanceof Wurf) throw antwort.wert;
    return {
      ok: antwort.status >= 200 && antwort.status < 300,
      status: antwort.status,
      json: async () => {
        if (antwort.body === KEIN_JSON) throw new SyntaxError("Unexpected token < in JSON");
        return antwort.body;
      },
    } as unknown as Response;
  }) as unknown as typeof fetch;
});

afterEach(() => {
  cleanup();
  jest.useRealTimers();
});

// =============================================
// Hilfen
// =============================================

async function ruhe() {
  await act(async () => {
    for (let i = 0; i < 50; i++) await Promise.resolve();
  });
}

async function zeigeSeite() {
  await act(async () => {
    render(<CivilServiceAcknowledgementPage />);
  });
  await ruhe();
}

async function klick(el: Element) {
  await act(async () => {
    fireEvent.click(el);
  });
  await ruhe();
}

async function tippe(el: Element, wert: string) {
  await act(async () => {
    fireEvent.change(el, { target: { value: wert } });
  });
}

/** Sichtbarer Text der ganzen Seite, Leerraum zusammengefasst. */
const seitenText = () => (document.body.textContent ?? "").replace(/\s+/g, " ").trim();

/**
 * Wert zu einer Beschriftung: der Text der Zeile ohne die Beschriftung — ob
 * Beschriftung und Wert als dt/dd (heute) oder als zwei Spannen einer Zeile
 * (Baustein `Zeile`) nebeneinanderstehen.
 */
function wertZu(beschriftung: string): string {
  const label = screen.getByText(beschriftung);
  const zeile = label.parentElement;
  if (!zeile) throw new Error(`Keine Zeile zu „${beschriftung}“`);
  return (zeile.textContent ?? "").replace(beschriftung, "").replace(/\s+/g, " ").trim();
}

/** Text der Seite zwischen zwei Stellen (ohne die Stellen selbst). */
function zwischen(von: string, bis: string): string {
  const text = seitenText();
  const anfang = text.indexOf(von);
  if (anfang < 0) throw new Error(`„${von}“ fehlt`);
  const start = anfang + von.length;
  const ende = text.indexOf(bis, start);
  if (ende < 0) throw new Error(`„${bis}“ fehlt nach „${von}“`);
  return text.slice(start, ende);
}

/** Erste Ziffer einer Note (1–6) in einem Textstueck. */
const ersteNote = (text: string) => text.match(/[1-6]/)?.[0] ?? null;

/** Das Wort zu einer Note: heute nur als Tooltip (`title`), nach dem Umbau sichtbar — beides zaehlt. */
const notenWortDa = (wort: string) =>
  seitenText().includes(wort) || document.querySelector(`[title="${wort}"]`) !== null;

/** Grund des Ganzseiten-Zustands (`data-link-zustand` aus `LinkZustand`). */
const zustand = () => document.querySelector("[data-link-zustand]")?.getAttribute("data-link-zustand") ?? null;

const h1 = () => screen.getByRole("heading", { level: 1 }).textContent;

const QUITTUNG =
  "Ich habe die Beurteilung gelesen und nehme sie hiermit zur Kenntnis. Mir ist bewusst, dass ich diese Quittierung nicht zurückziehen kann.";
const kreuz = () => screen.getByRole("checkbox", { name: QUITTUNG }) as HTMLInputElement;
const gegenaeusserung = () => screen.getByRole("textbox") as HTMLTextAreaElement;

const QUITTIEREN = /^Quittieren (ohne|mit) Gegen(ä|ae)u(ß|ss)erung$/;
const OHNE = /^Quittieren ohne Gegen(ä|ae)u(ß|ss)erung$/;
const MIT = /^Quittieren mit Gegen(ä|ae)u(ß|ss)erung$/;
const quittierenKnopf = () => screen.getByRole("button", { name: QUITTIEREN });

/** Gesperrt heisst heute `disabled`, nach dem Umbau `aria-disabled` — beides zaehlt. */
const gesperrt = (el: HTMLElement) =>
  (el as HTMLButtonElement).disabled || el.getAttribute("aria-disabled") === "true";

const anfragenMit = (method: string) => anfragen.filter((a) => a.method === method);

/** Haken setzen und quittieren. */
async function quittieren() {
  await klick(kreuz());
  await klick(quittierenKnopf());
}

/** Eine Antwort, die erst auf `freigeben()` kommt. */
function haengend(antwort: Antwort): { versprechen: Promise<Antwort>; freigeben: () => Promise<void> } {
  let loesen!: (a: Antwort) => void;
  const versprechen = new Promise<Antwort>((r) => (loesen = r));
  return {
    versprechen,
    freigeben: async () => {
      await act(async () => loesen(antwort));
      await ruhe();
    },
  };
}

const OK_POST: Antwort = {
  status: 200,
  body: { data: { success: true, acknowledgedAt: "2026-12-01T09:00:00.000Z", hasRebuttal: false } },
};

// =============================================
// 1. Laden
// =============================================

describe("Laden", () => {
  it("holt die Beurteilung mit GET über die Adresse des Tokens", async () => {
    await zeigeSeite();
    expect(anfragen).toEqual([{ url: BASIS, method: "GET", json: null }]);
    expect(h1()).toBe("Bekanntgabe Ihrer dienstlichen Beurteilung");
    expect(zustand()).toBeNull();
  });

  it("zeigt den Ladezustand im Rahmen, bis die Antwort da ist", async () => {
    const antwort = haengend({ status: 200, body: { data: geladen } });
    sonderfall = (a) => (a.method === "GET" ? antwort.versprechen : undefined);
    await act(async () => {
      render(<CivilServiceAcknowledgementPage />);
    });
    expect(screen.getByRole("status").textContent).toBe("Seite wird geladen.");
    expect(screen.getByText("Kenntnisnahme der Beurteilung")).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
    await antwort.freigeben();
    expect(h1()).toBe("Bekanntgabe Ihrer dienstlichen Beurteilung");
  });

  it.each<[number, string, LinkGrund, boolean]>([
    [404, "Ungueltiger Link", "UNBEKANNT", true],
    [410, "Link ist abgelaufen", "ABGELAUFEN", false],
    [429, "Zu viele Anfragen. Bitte warten Sie.", "ZU_VIELE", true],
    [500, "Interner Serverfehler", "NETZ", true],
  ])("bei %i „%s“ den Zustand %s aus LINK_TEXTE", async (status, text, grund, rohFehlt) => {
    sonderfall = (a) => (a.method === "GET" ? { status, body: { error: text } } : undefined);
    await zeigeSeite();
    expect(linkGrund(status, text)).toBe(grund);
    expect(zustand()).toBe(grund);
    expect(h1()).toBe(LINK_TEXTE[grund].titel);
    expect(seitenText()).toContain(LINK_TEXTE[grund].satz);
    // Der Titel des Formulars steht im Kopf des Rahmens.
    expect(screen.getByText("Kenntnisnahme der Beurteilung")).toBeTruthy();
    // Der Text der Schnittstelle erscheint nicht.
    if (rohFehlt) expect(seitenText()).not.toContain(text);
    expect(!!screen.queryByRole("button", { name: "Erneut versuchen" })).toBe(LINK_TEXTE[grund].erneut);
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("„noch nicht eingereicht“ (400) heißt „Dieser Link ist nicht gültig“ (Bestand)", async () => {
    sonderfall = (a) =>
      a.method === "GET"
        ? { status: 400, body: { error: "Diese Beurteilung wurde noch nicht von der Schulleitung eingereicht." } }
        : undefined;
    await zeigeSeite();
    expect(zustand()).toBe("UNBEKANNT");
    expect(h1()).toBe(LINK_TEXTE.UNBEKANNT.titel);
    expect(seitenText()).not.toContain("noch nicht von der Schulleitung eingereicht");
  });

  it.each<[number, LinkGrund]>([
    [404, "UNBEKANNT"],
    [502, "NETZ"],
  ])("Fehler %i ohne JSON-Körper (etwa eine Seite des Proxys): nur der Status zählt", async (status, grund) => {
    sonderfall = (a) => (a.method === "GET" ? { status, body: KEIN_JSON } : undefined);
    await zeigeSeite();
    expect(zustand()).toBe(grund);
    expect(h1()).toBe(LINK_TEXTE[grund].titel);
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("200 mit unlesbarem Körper: Zustand NETZ mit „Erneut versuchen“, der neu lädt", async () => {
    let einmal = true;
    sonderfall = (a) => {
      if (a.method === "GET" && einmal) {
        einmal = false;
        return { status: 200, body: KEIN_JSON };
      }
      return undefined;
    };
    await zeigeSeite();
    expect(zustand()).toBe("NETZ");
    expect(screen.queryByRole("checkbox")).toBeNull();
    await klick(screen.getByRole("button", { name: "Erneut versuchen" }));
    expect(anfragenMit("GET")).toHaveLength(2);
    expect(h1()).toBe("Bekanntgabe Ihrer dienstlichen Beurteilung");
  });

  it("Netzfehler: Zustand mit „Erneut versuchen“, der neu lädt", async () => {
    let einmal = true;
    sonderfall = (a) => {
      if (a.method === "GET" && einmal) {
        einmal = false;
        return new TypeError("Failed to fetch");
      }
      return undefined;
    };
    await zeigeSeite();
    expect(zustand()).toBe("NETZ");
    expect(h1()).toBe(LINK_TEXTE.NETZ.titel);
    await klick(screen.getByRole("button", { name: "Erneut versuchen" }));
    expect(anfragen).toEqual([
      { url: BASIS, method: "GET", json: null },
      { url: BASIS, method: "GET", json: null },
    ]);
    expect(h1()).toBe("Bekanntgabe Ihrer dienstlichen Beurteilung");
  });

  it("zu viele Anfragen: „Erneut versuchen“ zeigt bis zur Antwort den Ladezustand", async () => {
    let einmal = true;
    const antwort = haengend({ status: 200, body: { data: geladen } });
    sonderfall = (a) => {
      if (a.method !== "GET") return undefined;
      if (einmal) {
        einmal = false;
        return { status: 429, body: { error: "Zu viele Anfragen. Bitte warten Sie." } };
      }
      return antwort.versprechen;
    };
    await zeigeSeite();
    expect(zustand()).toBe("ZU_VIELE");
    await klick(screen.getByRole("button", { name: "Erneut versuchen" }));
    expect(screen.getByRole("status").textContent).toBe("Seite wird geladen.");
    await antwort.freigeben();
    expect(anfragenMit("GET")).toHaveLength(2);
    expect(h1()).toBe("Bekanntgabe Ihrer dienstlichen Beurteilung");
  });

  it("schon quittiert: gleich die Fertig-Ansicht, ohne Formular und ohne Aufruf", async () => {
    geladen = daten({ acknowledgedByEmployeeAt: "2026-11-28T10:00:00.000Z" });
    await zeigeSeite();
    expect(zustand()).toBe("FERTIG");
    expect(h1()).toBe("Bekanntgabe quittiert");
    expect(seitenText()).toContain("Vielen Dank, Lena Beispiel. Ihre Quittierung wurde gespeichert.");
    expect(seitenText()).toContain(
      "Die Beurteilung wird nun zu Ihrer Personalakte genommen. Sie können dieses Fenster schließen.",
    );
    // Kopf des Rahmens: Titel und Einrichtung.
    expect(screen.getByText("Kenntnisnahme der Beurteilung")).toBeTruthy();
    expect(screen.getByText("Gesamtschule Testhausen")).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: QUITTIEREN })).toBeNull();
    expect(anfragen).toEqual([{ url: BASIS, method: "GET", json: null }]);
    // Rollen nach oben nur nach dem eigenen Quittieren.
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("schon quittiert mit Gegenäußerung: der Dank erwähnt sie nicht (Bestand)", async () => {
    geladen = daten({
      acknowledgedByEmployeeAt: "2026-11-28T10:00:00.000Z",
      rebuttalText: "Ich widerspreche Punkt 2.",
      rebuttalAt: "2026-11-28T10:00:00.000Z",
    });
    await zeigeSeite();
    expect(seitenText()).toContain("Ihre Quittierung wurde gespeichert.");
    expect(seitenText()).not.toMatch(/Gegen(ä|ae)u(ß|ss)erung ist Teil der Personalakte/);
    expect(seitenText()).not.toContain("Ich widerspreche Punkt 2.");
  });
});

// =============================================
// 2. Ansicht
// =============================================

describe("Ansicht", () => {
  it("nennt Person, Einrichtung und den wievielten Unterrichtsbesuch", async () => {
    await zeigeSeite();
    const text = seitenText();
    expect(text).toContain("Lena Beispiel");
    expect(text).toContain("Gesamtschule Testhausen");
    expect(text).toMatch(/2\.\s*Unterrichtsbesuch/);
    expect(text).toContain(
      "Sehr geehrte/r Lena Beispiel, im Folgenden sehen Sie Ihre dienstliche Beurteilung Nr. 2. Bitte prüfen Sie die Inhalte sorgfältig. Sie können eine schriftliche Gegenäußerung abgeben, bevor Sie die Bekanntgabe quittieren.",
    );
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("Eckdaten: Schulleitung, Termin, Fach, Klasse, Vertrauenslehrkraft, Eingang", async () => {
    await zeigeSeite();
    expect(screen.getByRole("heading", { name: "Eckdaten" })).toBeTruthy();
    expect(wertZu("Beurteilende Schulleitung")).toBe("Dr. Klara Muster");
    expect(wertZu("Termin Unterrichtsbesuch")).toMatch(/\b0?3\.11\.2026\b/);
    expect(wertZu("Fach")).toBe("Mathematik");
    expect(wertZu("Klasse / Lerngruppe")).toBe("8b");
    expect(wertZu("Vertrauenslehrkraft")).toBe("Otto Beispielmann");
    expect(wertZu("Eingereicht am")).toMatch(/\b20\.11\.2026\b/);
  });

  it("Eckdaten ohne Werte: Strich; ohne Namen der Schulleitung ihre Adresse", async () => {
    geladen = daten({ recipientName: null, scheduledDate: null, fach: null, klasse: null, vertrauenslehrkraft: null });
    await zeigeSeite();
    expect(wertZu("Beurteilende Schulleitung")).toBe("schulleitung@beispiel.invalid");
    expect(wertZu("Termin Unterrichtsbesuch")).toBe("—");
    expect(wertZu("Fach")).toBe("—");
    expect(wertZu("Klasse / Lerngruppe")).toBe("—");
    expect(wertZu("Vertrauenslehrkraft")).toBe("—");
  });

  it("Bewertungen: Kategorien und Kriterien nach Reihenfolge, Note je Kriterium, ohne Note ein Strich", async () => {
    await zeigeSeite();
    expect(screen.getByRole("heading", { name: "Bewertungen" })).toBeTruthy();
    const text = seitenText();
    expect(text).toContain("BRL 1–5");
    const reihenfolge = [
      "Unterricht oder Ausbildung",
      "Unterrichtsplanung",
      "Sicherung der Lernergebnisse",
      "Erziehung und Beratung",
      "Beratung von Eltern",
    ].map((name) => text.indexOf(name));
    expect(reihenfolge.every((stelle) => stelle >= 0)).toBe(true);
    expect([...reihenfolge].sort((a, b) => a - b)).toEqual(reihenfolge);
    // Rechtsbezug der Kategorie und Beschreibung je Kriterium; die Beschreibung der Kategorie nicht.
    expect(text).toContain("BRL Nr. 6.1 Merkmal 1");
    expect(text).toContain("Ziele und Aufbau der Stunde");
    expect(text).toContain("Ergebnisse festhalten");
    expect(text).not.toContain("Beschreibung der Kategorie, die die Seite nicht zeigt.");
    // Noten an ihrem Kriterium.
    expect(ersteNote(zwischen("Unterrichtsplanung", "Sicherung der Lernergebnisse"))).toBe("4");
    expect(ersteNote(zwischen("Sicherung der Lernergebnisse", "Erziehung und Beratung"))).toBe("3");
    const ohneNote = zwischen("Beratung von Eltern", "Gesamturteil");
    expect(ersteNote(ohneNote)).toBeNull();
    expect(ohneNote).toContain("—");
    // Das Wort zur Note (Skala BRL).
    expect(notenWortDa("Übertrifft die Anforderungen")).toBe(true);
    expect(notenWortDa("Entspricht den Anforderungen")).toBe(true);
  });

  it("Skala aus dem Vorgang, wenn der Schnappschuss keine nennt: Schulnoten 1–6", async () => {
    geladen = daten({
      scaleType: "SCHULNOTEN_1_6",
      templateSnapshot: { ...SNAPSHOT, scaleType: undefined },
      ratingsData: { "kr-1": 2 },
    });
    await zeigeSeite();
    expect(seitenText()).toContain("Schulnoten 1–6");
    expect(seitenText()).not.toContain("BRL 1–5");
    expect(ersteNote(zwischen("Unterrichtsplanung", "Sicherung der Lernergebnisse"))).toBe("2");
    expect(notenWortDa("Gut")).toBe(true);
    // Nicht das Wort der Stufe 2 der BRL-Skala.
    expect(notenWortDa("Entspricht im Allgemeinen noch den Anforderungen")).toBe(false);
  });

  it("die Skala des Schnappschusses geht der des Vorgangs vor; ohne beide gilt BRL 1–5", async () => {
    geladen = daten({ scaleType: "SCHULNOTEN_1_6" });
    await zeigeSeite();
    expect(seitenText()).toContain("BRL 1–5");
    expect(seitenText()).not.toContain("Schulnoten 1–6");
    expect(notenWortDa("Übertrifft die Anforderungen")).toBe(true);
    cleanup();
    geladen = daten({ scaleType: null, templateSnapshot: { ...SNAPSHOT, scaleType: undefined } });
    await zeigeSeite();
    expect(seitenText()).toContain("BRL 1–5");
    expect(notenWortDa("Übertrifft die Anforderungen")).toBe(true);
  });

  it("eigene Stufenbezeichnungen des Schnappschusses gehen vor", async () => {
    geladen = daten({ templateSnapshot: { ...SNAPSHOT, scaleLabels: { "4": "Eigene Stufe vier", "3": "Eigene Stufe drei" } } });
    await zeigeSeite();
    expect(notenWortDa("Eigene Stufe vier")).toBe(true);
    expect(notenWortDa("Übertrifft die Anforderungen")).toBe(false);
  });

  it("ohne Schnappschuss keine Bewertungen", async () => {
    geladen = daten({ templateSnapshot: null, ratingsData: null });
    await zeigeSeite();
    expect(screen.queryByRole("heading", { name: "Bewertungen" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Gesamturteil" })).toBeTruthy();
  });

  it("Schnappschuss ohne Kategorien: keine Bewertungen", async () => {
    geladen = daten({ templateSnapshot: { ...SNAPSHOT, categories: [] } });
    await zeigeSeite();
    expect(screen.queryByRole("heading", { name: "Bewertungen" })).toBeNull();
    expect(seitenText()).not.toContain("BRL 1–5");
    expect(screen.getByRole("heading", { name: "Eckdaten" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Gesamturteil" })).toBeTruthy();
  });

  it("Gesamturteil: erfüllt, mit Begründung", async () => {
    await zeigeSeite();
    expect(screen.getByRole("heading", { name: "Gesamturteil" })).toBeTruthy();
    const urteil = wertZu("Erfüllt die Anforderungen?");
    expect(urteil).toMatch(/Ja, erfüllt/);
    expect(urteil).not.toMatch(/Nein/);
    expect(wertZu("Begründung")).toBe(
      "Die Lehrkraft plant ihren Unterricht sorgfältig. Sie fördert die Lernenden gezielt.",
    );
  });

  it("Gesamturteil: nicht erfüllt bzw. offen; ohne Begründung keine Zeile", async () => {
    geladen = daten({ meetsRequirementsManual: false, overallReasoning: null });
    await zeigeSeite();
    expect(wertZu("Erfüllt die Anforderungen?")).toMatch(/Nein, erfüllt nicht/);
    expect(screen.queryByText("Begründung")).toBeNull();
    cleanup();
    geladen = daten({ meetsRequirementsManual: null });
    await zeigeSeite();
    expect(wertZu("Erfüllt die Anforderungen?")).toBe("—");
  });

  it("Beurteilungsgespräch: Datum und Notizen", async () => {
    await zeigeSeite();
    expect(screen.getByRole("heading", { name: "Beurteilungsgespräch" })).toBeTruthy();
    expect(wertZu("Datum")).toMatch(/\b10\.11\.2026\b/);
    expect(seitenText()).toContain("Gespräch in ruhiger Atmosphäre geführt.");
    cleanup();
    geladen = daten({ beurteilungsgespraechAt: null, beurteilungsgespraechNotes: null });
    await zeigeSeite();
    expect(wertZu("Datum")).toBe("—");
  });

  it("Verifikations-Code aus dem Prüf-Token; ohne Token keiner", async () => {
    await zeigeSeite();
    expect(seitenText()).toContain("Verifikations-Code dieser Beurteilung: CRD-1A2B-3C4D");
    cleanup();
    geladen = daten({ verifyToken: null });
    await zeigeSeite();
    expect(seitenText()).not.toContain("Verifikations-Code");
  });

  it("Referenz: nur die Gemeinde-Referenz, keine Eckdaten und Bewertungen", async () => {
    geladen = daten({
      assessmentType: "REFERENZ",
      templateSnapshot: null,
      scaleType: null,
      ratingsData: null,
      meetsRequirementsManual: null,
      overallReasoning: null,
      scheduledDate: null,
      fach: null,
      klasse: null,
      vertrauenslehrkraft: null,
      beurteilungsgespraechAt: null,
      beurteilungsgespraechNotes: null,
      gemeindeReferenz: "Frau Beispiel arbeitet im Kindergottesdienst mit.",
      referenceData: { andachtsbesuch: "JA", "mitarbeit-gemeinde": "Kindergottesdienst" },
    });
    await zeigeSeite();
    expect(seitenText()).toMatch(/2\.\s*Referenz/);
    expect(screen.getByRole("heading", { name: "Eingereichte Referenz" })).toBeTruthy();
    expect(wertZu("Gemeinde-Referenz")).toBe("Frau Beispiel arbeitet im Kindergottesdienst mit.");
    for (const titel of ["Eckdaten", "Bewertungen", "Gesamturteil", "Beurteilungsgespräch"]) {
      expect(screen.queryByRole("heading", { name: titel })).toBeNull();
    }
    // Gegenaeusserung und Quittierung gibt es auch hier.
    expect(gegenaeusserung()).toBeTruthy();
    expect(kreuz()).toBeTruthy();
  });

  it("Referenz: die Antworten der Prüfpunkte (referenceData) zeigt die Seite nicht (Bestand)", async () => {
    geladen = daten({
      assessmentType: "REFERENZ",
      templateSnapshot: null,
      gemeindeReferenz: null,
      referenceData: { andachtsbesuch: "JA", "mitarbeit-gemeinde": "Kindergottesdienst" },
    });
    await zeigeSeite();
    expect(screen.getByRole("heading", { name: "Eingereichte Referenz" })).toBeTruthy();
    expect(seitenText()).not.toContain("Regelmäßiger Andachtsbesuch");
    expect(seitenText()).not.toContain("Kindergottesdienst");
    expect(screen.queryByText("Gemeinde-Referenz")).toBeNull();
  });
});

// =============================================
// 3. Rechtstexte (Wort fuer Wort)
// =============================================

describe("Rechtstexte", () => {
  it("Rechtsgrundlage: Einleitung und § 92 Abs. 1 LBG NRW samt Satz 6", async () => {
    await zeigeSeite();
    const text = seitenText();
    expect(text).toContain("Rechtsgrundlage");
    expect(text).toContain(
      "Vor Aufnahme in die Personalakte hat die beurteilte Person das Recht auf eine schriftliche Gegenäußerung. Diese wird der Beurteilung dauerhaft beigefügt.",
    );
    expect(text).toContain("§ 92 Abs. 1 LBG NRW");
    expect(text).toContain("§ 92 Abs. 1 Landesbeamtengesetz NRW — Pflicht zur Beurteilung");
    expect(text).toContain(
      "Eignung, Befähigung und fachliche Leistung der Beamtinnen und Beamten sind regelmäßig sowie aus besonderem Anlass dienstlich zu beurteilen. Die Beurteilung wird der beurteilten Person bekanntgegeben.",
    );
    expect(text).toContain("§ 92 Abs. 1 S. 6 LBG NRW");
    expect(text).toContain("§ 92 Abs. 1 Satz 6 LBG NRW — Gegenäußerungsrecht");
    expect(text).toContain(
      "Vor Aufnahme der Beurteilung in die Personalakte hat die beurteilte Person das Recht, eine Gegenäußerung zur dienstlichen Beurteilung abzugeben. Diese wird der Beurteilung beigefügt.",
    );
  });

  it("Gegenäußerung: Überschrift, Belehrung, Platzhalter und Zähler", async () => {
    await zeigeSeite();
    expect(screen.getAllByText("Ihre Gegenäußerung (optional)").length).toBeGreaterThan(0);
    expect(seitenText()).toContain(
      "Sie können hier eine schriftliche Stellungnahme zur Beurteilung abgeben. Diese wird der Beurteilung dauerhaft als Gegenäußerung beigefügt (§ 92 Abs. 1 Satz 6 LBG NRW).",
    );
    expect(gegenaeusserung().tagName).toBe("TEXTAREA");
    expect(gegenaeusserung().value).toBe("");
    // Heute Platzhalter; steht der Satz nach dem Umbau als Hilfe am Feld, zaehlt das auch.
    const anleitung =
      "Optional: Ihre Gegenäußerung — Punkte, denen Sie widersprechen, weitere Sachverhalte, eigene Einschätzung.";
    expect(
      gegenaeusserung().getAttribute("placeholder") === anleitung || seitenText().includes(anleitung),
    ).toBe(true);
    expect(seitenText()).toContain("0 / 10.000 Zeichen");
  });

  it("Quittierung: Überschrift mit Pflichtstern, Belehrung und Erklärung am Ankreuzfeld", async () => {
    await zeigeSeite();
    expect(screen.getByRole("heading", { name: /^Bekanntgabe quittieren/ })).toBeTruthy();
    expect(seitenText()).toContain(
      "Mit der Quittierung bestätigen Sie, dass Sie die Beurteilung gelesen und zur Kenntnis genommen haben. Erst nach Ihrer Quittierung wird die Beurteilung in Ihre Personalakte aufgenommen.",
    );
    expect(kreuz().checked).toBe(false);
  });

  it("Datenschutzsatz und Träger unter dem Formular", async () => {
    await zeigeSeite();
    expect(seitenText()).toContain("Ihre Eingaben werden verschlüsselt übertragen und gemäß DSGVO verarbeitet.");
    expect(seitenText()).toMatch(/© \d{4} Christlicher Schulverein Minden e\.V\./);
  });
});

// =============================================
// 4. Quittieren
// =============================================

describe("Quittieren", () => {
  it("ohne Haken gesperrt; ein Klick schickt nichts", async () => {
    await zeigeSeite();
    const knopf = quittierenKnopf();
    expect(knopf.textContent).toMatch(OHNE);
    expect(gesperrt(knopf)).toBe(true);
    await klick(knopf);
    expect(anfragenMit("POST")).toHaveLength(0);
    await klick(kreuz());
    expect(kreuz().checked).toBe(true);
    expect(gesperrt(quittierenKnopf())).toBe(false);
    // Haken wieder weg: wieder gesperrt.
    await klick(kreuz());
    expect(gesperrt(quittierenKnopf())).toBe(true);
  });

  it("der Knopf nennt die Gegenäußerung, sobald sie mehr als Leerraum enthält; der Zähler zählt alles", async () => {
    await zeigeSeite();
    await tippe(gegenaeusserung(), "   ");
    expect(screen.getByRole("button", { name: OHNE })).toBeTruthy();
    expect(seitenText()).toContain("3 / 10.000 Zeichen");
    await tippe(gegenaeusserung(), " Punkt 2 ");
    expect(screen.getByRole("button", { name: MIT })).toBeTruthy();
    expect(seitenText()).toContain("9 / 10.000 Zeichen");
  });

  it("ohne Gegenäußerung: POST mit `rebuttalText: null`, Dank, Seite rollt nach oben", async () => {
    await zeigeSeite();
    await quittieren();
    expect(anfragen).toEqual([
      { url: BASIS, method: "GET", json: null },
      { url: BASIS, method: "POST", json: { acknowledged: true, rebuttalText: null } },
    ]);
    const post = (global.fetch as jest.Mock).mock.calls[1][1] as RequestInit;
    expect(post.headers).toEqual({ "Content-Type": "application/json" });
    expect(zustand()).toBe("FERTIG");
    expect(h1()).toBe("Bekanntgabe quittiert");
    expect(seitenText()).toContain("Vielen Dank, Lena Beispiel. Ihre Quittierung wurde gespeichert.");
    expect(seitenText()).not.toMatch(/Teil der Personalakte/);
    expect(seitenText()).toContain(
      "Die Beurteilung wird nun zu Ihrer Personalakte genommen. Sie können dieses Fenster schließen.",
    );
    expect(screen.getByText("Gesamtschule Testhausen")).toBeTruthy();
    expect((window.scrollTo as jest.Mock).mock.calls).toEqual([[{ top: 0, behavior: "smooth" }]]);
    // Das Formular ist weg: kein Feld, kein Haken, kein Knopf, keine Beurteilung mehr.
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: QUITTIEREN })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Eckdaten" })).toBeNull();
  });

  it("die Antwort auf das Quittieren liest die Seite nicht: 200 ohne JSON-Körper reicht", async () => {
    sonderfall = (a) => (a.method === "POST" ? { status: 200, body: KEIN_JSON } : undefined);
    await zeigeSeite();
    await quittieren();
    expect(zustand()).toBe("FERTIG");
    expect(h1()).toBe("Bekanntgabe quittiert");
  });

  it("der Dank folgt dem Feld zur Zeit der Antwort, nicht dem gesendeten Text (Bestand)", async () => {
    const antwort = haengend(OK_POST);
    sonderfall = (a) => (a.method === "POST" ? antwort.versprechen : undefined);
    await zeigeSeite();
    await quittieren();
    // Waehrend des Speicherns bleibt das Feld beschreibbar; der Text geht nicht mehr mit.
    await tippe(gegenaeusserung(), "Nachgetragen während des Speicherns");
    await antwort.freigeben();
    expect(anfragenMit("POST")).toEqual([
      { url: BASIS, method: "POST", json: { acknowledged: true, rebuttalText: null } },
    ]);
    expect(seitenText()).toContain(
      "Ihre Quittierung wurde gespeichert — Ihre Gegenäußerung ist Teil der Personalakte.",
    );
  });

  it("nur Leerraum zählt als keine Gegenäußerung", async () => {
    await zeigeSeite();
    await tippe(gegenaeusserung(), "  \n  ");
    await quittieren();
    expect(anfragenMit("POST")[0].json).toEqual({ acknowledged: true, rebuttalText: null });
    expect(seitenText()).toContain("Ihre Quittierung wurde gespeichert.");
  });

  it("mit Gegenäußerung: POST mit dem getrimmten Text, Dank nennt die Gegenäußerung", async () => {
    const roh = "  Ich widerspreche der Bewertung im Merkmal Unterricht.\nDie Stunde war geplant.  ";
    await zeigeSeite();
    await tippe(gegenaeusserung(), roh);
    expect(seitenText()).toContain(`${roh.length} / 10.000 Zeichen`);
    await klick(kreuz());
    expect(quittierenKnopf().textContent).toMatch(MIT);
    await klick(quittierenKnopf());
    expect(anfragenMit("POST")).toEqual([
      {
        url: BASIS,
        method: "POST",
        json: {
          acknowledged: true,
          rebuttalText: "Ich widerspreche der Bewertung im Merkmal Unterricht.\nDie Stunde war geplant.",
        },
      },
    ]);
    expect(h1()).toBe("Bekanntgabe quittiert");
    expect(seitenText()).toContain(
      "Vielen Dank, Lena Beispiel. Ihre Quittierung wurde gespeichert — Ihre Gegenäußerung ist Teil der Personalakte.",
    );
  });

  it("während des Speicherns: Knopf „Wird gespeichert…“ gesperrt, ein zweiter Klick schickt nichts", async () => {
    const antwort = haengend(OK_POST);
    sonderfall = (a) => (a.method === "POST" ? antwort.versprechen : undefined);
    await zeigeSeite();
    await quittieren();
    const knopf = screen.getByRole("button", { name: /^Wird gespeichert/ });
    expect(gesperrt(knopf)).toBe(true);
    await klick(knopf);
    expect(anfragenMit("POST")).toHaveLength(1);
    await antwort.freigeben();
    expect(h1()).toBe("Bekanntgabe quittiert");
    expect(anfragenMit("POST")).toHaveLength(1);
  });

  it("über 10.000 Zeichen: keine Grenze im Browser, der Server lehnt ab (Bestand)", async () => {
    const lang = "x".repeat(10_001);
    sonderfall = (a) =>
      a.method === "POST"
        ? { status: 400, body: { error: "Gegenaeusserung darf maximal 10000 Zeichen lang sein." } }
        : undefined;
    await zeigeSeite();
    await tippe(gegenaeusserung(), lang);
    expect(seitenText()).toMatch(/10\.?001 \/ 10\.000 Zeichen/);
    await klick(kreuz());
    expect(gesperrt(quittierenKnopf())).toBe(false);
    await klick(quittierenKnopf());
    expect((anfragenMit("POST")[0].json as { rebuttalText: string }).rebuttalText).toHaveLength(10_001);
    expect(screen.getByText("Gegenaeusserung darf maximal 10000 Zeichen lang sein.")).toBeTruthy();
    expect(h1()).toBe("Bekanntgabe Ihrer dienstlichen Beurteilung");
  });
});

// =============================================
// 5. Fehler beim Quittieren
// =============================================

describe("Fehler beim Quittieren", () => {
  it("Text des Servers; die Seite bleibt im Formular, Eingaben bleiben, ein zweiter Versuch geht", async () => {
    let einmal = true;
    sonderfall = (a) => {
      if (a.method === "POST" && einmal) {
        einmal = false;
        return { status: 400, body: { error: "Bitte bestaetigen Sie die Kenntnisnahme explizit." } };
      }
      return undefined;
    };
    await zeigeSeite();
    await tippe(gegenaeusserung(), "Punkt 2");
    await quittieren();
    expect(screen.getByText("Bitte bestaetigen Sie die Kenntnisnahme explizit.")).toBeTruthy();
    expect(h1()).toBe("Bekanntgabe Ihrer dienstlichen Beurteilung");
    expect(gegenaeusserung().value).toBe("Punkt 2");
    expect(kreuz().checked).toBe(true);
    expect(gesperrt(quittierenKnopf())).toBe(false);
    expect(window.scrollTo).not.toHaveBeenCalled();
    await klick(quittierenKnopf());
    expect(anfragenMit("POST")).toHaveLength(2);
    expect(anfragenMit("POST")[1].json).toEqual({ acknowledged: true, rebuttalText: "Punkt 2" });
    expect(h1()).toBe("Bekanntgabe quittiert");
  });

  it("ohne Text des Servers bzw. ohne JSON: „Fehler beim Bestätigen“", async () => {
    sonderfall = (a) => (a.method === "POST" ? { status: 500, body: {} } : undefined);
    await zeigeSeite();
    await quittieren();
    expect(screen.getByText("Fehler beim Bestätigen")).toBeTruthy();
    cleanup();
    sonderfall = (a) => (a.method === "POST" ? { status: 502, body: KEIN_JSON } : undefined);
    await zeigeSeite();
    await quittieren();
    expect(screen.getByText("Fehler beim Bestätigen")).toBeTruthy();
  });

  it("schon quittiert (410): roher Text des Servers, die Seite bleibt im Formular (Bestand)", async () => {
    sonderfall = (a) =>
      a.method === "POST"
        ? {
            status: 410,
            body: { error: "Diese Beurteilung wurde bereits quittiert und kann nicht erneut bestaetigt werden." },
          }
        : undefined;
    await zeigeSeite();
    await quittieren();
    expect(
      screen.getByText("Diese Beurteilung wurde bereits quittiert und kann nicht erneut bestaetigt werden."),
    ).toBeTruthy();
    expect(zustand()).toBeNull();
    expect(h1()).toBe("Bekanntgabe Ihrer dienstlichen Beurteilung");
  });

  it("Netzfehler: der Text des Browsers erscheint roh (Bestand)", async () => {
    sonderfall = (a) => (a.method === "POST" ? new TypeError("Failed to fetch") : undefined);
    await zeigeSeite();
    await quittieren();
    expect(screen.getByText("Failed to fetch")).toBeTruthy();
    expect(h1()).toBe("Bekanntgabe Ihrer dienstlichen Beurteilung");
  });

  it("etwas anderes als ein Error: „Verbindungsfehler.“", async () => {
    sonderfall = (a) => (a.method === "POST" ? new Wurf("abgebrochen") : undefined);
    await zeigeSeite();
    await quittieren();
    expect(screen.getByText("Verbindungsfehler.")).toBeTruthy();
  });

  it("ein Fehler bleibt stehen, auch nach Minuten und beim Tippen, und geht erst mit dem nächsten Absenden", async () => {
    // Die falsche Uhr VOR dem Zeichnen — ein Zeitgeber der Seite liefe sonst auf der echten.
    jest.useFakeTimers();
    let einmal = true;
    const antwort = haengend(OK_POST);
    sonderfall = (a) => {
      if (a.method !== "POST") return undefined;
      if (einmal) {
        einmal = false;
        return { status: 500, body: {} };
      }
      return antwort.versprechen;
    };
    await zeigeSeite();
    await quittieren();
    expect(screen.getByText("Fehler beim Bestätigen")).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(5 * 60_000);
    });
    jest.useRealTimers();
    expect(screen.getByText("Fehler beim Bestätigen")).toBeTruthy();
    await tippe(gegenaeusserung(), "Nachtrag");
    expect(screen.getByText("Fehler beim Bestätigen")).toBeTruthy();
    // Haken weg und wieder gesetzt: der Fehler bleibt.
    await klick(kreuz());
    await klick(kreuz());
    expect(kreuz().checked).toBe(true);
    expect(screen.getByText("Fehler beim Bestätigen")).toBeTruthy();
    await klick(quittierenKnopf());
    // Waehrend des zweiten Versuchs ist der Fehler weg.
    expect(screen.queryByText("Fehler beim Bestätigen")).toBeNull();
    expect(anfragenMit("POST")[1].json).toEqual({ acknowledged: true, rebuttalText: "Nachtrag" });
    await antwort.freigeben();
    expect(h1()).toBe("Bekanntgabe quittiert");
  });
});

// =============================================
// 6. Struktur (darf beim Umbau nachziehen)
// =============================================

describe("Struktur (darf beim Umbau nachziehen)", () => {
  // Vor U5d.4 zeigte ein Stepper die neun Schritte als Liste „Workflow-Status“
  // (aktueller Schritt nur ueber Farbe und Abkuerzung). Seit U5d.4 (F12) nennt
  // ein Satz den Stand in Worten — derselbe Schritt wie vorher der aktuelle.

  it("Stand: bekanntgegeben, nach dem Quittieren quittiert", async () => {
    await zeigeSeite();
    expect(seitenText()).toContain("Stand: Bekanntgegeben (Schritt 7 von 9)");
    expect(screen.queryByRole("list", { name: "Workflow-Status" })).toBeNull();
    await quittieren();
    expect(seitenText()).toContain("Stand: Quittiert (Schritt 8 von 9)");
  });

  it("Stand einer archivierten Beurteilung: abgeschlossen", async () => {
    geladen = daten({ acknowledgedByEmployeeAt: "2026-11-28T10:00:00.000Z", archivedAt: "2026-11-30T10:00:00.000Z" });
    await zeigeSeite();
    expect(seitenText()).toContain("Stand: Abgeschlossen (Schritt 9 von 9)");
  });
});

// =============================================
// 7. Bausteine und Barrierefreiheit (U5d.4)
// =============================================

describe("Bausteine und Barrierefreiheit (U5d.4)", () => {
  /** Ebenen aller Ueberschriften in der Reihenfolge der Seite. */
  const ebenen = () => screen.getAllByRole("heading").map((h) => Number(h.tagName.slice(1)));

  /** Beginnt mit h1 und springt nie mehr als eine Ebene tiefer. */
  const ohneSprung = (liste: number[]) =>
    liste[0] === 1 && liste.every((ebene, i) => i === 0 || ebene <= liste[i - 1] + 1);

  const SPERRGRUND = "Noch offen: Bestätigung der Kenntnisnahme";

  it("genau eine h1 je Ansicht: Arbeitsansicht, Fehler des Links, Fertig", async () => {
    await zeigeSeite();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(h1()).toBe("Bekanntgabe Ihrer dienstlichen Beurteilung");
    cleanup();
    sonderfall = (a) => (a.method === "GET" ? { status: 410, body: { error: "abgelaufen" } } : undefined);
    await zeigeSeite();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    cleanup();
    sonderfall = null;
    await zeigeSeite();
    await quittieren();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(h1()).toBe("Bekanntgabe quittiert");
  });

  it("Ebenen ohne Sprung: Abschnitte als h2, Kategorien als h3 — auch mit Fehler und bei der Referenz", async () => {
    await zeigeSeite();
    expect(ohneSprung(ebenen())).toBe(true);
    // „Rechtsgrundlage“ ist die Ueberschrift der LegalBox (seit U5d.4 ein `Hinweis`, vorher nur ein Label)
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent?.replace(/\s+/g, " ").trim())).toEqual([
      "Rechtsgrundlage",
      "Eckdaten",
      "Bewertungen",
      "Gesamturteil",
      "Beurteilungsgespräch",
      "Bekanntgabe quittieren *",
    ]);
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "Unterricht oder Ausbildung",
      "Erziehung und Beratung",
    ]);
    sonderfall = (a) => (a.method === "POST" ? { status: 500, body: {} } : undefined);
    await quittieren();
    expect(ohneSprung(ebenen())).toBe(true);
    cleanup();
    geladen = daten({ assessmentType: "REFERENZ", templateSnapshot: null, gemeindeReferenz: "Mitarbeit in der Gemeinde." });
    await zeigeSeite();
    expect(ohneSprung(ebenen())).toBe(true);
  });

  it("Kopf des Rahmens: Einrichtung und der wievielte Besuch, ungekürzt", async () => {
    await zeigeSeite();
    const kopf = screen.getByRole("banner");
    expect(within(kopf).getByText("Kenntnisnahme der Beurteilung")).toBeTruthy();
    expect(within(kopf).getByText("Gesamtschule Testhausen · 2. Unterrichtsbesuch")).toBeTruthy();
    // Nichts wird abgeschnitten (Kriterium, Beschreibung, Name, Einrichtung).
    expect(document.querySelector(".truncate")).toBeNull();
  });

  it("Eckdaten, Gesamturteil und Gespräch als benannte Bereiche; Daten in deutscher Zeit", async () => {
    await zeigeSeite();
    for (const name of ["Eckdaten", "Gesamturteil", "Beurteilungsgespräch", "Bewertungen", "Unterricht oder Ausbildung"]) {
      expect(screen.getByRole("region", { name })).toBeTruthy();
    }
    // 10:30 UTC ist 11:30 in Berlin (Winterzeit) — nicht die Zeit des Browsers.
    expect(wertZu("Termin Unterrichtsbesuch")).toBe("03.11.2026, 11:30");
    expect(wertZu("Eingereicht am")).toBe("20.11.2026, 13:00");
    expect(wertZu("Datum")).toBe("10.11.2026, 14:00");
  });

  it("Noten neutral (F9): Zahl und Wort sichtbar und hörbar, ohne Tooltip und ohne Ampel", async () => {
    await zeigeSeite();
    const kategorie = screen.getByRole("region", { name: "Unterricht oder Ausbildung" });
    const text = (kategorie.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toContain("Unterrichtsplanung");
    expect(text).toContain("Note 4: Übertrifft die Anforderungen");
    expect(text).toContain("Note 3: Entspricht den Anforderungen");
    // Sichtbar: das Wort steht als Text da, nicht nur im title.
    expect(within(kategorie).getByText("Übertrifft die Anforderungen")).toBeTruthy();
    expect(document.querySelector("main [title]")).toBeNull();
    // Rechtsbezug der Kategorie als Beschreibung der Gruppe.
    expect(within(kategorie).getByText("BRL Nr. 6.1 Merkmal 1")).toBeTruthy();
    // Ohne Note: Strich, fuer Screenreader „nicht bewertet“ (wie auf der Pruefseite, `NoteMarke`).
    const ohne = screen.getByRole("region", { name: "Erziehung und Beratung" });
    expect(ohne.textContent).toMatch(/—\s*nicht bewertet/);
    expect(within(ohne).getByText("—").getAttribute("aria-hidden")).toBe("true");
    // Keine Ampel- und Linienfarben an Noten und Urteil (E1) — auch keine Zustandstoene
    // (`ok`, `critical`, `wait`, `info`). Nur die Bereiche der Noten und des Urteils:
    // Der Pflichtstern beim Quittieren traegt `text-critical`.
    expect(document.querySelector('main [class*="credo-gruen"], main [class*="credo-rot"], main [class*="credo-gelb"], main [class*="orange"]')).toBeNull();
    for (const name of ["Bewertungen", "Gesamturteil"]) {
      const bereich = screen.getByRole("region", { name });
      const farbig = Array.from(bereich.querySelectorAll("[class]")).filter((el) =>
        /(^|\s)(bg|text|ring|border)-(ok|critical|wait|info)(-soft)?(\s|$)/.test(el.getAttribute("class") ?? ""),
      );
      expect(farbig).toEqual([]);
    }
    // Skala hoerbar benannt.
    expect(seitenText()).toContain("Skala: BRL 1–5");
  });

  it("Gesamturteil neutral als Text (E1), ohne Haken- oder Kreuzzeichen", async () => {
    await zeigeSeite();
    expect(wertZu("Erfüllt die Anforderungen?")).toBe("Ja, erfüllt");
    cleanup();
    geladen = daten({ meetsRequirementsManual: false });
    await zeigeSeite();
    expect(wertZu("Erfüllt die Anforderungen?")).toBe("Nein, erfüllt nicht");
  });

  it("Gegenäußerung: Beschriftung verknüpft, Belehrung und Zähler beschreiben das Feld, keine Grenze im Feld", async () => {
    await zeigeSeite();
    const feld = screen.getByRole("textbox", { name: "Ihre Gegenäußerung (optional)" });
    expect(feld).toBe(gegenaeusserung());
    expect(feld).toHaveAccessibleDescription(
      "Sie können hier eine schriftliche Stellungnahme zur Beurteilung abgeben. Diese wird der Beurteilung dauerhaft als Gegenäußerung beigefügt (§ 92 Abs. 1 Satz 6 LBG NRW). 0 / 10.000 Zeichen",
    );
    expect(feld).not.toBeRequired();
    expect(feld.getAttribute("maxlength")).toBeNull();
  });

  it("Quittierung: benannter Bereich, Ankreuzfeld mit hörbarem Zustand und als Pflicht", async () => {
    await zeigeSeite();
    const bereich = screen.getByRole("region", { name: "Bekanntgabe quittieren" });
    const haken = within(bereich).getByRole("checkbox", { name: QUITTUNG });
    expect(haken).toBeRequired();
    expect(haken).not.toBeChecked();
    await klick(haken);
    expect(haken).toBeChecked();
  });

  it("Sperrgrund: sichtbar unter dem Knopf und als dessen Beschreibung; mit Haken weg", async () => {
    await zeigeSeite();
    const knopf = quittierenKnopf();
    expect(knopf.getAttribute("aria-disabled")).toBe("true");
    expect(knopf).toHaveAccessibleDescription(SPERRGRUND);
    expect(screen.getByText(SPERRGRUND)).toBeVisible();
    expect(knopf.className).toContain(BUTTON_FARBEN.primary.ruhe.split(" ")[0]);
    await klick(kreuz());
    expect(quittierenKnopf().getAttribute("aria-disabled")).toBeNull();
    expect(quittierenKnopf()).not.toHaveAccessibleDescription();
    expect(screen.queryByText(SPERRGRUND)).toBeNull();
  });

  it("Fehler (F8): angesagter Hinweis am Knopf, bleibt bei Zeitablauf und Eingaben, geht mit dem nächsten Absenden", async () => {
    // Die falsche Uhr VOR dem Zeichnen — ein Zeitgeber der Seite liefe sonst auf der echten.
    jest.useFakeTimers();
    let einmal = true;
    const antwort = haengend(OK_POST);
    sonderfall = (a) => {
      if (a.method !== "POST") return undefined;
      if (einmal) {
        einmal = false;
        return { status: 500, body: { error: "Interner Fehler" } };
      }
      return antwort.versprechen;
    };
    await zeigeSeite();
    expect(screen.queryByRole("alert")).toBeNull();
    await quittieren();
    const alarm = screen.getByRole("alert");
    expect(within(alarm).getByRole("heading", { name: "Das hat nicht geklappt" })).toBeTruthy();
    expect(alarm.textContent).toContain("Interner Fehler");
    // Am Knopf: nach der Quittierung, direkt vor dem Knopf — nicht ueber den Eckdaten.
    const bereich = screen.getByRole("region", { name: "Bekanntgabe quittieren" });
    expect(bereich.compareDocumentPosition(alarm) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(alarm.compareDocumentPosition(quittierenKnopf()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("region", { name: "Eckdaten" }).compareDocumentPosition(alarm) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(10 * 60_000);
    });
    jest.useRealTimers();
    await tippe(gegenaeusserung(), "Noch ein Satz");
    expect(screen.getByRole("alert").textContent).toContain("Interner Fehler");
    await klick(quittierenKnopf());
    expect(screen.queryByRole("alert")).toBeNull();
    await antwort.freigeben();
    expect(h1()).toBe("Bekanntgabe quittiert");
  });

  it("während des Speicherns: Knopf lädt (aria-busy), bleibt fokussierbar", async () => {
    const antwort = haengend(OK_POST);
    sonderfall = (a) => (a.method === "POST" ? antwort.versprechen : undefined);
    await zeigeSeite();
    await quittieren();
    const knopf = screen.getByRole("button", { name: /^Wird gespeichert/ });
    expect(knopf.getAttribute("aria-busy")).toBe("true");
    expect((knopf as HTMLButtonElement).disabled).toBe(false);
    await antwort.freigeben();
  });

  it("Fertig-Ansicht: Stand in Worten statt Stepper", async () => {
    await zeigeSeite();
    await quittieren();
    expect(seitenText()).toContain("Stand: Quittiert (Schritt 8 von 9)");
    expect(screen.queryByRole("list")).toBeNull();
  });

  // axe ueber mehrere Zustaende braucht im Gesamtlauf mehr als die 5 s der Vorgabe.
  it("axe: Arbeitsansicht (offen, mit Haken, Fehler, Speichern), Referenz, Fertig, Link-Fehler", async () => {
    const antwort = haengend(OK_POST);
    let einmal = true;
    sonderfall = (a) => {
      if (a.method !== "POST") return undefined;
      if (einmal) {
        einmal = false;
        return { status: 400, body: { error: "Bitte bestaetigen Sie die Kenntnisnahme explizit." } };
      }
      return antwort.versprechen;
    };
    await zeigeSeite();
    const { body } = document;
    expect(await axeVerstoesse(body)).toEqual([]);
    await tippe(gegenaeusserung(), "Ich widerspreche Punkt 2.");
    await quittieren();
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(await axeVerstoesse(body)).toEqual([]);
    await klick(quittierenKnopf());
    expect(screen.getByRole("button", { name: /^Wird gespeichert/ })).toBeTruthy();
    expect(await axeVerstoesse(body)).toEqual([]);
    await antwort.freigeben();
    expect(h1()).toBe("Bekanntgabe quittiert");
    expect(await axeVerstoesse(body)).toEqual([]);
    cleanup();
    sonderfall = null;
    geladen = daten({
      assessmentType: "REFERENZ",
      templateSnapshot: null,
      gemeindeReferenz: "Frau Beispiel arbeitet im Kindergottesdienst mit.",
    });
    await zeigeSeite();
    expect(await axeVerstoesse(body)).toEqual([]);
    cleanup();
    geladen = daten({ assessmentType: "REFERENZ", templateSnapshot: null, gemeindeReferenz: null });
    await zeigeSeite();
    expect(await axeVerstoesse(body)).toEqual([]);
    cleanup();
    geladen = daten({ templateSnapshot: { ...SNAPSHOT, scaleType: "SCHULNOTEN_1_6" }, meetsRequirementsManual: null, overallReasoning: null });
    await zeigeSeite();
    expect(await axeVerstoesse(body)).toEqual([]);
    cleanup();
    sonderfall = (a) => (a.method === "GET" ? { status: 404, body: { error: "Ungueltiger Link" } } : undefined);
    await zeigeSeite();
    expect(await axeVerstoesse(body)).toEqual([]);
  }, 30_000);
});
