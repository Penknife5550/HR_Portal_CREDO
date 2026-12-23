/**
 * @jest-environment jsdom
 */

/**
 * Oeffentliche Seite „Dienstliche Beurteilung" der Verbeamtung
 * (/civil-service-assessment/[token]) — Beurteilung in fuenf Schritten und
 * Referenz der Schulleitung.
 *
 * Gerendert wird die echte Seite (page.tsx) samt Formularen; nur Netz, Router
 * und next/image sind ersetzt, die Uhr ist falsch (Entprellung 800 ms). Der
 * Test beschreibt das Verhalten VOR dem Umbau auf die Bausteine (U5d.4) und
 * muss danach unveraendert gelten — er prueft nur, was Nutzer und
 * Schnittstelle sehen. Allein der Abschnitt „Struktur heute" darf beim
 * Umbau angepasst werden (mit U5d.4 geschehen); danach folgt der Block
 * „Bausteine und Barrierefreiheit (U5d.4)".
 *
 *  1. Laden: GET auf die Adresse des Tokens; Ladezustand; Fehler als Zustand
 *     aus `LINK_TEXTE` (mit Antwortadresse und „Erneut versuchen", wo der
 *     Grund es vorsieht); „bereits eingereicht" ist eine Erfolgsmeldung.
 *  2. Beurteilung, Hauptweg: Schritt 1 (Eckdaten, Befangenheit), 2 (Noten je
 *     Kriterium), 3 (Gesamturteil, Begruendung ab 200 Zeichen), 4 (Gespraeche),
 *     5 (Zusammenfassung). Jede Aenderung speichert 800 ms nach der letzten
 *     per PUT (immer der ganze Stand, JSON mit Content-Type); ein
 *     Schrittwechsel speichert sofort, wartet aber nicht darauf und rollt
 *     nach oben. Einreichen speichert IMMER erst (PUT) und schickt dann POST
 *     …/submit ohne Koerper — ein zweiter Klick waehrend dieses PUT reicht
 *     doppelt ein (Bestand). Danach „Beurteilung eingereicht" im Rahmen
 *     „Dienstliche Beurteilung" mit Einrichtung und Verifikations-Code.
 *  3. Sperren: „Weiter" ist nie gesperrt (Bestand), Einreichen erst, wenn
 *     Befangenheit, alle Noten, Gesamturteil mit 200 Zeichen und Datum des
 *     Beurteilungsgespraechs da sind; sonst nennt Schritt 5 die offenen Punkte.
 *  4. Skalen: BRL 1–5 (5 zuerst) oder Schulnoten 1–6, Worte aus der Vorlage.
 *  5. Rechtstexte: die Rechtsgrundlagen je Schritt Wort fuer Wort aus
 *     `LEGAL_REFERENCES`, die Befangenheits-Erklaerung, der Pflichtsatz
 *     zum Beurteilungsgespraech und der Satz zur Verarbeitung im Fuss —
 *     gleich, in welchem Element sie stehen (`wortlautDa`).
 *  6. Fehler: Text des Servers roh, ohne Text ein Ersatzsatz, Netzfehler roh
 *     (Bestand); ein gescheitertes Einreichen laesst den Bogen stehen, die
 *     Meldung bleibt (kein Zeitgeber). Dass ein Speicherfehler heute nach
 *     5 s verschwindet, prueft der Test bewusst NICHT (Feinplan F8 aendert es).
 *  7. Referenz: zwoelf Pruefpunkte (Ja/Nein/Teilweise), Gemeinde-Referenz;
 *     Entprellung 800 ms; das Zwischenspeichern schickt den Stand VOR der
 *     letzten Aenderung (Bestand); Einreichen speichert erst, dann POST
 *     …/submit (auch nach gescheitertem PUT, doppelt bei zweitem Klick
 *     waehrend des PUT — beides Bestand).
 *  8. Struktur heute (seit U5d.4 nachgezogen): „Zurück" fehlt auf Schritt 1; der
 *     Fortschritt springt zu jedem Schritt (wie vorher die Reiter) und speichert vorher;
 *     die Ueberschrift des Schritts ist die h1, Kategorien sind h2; die
 *     gewaehlte Note ist hoerbar (`aria-checked`).
 *  9. Bausteine und Barrierefreiheit (U5d.4): Ueberschriften, benannte
 *     Auswahlgruppen, verknuepfte Beschriftungen, Fehler angesagt und
 *     bleibend (F8), Sperrgrund am Einreichen, Datum, axe.
 */
import "@testing-library/jest-dom";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import Seite, { type AssessmentData, type TemplateSnapshot } from "@/app/civil-service-assessment/[token]/page";
import { KontaktAnbieter } from "@/components/oeffentlich/kontakt";
import { LEGAL_REFERENCES } from "@/lib/legal-references";
import { LINK_TEXTE, linkGrund, type LinkGrund } from "@/lib/oeffentliche-links";
import { REFERENZ_QUESTIONS } from "@/lib/referenz-labels";
import { axeVerstoesse } from "../hilfen/axe";

// React 19 verlangt diese Marke, bevor act() Zustandsaenderungen einsammeln darf.
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TOKEN = "beurteilung-token-1";
const BASIS = `/api/civil-service-assessment/${TOKEN}`;
const EINREICHEN = `${BASIS}/submit`;
const KONTAKT = "personal@beispiel.invalid";

jest.mock("next/navigation", () => ({ useParams: () => ({ token: "beurteilung-token-1" }) }));
jest.mock("next/image", () => ({ __esModule: true, default: () => null }));

// =============================================
// Testdaten (fiktiv)
// =============================================

/** Zwei Kategorien, absichtlich nicht in Anzeigereihenfolge geliefert. */
function vorlage(teil: Partial<TemplateSnapshot> = {}): TemplateSnapshot {
  return {
    templateId: "tpl-1",
    name: "Beurteilung Probezeit",
    version: 1,
    scaleType: "BRL_1_5",
    categories: [
      {
        id: "kat-z",
        name: "Zusammenarbeit",
        description: null,
        weight: 1,
        orderIndex: 2,
        legalReference: null,
        criteria: [{ id: "z1", name: "Zusammenarbeit im Kollegium", description: null, weight: 1, orderIndex: 1 }],
      },
      {
        id: "kat-u",
        name: "Unterricht",
        description: "Planung und Durchführung",
        weight: 2,
        orderIndex: 1,
        legalReference: "BRL 6.1 M1",
        criteria: [
          { id: "u2", name: "Unterrichtsdurchführung", description: "Methoden und Klassenführung", weight: 2, orderIndex: 2 },
          { id: "u1", name: "Unterrichtsplanung", description: null, weight: 1, orderIndex: 1 },
        ],
      },
    ],
    ...teil,
  };
}

function daten(teil: Partial<AssessmentData> = {}): AssessmentData {
  return {
    id: "as-1",
    assessmentNumber: 2,
    assessmentType: "BEURTEILUNG",
    recipientName: "Max Muster",
    recipientEmail: "schulleitung@beispiel.invalid",
    templateSnapshot: vorlage(),
    scaleType: "BRL_1_5",
    ratingsData: null,
    referenceData: null,
    gemeindeReferenz: null,
    overallGrade: null,
    meetsRequirements: null,
    meetsRequirementsManual: null,
    overallReasoning: null,
    scheduledDate: null,
    announcedAt: null,
    fach: null,
    klasse: null,
    vertrauenslehrkraft: null,
    unbiasedConfirmed: false,
    unbiasedConfirmedAt: null,
    postReviewAt: null,
    postReviewNotes: null,
    beurteilungsgespraechAt: null,
    beurteilungsgespraechNotes: null,
    verifyToken: "abcd1234-ef56-4a00-8b00-000000000001",
    employee: { name: "Lena Beispiel", organizationName: "Gesamtschule Testhausen" },
    ...teil,
  };
}

/** 225 Zeichen — ueber der Mindestlaenge von 200. */
const BEGRUENDUNG = "Sorgfältige Planung und ruhige Klassenführung. ".repeat(5).trim();

/** Ein vollstaendig ausgefuellter Bogen, wie ihn der Server nach Zwischenstaenden liefert. */
function vollstaendig(teil: Partial<AssessmentData> = {}): AssessmentData {
  return daten({
    ratingsData: { u1: 4, u2: 3, z1: 5 },
    scheduledDate: "2027-03-15T09:00:00.000Z",
    fach: "Mathematik",
    klasse: "7b",
    vertrauenslehrkraft: null,
    unbiasedConfirmed: true,
    meetsRequirementsManual: true,
    overallReasoning: BEGRUENDUNG,
    beurteilungsgespraechAt: "2027-03-20T11:30:00.000Z",
    beurteilungsgespraechNotes: "Selbsteinschätzung deckt sich weitgehend.",
    ...teil,
  });
}

// =============================================
// Netz und Uhr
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

type Ergebnis = Antwort | Error | Promise<Antwort>;

let anfragen: Anfrage[];
let geladen: AssessmentData;
let sonderfall: ((a: Anfrage) => Ergebnis | undefined) | null;

function standardAntwort(a: Anfrage): Antwort {
  if (a.method === "GET" && a.url === BASIS) return { status: 200, body: { data: geladen } };
  if (a.method === "PUT" && a.url === BASIS) {
    return { status: 200, body: { data: { success: true, overallGrade: null, meetsRequirements: null, meetsRequirementsManual: null } } };
  }
  if (a.method === "POST" && a.url === EINREICHEN) return { status: 200, body: { data: { success: true } } };
  return { status: 500, body: { error: "unerwartet" } };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date("2026-12-17T09:30:00.000Z"));
  window.scrollTo = jest.fn() as unknown as typeof window.scrollTo;
  anfragen = [];
  geladen = daten();
  sonderfall = null;
  global.fetch = jest.fn(async (url: string, init?: RequestInit) => {
    const a: Anfrage = {
      url: String(url),
      method: init?.method ?? "GET",
      json: typeof init?.body === "string" ? JSON.parse(init.body) : null,
    };
    anfragen.push(a);
    const ergebnis = sonderfall?.(a) ?? standardAntwort(a);
    if (ergebnis instanceof Error) throw ergebnis;
    const antwort = await ergebnis;
    return {
      ok: antwort.status >= 200 && antwort.status < 300,
      status: antwort.status,
      json: async () => antwort.body,
    } as unknown as Response;
  }) as unknown as typeof fetch;
});

afterEach(() => {
  cleanup();
  jest.useRealTimers();
});

/** Eine Antwort, die erst auf Zuruf kommt (Lade- und Sperrzustaende). */
function spaeteAntwort(): { versprechen: Promise<Antwort>; erfuellen: (a: Antwort) => void } {
  let erfuellen: (a: Antwort) => void = () => undefined;
  const versprechen = new Promise<Antwort>((r) => {
    erfuellen = r;
  });
  return { versprechen, erfuellen };
}

// =============================================
// Hilfen
// =============================================

type Eingabe = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

async function ruhe() {
  await act(async () => {
    for (let i = 0; i < 50; i++) await Promise.resolve();
  });
}

async function zeigeSeite(kontakt?: string) {
  await act(async () => {
    render(
      kontakt ? (
        <KontaktAnbieter kontakt={kontakt}>
          <Seite />
        </KontaktAnbieter>
      ) : (
        <Seite />
      ),
    );
  });
  await ruhe();
}

async function klick(el: Element) {
  await act(async () => {
    fireEvent.click(el);
  });
  await ruhe();
}

async function tippe(feld: Element, wert: string) {
  await act(async () => {
    fireEvent.change(feld, { target: { value: wert } });
  });
  await ruhe();
}

/** Die Entprellung des Speicherns ablaufen lassen. */
async function warte(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
  await ruhe();
}

function beschriftungstext(label: Element): string {
  return (label.textContent ?? "").replace(/\s+/g, " ").replace(/\s*\*\s*$/, "").trim();
}

/**
 * Feld zu einer sichtbaren Beschriftung. Heute sind die Beschriftungen nicht
 * mit dem Feld verbunden (kein `for`), deshalb sucht die Hilfe notfalls im
 * naechsten umgebenden Element, das ein Feld enthaelt.
 */
function feldZu(beschriftung: string | RegExp): Eingabe {
  const passt = (t: string) => (typeof beschriftung === "string" ? t === beschriftung : beschriftung.test(t));
  const label = Array.from(document.querySelectorAll("label")).find((l) => passt(beschriftungstext(l)));
  if (!label) throw new Error(`Keine Beschriftung „${String(beschriftung)}“`);
  const ziel = label.getAttribute("for");
  const verbunden = ziel ? document.getElementById(ziel) : null;
  if (verbunden) return verbunden as Eingabe;
  const innen = label.querySelector("input, select, textarea");
  if (innen) return innen as Eingabe;
  for (let el = label.parentElement; el; el = el.parentElement) {
    const feld = el.querySelector("input, select, textarea");
    if (feld) return feld as Eingabe;
  }
  throw new Error(`Kein Feld zu „${String(beschriftung)}“`);
}

function knopf(name: string | RegExp): HTMLElement {
  return screen.getByRole("button", { name });
}

/** Gesperrt heisst heute `disabled`, nach dem Umbau `aria-disabled`. */
function gesperrt(el: Element): boolean {
  return el.hasAttribute("disabled") || el.getAttribute("aria-disabled") === "true";
}

/** Waehlbare Antworten: heute Knoepfe, nach dem Umbau ggf. Auswahlknoepfe. */
function auswahl(name: string | RegExp): HTMLElement[] {
  const knoepfe = screen.queryAllByRole("button", { name });
  if (knoepfe.length > 0) return knoepfe;
  const radios = screen.queryAllByRole("radio", { name });
  if (radios.length > 0) return radios;
  return screen.getAllByRole("checkbox", { name });
}

/** Alle Notenknoepfe in Anzeigereihenfolge (Kriterium fuer Kriterium). */
function notenKnoepfe(): HTMLElement[] {
  return auswahl(/^Note \d/);
}

/** Notenknopf `wert` des Kriteriums `kriterium` (0 = Unterrichtsplanung, 1 = Unterrichtsdurchführung, 2 = Zusammenarbeit im Kollegium). */
function note(kriterium: number, wert: number): HTMLElement {
  const name = new RegExp(`^Note ${wert}(\\b|:)`);
  const treffer = auswahl(name);
  const el = treffer[kriterium];
  if (!el) throw new Error(`Kein Notenknopf ${wert} für Kriterium ${kriterium}`);
  return el;
}

const weiterKnopf = () => knopf(/^Weiter/);
const einreichenKnopf = () => knopf(/Beurteilung einreichen|Wird eingereicht/);
const referenzKnopf = () => knopf(/Referenz einreichen|Wird eingereicht/);

async function weiter() {
  await klick(weiterKnopf());
}

const SCHRITT_1 = 1;
const SCHRITT_2 = 2;
const SCHRITT_3 = 3;
const SCHRITT_4 = 4;
const SCHRITT_5 = 5;

/**
 * Ueberschrift je Schritt. „Vorbereitung" und „Gesamturteil" stehen auch als
 * Abschnitte in der Zusammenfassung — deshalb verlangen Schritt 1 und 3
 * zusaetzlich ihr eigenes Feld (Befangenheit bzw. Begruendung).
 */
const SCHRITT_TITEL: Record<number, RegExp> = {
  1: /Vorbereitung/,
  2: /Beobachtung/,
  3: /Gesamturteil/,
  4: /Nachbesprechung (&|und) Beurteilungsgespr(ä|ae)ch/,
  5: /Zusammenfassung/,
};

function hatBeschriftung(muster: RegExp): boolean {
  return Array.from(document.querySelectorAll("label")).some((l) => muster.test(beschriftungstext(l)));
}

/** Steht dieser Schritt auf der Seite? */
function aufSchritt(schritt: number): boolean {
  if (screen.queryAllByRole("heading", { name: SCHRITT_TITEL[schritt] }).length === 0) return false;
  if (schritt === 1) return screen.queryAllByRole("checkbox", { name: /Befangenheits-Erkl(ä|ae)rung/ }).length > 0;
  if (schritt === 3) return hatBeschriftung(/^Begr(ü|ue)ndung des Gesamturteils/);
  return true;
}

/** Von Schritt 1 bis Schritt 5 nur mit „Weiter". */
async function bisZurZusammenfassung() {
  for (let i = 0; i < 4; i++) await weiter();
  expect(aufSchritt(SCHRITT_5)).toBe(true);
  // Die Zusammenfassung hat Abschnitte „Vorbereitung“ und „Gesamturteil“, ist aber keiner dieser Schritte
  expect(aufSchritt(SCHRITT_1)).toBe(false);
  expect(aufSchritt(SCHRITT_3)).toBe(false);
}

const putAnfragen = () => anfragen.filter((a) => a.method === "PUT");
const postAnfragen = () => anfragen.filter((a) => a.method === "POST");
const ablauf = () => anfragen.map((a) => `${a.method} ${a.url}`);

function seitenText(): string {
  return (document.body.textContent ?? "").replace(/\s+/g, " ");
}

/** Wert neben einer Beschriftung der Zusammenfassung (heute dt/dd). */
function wertZu(beschriftung: string): string {
  const el = screen.getAllByText(beschriftung, { exact: true }).find((e) => e.nextElementSibling);
  if (!el?.nextElementSibling) throw new Error(`Kein Wert zu „${beschriftung}“`);
  return (el.nextElementSibling.textContent ?? "").replace(/\s+/g, " ").trim();
}

/** Ein Satz, der als Ganzes in einem Element steht (auch mit Fettdruck darin). */
function satzDa(satz: string): boolean {
  return (
    screen.queryAllByText((_, el) => (el?.textContent ?? "").replace(/\s+/g, " ").trim() === satz).length > 0
  );
}

/**
 * Ein Text Wort fuer Wort auf der Seite — gleich, in welchem Element er steht
 * (Rechtstexte bleiben im Umbau, ihr Markup nicht unbedingt).
 */
function wortlautDa(text: string): boolean {
  return screen.queryAllByText(text).length > 0 || satzDa(text) || seitenText().includes(text);
}

/** Alle waehlbaren Noten — Knoepfe heute, Auswahlknoepfe nach dem Umbau; leer, wenn es keine gibt. */
function alleNoten(): HTMLElement[] {
  return screen.queryAllByRole("button", { name: /^Note \d/ }).concat(screen.queryAllByRole("radio", { name: /^Note \d/ }));
}

/** Wert einer Kopfzeile des Aufrufs (Objekt oder Headers). */
function kopfWert(init: RequestInit | undefined, name: string): string | null {
  const kopf = init?.headers;
  if (!kopf) return null;
  if (typeof (kopf as Headers).get === "function") return (kopf as Headers).get(name);
  const eintraege = Array.isArray(kopf) ? kopf : Object.entries(kopf as Record<string, string>);
  const treffer = eintraege.find(([k]) => k.toLowerCase() === name.toLowerCase());
  return treffer ? treffer[1] : null;
}

/** Die rohen Aufrufe an fetch (Adresse und init), fuer Kopfzeilen. */
function rohAufrufe(): [string, RequestInit | undefined][] {
  return (global.fetch as jest.Mock).mock.calls.map(([url, init]) => [String(url), init as RequestInit | undefined]);
}

/** Der Stand, den das Formular heute beim Speichern immer vollstaendig schickt. */
function leererStand(teil: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ratingsData: {},
    scheduledDate: null,
    fach: "",
    klasse: "",
    vertrauenslehrkraft: "",
    unbiasedConfirmed: false,
    meetsRequirementsManual: null,
    overallReasoning: "",
    postReviewAt: null,
    postReviewNotes: "",
    beurteilungsgespraechAt: null,
    beurteilungsgespraechNotes: "",
    ...teil,
  };
}

// =============================================
// 1. Laden
// =============================================

describe("Laden", () => {
  it("holt den Bogen mit GET (ohne Körper) und zeigt Schritt 1 mit Person, Schule und Unterrichtsbesuch", async () => {
    await zeigeSeite();
    expect(anfragen).toEqual([{ url: BASIS, method: "GET", json: null }]);
    expect(aufSchritt(SCHRITT_1)).toBe(true);
    expect(screen.getAllByText(/Lena Beispiel/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Gesamtschule Testhausen/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/2\. Unterrichtsbesuch/).length).toBeGreaterThan(0);
  });

  it("zeigt während des Ladens den Ladezustand und noch keinen Bogen", async () => {
    sonderfall = (a) => (a.method === "GET" ? new Promise<Antwort>(() => undefined) : undefined);
    await zeigeSeite();
    expect(screen.getByRole("status").textContent).toMatch(/Seite wird geladen/);
    expect(screen.getByText("Dienstliche Beurteilung")).toBeTruthy();
    expect(aufSchritt(SCHRITT_1)).toBe(false);
  });

  it.each<[number, string, LinkGrund]>([
    [404, "Ungueltiger Link", "UNBEKANNT"],
    [410, "Link ist abgelaufen", "ABGELAUFEN"],
    [410, "Diese Beurteilung wurde bereits eingereicht", "BEREITS_ABGEGEBEN"],
    [429, "Zu viele Anfragen. Bitte warten Sie.", "ZU_VIELE"],
    [500, "Interner Serverfehler", "NETZ"],
  ])("zeigt bei %i „%s“ den Zustand %s aus LINK_TEXTE", async (status, text, erwartet) => {
    sonderfall = (a) => (a.method === "GET" ? { status, body: { error: text } } : undefined);
    await zeigeSeite(KONTAKT);
    expect(linkGrund(status, text)).toBe(erwartet);
    const zustand = LINK_TEXTE[erwartet];
    expect(screen.getByRole("heading", { level: 1, name: zustand.titel })).toBeTruthy();
    expect(screen.getByText(zustand.satz)).toBeTruthy();
    // Antwortadresse nur, wo der Grund sie vorsieht
    expect(screen.queryAllByRole("link", { name: KONTAKT }).length > 0).toBe(zustand.kontakt);
    // „Erneut versuchen" nur, wo ein zweiter Versuch helfen kann
    expect(screen.queryAllByRole("button", { name: /Erneut versuchen/ }).length > 0).toBe(zustand.erneut);
    expect(aufSchritt(SCHRITT_1)).toBe(false);
    expect(screen.queryByRole("button", { name: /^Weiter/ })).toBeNull();
  });

  it("„bereits eingereicht“ ist eine Erfolgsmeldung ohne Antwortadresse", async () => {
    sonderfall = (a) =>
      a.method === "GET" ? { status: 410, body: { error: "Diese Beurteilung wurde bereits eingereicht" } } : undefined;
    await zeigeSeite(KONTAKT);
    expect(screen.getByRole("heading", { level: 1, name: "Bereits abgesendet" })).toBeTruthy();
    expect(screen.queryByText(/Personalabteilung:/)).toBeNull();
  });

  it("Netzfehler: Zustand „Seite nicht erreichbar“, „Erneut versuchen“ lädt neu", async () => {
    sonderfall = (a) => (a.method === "GET" ? new TypeError("Failed to fetch") : undefined);
    await zeigeSeite(KONTAKT);
    expect(screen.getByRole("heading", { level: 1, name: LINK_TEXTE.NETZ.titel })).toBeTruthy();
    expect(screen.getByRole("link", { name: KONTAKT })).toBeTruthy();
    sonderfall = null;
    await klick(knopf(/Erneut versuchen/));
    expect(anfragen.map((a) => a.method)).toEqual(["GET", "GET"]);
    expect(aufSchritt(SCHRITT_1)).toBe(true);
  });
});

// =============================================
// 2. Beurteilung: Hauptweg
// =============================================

describe("Beurteilung: Hauptweg", () => {
  it("füllt alle fünf Schritte aus, speichert entprellt bzw. beim Schrittwechsel und reicht ein", async () => {
    await zeigeSeite();

    // --- Schritt 1: Eckdaten und Befangenheit
    expect(aufSchritt(SCHRITT_1)).toBe(true);
    await tippe(feldZu(/^Termin Unterrichtsbesuch/), "2027-03-15T09:00");
    await tippe(feldZu("Fach"), "Mathematik");
    await tippe(feldZu("Klasse / Lerngruppe"), "7b");
    await tippe(feldZu("Vertrauenslehrkraft (optional)"), "Tom Vertrauen");
    await klick(screen.getByRole("checkbox", { name: /Befangenheits-Erkl(ä|ae)rung/ }));
    await warte(799);
    expect(putAnfragen()).toHaveLength(0);
    await warte(1);
    expect(putAnfragen()).toHaveLength(1);
    expect(anfragen[1]).toEqual({
      url: BASIS,
      method: "PUT",
      json: leererStand({
        scheduledDate: "2027-03-15T09:00:00.000Z",
        fach: "Mathematik",
        klasse: "7b",
        vertrauenslehrkraft: "Tom Vertrauen",
        unbiasedConfirmed: true,
      }),
    });
    expect(screen.getAllByText(/Gespeichert/).length).toBeGreaterThan(0);

    // --- Schritt 2: ohne offene Aenderung kein Speichern beim Wechsel
    await weiter();
    expect(aufSchritt(SCHRITT_2)).toBe(true);
    expect(putAnfragen()).toHaveLength(1);
    expect(screen.getByText(/0 von 3 Kriterien bewertet/)).toBeTruthy();
    await klick(note(0, 4));
    await klick(note(1, 3));
    await klick(note(2, 5));
    expect(screen.getByText(/3 von 3 Kriterien bewertet/)).toBeTruthy();
    // Wechsel mit offener Aenderung: sofort speichern, ohne die 800 ms abzuwarten
    await weiter();
    expect(aufSchritt(SCHRITT_3)).toBe(true);
    expect(putAnfragen()).toHaveLength(2);
    expect(putAnfragen()[1].json).toEqual(
      leererStand({
        ratingsData: { u1: 4, u2: 3, z1: 5 },
        scheduledDate: "2027-03-15T09:00:00.000Z",
        fach: "Mathematik",
        klasse: "7b",
        vertrauenslehrkraft: "Tom Vertrauen",
        unbiasedConfirmed: true,
      }),
    );
    await warte(800);
    expect(putAnfragen()).toHaveLength(2);

    // --- Schritt 3: Kategorie-Schnitte (gewichtet, je Kategorie), Gesamturteil, Begruendung
    expect(wertZu("Unterricht")).toMatch(/^3[.,]33$/); // (1·4 + 2·3) / 3
    expect(wertZu("Zusammenarbeit")).toMatch(/^5[.,]00$/);
    await klick(auswahl(/Ja, erf(ü|ue)llt die Anforderungen/)[0]);
    await tippe(feldZu(/^Begr(ü|ue)ndung des Gesamturteils/), BEGRUENDUNG);
    await warte(800);
    expect(putAnfragen()).toHaveLength(3);
    expect(putAnfragen()[2].json).toMatchObject({ meetsRequirementsManual: true, overallReasoning: BEGRUENDUNG });

    // --- Schritt 4: Gespraeche
    await weiter();
    expect(aufSchritt(SCHRITT_4)).toBe(true);
    await tippe(feldZu("Datum der Nachbesprechung"), "2027-03-16T10:00");
    await tippe(feldZu("Inhalt / Stärken / Entwicklungsfelder"), "Stärken in der Klassenführung besprochen.");
    await tippe(feldZu(/^Datum des Beurteilungsgespr(ä|ae)chs/), "2027-03-20T11:30");
    await tippe(feldZu("Vergleich Selbsteinschätzung ↔ Fremdeinschätzung"), "Selbsteinschätzung deckt sich weitgehend.");
    await weiter();
    expect(aufSchritt(SCHRITT_5)).toBe(true);
    const endstand = leererStand({
      ratingsData: { u1: 4, u2: 3, z1: 5 },
      scheduledDate: "2027-03-15T09:00:00.000Z",
      fach: "Mathematik",
      klasse: "7b",
      vertrauenslehrkraft: "Tom Vertrauen",
      unbiasedConfirmed: true,
      meetsRequirementsManual: true,
      overallReasoning: BEGRUENDUNG,
      postReviewAt: "2027-03-16T10:00:00.000Z",
      postReviewNotes: "Stärken in der Klassenführung besprochen.",
      beurteilungsgespraechAt: "2027-03-20T11:30:00.000Z",
      beurteilungsgespraechNotes: "Selbsteinschätzung deckt sich weitgehend.",
    });
    expect(putAnfragen()).toHaveLength(4);
    expect(putAnfragen()[3].json).toEqual(endstand);

    // --- Schritt 5: Zusammenfassung, Einreichen frei, keine offenen Punkte
    expect(wertZu("Fach")).toBe("Mathematik");
    expect(gesperrt(einreichenKnopf())).toBe(false);
    expect(screen.queryByText(/folgende Punkte erforderlich/)).toBeNull();
    await klick(einreichenKnopf());

    // Einreichen speichert erst (PUT), dann POST …/submit ohne Koerper
    expect(ablauf()).toEqual([
      `GET ${BASIS}`,
      `PUT ${BASIS}`,
      `PUT ${BASIS}`,
      `PUT ${BASIS}`,
      `PUT ${BASIS}`,
      `PUT ${BASIS}`,
      `POST ${EINREICHEN}`,
    ]);
    expect(putAnfragen()[4].json).toEqual(endstand);
    expect(anfragen[anfragen.length - 1]).toEqual({ url: EINREICHEN, method: "POST", json: null });

    // --- Erfolg: im Rahmen „Dienstliche Beurteilung“, darunter die Einrichtung
    expect(screen.getByRole("heading", { level: 1, name: "Beurteilung eingereicht" })).toBeTruthy();
    expect(screen.getByText("Dienstliche Beurteilung")).toBeTruthy();
    expect(screen.getAllByText(/Gesamtschule Testhausen/).length).toBeGreaterThan(0);
    expect(seitenText()).toMatch(/Vielen Dank f(ü|ue)r Ihre Beurteilung von Lena Beispiel\./);
    expect(screen.getByRole("heading", { name: "Verifikations-Code" })).toBeTruthy();
    expect(screen.getByText("CRD-ABCD-1234")).toBeTruthy();
    expect(seitenText()).toMatch(
      /(Ü|Ue)ber diesen Code kann die Beurteilung sp(ä|ae)ter durch unabh(ä|ae)ngige Dritte \(z\. ?B\. Bezirksregierung\) verifiziert werden\./,
    );
    expect(seitenText()).toMatch(/Personalabteilung wird die Beurteilung pr(ü|ue)fen und der Lehrkraft zur Bekanntgabe vorlegen/);
    expect(seitenText()).toMatch(/Sie k(ö|oe)nnen dieses Fenster jetzt schlie(ß|ss)en\./);
    expect(aufSchritt(SCHRITT_5)).toBe(false);
    expect(screen.queryByRole("button", { name: /Beurteilung einreichen/ })).toBeNull();
  });

  it("speichert 800 ms nach der LETZTEN Änderung, gesammelt in einem Aufruf", async () => {
    await zeigeSeite();
    await tippe(feldZu("Fach"), "Deutsch");
    await warte(500);
    await tippe(feldZu("Klasse / Lerngruppe"), "9a");
    await warte(799);
    expect(putAnfragen()).toHaveLength(0);
    await warte(1);
    expect(putAnfragen()).toHaveLength(1);
    expect(putAnfragen()[0].json).toEqual(leererStand({ fach: "Deutsch", klasse: "9a" }));
  });

  it("„Zurück“ mit offener Änderung speichert sofort", async () => {
    await zeigeSeite();
    await weiter();
    await klick(note(2, 1));
    await klick(knopf(/Zur(ü|ue)ck/));
    expect(aufSchritt(SCHRITT_1)).toBe(true);
    expect(putAnfragen()).toHaveLength(1);
    expect(putAnfragen()[0].json).toEqual(leererStand({ ratingsData: { z1: 1 } }));
  });

  it("zeigt während des Speicherns einen Hinweis und danach „Gespeichert“", async () => {
    const spaet = spaeteAntwort();
    sonderfall = (a) => (a.method === "PUT" ? spaet.versprechen : undefined);
    await zeigeSeite();
    await tippe(feldZu("Fach"), "Musik");
    await warte(800);
    expect(screen.getAllByText(/Speichere|Wird gespeichert/).length).toBeGreaterThan(0);
    await act(async () => {
      spaet.erfuellen({ status: 200, body: { data: { success: true } } });
    });
    await ruhe();
    expect(screen.queryAllByText(/Speichere|Wird gespeichert/)).toHaveLength(0);
    expect(screen.getAllByText(/Gespeichert/).length).toBeGreaterThan(0);
  });

  it("ein Schrittwechsel wartet nicht auf das Speichern und rollt nach oben", async () => {
    const spaet = spaeteAntwort();
    sonderfall = (a) => (a.method === "PUT" ? spaet.versprechen : undefined);
    await zeigeSeite();
    (window.scrollTo as jest.Mock).mockClear();
    await tippe(feldZu("Fach"), "Musik");
    await weiter();
    // Der PUT laeuft noch — Schritt 2 steht trotzdem schon da
    expect(putAnfragen()).toHaveLength(1);
    expect(aufSchritt(SCHRITT_2)).toBe(true);
    expect(screen.getAllByText(/Speichere|Wird gespeichert/).length).toBeGreaterThan(0);
    expect(window.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
    await act(async () => {
      spaet.erfuellen({ status: 200, body: { data: { success: true } } });
    });
    await ruhe();
    expect(aufSchritt(SCHRITT_2)).toBe(true);
  });

  it("PUT schickt JSON mit Content-Type; GET und POST ohne Körper", async () => {
    geladen = vollstaendig();
    await zeigeSeite();
    await tippe(feldZu("Fach"), "Physik");
    await warte(800);
    await bisZurZusammenfassung();
    await klick(einreichenKnopf());
    const aufrufe = rohAufrufe();
    expect(aufrufe.map(([url, init]) => `${init?.method ?? "GET"} ${url}`)).toEqual([
      `GET ${BASIS}`,
      `PUT ${BASIS}`,
      `PUT ${BASIS}`,
      `POST ${EINREICHEN}`,
    ]);
    for (const [, init] of aufrufe) {
      if (init?.method === "PUT") expect(kopfWert(init, "Content-Type")).toBe("application/json");
      else expect(init?.body ?? null).toBeNull();
    }
  });

  it("ein geleertes Datum geht als null hinaus", async () => {
    geladen = vollstaendig();
    await zeigeSeite();
    await tippe(feldZu(/^Termin Unterrichtsbesuch/), "");
    await warte(800);
    expect(putAnfragen()).toHaveLength(1);
    expect(putAnfragen()[0].json).toMatchObject({ scheduledDate: null, beurteilungsgespraechAt: "2027-03-20T11:30:00.000Z" });
  });

  it("ein zweiter Klick, während vor dem Einreichen noch gespeichert wird, reicht doppelt ein (Bestand)", async () => {
    geladen = vollstaendig();
    const spaet = spaeteAntwort();
    let erster = true;
    sonderfall = (a) => {
      if (a.method !== "PUT" || !erster) return undefined;
      erster = false;
      return spaet.versprechen;
    };
    await zeigeSeite();
    await bisZurZusammenfassung();
    await klick(einreichenKnopf());
    // Der Knopf ist waehrend des Speicherns nicht gesperrt
    expect(gesperrt(einreichenKnopf())).toBe(false);
    await klick(einreichenKnopf());
    await act(async () => {
      spaet.erfuellen({ status: 200, body: { data: { success: true } } });
    });
    await ruhe();
    expect(ablauf()).toEqual([`GET ${BASIS}`, `PUT ${BASIS}`, `PUT ${BASIS}`, `POST ${EINREICHEN}`, `POST ${EINREICHEN}`]);
    expect(screen.getByRole("heading", { level: 1, name: "Beurteilung eingereicht" })).toBeTruthy();
  });

  it("übernimmt gespeicherte Angaben und reicht auch ohne Änderung erst nach einem PUT ein", async () => {
    geladen = vollstaendig();
    await zeigeSeite();
    // Vorbelegung in Schritt 1
    expect(feldZu(/^Termin Unterrichtsbesuch/).value).toBe("2027-03-15T09:00");
    expect(screen.getByText(/von HR vorgeschlagen/)).toBeTruthy();
    expect(feldZu("Fach").value).toBe("Mathematik");
    expect(feldZu("Klasse / Lerngruppe").value).toBe("7b");
    expect((screen.getByRole("checkbox", { name: /Befangenheits-Erkl(ä|ae)rung/ }) as HTMLInputElement).checked).toBe(true);

    await bisZurZusammenfassung();
    expect(putAnfragen()).toHaveLength(0);
    await klick(einreichenKnopf());
    expect(ablauf()).toEqual([`GET ${BASIS}`, `PUT ${BASIS}`, `POST ${EINREICHEN}`]);
    expect(anfragen[1].json).toEqual(
      leererStand({
        ratingsData: { u1: 4, u2: 3, z1: 5 },
        scheduledDate: "2027-03-15T09:00:00.000Z",
        fach: "Mathematik",
        klasse: "7b",
        unbiasedConfirmed: true,
        meetsRequirementsManual: true,
        overallReasoning: BEGRUENDUNG,
        beurteilungsgespraechAt: "2027-03-20T11:30:00.000Z",
        beurteilungsgespraechNotes: "Selbsteinschätzung deckt sich weitgehend.",
      }),
    );
    expect(screen.getByRole("heading", { level: 1, name: "Beurteilung eingereicht" })).toBeTruthy();
  });

  it("ohne Verifikations-Token kein Code nach dem Einreichen", async () => {
    geladen = vollstaendig({ verifyToken: null });
    await zeigeSeite();
    await bisZurZusammenfassung();
    expect(screen.queryByText(/CRD-/)).toBeNull();
    await klick(einreichenKnopf());
    expect(screen.getByRole("heading", { level: 1, name: "Beurteilung eingereicht" })).toBeTruthy();
    expect(screen.queryByText(/Verifikations-Code/)).toBeNull();
    expect(screen.queryByText(/CRD-/)).toBeNull();
  });

  it("während des Einreichens ist der Knopf gesperrt; ein zweiter Klick schickt nichts", async () => {
    geladen = vollstaendig();
    const spaet = spaeteAntwort();
    sonderfall = (a) => (a.method === "POST" ? spaet.versprechen : undefined);
    await zeigeSeite();
    await bisZurZusammenfassung();
    await klick(einreichenKnopf());
    expect(postAnfragen()).toHaveLength(1);
    expect(gesperrt(einreichenKnopf())).toBe(true);
    await klick(einreichenKnopf());
    expect(postAnfragen()).toHaveLength(1);
    await act(async () => {
      spaet.erfuellen({ status: 200, body: { data: { success: true } } });
    });
    await ruhe();
    expect(screen.getByRole("heading", { level: 1, name: "Beurteilung eingereicht" })).toBeTruthy();
  });
});

// =============================================
// 3. Sperren und Pflichtangaben
// =============================================

describe("Sperren und Pflichtangaben", () => {
  it("„Weiter“ ist in keinem Schritt gesperrt, auch ohne Angaben (Bestand)", async () => {
    await zeigeSeite();
    for (const schritt of [SCHRITT_1, SCHRITT_2, SCHRITT_3, SCHRITT_4]) {
      expect(aufSchritt(schritt)).toBe(true);
      expect(gesperrt(weiterKnopf())).toBe(false);
      await weiter();
    }
    expect(aufSchritt(SCHRITT_5)).toBe(true);
    expect(putAnfragen()).toHaveLength(0);
  });

  it("Schritt 3 sagt, man komme ohne Urteil nicht weiter — „Weiter“ geht trotzdem (Bestand)", async () => {
    await zeigeSeite();
    await weiter();
    await weiter();
    expect(aufSchritt(SCHRITT_3)).toBe(true);
    expect(
      screen.getByText(
        /Sie m(ü|ue)ssen sowohl ein Gesamturteil treffen als auch die Begr(ü|ue)ndung ausf(ü|ue)llen, bevor Sie zum n(ä|ae)chsten Schritt weitergehen k(ö|oe)nnen\./,
      ),
    ).toBeTruthy();
    // Die Frage zum Urteil steht da; ohne Noten zeigen die Schnitte einen Strich,
    // ohne Begruendung fehlt der Satz „Noch … Zeichen“.
    expect(seitenText()).toMatch(/Erf(ü|ue)llt die Lehrkraft die Anforderungen f(ü|ue)r die Verbeamtung\?/);
    expect(wertZu("Unterricht")).toBe("—");
    expect(wertZu("Zusammenarbeit")).toBe("—");
    expect(screen.getByText(/^0\s*(\/|von)\s*200/)).toBeTruthy();
    expect(screen.queryByText(/Zeichen bis zum Mindestumfang/)).toBeNull();
    await weiter();
    expect(aufSchritt(SCHRITT_4)).toBe(true);
  });

  it("der Hinweis in Schritt 3 verschwindet mit dem Urteil, auch wenn die Begründung fehlt (Bestand)", async () => {
    await zeigeSeite();
    await weiter();
    await weiter();
    await klick(auswahl(/Nein, erf(ü|ue)llt nicht/)[0]);
    expect(screen.queryByText(/Sie m(ü|ue)ssen sowohl ein Gesamturteil treffen/)).toBeNull();
    await warte(800);
    expect(putAnfragen()[0].json).toEqual(leererStand({ meetsRequirementsManual: false }));
  });

  it("Begründung: zählt Zeichen (ohne Rand-Leerzeichen) und nennt, wie viele bis 200 fehlen", async () => {
    await zeigeSeite();
    await weiter();
    await weiter();
    const feld = feldZu(/^Begr(ü|ue)ndung des Gesamturteils/);
    await tippe(feld, "x".repeat(199));
    expect(screen.getByText(/199\s*(\/|von)\s*200/)).toBeTruthy();
    expect(screen.getByText(/Noch 1 Zeichen bis zum Mindestumfang\./)).toBeTruthy();
    await tippe(feld, `  ${"x".repeat(199)}  `);
    expect(screen.getByText(/Noch 1 Zeichen bis zum Mindestumfang\./)).toBeTruthy();
    await tippe(feld, "x".repeat(200));
    expect(screen.getByText(/200\s*(\/|von)\s*200/)).toBeTruthy();
    expect(screen.queryByText(/Zeichen bis zum Mindestumfang/)).toBeNull();
  });

  it("Einreichen ist gesperrt und nennt alle offenen Punkte, solange nichts ausgefüllt ist", async () => {
    await zeigeSeite();
    await bisZurZusammenfassung();
    expect(gesperrt(einreichenKnopf())).toBe(true);
    expect(screen.getByText(/Vor dem Einreichen sind folgende Punkte erforderlich/)).toBeTruthy();
    expect(screen.getByText(/Befangenheits-Erkl(ä|ae)rung best(ä|ae)tigen/)).toBeTruthy();
    expect(screen.getByText(/Alle 3 Kriterien bewerten \(0 bisher\)/)).toBeTruthy();
    expect(screen.getByText(/Gesamturteil \+ Begr(ü|ue)ndung \(mind\. 200 Zeichen\)/)).toBeTruthy();
    expect(screen.getByText(/Beurteilungsgespr(ä|ae)ch dokumentieren/)).toBeTruthy();
    await klick(einreichenKnopf());
    expect(anfragen).toHaveLength(1);
  });

  it("nennt nur, was noch fehlt: hier das Beurteilungsgespräch", async () => {
    geladen = vollstaendig({ beurteilungsgespraechAt: null });
    await zeigeSeite();
    await bisZurZusammenfassung();
    expect(gesperrt(einreichenKnopf())).toBe(true);
    expect(screen.getByText(/Beurteilungsgespr(ä|ae)ch dokumentieren/)).toBeTruthy();
    expect(screen.queryByText(/Befangenheits-Erkl(ä|ae)rung best(ä|ae)tigen/)).toBeNull();
    expect(screen.queryByText(/Kriterien bewerten/)).toBeNull();
    expect(screen.queryByText(/mind\. 200 Zeichen/)).toBeNull();
    // Datum nachtragen (Schritt 4), dann ist Einreichen frei
    await klick(knopf(/Zur(ü|ue)ck/));
    expect(aufSchritt(SCHRITT_4)).toBe(true);
    await tippe(feldZu(/^Datum des Beurteilungsgespr(ä|ae)chs/), "2027-03-20T11:30");
    await weiter();
    expect(gesperrt(einreichenKnopf())).toBe(false);
    expect(screen.queryByText(/folgende Punkte erforderlich/)).toBeNull();
  });

  it("eine Begründung unter 200 Zeichen sperrt das Einreichen", async () => {
    geladen = vollstaendig({ overallReasoning: "x".repeat(199) });
    await zeigeSeite();
    await bisZurZusammenfassung();
    expect(gesperrt(einreichenKnopf())).toBe(true);
    expect(screen.getByText(/Gesamturteil \+ Begr(ü|ue)ndung \(mind\. 200 Zeichen\)/)).toBeTruthy();
  });

  it("fremde Schlüssel in den gespeicherten Noten zählen beim Einreichen als bewertet (Bestand)", async () => {
    // z1 fehlt, dafuer ein Schluessel, den die Vorlage nicht kennt
    geladen = vollstaendig({ ratingsData: { u1: 4, u2: 3, fremd: 2 } });
    await zeigeSeite();
    await weiter();
    // Schritt 2 zaehlt richtig ...
    expect(screen.getByText(/2 von 3 Kriterien bewertet/)).toBeTruthy();
    await weiter();
    await weiter();
    await weiter();
    // ... die Sperre des Einreichens nicht
    expect(gesperrt(einreichenKnopf())).toBe(false);
    expect(screen.queryByText(/Kriterien bewerten/)).toBeNull();
  });
});

// =============================================
// 4. Skalen und Bewertungsbogen
// =============================================

describe("Skalen und Bewertungsbogen", () => {
  /** Accessible names aller Notenknoepfe plus sichtbarer Text — dort stehen die Worte der Skala. */
  function skalenWorte(): string {
    return notenKnoepfe()
      .map((k) => k.getAttribute("aria-label") ?? "")
      .concat(seitenText())
      .join(" ");
  }

  it("zeigt Kategorien und Kriterien nach orderIndex, mit Beschreibung und Rechtsbezug", async () => {
    await zeigeSeite();
    await weiter();
    const namen = screen
      .getAllByText(/^(Unterricht|Zusammenarbeit|Unterrichtsplanung|Unterrichtsdurchführung|Zusammenarbeit im Kollegium)$/)
      .map((el) => el.textContent);
    expect(namen).toEqual(["Unterricht", "Unterrichtsplanung", "Unterrichtsdurchführung", "Zusammenarbeit", "Zusammenarbeit im Kollegium"]);
    expect(screen.getByText("Planung und Durchführung")).toBeTruthy();
    expect(screen.getByText("Methoden und Klassenführung")).toBeTruthy();
    expect(screen.getByText("BRL 6.1 M1")).toBeTruthy();
  });

  it("BRL 1–5: je Kriterium die Noten 5 bis 1, mit den Worten der BRL", async () => {
    await zeigeSeite();
    await weiter();
    const knoepfe = notenKnoepfe();
    expect(knoepfe).toHaveLength(15);
    expect(knoepfe.slice(0, 5).map((k) => k.textContent?.trim())).toEqual(["5", "4", "3", "2", "1"]);
    expect(seitenText()).toMatch(/Bewertungsskala\s*[—–-]\s*BRL 1–5/);
    const worte = skalenWorte();
    for (const wort of [
      "Übertrifft die Anforderungen in besonderem Maße",
      "Übertrifft die Anforderungen",
      "Entspricht den Anforderungen",
      "Entspricht im Allgemeinen noch den Anforderungen",
      "Entspricht nicht den Anforderungen",
    ]) {
      expect(worte).toContain(wort);
    }
  });

  it("Schulnoten 1–6 aus der Vorlage: Noten 1 bis 6 mit Schulnoten-Worten", async () => {
    geladen = daten({ templateSnapshot: vorlage({ scaleType: "SCHULNOTEN_1_6" }) });
    await zeigeSeite();
    await weiter();
    const knoepfe = notenKnoepfe();
    expect(knoepfe).toHaveLength(18);
    expect(knoepfe.slice(0, 6).map((k) => k.textContent?.trim())).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(seitenText()).toMatch(/Bewertungsskala\s*[—–-]\s*Schulnoten 1–6/);
    const worte = skalenWorte();
    for (const wort of ["Sehr gut", "Befriedigend", "Ausreichend", "Mangelhaft", "Ungenügend"]) {
      expect(worte).toContain(wort);
    }
    await klick(note(1, 6));
    await warte(800);
    expect(putAnfragen()[0].json).toMatchObject({ ratingsData: { u2: 6 } });
  });

  it("ohne Skala in der Vorlage gilt die des Bogens; eigene Worte der Vorlage gehen vor", async () => {
    const ohneSkala = vorlage();
    delete ohneSkala.scaleType;
    geladen = daten({
      scaleType: "SCHULNOTEN_1_6",
      templateSnapshot: { ...ohneSkala, scaleLabels: { "1": "Spitze", "2": "Stark", "3": "Solide", "4": "Knapp", "5": "Schwach", "6": "Ungenügend" } },
    });
    await zeigeSeite();
    await weiter();
    expect(notenKnoepfe().slice(0, 6).map((k) => k.textContent?.trim())).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(skalenWorte()).toContain("Spitze");
    expect(skalenWorte()).not.toContain("Sehr gut");
  });

  it("eine neue Note ersetzt die alte desselben Kriteriums", async () => {
    await zeigeSeite();
    await weiter();
    await klick(note(0, 2));
    await klick(note(0, 5));
    expect(screen.getByText(/1 von 3 Kriterien bewertet/)).toBeTruthy();
    await warte(800);
    expect(putAnfragen()).toHaveLength(1);
    expect(putAnfragen()[0].json).toMatchObject({ ratingsData: { u1: 5 } });
  });

  it("ohne Vorlage: Schritt 2 nennt das Fehlen, Einreichen bleibt gesperrt", async () => {
    geladen = daten({ templateSnapshot: null });
    await zeigeSeite();
    await weiter();
    expect(screen.getByText(/Kein Beurteilungs-Template hinterlegt/)).toBeTruthy();
    expect(alleNoten()).toHaveLength(0);
    await weiter();
    await weiter();
    await weiter();
    expect(gesperrt(einreichenKnopf())).toBe(true);
    expect(screen.getByText(/Alle 0 Kriterien bewerten \(0 bisher\)/)).toBeTruthy();
  });

  it("ohne Vorlage haben Schritt 3 und 5 keinen Inhalt, aber ihren Kopf und denselben Hinweis wie Schritt 2", async () => {
    // Bis U5d.4 standen beide ganz ohne Ueberschrift da (Bestand) — eine Ansicht ohne h1.
    geladen = daten({ templateSnapshot: null });
    await zeigeSeite();
    await weiter();
    await weiter();
    expect(aufSchritt(SCHRITT_3)).toBe(false);
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Schritt 3 — Gesamturteil"]);
    expect(screen.getByText("Kein Beurteilungs-Template hinterlegt — bitte HR kontaktieren.")).toBeTruthy();
    expect(weiterKnopf()).toBeTruthy();
    await weiter();
    await weiter();
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Schritt 5 — Zusammenfassung & Einreichen"]);
    expect(screen.getByText("Kein Beurteilungs-Template hinterlegt — bitte HR kontaktieren.")).toBeTruthy();
    expect(einreichenKnopf()).toBeTruthy();
  });
});

// =============================================
// 5. Zusammenfassung
// =============================================

describe("Zusammenfassung (Schritt 5)", () => {
  it("zeigt Lehrkraft, Vorbereitung, Bewertungen, Gesamturteil und Gespräche", async () => {
    geladen = vollstaendig({
      vertrauenslehrkraft: "Tom Vertrauen",
      postReviewAt: "2027-03-16T10:00:00.000Z",
      postReviewNotes: "Stärken besprochen.",
    });
    await zeigeSeite();
    await bisZurZusammenfassung();
    expect(wertZu("Name")).toBe("Lena Beispiel");
    expect(wertZu("Schule")).toBe("Gesamtschule Testhausen");
    expect(wertZu("Beurteilung Nr.")).toBe("2. Unterrichtsbesuch");
    // Datum UND Uhrzeit wie im Feld (Jest rechnet in UTC, deutsche Zeit waere 10:00)
    expect(wertZu("Termin")).toBe("15.03.2027, 09:00");
    expect(wertZu("Fach")).toBe("Mathematik");
    expect(wertZu("Klasse / Lerngruppe")).toBe("7b");
    expect(wertZu("Vertrauenslehrkraft")).toBe("Tom Vertrauen");
    expect(wertZu("Befangenheit")).toMatch(/keine Befangenheit best(ä|ae)tigt/);
    expect(wertZu("Anforderungen")).toMatch(/Erf(ü|ue)llt/);
    expect(wertZu("Begründung")).toBe(BEGRUENDUNG);
    expect(wertZu("Nachbesprechung")).toBe("16.03.2027, 10:00");
    expect(wertZu("Beurteilungsgespräch")).toBe("20.03.2027, 11:30");
    expect(screen.getByText(/2\s*(\/|von)\s*2 bewertet/)).toBeTruthy();
    expect(screen.getByText(/1\s*(\/|von)\s*1 bewertet/)).toBeTruthy();
    // Vorschau des Verifikations-Codes
    expect(seitenText()).toMatch(/einmaligen Verifikations-Code f(ü|ue)r unabh(ä|ae)ngige Dritte/);
    expect(screen.getByText("CRD-ABCD-1234")).toBeTruthy();
  });

  it("leere Angaben: Striche und „noch nicht …“", async () => {
    await zeigeSeite();
    await bisZurZusammenfassung();
    expect(wertZu("Termin")).toBe("—");
    expect(wertZu("Fach")).toBe("—");
    expect(wertZu("Klasse / Lerngruppe")).toBe("—");
    expect(wertZu("Vertrauenslehrkraft")).toBe("—");
    expect(wertZu("Befangenheit")).toMatch(/noch nicht best(ä|ae)tigt/);
    expect(wertZu("Anforderungen")).toMatch(/noch nicht entschieden/);
    expect(wertZu("Nachbesprechung")).toMatch(/nicht dokumentiert/);
    expect(wertZu("Beurteilungsgespräch")).toMatch(/noch nicht dokumentiert/);
    expect(screen.getByText(/0\s*(\/|von)\s*2 bewertet/)).toBeTruthy();
  });

  it("ein getippter Zeitpunkt steht da wie im Feld — ohne Umrechnung, auch kurz vor Mitternacht", async () => {
    await zeigeSeite();
    await tippe(feldZu(/^Termin Unterrichtsbesuch/), "2027-03-15T23:30");
    await bisZurZusammenfassung();
    // Umgerechnet in deutsche Zeit stuende hier „16.03.2027, 00:30“.
    expect(wertZu("Termin")).toBe("15.03.2027, 23:30");
  });

  it("„Nicht erfüllt“, wenn die Anforderungen verneint sind", async () => {
    geladen = vollstaendig({ meetsRequirementsManual: false });
    await zeigeSeite();
    await bisZurZusammenfassung();
    expect(wertZu("Anforderungen")).toMatch(/Nicht erf(ü|ue)llt/);
  });
});

// =============================================
// 6. Rechtstexte
// =============================================

describe("Rechtstexte", () => {
  /** Titel und Zusammenfassung einer Rechtsgrundlage stehen Wort fuer Wort da. */
  function rechtsgrundlageDa(schluessel: string) {
    const ref = LEGAL_REFERENCES[schluessel];
    expect(wortlautDa(ref.title)).toBe(true);
    expect(wortlautDa(ref.summary)).toBe(true);
  }

  it("Schritt 1: Rechtsgrundlagen BRL 8.3 und 4.10 mit Einleitung", async () => {
    await zeigeSeite();
    expect(screen.getAllByText("Rechtsgrundlage").length).toBeGreaterThan(0);
    expect(wortlautDa("Diese Vorbereitung ist Pflichtbestandteil jeder dienstlichen Beurteilung an Ersatzschulen NRW.")).toBe(true);
    rechtsgrundlageDa("BRL_8_3");
    rechtsgrundlageDa("BRL_4_10");
  });

  it("Fuß: Hinweis zur Übertragung und Verarbeitung Wort für Wort", async () => {
    await zeigeSeite();
    expect(wortlautDa("Ihre Eingaben werden verschlüsselt übertragen und gemäß DSGVO verarbeitet.")).toBe(true);
    await bisZurZusammenfassung();
    expect(wortlautDa("Ihre Eingaben werden verschlüsselt übertragen und gemäß DSGVO verarbeitet.")).toBe(true);
  });

  it("Schritt 1: Befangenheits-Erklärung Wort für Wort am Ankreuzfeld", async () => {
    await zeigeSeite();
    const feld = screen.getByRole("checkbox", { name: /Befangenheits-Erkl(ä|ae)rung/ });
    const name = (feld.getAttribute("aria-label") ?? feld.closest("label")?.textContent ?? "").replace(/\s+/g, " ");
    const beschriftung = name || seitenText();
    expect(beschriftung).toContain(
      "Befangenheits-Erklärung (Pflichtfeld): Ich bestätige hiermit, dass keine Gründe für eine Befangenheit gegenüber der zu beurteilenden Lehrkraft vorliegen. Mir ist keine persönliche, verwandtschaftliche oder wirtschaftliche Beziehung bekannt, die meine Objektivität beeinträchtigen könnte (BRL Nr. 4.10).",
    );
  });

  it("Schritt 1: Hinweis zur Vertrauenslehrkraft", async () => {
    await zeigeSeite();
    expect(
      satzDa(
        "Auf Wunsch der zu beurteilenden Person darf eine Lehrkraft des Vertrauens beim Unterrichtsbesuch und beim Beurteilungsgespräch anwesend sein und Stellung nehmen (BRL Nr. 8.3).",
      ),
    ).toBe(true);
  });

  it("Schritt 2: Rechtsgrundlagen BRL 6.1 und 7.3", async () => {
    await zeigeSeite();
    await weiter();
    rechtsgrundlageDa("BRL_6_1");
    rechtsgrundlageDa("BRL_7_3");
  });

  it("Schritt 3: Rechtsgrundlagen BRL 7.5, Art. 33 GG und § 9 BeamtStG mit Einleitung", async () => {
    await zeigeSeite();
    await weiter();
    await weiter();
    expect(
      wortlautDa(
        "Das Gesamturteil ist eine Wertung der Gesamtpersönlichkeit nach Eignung, Befähigung und fachlicher Leistung. Es ist schriftlich zu begründen.",
      ),
    ).toBe(true);
    rechtsgrundlageDa("BRL_7_5");
    rechtsgrundlageDa("Art_33_2_GG");
    rechtsgrundlageDa("BeamtStG_9");
    expect(seitenText()).toMatch(/Ihr Urteil ist KEIN arithmetisches Mittel\./);
  });

  it("Schritt 4: Rechtsgrundlagen BRL 9.1 und 10.1, Pflichtsatz zum Beurteilungsgespräch", async () => {
    await zeigeSeite();
    await weiter();
    await weiter();
    await weiter();
    rechtsgrundlageDa("BRL_9_1");
    rechtsgrundlageDa("BRL_10_1");
    expect(
      satzDa(
        "Pflichtfeld: Vor Abfassung der Beurteilung ist zwingend ein Beurteilungsgespräch mit der Lehrkraft zu führen (BRL Nr. 10.1). Auf Wunsch kann eine Vertrauenslehrkraft anwesend sein.",
      ),
    ).toBe(true);
    expect(
      satzDa(
        "Bei Probezeit-Beurteilungen ist die Nachbesprechung zeitnah zu führen (BRL Nr. 9.1). Optional, aber dringend empfohlen.",
      ),
    ).toBe(true);
  });

  it("Schritt 5: § 92 LBG NRW mit Einleitung zur Gegenäußerung", async () => {
    await zeigeSeite();
    await bisZurZusammenfassung();
    expect(
      wortlautDa(
        "Nach dem Einreichen wird die Beurteilung der Lehrkraft zur Bekanntgabe vorgelegt. Die Lehrkraft hat das Recht auf eine Gegenäußerung.",
      ),
    ).toBe(true);
    rechtsgrundlageDa("LBG_92_1");
    expect(seitenText()).toMatch(/Nach dem Einreichen kann die Beurteilung nicht mehr ver(ä|ae)ndert werden\./);
  });
});

// =============================================
// 7. Fehler
// =============================================

describe("Fehler", () => {
  it("Speichern scheitert mit Text des Servers: Meldung erscheint, der Bogen bleibt; das nächste Speichern räumt sie ab", async () => {
    sonderfall = (a) => (a.method === "PUT" ? { status: 400, body: { error: "Keine Daten zum Speichern" } } : undefined);
    await zeigeSeite();
    await tippe(feldZu("Fach"), "Sport");
    await warte(800);
    expect(screen.getAllByText("Keine Daten zum Speichern").length).toBeGreaterThan(0);
    expect(aufSchritt(SCHRITT_1)).toBe(true);
    expect(feldZu("Fach").value).toBe("Sport");
    sonderfall = null;
    await tippe(feldZu("Fach"), "Sport und Gesundheit");
    await warte(800);
    expect(putAnfragen()).toHaveLength(2);
    expect(screen.queryAllByText("Keine Daten zum Speichern")).toHaveLength(0);
    expect(screen.getAllByText(/Gespeichert/).length).toBeGreaterThan(0);
  });

  it("Speichern scheitert ohne Text: „Fehler beim Speichern“", async () => {
    sonderfall = (a) => (a.method === "PUT" ? { status: 500, body: {} } : undefined);
    await zeigeSeite();
    await tippe(feldZu("Fach"), "Sport");
    await warte(800);
    expect(screen.getAllByText(/Fehler beim Speichern/).length).toBeGreaterThan(0);
  });

  it("Speichern ohne Netz: der Text des Browsers erscheint roh (Bestand)", async () => {
    sonderfall = (a) => (a.method === "PUT" ? new TypeError("Failed to fetch") : undefined);
    await zeigeSeite();
    await tippe(feldZu("Fach"), "Sport");
    await warte(800);
    expect(screen.getAllByText("Failed to fetch").length).toBeGreaterThan(0);
  });

  it("Einreichen scheitert mit Text des Servers: Meldung roh, der Bogen bleibt, ein zweiter Versuch geht", async () => {
    geladen = vollstaendig();
    const text = "Bitte dokumentieren Sie in Schritt 4 das Beurteilungsgespraech mit der Lehrkraft (BRL Nr. 10.1).";
    sonderfall = (a) => (a.method === "POST" ? { status: 400, body: { error: text } } : undefined);
    await zeigeSeite();
    await bisZurZusammenfassung();
    await klick(einreichenKnopf());
    expect(screen.getAllByText(text).length).toBeGreaterThan(0);
    expect(aufSchritt(SCHRITT_5)).toBe(true);
    expect(gesperrt(einreichenKnopf())).toBe(false);
    expect(screen.queryByRole("heading", { name: "Beurteilung eingereicht" })).toBeNull();
    // Der Fehler des Einreichens bleibt stehen (kein Zeitgeber)
    await warte(6000);
    expect(screen.getAllByText(text).length).toBeGreaterThan(0);
    sonderfall = null;
    await klick(einreichenKnopf());
    expect(ablauf()).toEqual([`GET ${BASIS}`, `PUT ${BASIS}`, `POST ${EINREICHEN}`, `PUT ${BASIS}`, `POST ${EINREICHEN}`]);
    expect(screen.getByRole("heading", { level: 1, name: "Beurteilung eingereicht" })).toBeTruthy();
  });

  it("Einreichen scheitert ohne Text: „Fehler beim Einreichen“", async () => {
    geladen = vollstaendig();
    sonderfall = (a) => (a.method === "POST" ? { status: 500, body: {} } : undefined);
    await zeigeSeite();
    await bisZurZusammenfassung();
    await klick(einreichenKnopf());
    expect(screen.getAllByText(/Fehler beim Einreichen/).length).toBeGreaterThan(0);
    expect(aufSchritt(SCHRITT_5)).toBe(true);
  });

  it("Einreichen ohne Netz: der Text des Browsers erscheint roh (Bestand)", async () => {
    geladen = vollstaendig();
    sonderfall = (a) => (a.method === "POST" ? new TypeError("Failed to fetch") : undefined);
    await zeigeSeite();
    await bisZurZusammenfassung();
    await klick(einreichenKnopf());
    expect(screen.getAllByText("Failed to fetch").length).toBeGreaterThan(0);
    expect(aufSchritt(SCHRITT_5)).toBe(true);
  });

  it("schon eingereicht (410) beim Einreichen: roher Text des Servers, die Seite bleibt im Bogen (Bestand)", async () => {
    geladen = vollstaendig();
    sonderfall = (a) =>
      a.method === "POST" ? { status: 410, body: { error: "Diese Beurteilung wurde bereits eingereicht" } } : undefined;
    await zeigeSeite();
    await bisZurZusammenfassung();
    await klick(einreichenKnopf());
    expect(screen.getAllByText("Diese Beurteilung wurde bereits eingereicht").length).toBeGreaterThan(0);
    expect(aufSchritt(SCHRITT_5)).toBe(true);
  });

  it("scheitert das Speichern vor dem Einreichen, wird trotzdem eingereicht (Bestand)", async () => {
    geladen = vollstaendig();
    sonderfall = (a) => (a.method === "PUT" ? { status: 500, body: { error: "Speicher nicht erreichbar" } } : undefined);
    await zeigeSeite();
    await bisZurZusammenfassung();
    await klick(einreichenKnopf());
    expect(ablauf()).toEqual([`GET ${BASIS}`, `PUT ${BASIS}`, `POST ${EINREICHEN}`]);
    expect(screen.getByRole("heading", { level: 1, name: "Beurteilung eingereicht" })).toBeTruthy();
    expect(screen.queryAllByText("Speicher nicht erreichbar")).toHaveLength(0);
  });
});

// =============================================
// 8. Referenz
// =============================================

describe("Referenz", () => {
  function referenz(teil: Partial<AssessmentData> = {}): AssessmentData {
    return daten({ assessmentType: "REFERENZ", templateSnapshot: null, scaleType: null, ...teil });
  }

  function alleJa(): Record<string, string> {
    return Object.fromEntries(REFERENZ_QUESTIONS.map((q) => [q.id, "Ja"]));
  }

  it("zeigt Überschrift, Einleitung, die zwölf Prüfpunkte mit Ja/Nein/Teilweise und die Gemeinde-Referenz", async () => {
    geladen = referenz();
    await zeigeSeite();
    expect(screen.getByRole("heading", { name: /Referenz f(ü|ue)r Lena Beispiel/ })).toBeTruthy();
    expect(seitenText()).toMatch(/Bitte beantworten Sie die 12 Pr(ü|ue)fpunkte und geben Sie eine Gemeinde-Referenz ab\./);
    for (const frage of REFERENZ_QUESTIONS) {
      expect(screen.getByText(frage.label)).toBeTruthy();
    }
    expect(auswahl(/^Ja$/)).toHaveLength(12);
    expect(auswahl(/^Nein$/)).toHaveLength(12);
    expect(auswahl(/^Teilweise$/)).toHaveLength(12);
    expect(feldZu("Gemeinde-Referenz").tagName).toBe("TEXTAREA");
    expect(seitenText()).toMatch(
      /Bitte geben Sie eine ausf(ü|ue)hrliche Referenz (ü|ue)ber die Gemeindemitgliedschaft und das Engagement der Lehrkraft ab\./,
    );
    // kein Schritt-Assistent
    expect(screen.queryByRole("button", { name: /^Weiter/ })).toBeNull();
    expect(aufSchritt(SCHRITT_1)).toBe(false);
  });

  it("das Feld „Welcher Bereich?“ erscheint erst mit einer Antwort zur Mitarbeit in der Gemeinde", async () => {
    geladen = referenz();
    await zeigeSeite();
    expect(screen.queryByPlaceholderText(/Welcher Bereich/)).toBeNull();
    expect(screen.queryByLabelText(/Welcher Bereich/)).toBeNull();
    await klick(auswahl(/^Teilweise$/)[11]);
    const bereich = screen.queryByPlaceholderText(/Welcher Bereich/) ?? screen.getByLabelText(/Welcher Bereich/);
    await tippe(bereich, "Jugendarbeit");
    expect((bereich as HTMLInputElement).value).toBe("Jugendarbeit");
  });

  it("Einreichen erst, wenn alle zwölf Punkte beantwortet sind und die Gemeinde-Referenz da ist", async () => {
    geladen = referenz();
    await zeigeSeite();
    expect(gesperrt(referenzKnopf())).toBe(true);
    for (let i = 0; i < 12; i++) await klick(auswahl(/^Ja$/)[i]);
    expect(gesperrt(referenzKnopf())).toBe(true);
    await tippe(feldZu("Gemeinde-Referenz"), "   ");
    expect(gesperrt(referenzKnopf())).toBe(true);
    await klick(referenzKnopf());
    expect(postAnfragen()).toHaveLength(0);
    await tippe(feldZu("Gemeinde-Referenz"), "Engagiert im Lobpreisteam der Gemeinde.");
    expect(gesperrt(referenzKnopf())).toBe(false);
  });

  it("zeigt die Einrichtung über dem Formular", async () => {
    geladen = referenz();
    await zeigeSeite();
    expect(screen.getAllByText(/Gesamtschule Testhausen/).length).toBeGreaterThan(0);
  });

  it("speichert 800 ms nach der LETZTEN Änderung, gesammelt in einem Aufruf", async () => {
    geladen = referenz();
    await zeigeSeite();
    await klick(auswahl(/^Ja$/)[0]);
    await warte(500);
    await klick(auswahl(/^Nein$/)[1]);
    await warte(799);
    expect(putAnfragen()).toHaveLength(0);
    await warte(1);
    expect(putAnfragen()).toHaveLength(1);
    // Inhalt: der Stand vor der letzten Aenderung (Bestand, siehe naechster Test)
    expect(putAnfragen()[0].json).toEqual({ referenceData: { andachtsbesuch: "Ja" }, gemeindeReferenz: "" });
  });

  it("auch die Gemeinde-Referenz speichert entprellt — mit dem Stand vor dem letzten Tastendruck (Bestand)", async () => {
    geladen = referenz();
    await zeigeSeite();
    await tippe(feldZu("Gemeinde-Referenz"), "Aktiv");
    await tippe(feldZu("Gemeinde-Referenz"), "Aktiv im Chor");
    await warte(800);
    expect(putAnfragen()).toHaveLength(1);
    expect(putAnfragen()[0].json).toEqual({ referenceData: {}, gemeindeReferenz: "Aktiv" });
  });

  it("zeigt während des Speicherns einen Hinweis", async () => {
    geladen = referenz();
    const spaet = spaeteAntwort();
    sonderfall = (a) => (a.method === "PUT" ? spaet.versprechen : undefined);
    await zeigeSeite();
    expect(screen.queryAllByText(/Speichere|Wird gespeichert/)).toHaveLength(0);
    await klick(auswahl(/^Ja$/)[0]);
    await warte(800);
    expect(screen.getAllByText(/Speichere|Wird gespeichert/).length).toBeGreaterThan(0);
    await act(async () => {
      spaet.erfuellen({ status: 200, body: { data: { success: true } } });
    });
    await ruhe();
    expect(screen.queryAllByText(/Speichere|Wird gespeichert/)).toHaveLength(0);
  });

  it("PUT schickt JSON mit Content-Type", async () => {
    geladen = referenz();
    await zeigeSeite();
    await klick(auswahl(/^Ja$/)[0]);
    await warte(800);
    const put = rohAufrufe().find(([, init]) => init?.method === "PUT");
    expect(put?.[0]).toBe(BASIS);
    expect(kopfWert(put?.[1], "Content-Type")).toBe("application/json");
  });

  it("während des Einreichens ist der Knopf gesperrt; ein zweiter Klick schickt nichts", async () => {
    geladen = referenz({ referenceData: alleJa(), gemeindeReferenz: "Aktiv im Kindergottesdienst." });
    const spaet = spaeteAntwort();
    sonderfall = (a) => (a.method === "POST" ? spaet.versprechen : undefined);
    await zeigeSeite();
    await klick(referenzKnopf());
    expect(postAnfragen()).toHaveLength(1);
    expect(gesperrt(referenzKnopf())).toBe(true);
    await klick(referenzKnopf());
    expect(postAnfragen()).toHaveLength(1);
    await act(async () => {
      spaet.erfuellen({ status: 200, body: { data: { success: true } } });
    });
    await ruhe();
    expect(screen.getByRole("heading", { level: 1, name: "Referenz eingereicht" })).toBeTruthy();
  });

  it("ein zweiter Klick, während vor dem Einreichen noch gespeichert wird, reicht doppelt ein (Bestand)", async () => {
    geladen = referenz({ referenceData: alleJa(), gemeindeReferenz: "Aktiv im Kindergottesdienst." });
    const spaet = spaeteAntwort();
    let erster = true;
    sonderfall = (a) => {
      if (a.method !== "PUT" || !erster) return undefined;
      erster = false;
      return spaet.versprechen;
    };
    await zeigeSeite();
    await klick(referenzKnopf());
    expect(gesperrt(referenzKnopf())).toBe(false);
    await klick(referenzKnopf());
    await act(async () => {
      spaet.erfuellen({ status: 200, body: { data: { success: true } } });
    });
    await ruhe();
    expect(ablauf()).toEqual([`GET ${BASIS}`, `PUT ${BASIS}`, `PUT ${BASIS}`, `POST ${EINREICHEN}`, `POST ${EINREICHEN}`]);
    expect(screen.getByRole("heading", { level: 1, name: "Referenz eingereicht" })).toBeTruthy();
  });

  it("scheitert das Speichern vor dem Einreichen, wird trotzdem eingereicht (Bestand)", async () => {
    geladen = referenz({ referenceData: alleJa(), gemeindeReferenz: "Aktiv im Kindergottesdienst." });
    sonderfall = (a) => (a.method === "PUT" ? { status: 500, body: { error: "Speicher nicht erreichbar" } } : undefined);
    await zeigeSeite();
    await klick(referenzKnopf());
    expect(ablauf()).toEqual([`GET ${BASIS}`, `PUT ${BASIS}`, `POST ${EINREICHEN}`]);
    expect(screen.getByRole("heading", { level: 1, name: "Referenz eingereicht" })).toBeTruthy();
  });

  it("Einreichen ohne Netz: der Text des Browsers erscheint roh, der Fehler bleibt stehen (Bestand)", async () => {
    geladen = referenz({ referenceData: alleJa(), gemeindeReferenz: "Aktiv im Kindergottesdienst." });
    sonderfall = (a) => (a.method === "POST" ? new TypeError("Failed to fetch") : undefined);
    await zeigeSeite();
    await klick(referenzKnopf());
    expect(screen.getAllByText("Failed to fetch").length).toBeGreaterThan(0);
    await warte(6000);
    expect(screen.getAllByText("Failed to fetch").length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: /Referenz f(ü|ue)r Lena Beispiel/ })).toBeTruthy();
  });

  it("Speichern ohne Netz: der Text des Browsers erscheint roh (Bestand)", async () => {
    geladen = referenz();
    sonderfall = (a) => (a.method === "PUT" ? new TypeError("Failed to fetch") : undefined);
    await zeigeSeite();
    await klick(auswahl(/^Ja$/)[0]);
    await warte(800);
    expect(screen.getAllByText("Failed to fetch").length).toBeGreaterThan(0);
  });

  it("das Zwischenspeichern schickt den Stand VOR der letzten Änderung (Bestand)", async () => {
    geladen = referenz();
    await zeigeSeite();
    await klick(auswahl(/^Ja$/)[0]);
    await warte(800);
    expect(putAnfragen()).toHaveLength(1);
    expect(putAnfragen()[0]).toEqual({ url: BASIS, method: "PUT", json: { referenceData: {}, gemeindeReferenz: "" } });
    await klick(auswahl(/^Nein$/)[1]);
    await warte(800);
    expect(putAnfragen()[1].json).toEqual({ referenceData: { andachtsbesuch: "Ja" }, gemeindeReferenz: "" });
  });

  it("Einreichen speichert erst den vollständigen Stand (PUT), dann POST …/submit; danach „Referenz eingereicht“", async () => {
    geladen = referenz();
    await zeigeSeite();
    for (let i = 0; i < 11; i++) await klick(auswahl(/^Ja$/)[i]);
    await klick(auswahl(/^Teilweise$/)[11]);
    const bereich = screen.queryByPlaceholderText(/Welcher Bereich/) ?? screen.getByLabelText(/Welcher Bereich/);
    await tippe(bereich, "Jugendarbeit");
    await tippe(feldZu("Gemeinde-Referenz"), "Engagiert im Lobpreisteam der Gemeinde.");
    await klick(referenzKnopf());
    const erwartet = {
      ...Object.fromEntries(REFERENZ_QUESTIONS.slice(0, 11).map((q) => [q.id, "Ja"])),
      "mitarbeit-gemeinde": "Teilweise",
      "mitarbeit-gemeinde_detail": "Jugendarbeit",
    };
    const puts = putAnfragen();
    expect(puts[puts.length - 1].json).toEqual({
      referenceData: erwartet,
      gemeindeReferenz: "Engagiert im Lobpreisteam der Gemeinde.",
    });
    expect(anfragen[anfragen.length - 2].method).toBe("PUT");
    expect(anfragen[anfragen.length - 1]).toEqual({ url: EINREICHEN, method: "POST", json: null });
    expect(screen.getByRole("heading", { level: 1, name: "Referenz eingereicht" })).toBeTruthy();
    // Im Rahmen „Referenz“, darunter die Einrichtung
    expect(screen.getByText("Referenz")).toBeTruthy();
    expect(screen.getAllByText(/Gesamtschule Testhausen/).length).toBeGreaterThan(0);
    expect(screen.getByText("CRD-ABCD-1234")).toBeTruthy();
  });

  it("der Dank nach der Referenz spricht von „Beurteilung“ (Bestand)", async () => {
    geladen = referenz({ referenceData: alleJa(), gemeindeReferenz: "Aktiv im Kindergottesdienst." });
    await zeigeSeite();
    await klick(referenzKnopf());
    expect(seitenText()).toMatch(/Vielen Dank f(ü|ue)r Ihre Beurteilung von Lena Beispiel\./);
  });

  it("übernimmt gespeicherte Antworten: Einreichen sofort frei, PUT mit dem geladenen Stand", async () => {
    geladen = referenz({ referenceData: alleJa(), gemeindeReferenz: "Aktiv im Kindergottesdienst." });
    await zeigeSeite();
    expect(feldZu("Gemeinde-Referenz").value).toBe("Aktiv im Kindergottesdienst.");
    expect(gesperrt(referenzKnopf())).toBe(false);
    await klick(referenzKnopf());
    expect(ablauf()).toEqual([`GET ${BASIS}`, `PUT ${BASIS}`, `POST ${EINREICHEN}`]);
    expect(anfragen[1].json).toEqual({ referenceData: alleJa(), gemeindeReferenz: "Aktiv im Kindergottesdienst." });
  });

  it("Einreichen scheitert mit Text des Servers: Meldung roh, das Formular bleibt", async () => {
    geladen = referenz({ referenceData: alleJa(), gemeindeReferenz: "Aktiv im Kindergottesdienst." });
    sonderfall = (a) =>
      a.method === "POST" ? { status: 400, body: { error: "Bitte geben Sie die Gemeinde-Referenz an." } } : undefined;
    await zeigeSeite();
    await klick(referenzKnopf());
    expect(screen.getAllByText("Bitte geben Sie die Gemeinde-Referenz an.").length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: /Referenz f(ü|ue)r Lena Beispiel/ })).toBeTruthy();
    expect(gesperrt(referenzKnopf())).toBe(false);
  });

  it("Einreichen scheitert ohne Text: „Fehler beim Einreichen“", async () => {
    geladen = referenz({ referenceData: alleJa(), gemeindeReferenz: "Aktiv im Kindergottesdienst." });
    sonderfall = (a) => (a.method === "POST" ? { status: 500, body: {} } : undefined);
    await zeigeSeite();
    await klick(referenzKnopf());
    expect(screen.getAllByText(/Fehler beim Einreichen/).length).toBeGreaterThan(0);
  });

  it("Speichern scheitert mit Text des Servers: Meldung erscheint", async () => {
    geladen = referenz();
    sonderfall = (a) =>
      a.method === "PUT" ? { status: 400, body: { error: "Ungueltiger Request-Body" } } : undefined;
    await zeigeSeite();
    await klick(auswahl(/^Ja$/)[0]);
    await warte(800);
    expect(screen.getAllByText("Ungueltiger Request-Body").length).toBeGreaterThan(0);
  });

  it("Speichern scheitert ohne Text: „Fehler beim Speichern“", async () => {
    geladen = referenz();
    sonderfall = (a) => (a.method === "PUT" ? { status: 500, body: {} } : undefined);
    await zeigeSeite();
    await klick(auswahl(/^Ja$/)[0]);
    await warte(800);
    expect(screen.getAllByText(/Fehler beim Speichern/).length).toBeGreaterThan(0);
  });
});

// =============================================
// 9. Struktur heute (darf sich beim Umbau aendern; seit U5d.4 nachgezogen)
// =============================================

describe("Struktur heute (darf beim Umbau angepasst werden)", () => {
  it("„Zurück“ ist auf Schritt 1 nicht bedienbar", async () => {
    await zeigeSeite();
    const zurueck = screen.queryByRole("button", { name: /Zur(ü|ue)ck/ });
    expect(zurueck === null || gesperrt(zurueck)).toBe(true);
  });

  it("der Fortschritt springt zu jedem Schritt, auch zu noch nicht erreichten, und speichert vorher", async () => {
    await zeigeSeite();
    await tippe(feldZu("Fach"), "Chemie");
    await klick(knopf("Alle Schritte"));
    await klick(knopf(/^Einreichen/));
    expect(aufSchritt(SCHRITT_5)).toBe(true);
    expect(putAnfragen()).toHaveLength(1);
    expect(putAnfragen()[0].json).toEqual(leererStand({ fach: "Chemie" }));
    await klick(knopf("Alle Schritte"));
    await klick(knopf(/^Gesamturteil/));
    expect(aufSchritt(SCHRITT_3)).toBe(true);
    // Der Fokus bleibt bei der Navigation (der gewaehlte Knopf verschwindet mit der Liste).
    expect(document.activeElement).toBe(knopf("Alle Schritte"));
  });

  it("„Alle Schritte“ nennt je Schritt „erledigt“ oder „offen“ aus der Prüfung des Schritts, nicht aus dem Besuch", async () => {
    await zeigeSeite();
    await klick(knopf("Alle Schritte"));
    await klick(knopf(/^Einreichen/));
    await klick(knopf("Alle Schritte"));
    // Nach dem Sprung nach vorn ist nichts davor „erledigt“
    expect(knopf(/^Vorbereitung/).textContent).toMatch(/offen$/);
    expect(knopf(/^Gespr(ä|ae)ch/).textContent).toMatch(/offen$/);
    expect(knopf(/^Einreichen/).textContent).toMatch(/aktuell$/);
  });

  it("„Alle Schritte“: fertige Schritte heißen „erledigt“, der offene Rest „offen“ — je Schritt", async () => {
    geladen = vollstaendig({ beurteilungsgespraechAt: null });
    await zeigeSeite();
    await klick(knopf("Alle Schritte"));
    expect(knopf(/^Vorbereitung/).textContent).toMatch(/aktuell$/);
    expect(knopf(/^Beobachtung/).textContent).toMatch(/erledigt$/);
    expect(knopf(/^Gesamturteil/).textContent).toMatch(/erledigt$/);
    expect(knopf(/^Gespr(ä|ae)ch/).textContent).toMatch(/offen$/);
    expect(knopf(/^Einreichen/).textContent).toMatch(/offen$/);
    await klick(knopf(/^Einreichen/));
    await klick(knopf("Alle Schritte"));
    expect(knopf(/^Vorbereitung/).textContent).toMatch(/erledigt$/);
  });

  it("nach einem gescheiterten Speichern sagt der Kopf „Nicht gespeichert“, bis das nächste Speichern gelingt", async () => {
    await zeigeSeite();
    await tippe(feldZu("Fach"), "Sport");
    await warte(800);
    expect(screen.getByRole("status").textContent).toMatch(/^Gespeichert/);
    sonderfall = (a) => (a.method === "PUT" ? { status: 500, body: {} } : undefined);
    await tippe(feldZu("Fach"), "Sport und Spiel");
    await warte(800);
    expect(screen.getByRole("status").textContent).toBe("Nicht gespeichert");
    sonderfall = null;
    await tippe(feldZu("Fach"), "Sport und Gesundheit");
    await warte(800);
    expect(screen.getByRole("status").textContent).toMatch(/^Gespeichert/);
  });

  it("die Überschrift des Schritts ist die h1; Kategorien stehen als h2 darunter", async () => {
    await zeigeSeite();
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Schritt 1 — Vorbereitung"]);
    await weiter();
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Schritt 2 — Beobachtung"]);
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Rechtsgrundlage",
      "Unterricht",
      "Zusammenarbeit",
    ]);
    expect(screen.queryAllByRole("heading", { level: 3 })).toHaveLength(0);
  });

  it("die gewählte Note ist hörbar: Auswahlknopf mit aria-checked", async () => {
    await zeigeSeite();
    await weiter();
    await klick(note(0, 4));
    expect(note(0, 4).getAttribute("aria-checked")).toBe("true");
    expect(note(0, 5).getAttribute("aria-checked")).toBe("false");
    expect(note(1, 4).getAttribute("aria-checked")).toBe("false");
  });
});

// =============================================
// 10. Bausteine und Barrierefreiheit (U5d.4)
// =============================================

describe("Bausteine und Barrierefreiheit (U5d.4)", () => {
  function referenz(teil: Partial<AssessmentData> = {}): AssessmentData {
    return daten({ assessmentType: "REFERENZ", templateSnapshot: null, scaleType: null, ...teil });
  }

  /** Alle Ueberschriften in Dokumentreihenfolge: genau eine h1 zuerst, danach nie ein Sprung nach unten um mehr als eine Ebene. */
  function ueberschriftenOhneSprung() {
    const ebenen = screen.getAllByRole("heading").map((h) => Number(h.tagName.slice(1)));
    expect(ebenen.filter((e) => e === 1)).toHaveLength(1);
    expect(ebenen[0]).toBe(1);
    for (let i = 1; i < ebenen.length; i++) expect(ebenen[i]).toBeLessThanOrEqual(ebenen[i - 1] + 1);
  }

  it("genau eine h1 je Ansicht, Ebenen ohne Sprung — alle fünf Schritte, Fehler und Dank", async () => {
    geladen = vollstaendig();
    sonderfall = (a) => (a.method === "POST" ? { status: 400, body: { error: "Gerade nicht möglich" } } : undefined);
    await zeigeSeite();
    for (const titel of [
      "Schritt 1 — Vorbereitung",
      "Schritt 2 — Beobachtung",
      "Schritt 3 — Gesamturteil",
      "Schritt 4 — Nachbesprechung & Beurteilungsgespräch",
    ]) {
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(titel);
      ueberschriftenOhneSprung();
      await weiter();
    }
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Schritt 5 — Zusammenfassung & Einreichen");
    ueberschriftenOhneSprung();
    // Fehler: der Hinweis steht unter der h1
    await klick(einreichenKnopf());
    expect(screen.getByRole("alert")).toBeTruthy();
    ueberschriftenOhneSprung();
    sonderfall = null;
    await klick(einreichenKnopf());
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Beurteilung eingereicht");
    ueberschriftenOhneSprung();
  });

  it("Referenz: genau eine h1, Ebenen ohne Sprung — auch mit Fehler und nach dem Einreichen", async () => {
    geladen = referenz({ referenceData: Object.fromEntries(REFERENZ_QUESTIONS.map((q) => [q.id, "Ja"])), gemeindeReferenz: "Aktiv im Chor." });
    sonderfall = (a) => (a.method === "POST" ? { status: 400, body: { error: "Gerade nicht möglich" } } : undefined);
    await zeigeSeite();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Referenz für Lena Beispiel");
    ueberschriftenOhneSprung();
    await klick(referenzKnopf());
    expect(screen.getByRole("alert")).toBeTruthy();
    ueberschriftenOhneSprung();
    sonderfall = null;
    await klick(referenzKnopf());
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Referenz eingereicht");
    ueberschriftenOhneSprung();
  });

  it("der Stand steht in Worten im Fortschritt; der Status-Stepper im Kopf entfällt (F12)", async () => {
    await zeigeSeite();
    expect(screen.getByText("Schritt 1 von 5 · Vorbereitung")).toBeTruthy();
    expect(screen.queryByLabelText("Workflow-Status")).toBeNull();
    expect(screen.queryByText("Angefordert")).toBeNull();
    await weiter();
    expect(screen.getByText("Schritt 2 von 5 · Beobachtung")).toBeTruthy();
    expect(screen.getByText("0 von 3 Kriterien bewertet")).toBeTruthy();
  });

  it("Noten: je Kriterium eine benannte Auswahlgruppe; Zahl und Wort sind hörbar, ohne Ampel", async () => {
    await zeigeSeite();
    await weiter();
    const gruppe = screen.getByRole("radiogroup", { name: "Unterrichtsplanung" });
    expect(screen.getByRole("radiogroup", { name: "Unterrichtsdurchführung" })).toBeTruthy();
    expect(screen.getByRole("radiogroup", { name: "Zusammenarbeit im Kollegium" })).toBeTruthy();
    const namen = within(gruppe).getAllByRole("radio").map((r) => r.getAttribute("aria-label"));
    expect(namen).toEqual([
      "Note 5: Übertrifft die Anforderungen in besonderem Maße",
      "Note 4: Übertrifft die Anforderungen",
      "Note 3: Entspricht den Anforderungen",
      "Note 2: Entspricht im Allgemeinen noch den Anforderungen",
      "Note 1: Entspricht nicht den Anforderungen",
    ]);
    await klick(within(gruppe).getByRole("radio", { name: /^Note 2:/ }));
    expect(within(gruppe).getByRole("radio", { name: /^Note 2:/ }).getAttribute("aria-checked")).toBe("true");
    // Neutral: keine Ampelfarbe an der gewaehlten Note
    expect(within(gruppe).getByRole("radio", { name: /^Note 2:/ }).className).not.toMatch(/credo-|orange/);
    // Je Kategorie der Stand in Worten
    expect(screen.getByText("1 von 2 bewertet")).toBeTruthy();
    expect(screen.getByText("0 von 1 bewertet")).toBeTruthy();
  });

  it("Gesamturteil: benannte Auswahlgruppe Ja/Nein, die Wahl ist hörbar", async () => {
    await zeigeSeite();
    await weiter();
    await weiter();
    const gruppe = screen.getByRole("group", { name: "Erfüllt die Lehrkraft die Anforderungen für die Verbeamtung?" });
    const ja = within(gruppe).getByRole("radio", { name: "Ja, erfüllt die Anforderungen" });
    const nein = within(gruppe).getByRole("radio", { name: "Nein, erfüllt nicht" });
    expect(ja).toBeRequired();
    expect((ja as HTMLInputElement).checked).toBe(false);
    await klick(nein);
    expect((nein as HTMLInputElement).checked).toBe(true);
    expect((ja as HTMLInputElement).checked).toBe(false);
  });

  it("Referenz: je Prüfpunkt eine benannte Auswahlgruppe Ja/Nein/Teilweise mit eigenem Namen", async () => {
    geladen = referenz();
    await zeigeSeite();
    const gruppe = screen.getByRole("group", { name: "1 Regelmäßiger Andachtsbesuch" });
    expect(within(gruppe).getAllByRole("radio").map((r) => r.getAttribute("name"))).toEqual([
      "referenz-andachtsbesuch",
      "referenz-andachtsbesuch",
      "referenz-andachtsbesuch",
    ]);
    const teilweise = within(gruppe).getByRole("radio", { name: "Teilweise" });
    await klick(teilweise);
    expect((teilweise as HTMLInputElement).checked).toBe(true);
    expect(screen.getByRole("group", { name: "12 Mitarbeit in der Gemeinde — welcher Bereich?" })).toBeTruthy();
  });

  it("Beschriftungen sind mit ihren Feldern verknüpft, Hilfen beschreiben sie", async () => {
    geladen = daten({ scheduledDate: "2027-03-15T09:00:00.000Z" });
    await zeigeSeite();
    expect(screen.getByLabelText("Termin Unterrichtsbesuch")).toHaveAccessibleDescription("(von HR vorgeschlagen — anpassbar)");
    expect(screen.getByRole("textbox", { name: "Fach" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Klasse / Lerngruppe" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Vertrauenslehrkraft (optional)" })).toHaveAccessibleDescription(
      "Auf Wunsch der zu beurteilenden Person darf eine Lehrkraft des Vertrauens beim Unterrichtsbesuch und beim Beurteilungsgespräch anwesend sein und Stellung nehmen (BRL Nr. 8.3).",
    );
    expect(screen.getByRole("checkbox", { name: /^Befangenheits-Erklärung \(Pflichtfeld\):/ })).toBeRequired();
    await weiter();
    await weiter();
    const begruendung = screen.getByRole("textbox", { name: "Begründung des Gesamturteils" });
    expect(begruendung).toBeRequired();
    expect(begruendung).toHaveAccessibleDescription("0/200 Zeichen min.");
    await tippe(begruendung, "x".repeat(150));
    expect(begruendung).toHaveAccessibleDescription("150/200 Zeichen min. Noch 50 Zeichen bis zum Mindestumfang.");
    await weiter();
    expect(screen.getByLabelText("Datum der Nachbesprechung")).not.toBeRequired();
    expect(screen.getByRole("textbox", { name: "Inhalt / Stärken / Entwicklungsfelder" })).toBeTruthy();
    // Der Pflichtstern ist Zierde: im Namen steht er nicht
    expect(screen.getByRole("textbox", { name: "Vergleich Selbsteinschätzung ↔ Fremdeinschätzung" })).not.toBeRequired();
    expect(feldZu(/^Datum des Beurteilungsgespr(ä|ae)chs/)).toBeRequired();
    expect(screen.getByRole("textbox", { name: "Vergleich Selbsteinschätzung ↔ Fremdeinschätzung" })).toBeTruthy();
  });

  it("Referenz: Gemeinde-Referenz und Bereich sind beschriftet", async () => {
    geladen = referenz();
    await zeigeSeite();
    const gemeinde = screen.getByRole("textbox", { name: "Gemeinde-Referenz" });
    expect(gemeinde).toBeRequired();
    expect(gemeinde).toHaveAccessibleDescription(
      "Bitte geben Sie eine ausführliche Referenz über die Gemeindemitgliedschaft und das Engagement der Lehrkraft ab.",
    );
    await klick(auswahl(/^Ja$/)[11]);
    expect(screen.getByRole("textbox", { name: "Bereich der Mitarbeit" }).getAttribute("placeholder")).toBe("Welcher Bereich?");
  });

  it("F8: ein Speicherfehler ist angesagt und bleibt stehen, bis die nächste Aktion beginnt", async () => {
    sonderfall = (a) => (a.method === "PUT" ? { status: 400, body: { error: "Gerade nicht möglich" } } : undefined);
    await zeigeSeite();
    await tippe(feldZu("Fach"), "Sport");
    await warte(800);
    expect(screen.getByRole("alert").textContent).toContain("Gerade nicht möglich");
    // Frueher verschwand die Meldung nach 5 s von selbst
    await warte(6000);
    expect(screen.getByRole("alert").textContent).toContain("Gerade nicht möglich");
    // Ein Schrittwechsel mit offener Aenderung speichert — die neue Aktion raeumt die Meldung ab
    sonderfall = null;
    await tippe(feldZu("Fach"), "Sport und Gesundheit");
    await weiter();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("F8 in der Referenz: ein Speicherfehler bleibt angesagt stehen", async () => {
    geladen = referenz();
    sonderfall = (a) => (a.method === "PUT" ? { status: 400, body: { error: "Gerade nicht möglich" } } : undefined);
    await zeigeSeite();
    await klick(auswahl(/^Ja$/)[0]);
    await warte(800);
    expect(screen.getByRole("alert").textContent).toContain("Gerade nicht möglich");
    await warte(6000);
    expect(screen.getByRole("alert").textContent).toContain("Gerade nicht möglich");
  });

  it("Einreichen: der Sperrgrund steht sichtbar da und beschreibt den Knopf — „Weiter“ hat nie einen", async () => {
    await zeigeSeite();
    for (let i = 0; i < 4; i++) {
      expect(weiterKnopf().getAttribute("aria-describedby")).toBeNull();
      await weiter();
    }
    const grund = "Noch offen: Befangenheits-Erklärung, Bewertungen, Gesamturteil und Begründung, Beurteilungsgespräch.";
    expect(einreichenKnopf().getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByText(grund)).toBeTruthy();
    expect(einreichenKnopf()).toHaveAccessibleDescription(grund);
  });

  it("Einreichen: der Sperrgrund nennt nur, was fehlt, und verschwindet mit der Sperre", async () => {
    geladen = vollstaendig({ beurteilungsgespraechAt: null });
    await zeigeSeite();
    await bisZurZusammenfassung();
    expect(einreichenKnopf()).toHaveAccessibleDescription("Noch offen: Beurteilungsgespräch.");
    await klick(knopf(/Zur(ü|ue)ck/));
    await tippe(feldZu(/^Datum des Beurteilungsgespr(ä|ae)chs/), "2027-03-20T11:30");
    await weiter();
    expect(einreichenKnopf().getAttribute("aria-disabled")).toBeNull();
    expect(einreichenKnopf().getAttribute("aria-describedby")).toBeNull();
    expect(screen.queryByText(/^Noch offen/)).toBeNull();
  });

  it("Referenz: der Sperrgrund nennt offene Prüfpunkte und die Gemeinde-Referenz", async () => {
    geladen = referenz();
    await zeigeSeite();
    expect(referenzKnopf().getAttribute("aria-disabled")).toBe("true");
    expect(referenzKnopf()).toHaveAccessibleDescription("Noch offen: 12 Prüfpunkte, Gemeinde-Referenz.");
    for (let i = 0; i < 11; i++) await klick(auswahl(/^Ja$/)[i]);
    expect(screen.getByText("Noch offen: 1 Prüfpunkt, Gemeinde-Referenz.")).toBeTruthy();
    await klick(auswahl(/^Nein$/)[11]);
    expect(referenzKnopf()).toHaveAccessibleDescription("Noch offen: Gemeinde-Referenz.");
    await tippe(feldZu("Gemeinde-Referenz"), "Engagiert im Lobpreisteam.");
    expect(referenzKnopf().getAttribute("aria-disabled")).toBeNull();
    expect(screen.queryByText(/^Noch offen/)).toBeNull();
  });

  it("Datum in deutscher Schreibweise in der Zusammenfassung", async () => {
    geladen = vollstaendig({ postReviewAt: "2027-03-16T10:00:00.000Z" });
    await zeigeSeite();
    await bisZurZusammenfassung();
    for (const [label, tag] of [
      ["Termin", "15.03.2027"],
      ["Nachbesprechung", "16.03.2027"],
      ["Beurteilungsgespräch", "20.03.2027"],
    ]) {
      expect(wertZu(label)).toMatch(new RegExp(`^${tag.replace(/\./g, "\\.")}, \\d{2}:\\d{2}$`));
    }
  });

  it("Zusammenfassung: Werte in Worten statt Haken und Farbe, Kriterien mit vollem Namen und Note", async () => {
    geladen = vollstaendig({ ratingsData: { u1: 4, u2: 3 } });
    await zeigeSeite();
    await bisZurZusammenfassung();
    expect(wertZu("Befangenheit")).toBe("keine Befangenheit bestätigt");
    expect(wertZu("Anforderungen")).toBe("Erfüllt");
    expect(screen.getByText("Unterrichtsdurchführung")).toBeTruthy();
    expect(screen.getByText("Note 3")).toBeTruthy();
    expect(screen.getByText("nicht bewertet")).toBeTruthy();
    expect(seitenText()).not.toMatch(/[✓✗]/);
  });

  it("die Fußzeile steht im Inhalt, der Datenschutzsatz Wort für Wort", async () => {
    await zeigeSeite();
    const satz = screen.getByText("Ihre Eingaben werden verschlüsselt übertragen und gemäß DSGVO verarbeitet.");
    expect(satz.closest("main")).toBeTruthy();
    expect(screen.getByText(/© \d{4} Christlicher Schulverein Minden e\.V\. · CREDO HR-Portal/)).toBeTruthy();
  });

  // axe ueber mehrere Zustaende braucht im Gesamtlauf mehr als die 5 s der Vorgabe.
  it("axe findet nichts: die fünf Schritte eines ausgefüllten Bogens", async () => {
    // axe arbeitet mit Timern — unter der falschen Uhr kaeme es nie zurueck. Die
    // Zustaende entstehen ohne Entprellung (Vorbelegung, nur „Weiter“).
    jest.useRealTimers();
    geladen = vollstaendig({ scheduledDate: "2027-03-15T09:00:00.000Z" });
    await zeigeSeite();
    for (let i = 0; i < 4; i++) {
      expect(await axeVerstoesse(document.body)).toEqual([]);
      await weiter();
    }
    expect(aufSchritt(SCHRITT_5)).toBe(true);
    expect(await axeVerstoesse(document.body)).toEqual([]);
  }, 30_000);

  // axe ueber mehrere Zustaende braucht im Gesamtlauf mehr als die 5 s der Vorgabe.
  it("axe findet nichts: leerer Bogen mit Sperrgrund, Fehler beim Einreichen, Dank", async () => {
    jest.useRealTimers();
    await zeigeSeite();
    await bisZurZusammenfassung();
    expect(einreichenKnopf().getAttribute("aria-disabled")).toBe("true");
    expect(await axeVerstoesse(document.body)).toEqual([]);
    cleanup();

    geladen = vollstaendig();
    sonderfall = (a) => (a.method === "POST" ? { status: 400, body: { error: "Gerade nicht möglich" } } : undefined);
    await zeigeSeite();
    await bisZurZusammenfassung();
    await klick(einreichenKnopf());
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(await axeVerstoesse(document.body)).toEqual([]);

    sonderfall = null;
    await klick(einreichenKnopf());
    expect(screen.getByRole("heading", { level: 1, name: "Beurteilung eingereicht" })).toBeTruthy();
    expect(await axeVerstoesse(document.body)).toEqual([]);
  }, 30_000);

  // axe ueber mehrere Zustaende braucht im Gesamtlauf mehr als die 5 s der Vorgabe.
  it("axe findet nichts: Referenz leer, mit Bereich und Fehler, eingereicht", async () => {
    jest.useRealTimers();
    geladen = referenz();
    await zeigeSeite();
    expect(await axeVerstoesse(document.body)).toEqual([]);
    cleanup();

    geladen = referenz({
      referenceData: {
        ...Object.fromEntries(REFERENZ_QUESTIONS.map((q) => [q.id, "Ja"])),
        "mitarbeit-gemeinde": "Teilweise",
        "mitarbeit-gemeinde_detail": "Jugendarbeit",
      },
      gemeindeReferenz: "Aktiv im Chor.",
    });
    sonderfall = (a) => (a.method === "POST" ? { status: 400, body: { error: "Gerade nicht möglich" } } : undefined);
    await zeigeSeite();
    await klick(referenzKnopf());
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Bereich der Mitarbeit" })).toBeTruthy();
    expect(await axeVerstoesse(document.body)).toEqual([]);

    sonderfall = null;
    await klick(referenzKnopf());
    expect(screen.getByRole("heading", { level: 1, name: "Referenz eingereicht" })).toBeTruthy();
    expect(await axeVerstoesse(document.body)).toEqual([]);
  }, 30_000);
});
