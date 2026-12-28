/**
 * @jest-environment jsdom
 */

/**
 * Oeffentliche Pruefseite der dienstlichen Beurteilung
 * (/verify/civil-service-assessment/[verifyToken]) — das Ziel des QR-Codes im
 * Beurteilungs-PDF (`pdf-export.ts`, `generateVerifyQR`). Fuer Bezirksregierung
 * und Auditoren: kein Login, nur lesen, nicht indiziert.
 *
 * Die Seite ist eine Server-Komponente ohne `fetch`: `page.tsx` liest die IP aus
 * `headers()`, bremst (30 je Minute und IP), laedt ueber
 * `loadVerifyAssessment(token, ip)` und gibt das Ergebnis an `AuditView`; ein
 * unbekannter Token endet in `notFound()`. Gerendert wird deshalb die echte
 * Seitenfunktion aus `page.tsx` (ihr Ergebnis mit `render`). Ersetzt sind nur:
 * `next/headers` (Kopfzeilen der Anfrage), `next/navigation` (`notFound`), der
 * Lader `loadVerifyAssessment` (er braucht die Datenbank; die Daten baut der
 * Test in genau der Form, die er liefert) und Prisma (`@/lib/db`, damit das
 * Modul ohne Datenbank laedt). Die Bremse ist echt — jede Darstellung kommt
 * deshalb von einer eigenen IP aus dem Dokumentationsbereich `2001:db8::/32`.
 * `next/image` ist stillgelegt, damit der Test auch nach dem Umbau in den
 * `FormularRahmen` (mit Logo) unveraendert laeuft.
 *
 * Der Test beschreibt das Verhalten VOR dem Umbau auf die Bausteine (U5d.4) und
 * muss danach unveraendert gelten; nur die als Strukturpruefung markierten
 * Faelle duerfen nachziehen. Werte findet er ueber ihre Beschriftung
 * (`wertZu`: dt/dd oder Zeile, egal), Bereiche ueber ihre Ueberschrift
 * (`bereich`), Bloecke ueber ihren Namen (`blockVon`), Zeitpunkte als
 * regulaeren Ausdruck (mit und ohne fuehrende Null, ein angehaengtes „Uhr“
 * erlaubt), Schnitte als eigene Zahl mit Punkt oder Komma (ob „Ø“ oder ein Wort
 * fuer Screenreader davorsteht, ist egal), Zaehler als „n/m“ oder „n von m“.
 * Titel, Pruefcode und Rechtsgrundlagen prueft er ueber den Text der Seite bzw.
 * des Bereichs, nicht ueber ein einzelnes Element — der Rahmen kann den Titel
 * ein zweites Mal im Kopf tragen, und eine Rechtsgrundlage darf mit ihrer
 * vollen Bezeichnung in einem Text stehen. Jest rechnet in UTC wie der
 * Container — die Zeiten muessen trotzdem in deutscher Zeit erscheinen.
 *
 *  1. Seite: Metadaten (nicht indizieren, immer dynamisch), Token und IP an den
 *     Lader (letzter Eintrag von X-Forwarded-For), unbekannter Token →
 *     `notFound`, Fehler des Laders, Bremse mit Sperrseite (30 je 60 s und IP).
 *  2. Kopf und Stammdaten: Ueberschrift, Pruefcode CRD-XXXX-YYYY, Vorgang,
 *     Lehrkraft, Mandant, Schulleitung.
 *  3. Workflow-Status: aus den Feldern abgeleitet (Strukturpruefung; bis U5d.4
 *     ein Stepper, seit U5d.4 der Stand in Worten — Entscheidung F12).
 *  4. Beurteilung: Vorbereitung, Bewertungen (Snapshot, Reihenfolge, gewichtete
 *     Schnitte, Skala), Gesamturteil, Gespraeche, Bekanntgabe und
 *     Gegenaeusserung, Rechtsgrundlagen je Bereich.
 *  5. Referenz: Pruefpunkte statt der Teile der Beurteilung.
 *  6. Audit-Trail, Schluesseldaten, Fussvermerk.
 *  7. Lader (echt, Prisma nachgebaut): die Abfragen der Seite samt Argumenten
 *     und Reihenfolge, Protokoll jedes Aufrufs (gesehen / nicht gefunden, mit
 *     IP), Filter des Audit-Trails je Beurteilung, Datenzuschnitt der Antwort.
 *  8. Bausteine und Barrierefreiheit (U5d.4, nach dem Umbau ergaenzt):
 *     Ueberschriften, Bereiche, Noten und Rechtsgrundlagen ohne Tooltip und
 *     ohne Ampel, Fussvermerk ausserhalb von `main`, die Zustaende des Segments
 *     (Sperre, unbekannter Pruefcode, Fehler) im Rahmen, axe.
 */
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import VerifyAssessmentPage, {
  dynamic,
  metadata,
  revalidate,
} from "@/app/verify/civil-service-assessment/[verifyToken]/page";
import PruefseiteFehler from "@/app/verify/civil-service-assessment/[verifyToken]/error";
import PruefseiteLayout, {
  dynamic as layoutDynamic,
} from "@/app/verify/civil-service-assessment/[verifyToken]/layout";
import PruefseiteNichtGefunden from "@/app/verify/civil-service-assessment/[verifyToken]/not-found";
import { KontaktAnbieter } from "@/components/oeffentlich/kontakt";
import KontaktLayout from "@/components/oeffentlich/kontakt-layout";
import { LEGAL_REFERENCES } from "@/lib/legal-references";
import { LINK_TEXTE } from "@/lib/oeffentliche-links";
import type { VerifyAssessmentData } from "@/lib/verify-assessment";
import { axeVerstoesse } from "../hilfen/axe";

// React 19 verlangt diese Marke, bevor act() Zustandsaenderungen einsammeln darf.
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Prisma braucht eine Datenbank; die Seite selbst fasst es nur ueber den Lader an.
jest.mock("@/lib/db", () => ({ prisma: {} }));

// Der Lader ist ersetzt; Pruefcode und Beschriftungen des Protokolls bleiben echt.
const lader = jest.fn<Promise<VerifyAssessmentData | null>, [string, string]>();
jest.mock("@/lib/verify-assessment", () => ({
  ...jest.requireActual("@/lib/verify-assessment"),
  loadVerifyAssessment: (token: string, ip: string) => lader(token, ip),
}));

// Kopfzeilen der Anfrage (Kleinbuchstaben wie bei `Headers`). `headers()`
// liefert wie im Betrieb den versiegelten `HeadersAdapter` von Next.js — ein
// blosses Objekt mit `get` verdeckte bis 12/2026, dass die IP-Ermittlung an
// genau diesem Adapter scheiterte und die Seite bei jedem Aufruf abbrach.
let kopf: Record<string, string> = {};
jest.mock("next/headers", () => ({
  headers: async () => {
    const { HeadersAdapter } = jest.requireActual("next/dist/server/web/spec-extension/adapters/headers");
    return HeadersAdapter.seal(new HeadersAdapter({ ...kopf }));
  },
}));

const nichtGefunden = jest.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
// `useRouter` braucht nur die Fehlerseite des Segments (`error.tsx`, seit U5d.4).
const routerNachbau = { refresh: jest.fn() };
jest.mock("next/navigation", () => ({ notFound: () => nichtGefunden(), useRouter: () => routerNachbau }));
jest.mock("next/image", () => ({ __esModule: true, default: () => null }));

// =============================================
// Testdaten (fiktiv)
// =============================================

const TOKEN = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";
const PRUEFCODE = "CRD-A1B2-C3D4";

type Beurteilung = VerifyAssessmentData["assessment"];
type Eintrag = VerifyAssessmentData["auditLog"][number];

/** Momentaufnahme der Vorlage: Kategorien und Kriterien bewusst NICHT in orderIndex-Folge. */
function snapshot(teil: Record<string, unknown> = {}) {
  return {
    name: "BRL NRW (Test)",
    scaleType: "BRL_1_5",
    categories: [
      {
        id: "kat-b",
        name: "Zusammenarbeit",
        orderIndex: 1,
        weight: 1,
        legalReference: null,
        criteria: [
          { id: "k4", name: "Kritikfähigkeit", orderIndex: 1, weight: 1 },
          { id: "k3", name: "Teamfähigkeit", orderIndex: 0, weight: 1, description: "Im Kollegium und mit Eltern" },
        ],
      },
      {
        id: "kat-a",
        name: "Unterricht oder Ausbildung",
        orderIndex: 0,
        weight: 1,
        legalReference: "BRL Nr. 6.1 Merkmal 1",
        criteria: [
          { id: "k1", name: "Unterrichtsvorbereitung", orderIndex: 1, weight: 2, description: "Planung und Struktur" },
          { id: "k2", name: "Fachkenntnisse", orderIndex: 0, weight: 1 },
        ],
      },
    ],
    ...teil,
  };
}

const KRITERIEN = ["Unterrichtsvorbereitung", "Fachkenntnisse", "Teamfähigkeit", "Kritikfähigkeit"];
const KATEGORIEN = ["Unterricht oder Ausbildung", "Zusammenarbeit"];

const BEGRUENDUNG =
  "Die Lehrkraft plant ihren Unterricht sorgfältig und erreicht die Lerngruppe.\nSie arbeitet verlässlich im Kollegium mit.";
const GEGENAEUSSERUNG = "Ich sehe die Bewertung der Zusammenarbeit anders.\nBitte um ein weiteres Gespräch.";

/** Eine Beurteilung, an der noch nichts geschehen ist. */
function leer(teil: Partial<Beurteilung> = {}): Beurteilung {
  return {
    id: "ass-1",
    assessmentNumber: 1,
    assessmentType: "BEURTEILUNG",
    verifyToken: TOKEN,
    scheduledDate: null,
    announcedAt: null,
    fach: null,
    klasse: null,
    vertrauenslehrkraft: null,
    unbiasedConfirmed: null,
    unbiasedConfirmedAt: null,
    scaleType: "BRL_1_5",
    templateSnapshot: snapshot(),
    ratingsData: null,
    meetsRequirementsManual: null,
    overallReasoning: null,
    overallGrade: null,
    referenceData: null,
    gemeindeReferenz: null,
    postReviewAt: null,
    postReviewNotes: null,
    beurteilungsgespraechAt: null,
    beurteilungsgespraechNotes: null,
    releasedToEmployeeAt: null,
    acknowledgedByEmployeeAt: null,
    rebuttalText: null,
    rebuttalAt: null,
    archivedAt: null,
    submittedAt: null,
    recipientEmail: "schulleitung@beispiel.invalid",
    recipientName: "Max Muster",
    ...teil,
  };
}

/** Eine vollstaendig durchlaufene Beurteilung (in der Personalakte). */
function voll(teil: Partial<Beurteilung> = {}): Beurteilung {
  return leer({
    scheduledDate: "2026-03-17T08:15:00.000Z", // 17.03.2026, 09:15 (MEZ)
    announcedAt: "2026-03-02T23:30:00.000Z", // 03.03.2026, 00:30 — in UTC noch der 02.03.
    fach: "Mathematik",
    klasse: "7b",
    vertrauenslehrkraft: "Jonas Probe",
    unbiasedConfirmed: true,
    unbiasedConfirmedAt: "2026-03-03T09:00:00.000Z", // 03.03.2026, 10:00
    ratingsData: { k1: 4, k2: 3, k3: 5 },
    meetsRequirementsManual: true,
    overallReasoning: BEGRUENDUNG,
    overallGrade: 3.94,
    postReviewAt: "2026-03-17T13:00:00.000Z", // 17.03.2026, 14:00
    postReviewNotes: "Stärken in der Gesprächsführung besprochen.",
    beurteilungsgespraechAt: "2026-04-14T12:30:00.000Z", // 14.04.2026, 14:30 (MESZ)
    beurteilungsgespraechNotes: "Selbsteinschätzung deckt sich weitgehend.",
    submittedAt: "2026-04-20T22:30:00.000Z", // 21.04.2026, 00:30 — in UTC noch der 20.04.
    releasedToEmployeeAt: "2026-04-22T08:00:00.000Z", // 22.04.2026, 10:00
    acknowledgedByEmployeeAt: "2026-04-24T10:00:00.000Z", // 24.04.2026, 12:00
    rebuttalText: GEGENAEUSSERUNG,
    rebuttalAt: "2026-04-24T10:05:00.000Z", // 24.04.2026, 12:05
    archivedAt: "2026-05-04T07:00:00.000Z", // 04.05.2026
    ...teil,
  });
}

const PROTOKOLL: Eintrag[] = [
  { id: "a1", action: "ASSESSMENT_REQUESTED", createdAt: "2026-02-27T15:00:00.000Z", actorName: "Petra Personal" },
  { id: "a2", action: "ASSESSMENT_SUBMITTED", createdAt: "2026-04-20T22:30:00.000Z", actorName: null },
  { id: "a3", action: "ASSESSMENT_RELEASED_TO_EMPLOYEE", createdAt: "2026-04-22T08:00:00.000Z", actorName: "Petra Personal" },
  { id: "a4", action: "ASSESSMENT_ACKNOWLEDGED", createdAt: "2026-04-24T10:00:00.000Z", actorName: null },
  { id: "a5", action: "ASSESSMENT_ARCHIVED", createdAt: "2026-05-04T07:00:00.000Z", actorName: "Petra Personal" },
];

function daten(
  assessment: Beurteilung = voll(),
  teil: { process?: Partial<VerifyAssessmentData["process"]>; auditLog?: Eintrag[] } = {},
): VerifyAssessmentData {
  return {
    process: {
      displayId: "VB-2026-GSH-0007",
      employeeFirstName: "Lena",
      employeeLastName: "Beispiel",
      employeePersonalNr: "100245",
      organizationName: "Gesamtschule Testhausen",
      mandantNumber: "101",
      ...teil.process,
    },
    assessment,
    auditLog: teil.auditLog ?? PROTOKOLL,
  };
}

// =============================================
// Seite aufrufen
// =============================================

let ipZaehler = 0;
/** Eine neue IP je Darstellung — die Bremse der Seite ist echt und zaehlt je IP. */
function neueIp(): string {
  ipZaehler += 1;
  return `2001:db8::${ipZaehler.toString(16)}`;
}

function seite(token = TOKEN) {
  return VerifyAssessmentPage({ params: Promise.resolve({ verifyToken: token }) });
}

/** Ruft die Seite mit diesen Daten auf und zeichnet, was sie liefert. */
async function zeige(d: VerifyAssessmentData | null = daten(), ip = neueIp()) {
  kopf = { "x-forwarded-for": ip };
  lader.mockResolvedValue(d);
  const ergebnis = await seite();
  await act(async () => {
    render(ergebnis);
  });
}

beforeEach(() => {
  kopf = {};
  lader.mockReset();
  nichtGefunden.mockClear();
});

afterEach(() => cleanup());

// =============================================
// Hilfen
// =============================================

const norm = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();

/** Der ganze sichtbare Text der Seite. */
const koerper = () => norm(document.body.textContent);

/**
 * Text eines Elements mit Leerraum zwischen den Textstuecken — damit Zahlen aus
 * Nachbarelementen nicht zusammenwachsen („Merkmal 1“ + „2/2“ ist nicht „12/2“).
 */
function lesbar(el: Element): string {
  const teile: string[] = [];
  const gang = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = gang.nextNode(); n; n = gang.nextNode()) teile.push(n.textContent ?? "");
  return norm(teile.join(" "));
}

/** Die tiefsten Elemente, deren Text genau `text` ist. */
function elementeMitText(text: string, wurzel: Element = document.body): HTMLElement[] {
  return Array.from(wurzel.querySelectorAll<HTMLElement>("*"))
    .filter((el) => norm(el.textContent) === text)
    .filter((el) => !Array.from(el.children).some((kind) => norm(kind.textContent) === text));
}

function einzig(text: string, wurzel: Element = document.body): HTMLElement {
  const treffer = elementeMitText(text, wurzel);
  if (treffer.length !== 1) throw new Error(`„${text}“ ${treffer.length}-mal gefunden`);
  return treffer[0];
}

/** Ebene einer Ueberschrift (h1–h6 bzw. aria-level). */
function ebene(h: Element): number {
  return Number(h.getAttribute("aria-level") ?? h.tagName.slice(1));
}

/**
 * Der Bereich unter einer Ueberschrift: der groesste Vorfahr der Ueberschrift,
 * der keine andere Ueberschrift derselben oder einer hoeheren Ebene enthaelt —
 * egal, ob er `section`, `Gruppe` oder ein `div` ist.
 */
function bereich(titel: string): HTMLElement {
  const ueberschrift = screen.getByRole("heading", { name: titel });
  let el: HTMLElement = ueberschrift;
  while (el.parentElement) {
    const eltern = el.parentElement;
    const fremde = Array.from(eltern.querySelectorAll("h1, h2, h3, h4, h5, h6, [role=heading]")).some(
      (h) => h !== ueberschrift && ebene(h) <= ebene(ueberschrift),
    );
    if (fremde) break;
    el = eltern;
  }
  return el;
}

const gibtBereich = (titel: string) => screen.queryByRole("heading", { name: titel }) !== null;

/**
 * Der Wert zu einer Beschriftung — ob dt/dd, Beschriftung und Wert als
 * Geschwister in einer Zeile oder Text neben Text: alles, was in der kleinsten
 * umgebenden Zeile hinter der Beschriftung steht.
 */
function wertZu(beschriftung: string, wurzel: Element = document.body): string {
  let zeile: HTMLElement | null = einzig(beschriftung, wurzel);
  while (zeile && norm(zeile.textContent) === beschriftung) zeile = zeile.parentElement;
  if (!zeile) throw new Error(`Kein Wert zu „${beschriftung}“`);
  const text = norm(zeile.textContent);
  return norm(text.slice(text.indexOf(beschriftung) + beschriftung.length));
}

/** Der groesste Block um `name`, der keinen der anderen Namen enthaelt. */
function blockVon(name: string, andere: string[], wurzel: Element = document.body): HTMLElement {
  let el = einzig(name, wurzel);
  while (el !== wurzel && el.parentElement) {
    const t = norm(el.parentElement.textContent);
    if (andere.some((a) => a !== name && t.includes(a))) break;
    el = el.parentElement;
  }
  return el;
}

/** Alles, was ein Element sichtbar oder als Tooltip bzw. Name traegt. */
function woerter(el: Element): string[] {
  const mitAttribut = [el, ...Array.from(el.querySelectorAll("*"))];
  return [
    norm(el.textContent),
    ...mitAttribut.flatMap((e) => [e.getAttribute("title"), e.getAttribute("aria-label")]).filter((w): w is string => !!w),
  ];
}

/** Traegt das Element das Wort (Gross-/Kleinschreibung egal: „Gut“ wie „Note 2: gut“)? */
const traegt = (el: Element, wort: string) =>
  woerter(el).some((w) => w.toLocaleLowerCase("de").includes(wort.toLocaleLowerCase("de")));

/** Rechtsgrundlage im Bereich: Kurzform sichtbar, volle Bezeichnung als Text oder Tooltip. */
function nenntRechtsgrundlage(b: Element, schluessel: string) {
  const ref = LEGAL_REFERENCES[schluessel];
  expect(norm(b.textContent)).toContain(ref.shortLabel);
  expect(traegt(b, ref.title)).toBe(true);
}

/** TT.MM.JJJJ mit oder ohne fuehrende Null. */
const tag = (t: number, m: number, j: number) => `0?${t}\\.0?${m}\\.${j}`;
const uhrzeit = (h: number, min: string) => `0?${h}:${min}(\\s*Uhr)?`;
/** „TT.MM.JJJJ, HH:MM“ als ganzer Wert. */
const zeitpunkt = (t: number, m: number, j: number, h: number, min: string) =>
  new RegExp(`^${tag(t, m, j)}, ${uhrzeit(h, min)}$`);
/** Derselbe Zeitpunkt am Anfang des Werts (danach darf eine Notiz folgen). */
const zeitpunktVorn = (t: number, m: number, j: number, h: number, min: string) =>
  new RegExp(`^${tag(t, m, j)}, ${uhrzeit(h, min)}(?!\\d)`);
const datum = (t: number, m: number, j: number) => new RegExp(`^${tag(t, m, j)}$`);
/** Ein Schnitt als eigene Zahl — mit Punkt (heute) oder Komma, egal was davor steht („Ø“, „Schnitt“). */
const schnitt = (wert: string) => new RegExp(`(^|[^\\d.,])${wert.replace(".", "[.,]")}(?![\\d])`);
/** Irgendein Schnitt (zwei Nachkommastellen — „BRL Nr. 7.5“ ist keiner). */
const IRGENDEIN_SCHNITT = /\d[.,]\d{2}/;
/** „bewertet/gesamt“ — als „2/2“ (heute) oder „2 von 2“. */
const zaehler = (a: number, b: number) => new RegExp(`(^|\\D)${a}\\s*(/|von)\\s*${b}(\\D|$)`);

/** Steht `a` im Dokument vor `b`? */
function vorher(a: Element, b: Element): boolean {
  return (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

/** Text eines Kriteriums ohne Namen und Beschreibung — also die Note. */
function noteVon(name: string, beschreibung?: string): { zeile: HTMLElement; rest: string } {
  const zeile = blockVon(name, [...KRITERIEN, ...KATEGORIEN]);
  let rest = norm(zeile.textContent).replace(name, "");
  if (beschreibung) rest = rest.replace(beschreibung, "");
  return { zeile, rest: norm(rest) };
}

// =============================================
// 1. Seite
// =============================================

describe("Seite", () => {
  it("wird nie indiziert und nie statisch erzeugt (Protokoll bei jedem Aufruf)", () => {
    expect(metadata.title).toBe("Verifikation — CREDO HR-Portal");
    expect(metadata.robots).toEqual({
      index: false,
      follow: false,
      nocache: true,
      googleBot: { index: false, follow: false },
    });
    expect(dynamic).toBe("force-dynamic");
    expect(revalidate).toBe(0);
  });

  it("lädt genau einmal mit dem Token aus der Adresse und dem letzten Eintrag von X-Forwarded-For", async () => {
    kopf = { "x-forwarded-for": "203.0.113.99, 2001:db8::aaaa" };
    lader.mockResolvedValue(daten());
    render(await seite());
    expect(lader.mock.calls).toEqual([[TOKEN, "2001:db8::aaaa"]]);
    expect(koerper()).toContain("Verifikation Dienstliche Beurteilung");
    expect(gibtBereich("Stammdaten")).toBe(true);
    expect(nichtGefunden).not.toHaveBeenCalled();
  });

  it("ohne X-Forwarded-For geht „unknown“ als IP an den Lader", async () => {
    lader.mockResolvedValue(daten());
    render(await seite());
    expect(lader.mock.calls).toEqual([[TOKEN, "unknown"]]);
  });

  it("unbekannter Token: notFound(), keine Ansicht", async () => {
    kopf = { "x-forwarded-for": neueIp() };
    lader.mockResolvedValue(null);
    await expect(seite("ffffffff-0000-4000-8000-000000000000")).rejects.toThrow("NEXT_NOT_FOUND");
    expect(nichtGefunden).toHaveBeenCalledTimes(1);
    expect(lader).toHaveBeenCalledWith("ffffffff-0000-4000-8000-000000000000", expect.any(String));
  });

  it("ein zu kurzer oder zu langer Token gilt als unbekannt, ohne die Datenbank zu fragen (echter Lader)", async () => {
    const { loadVerifyAssessment } = jest.requireActual<typeof import("@/lib/verify-assessment")>(
      "@/lib/verify-assessment",
    );
    // Prisma ist hier `{}`: Jede Abfrage scheiterte mit TypeError, null heisst also „nicht gefragt“.
    await expect(loadVerifyAssessment("", "2001:db8::1")).resolves.toBeNull();
    await expect(loadVerifyAssessment("a".repeat(15), "2001:db8::1")).resolves.toBeNull();
    await expect(loadVerifyAssessment("a".repeat(65), "2001:db8::1")).resolves.toBeNull();
  });

  it("scheitert der Lader, scheitert die Seite — kein eigener Fehlerzustand (Bestand)", async () => {
    kopf = { "x-forwarded-for": neueIp() };
    lader.mockRejectedValue(new Error("Datenbank nicht erreichbar"));
    await expect(seite()).rejects.toThrow("Datenbank nicht erreichbar");
    expect(nichtGefunden).not.toHaveBeenCalled();
  });

  it("Bremse: 30 Aufrufe je Minute und IP, der 31. bekommt die Sperrseite ohne zu laden", async () => {
    const ip = neueIp();
    kopf = { "x-forwarded-for": ip };
    lader.mockResolvedValue(daten());
    for (let i = 0; i < 30; i++) await seite();
    expect(lader).toHaveBeenCalledTimes(30);

    render(await seite());
    expect(lader).toHaveBeenCalledTimes(30);
    expect(screen.getByRole("heading", { level: 1, name: LINK_TEXTE.ZU_VIELE.titel })).toBeTruthy();
    expect(
      screen.getByText(
        "Bitte versuchen Sie es in Kürze erneut. Diese Verifikations-Sicht ist gegen automatisierte Zugriffe geschützt.",
      ),
    ).toBeTruthy();
    expect(gibtBereich("Stammdaten")).toBe(false);
    expect(koerper()).not.toContain(PRUEFCODE);
    expect(koerper()).not.toContain("Lena Beispiel");
    expect(nichtGefunden).not.toHaveBeenCalled();
    cleanup();

    // Eine andere IP hat ihren eigenen Zaehler.
    await zeige(daten());
    expect(lader).toHaveBeenCalledTimes(31);
    expect(gibtBereich("Stammdaten")).toBe(true);
  });

  it("Bremse: das Fenster sind 60 s — nach 1,5 s noch gesperrt, nach 2,5 s wieder ein Aufruf frei", async () => {
    // 30 je 60 000 ms fuellt einen Aufruf je 2 000 ms nach. Ein kuerzeres Fenster
    // gaebe nach 1,5 s schon frei, ein laengeres nach 2,5 s noch nicht.
    const start = Date.parse("2026-12-17T10:00:00.000Z");
    const uhr = jest.spyOn(Date, "now").mockReturnValue(start);
    try {
      kopf = { "x-forwarded-for": neueIp() };
      lader.mockResolvedValue(daten());
      for (let i = 0; i < 30; i++) await seite();
      render(await seite());
      expect(screen.getByRole("heading", { level: 1, name: LINK_TEXTE.ZU_VIELE.titel })).toBeTruthy();
      cleanup();

      uhr.mockReturnValue(start + 1_500);
      render(await seite());
      expect(screen.getByRole("heading", { level: 1, name: LINK_TEXTE.ZU_VIELE.titel })).toBeTruthy();
      expect(lader).toHaveBeenCalledTimes(30);
      cleanup();

      uhr.mockReturnValue(start + 2_500);
      render(await seite());
      expect(lader).toHaveBeenCalledTimes(31);
      expect(gibtBereich("Stammdaten")).toBe(true);
    } finally {
      uhr.mockRestore();
    }
  });
});

// =============================================
// 2. Kopf und Stammdaten
// =============================================

describe("Kopf und Stammdaten", () => {
  it("Überschrift, Unterzeile und Prüfcode CRD-XXXX-YYYY aus dem Token", async () => {
    await zeige();
    // getAll: Der Rahmen darf den Titel zusaetzlich im Kopf tragen.
    expect(screen.getAllByText("Verifikation Dienstliche Beurteilung").length).toBeGreaterThan(0);
    expect(
      screen.getAllByText("Read-Only-Audit-Sicht für Bezirksregierung und unabhängige Auditoren").length,
    ).toBeGreaterThan(0);
    // Beschriftung und Code stehen beieinander (eigene Elemente oder ein Satz).
    expect(koerper()).toMatch(new RegExp(`Verifikations-Code:?\\s*${PRUEFCODE}`));
  });

  it("genau eine h1: „Verifikation Dienstliche Beurteilung“ (Strukturprüfung)", async () => {
    await zeige();
    const h1 = screen.getAllByRole("heading", { level: 1 });
    expect(h1).toHaveLength(1);
    expect(norm(h1[0].textContent)).toContain("Verifikation Dienstliche Beurteilung");
  });

  it("ohne Token am Datensatz kein Prüfcode", async () => {
    await zeige(daten(voll({ verifyToken: null })));
    expect(koerper()).not.toContain("Verifikations-Code");
    expect(koerper()).not.toMatch(/CRD-/);
    // Der Rest der Seite steht trotzdem da.
    expect(gibtBereich("Stammdaten")).toBe(true);
  });

  it("Stammdaten: Vorgang, Nummer und Art, Lehrkraft, Personal-Nr., Mandant, Schulleitung mit Name und Adresse", async () => {
    await zeige();
    const b = bereich("Stammdaten");
    expect(wertZu("Vorgang", b)).toBe("VB-2026-GSH-0007");
    expect(wertZu("Beurteilung", b)).toBe("1. Unterrichtsbesuch");
    expect(wertZu("Lehrkraft", b)).toBe("Lena Beispiel");
    expect(wertZu("Personal-Nr.", b)).toBe("100245");
    expect(wertZu("Schulträger / Mandant", b)).toBe("101 — Gesamtschule Testhausen");
    expect(wertZu("Schulleitung", b)).toBe("Max Muster (schulleitung@beispiel.invalid)");
  });

  it("ohne Personal-Nr. „—“, ohne Namen der Schulleitung nur die Adresse", async () => {
    await zeige(daten(voll({ recipientName: null }), { process: { employeePersonalNr: null } }));
    const b = bereich("Stammdaten");
    expect(wertZu("Personal-Nr.", b)).toBe("—");
    expect(wertZu("Schulleitung", b)).toBe("schulleitung@beispiel.invalid");
  });
});

// =============================================
// 3. Workflow-Status
// =============================================

describe("Workflow-Status", () => {
  const RATINGS_ALLE = { k1: 4, k2: 3, k3: 5, k4: 2 };
  /** Die neun Schritte in Worten; die Zahl erledigter Schritte ist der Index des aktuellen. */
  const STAND = [
    "Angefordert",
    "Vorbereitet",
    "Beobachtet",
    "Bewertet",
    "Gespräch",
    "Eingereicht",
    "Bekanntgegeben",
    "Quittiert",
    "Abgeschlossen",
  ];

  it.each<[string, number, Beurteilung]>([
    ["angefordert", 0, leer()],
    ["vorbereitet (Befangenheit bestätigt)", 1, leer({ unbiasedConfirmed: true })],
    ["beobachtet (ein Teil bewertet)", 2, leer({ unbiasedConfirmed: true, ratingsData: { k1: 4 } })],
    ["bewertet (alle Kriterien des Snapshots)", 3, leer({ unbiasedConfirmed: true, ratingsData: RATINGS_ALLE })],
    [
      "bewertet (Gesamturteil mit Begründung ab 50 Zeichen)",
      3,
      leer({ meetsRequirementsManual: false, overallReasoning: BEGRUENDUNG }),
    ],
    ["bewertet (Begründung mit genau 50 Zeichen)", 3, leer({ meetsRequirementsManual: true, overallReasoning: "x".repeat(50) })],
    [
      "angefordert (Begründung mit 49 Zeichen, Leerraum am Rand zählt nicht)",
      0,
      leer({ meetsRequirementsManual: true, overallReasoning: `   ${"x".repeat(49)}   ` }),
    ],
    ["angefordert (Begründung ohne Entscheidung)", 0, leer({ overallReasoning: BEGRUENDUNG })],
    ["beobachtet (alle Noten, aber ohne Snapshot)", 2, leer({ templateSnapshot: null, ratingsData: RATINGS_ALLE })],
    ["Gespräch dokumentiert", 4, leer({ beurteilungsgespraechAt: "2026-04-14T12:30:00.000Z" })],
    ["eingereicht", 5, leer({ submittedAt: "2026-04-20T22:30:00.000Z" })],
    ["bekanntgegeben", 6, leer({ releasedToEmployeeAt: "2026-04-22T08:00:00.000Z" })],
    ["quittiert", 7, leer({ acknowledgedByEmployeeAt: "2026-04-24T10:00:00.000Z" })],
    // Archiviert ist der letzte Schritt „aktuell“, nicht erledigt (im Stepper ohne Haken).
    ["in der Personalakte (letzter Schritt ist der aktuelle, Bestand)", 8, voll()],
  ])("%s: %i Schritte erledigt (Strukturprüfung: Stand in Worten, F12)", async (_name, erledigt, a) => {
    await zeige(daten(a));
    expect(screen.getByText("Workflow-Status")).toBeTruthy();
    expect(wertZu("Workflow-Status")).toBe(`${STAND[erledigt]} (Schritt ${erledigt + 1} von 9)`);
  });
});

// =============================================
// 4. Beurteilung
// =============================================

describe("Vorbereitung", () => {
  it("Termin und Ankündigung in deutscher Zeit, Fach, Klasse, Vertrauenslehrkraft, Befangenheit mit Zeitpunkt", async () => {
    await zeige();
    const b = bereich("Vorbereitung");
    expect(wertZu("Termin", b)).toMatch(zeitpunkt(17, 3, 2026, 9, "15"));
    // 23:30 UTC am 02.03. ist in Berlin schon der 03.03.
    expect(wertZu("Angekündigt am", b)).toMatch(zeitpunkt(3, 3, 2026, 0, "30"));
    expect(wertZu("Fach", b)).toBe("Mathematik");
    expect(wertZu("Klasse / Lerngruppe", b)).toBe("7b");
    expect(wertZu("Vertrauenslehrkraft", b)).toBe("Jonas Probe");
    expect(wertZu("Befangenheit", b)).toMatch(/Keine bestätigt \(0?3\.0?3\.2026, 10:00( Uhr)?\)$/);
  });

  it("leer: „—“ und „Nicht bestätigt“", async () => {
    await zeige(daten(leer()));
    const b = bereich("Vorbereitung");
    for (const feld of ["Termin", "Angekündigt am", "Fach", "Klasse / Lerngruppe", "Vertrauenslehrkraft"]) {
      expect(wertZu(feld, b)).toBe("—");
    }
    expect(wertZu("Befangenheit", b)).toBe("Nicht bestätigt");
  });

  it("nennt BRL Nr. 4.10 und Nr. 8.3 samt voller Bezeichnung", async () => {
    await zeige();
    const b = bereich("Vorbereitung");
    for (const schluessel of ["BRL_4_10", "BRL_8_3"]) nenntRechtsgrundlage(b, schluessel);
  });
});

describe("Bewertungen", () => {
  it("BRL-Skala: Kennzeichen und Satz zur Skala", async () => {
    await zeige();
    const t = norm(bereich("Bewertungen").textContent);
    expect(t).toContain("BRL 1–5");
    expect(t).not.toContain("Schulnoten 1–6");
    expect(t).toContain("Skala-Snapshot zum Zeitpunkt der Beurteilung — 5 = beste Note");
  });

  it("Kategorien und Kriterien nach orderIndex, Hinweis aus der Vorlage und Rechtsgrundlage der Kategorie", async () => {
    await zeige();
    const t = (s: string) => einzig(s);
    expect(vorher(t("Unterricht oder Ausbildung"), t("Zusammenarbeit"))).toBe(true);
    expect(vorher(t("Fachkenntnisse"), t("Unterrichtsvorbereitung"))).toBe(true);
    expect(vorher(t("Unterrichtsvorbereitung"), t("Zusammenarbeit"))).toBe(true);
    expect(vorher(t("Teamfähigkeit"), t("Kritikfähigkeit"))).toBe(true);
    expect(screen.getByText("Planung und Struktur")).toBeTruthy();
    expect(screen.getByText("Im Kollegium und mit Eltern")).toBeTruthy();
    expect(norm(blockVon("Unterricht oder Ausbildung", KATEGORIEN).textContent)).toContain("BRL Nr. 6.1 Merkmal 1");
    // Eine Kategorie ohne Rechtsgrundlage zeigt keine.
    expect(norm(blockVon("Zusammenarbeit", KATEGORIEN).textContent)).not.toContain("BRL");
  });

  it("Note je Kriterium mit dem Wort der Skala; ohne Note „—“", async () => {
    await zeige();
    const k1 = noteVon("Unterrichtsvorbereitung", "Planung und Struktur");
    expect(k1.rest).toMatch(/(^|\D)4(\D|$)/);
    expect(traegt(k1.zeile, "Übertrifft die Anforderungen")).toBe(true);
    expect(traegt(k1.zeile, "in besonderem Maße")).toBe(false);
    const k2 = noteVon("Fachkenntnisse");
    expect(k2.rest).toMatch(/(^|\D)3(\D|$)/);
    expect(traegt(k2.zeile, "Entspricht den Anforderungen")).toBe(true);
    const k3 = noteVon("Teamfähigkeit", "Im Kollegium und mit Eltern");
    expect(k3.rest).toMatch(/(^|\D)5(\D|$)/);
    expect(traegt(k3.zeile, "Übertrifft die Anforderungen in besonderem Maße")).toBe(true);
    const k4 = noteVon("Kritikfähigkeit");
    expect(k4.rest).toContain("—");
    expect(k4.rest).not.toMatch(/\d/);
  });

  it("je Kategorie „bewertet/gesamt“ und der gewichtete Schnitt nur der bewerteten Kriterien", async () => {
    await zeige();
    // (2 · 4 + 1 · 3) / 3 = 3,67
    const a = lesbar(blockVon("Unterricht oder Ausbildung", KATEGORIEN));
    expect(a).toMatch(zaehler(2, 2));
    expect(a).toMatch(schnitt("3.67"));
    // nur Teamfaehigkeit bewertet
    const b = lesbar(blockVon("Zusammenarbeit", KATEGORIEN));
    expect(b).toMatch(zaehler(1, 2));
    expect(b).toMatch(schnitt("5.00"));
  });

  it("ein Kriterium ohne Gewicht zählt mit 1", async () => {
    // (3 · 4 + 1 · 3) / 4 = 3,75 — ohne Gewicht als 0 kaeme 4,00 heraus, ungewichtet 3,50.
    const s = snapshot({
      categories: [
        {
          id: "kat-a",
          name: "Unterricht oder Ausbildung",
          orderIndex: 0,
          criteria: [
            { id: "k1", name: "Unterrichtsvorbereitung", orderIndex: 1, weight: 3, description: "Planung und Struktur" },
            { id: "k2", name: "Fachkenntnisse", orderIndex: 0 },
          ],
        },
      ],
    });
    await zeige(daten(voll({ templateSnapshot: s, ratingsData: { k1: 4, k2: 3 } })));
    expect(lesbar(blockVon("Unterricht oder Ausbildung", KATEGORIEN))).toMatch(schnitt("3.75"));
  });

  it("ohne jede Note in einer Kategorie kein Schnitt", async () => {
    await zeige(daten(voll({ ratingsData: { k1: 4 } })));
    const b = lesbar(blockVon("Zusammenarbeit", KATEGORIEN));
    expect(b).toMatch(zaehler(0, 2));
    expect(b).not.toContain("Ø");
    expect(b).not.toMatch(IRGENDEIN_SCHNITT);
  });

  it("Schulnoten: Kennzeichen, „1 = beste Note“ und die Wörter der Schulnoten", async () => {
    await zeige(daten(voll({ templateSnapshot: snapshot({ scaleType: "SCHULNOTEN_1_6" }), ratingsData: { k1: 2 } })));
    const t = norm(bereich("Bewertungen").textContent);
    expect(t).toContain("Schulnoten 1–6");
    expect(t).not.toContain("BRL 1–5");
    expect(t).toContain("Skala-Snapshot zum Zeitpunkt der Beurteilung — 1 = beste Note");
    const k1 = noteVon("Unterrichtsvorbereitung", "Planung und Struktur");
    expect(k1.rest).toMatch(/(^|\D)2(\D|$)/);
    expect(traegt(k1.zeile, "Gut")).toBe(true);
    expect(traegt(k1.zeile, "Sehr gut")).toBe(false);
  });

  it("ohne Skala im Snapshot gilt die Skala der Beurteilung", async () => {
    await zeige(
      daten(voll({ templateSnapshot: snapshot({ scaleType: undefined }), scaleType: "SCHULNOTEN_1_6", ratingsData: { k1: 2 } })),
    );
    expect(norm(bereich("Bewertungen").textContent)).toContain("Schulnoten 1–6");
    expect(traegt(noteVon("Unterrichtsvorbereitung", "Planung und Struktur").zeile, "Gut")).toBe(true);
  });

  it("ohne Skala an Snapshot und Beurteilung gilt BRL 1–5", async () => {
    await zeige(daten(voll({ templateSnapshot: snapshot({ scaleType: undefined }), scaleType: null })));
    expect(norm(bereich("Bewertungen").textContent)).toContain("BRL 1–5");
    expect(traegt(noteVon("Unterrichtsvorbereitung", "Planung und Struktur").zeile, "Übertrifft die Anforderungen")).toBe(true);
  });

  it("Wörter der Skala aus dem Snapshot gehen vor", async () => {
    await zeige(daten(voll({ templateSnapshot: snapshot({ scaleLabels: { "4": "Sehr ordentlich" } }) })));
    const k1 = noteVon("Unterrichtsvorbereitung", "Planung und Struktur");
    expect(traegt(k1.zeile, "Sehr ordentlich")).toBe(true);
    expect(traegt(k1.zeile, "Übertrifft die Anforderungen")).toBe(false);
  });

  it("ohne Snapshot oder ohne Kategorien kein Bereich „Bewertungen“", async () => {
    await zeige(daten(voll({ templateSnapshot: null })));
    expect(gibtBereich("Bewertungen")).toBe(false);
    expect(gibtBereich("Gesamturteil")).toBe(true);
    cleanup();
    await zeige(daten(voll({ templateSnapshot: snapshot({ categories: [] }) })));
    expect(gibtBereich("Bewertungen")).toBe(false);
  });
});

describe("Gesamturteil", () => {
  it("„Ja, erfüllt“, Hilfsvisualisierung mit Gesamtschnitt, Begründung; Rechtsgrundlage BRL Nr. 7.5", async () => {
    await zeige();
    const b = bereich("Gesamturteil");
    expect(within(b).getByText("Erfüllt die Anforderungen?")).toBeTruthy();
    expect(within(b).getByText(/Ja, erfüllt/)).toBeTruthy();
    expect(within(b).getByText("Hilfsvisualisierung — Gesamtschnitt")).toBeTruthy();
    expect(lesbar(b)).toMatch(schnitt("3.94"));
    expect(within(b).getByText("Begründung")).toBeTruthy();
    expect(norm(b.textContent)).toContain(norm(BEGRUENDUNG));
    nenntRechtsgrundlage(b, "BRL_7_5");
  });

  it("„Nein, erfüllt nicht“", async () => {
    await zeige(daten(voll({ meetsRequirementsManual: false })));
    const b = bereich("Gesamturteil");
    expect(within(b).getByText(/Nein, erfüllt nicht/)).toBeTruthy();
    expect(within(b).queryByText(/Ja, erfüllt/)).toBeNull();
  });

  it("ohne Entscheidung, Schnitt und Begründung: „Keine Entscheidung“, sonst nichts", async () => {
    await zeige(daten(leer()));
    const b = bereich("Gesamturteil");
    expect(within(b).getByText("Keine Entscheidung")).toBeTruthy();
    expect(within(b).queryByText(/Ja, erfüllt/)).toBeNull();
    expect(within(b).queryByText(/Nein, erfüllt nicht/)).toBeNull();
    expect(within(b).queryByText("Hilfsvisualisierung — Gesamtschnitt")).toBeNull();
    expect(lesbar(b)).not.toMatch(IRGENDEIN_SCHNITT);
    expect(within(b).queryByText("Begründung")).toBeNull();
  });
});

describe("Gespräche", () => {
  const NOTIZ_NACH = "Stärken in der Gesprächsführung besprochen.";
  const NOTIZ_GESPRAECH = "Selbsteinschätzung deckt sich weitgehend.";

  it("Nachbesprechung und Beurteilungsgespräch mit Zeitpunkt und Notiz; BRL Nr. 9.1 und 10.1", async () => {
    await zeige();
    const b = bereich("Gespräche");
    // Zeitpunkt vorn; ob die Notiz in derselben Zeile oder darunter steht, ist egal.
    expect(wertZu("Nachbesprechung", b)).toMatch(zeitpunktVorn(17, 3, 2026, 14, "00"));
    // Sommerzeit: 12:30 UTC ist 14:30 in Berlin.
    expect(wertZu("Beurteilungsgespräch", b)).toMatch(zeitpunktVorn(14, 4, 2026, 14, "30"));
    // Jede Notiz steht unter ihrem Gespraech: Nachbesprechung, Notiz, Beurteilungsgespraech, Notiz.
    const folge = [
      einzig("Nachbesprechung", b),
      einzig(NOTIZ_NACH, b),
      einzig("Beurteilungsgespräch", b),
      einzig(NOTIZ_GESPRAECH, b),
    ];
    for (let i = 1; i < folge.length; i++) expect(vorher(folge[i - 1], folge[i])).toBe(true);
    for (const schluessel of ["BRL_9_1", "BRL_10_1"]) nenntRechtsgrundlage(b, schluessel);
  });

  it("leer: „—“ und keine Notizen", async () => {
    await zeige(daten(leer()));
    const b = bereich("Gespräche");
    expect(wertZu("Nachbesprechung", b)).toBe("—");
    expect(wertZu("Beurteilungsgespräch", b)).toBe("—");
    expect(norm(b.textContent)).not.toContain(NOTIZ_NACH);
    expect(norm(b.textContent)).not.toContain(NOTIZ_GESPRAECH);
  });
});

describe("Bekanntgabe & Gegenäußerung", () => {
  it("Link erstellt und quittiert mit Zeitpunkt, Gegenäußerung mit Eingang; § 92 LBG NRW", async () => {
    await zeige();
    const b = bereich("Bekanntgabe & Gegenäußerung");
    expect(wertZu("Bekanntgabe-Link erstellt", b)).toMatch(zeitpunkt(22, 4, 2026, 10, "00"));
    expect(wertZu("Quittiert am", b)).toMatch(zeitpunkt(24, 4, 2026, 12, "00"));
    expect(within(b).getByText("Gegenäußerung der Lehrkraft")).toBeTruthy();
    expect(norm(b.textContent)).toMatch(/eingegangen 24\.0?4\.2026, 12:05/);
    expect(norm(b.textContent)).toContain(norm(GEGENAEUSSERUNG));
    for (const schluessel of ["LBG_92_1", "LBG_92_1_S6"]) nenntRechtsgrundlage(b, schluessel);
  });

  it("Gegenäußerung ohne Zeitpunkt: kein „eingegangen“", async () => {
    await zeige(daten(voll({ rebuttalAt: null })));
    const b = bereich("Bekanntgabe & Gegenäußerung");
    expect(norm(b.textContent)).toContain(norm(GEGENAEUSSERUNG));
    expect(norm(b.textContent)).not.toContain("eingegangen");
  });

  it("ohne Gegenäußerung kein Kasten; leere Zeitpunkte „—“", async () => {
    await zeige(daten(leer()));
    const b = bereich("Bekanntgabe & Gegenäußerung");
    expect(within(b).queryByText("Gegenäußerung der Lehrkraft")).toBeNull();
    expect(wertZu("Bekanntgabe-Link erstellt", b)).toBe("—");
    expect(wertZu("Quittiert am", b)).toBe("—");
  });
});

// =============================================
// 5. Referenz
// =============================================

describe("Referenz", () => {
  const REFERENZ = leer({
    assessmentType: "REFERENZ",
    assessmentNumber: 2,
    templateSnapshot: null,
    referenceData: {
      klassenleitung: "Nein",
      belastbarkeit: "Ja",
      andachtsbesuch: "Teilweise",
      "vollzeit-perspektive": "",
      "mitarbeit-gemeinde": "Ja",
      "unbekannter-punkt": "Ja",
    },
    gemeindeReferenz: "Aktiv in der Jugendarbeit der Gemeinde Beispielstadt.",
    submittedAt: "2026-04-20T22:30:00.000Z",
  });

  it("zeigt „n. Referenz“ und nur Prüfpunkte statt der Teile der Beurteilung", async () => {
    await zeige(daten(REFERENZ));
    expect(wertZu("Beurteilung", bereich("Stammdaten"))).toBe("2. Referenz");
    for (const titel of ["Vorbereitung", "Bewertungen", "Gesamturteil", "Gespräche", "Bekanntgabe & Gegenäußerung"]) {
      expect(gibtBereich(titel)).toBe(false);
    }
    for (const titel of ["Stammdaten", "Prüfpunkte", "Audit-Trail", "Schlüsseldaten"]) {
      expect(gibtBereich(titel)).toBe(true);
    }
    // Rechtsgrundlagen der Beurteilung fehlen mit ihren Bereichen; der Audit-Trail behaelt seine.
    expect(koerper()).not.toContain(LEGAL_REFERENCES.BRL_4_10.shortLabel);
    expect(koerper()).not.toContain(LEGAL_REFERENCES.BRL_7_5.shortLabel);
    nenntRechtsgrundlage(bereich("Audit-Trail"), "BRL_14");
    expect(wertZu("Eingereicht am", bereich("Schlüsseldaten"))).toMatch(datum(21, 4, 2026));
  });

  it("auch die Referenz zeigt den Workflow-Status der Beurteilung (Strukturprüfung, Bestand)", async () => {
    // Die Schritte Vorb./Beob./Bew./Gespr. gibt es fuer eine Referenz nicht; eingereicht zaehlt trotzdem 5.
    await zeige(daten(REFERENZ));
    expect(wertZu("Workflow-Status")).toBe("Eingereicht (Schritt 6 von 9)");
  });

  it("die Angabe „welcher Bereich?“ zur Mitarbeit in der Gemeinde erscheint nicht (Bestand)", async () => {
    // Das Formular der Schulleitung speichert sie unter `mitarbeit-gemeinde_detail`; die
    // Pruefseite liest nur die Schluessel aus REFERENZ_LABELS.
    await zeige(daten({ ...REFERENZ, referenceData: { ...REFERENZ.referenceData, "mitarbeit-gemeinde_detail": "Jugendchor" } }));
    expect(wertZu("Mitarbeit in der Gemeinde — welcher Bereich?", bereich("Prüfpunkte"))).toBe("Ja");
    expect(koerper()).not.toContain("Jugendchor");
  });

  it("mit leeren Antworten steht „Prüfpunkte“ ohne einen Prüfpunkt da (Bestand)", async () => {
    // `{}` hinterlaesst das Zwischenspeichern, bevor die Schulleitung etwas angekreuzt hat.
    await zeige(daten({ ...REFERENZ, referenceData: {}, gemeindeReferenz: null }));
    const b = bereich("Prüfpunkte");
    expect(norm(b.textContent)).not.toContain("Regelmäßiger Andachtsbesuch");
    expect(norm(b.textContent)).not.toContain("Belastbarkeit");
    expect(norm(b.textContent)).not.toMatch(/\b(Ja|Nein|Teilweise)\b/);
  });

  it("ein anderer Typ als BEURTEILUNG gilt als Referenz", async () => {
    await zeige(daten({ ...REFERENZ, assessmentType: "SONSTIGES", assessmentNumber: 3 }));
    expect(wertZu("Beurteilung", bereich("Stammdaten"))).toBe("3. Referenz");
    expect(gibtBereich("Prüfpunkte")).toBe(true);
    expect(gibtBereich("Vorbereitung")).toBe(false);
  });

  it("Prüfpunkte in der festen Reihenfolge, nur beantwortete und bekannte, dazu die Gemeinde-Referenz", async () => {
    await zeige(daten(REFERENZ));
    const b = bereich("Prüfpunkte");
    expect(wertZu("Regelmäßiger Andachtsbesuch", b)).toBe("Teilweise");
    expect(wertZu("Belastbarkeit", b)).toBe("Ja");
    expect(wertZu("Klassenleitung übernommen", b)).toBe("Nein");
    expect(wertZu("Mitarbeit in der Gemeinde — welcher Bereich?", b)).toBe("Ja");
    const reihe = ["Regelmäßiger Andachtsbesuch", "Belastbarkeit", "Klassenleitung übernommen", "Mitarbeit in der Gemeinde — welcher Bereich?"].map(
      (s) => einzig(s, b),
    );
    for (let i = 1; i < reihe.length; i++) expect(vorher(reihe[i - 1], reihe[i])).toBe(true);
    expect(within(b).queryByText("Perspektive Vollzeit / mind. 75%")).toBeNull();
    expect(norm(b.textContent)).not.toContain("unbekannter-punkt");
    expect(within(b).getByText("Gemeinde-Referenz")).toBeTruthy();
    expect(within(b).getByText("Aktiv in der Jugendarbeit der Gemeinde Beispielstadt.")).toBeTruthy();
  });

  it("ohne Antworten kein Bereich „Prüfpunkte“, ohne Gemeinde-Referenz kein Kasten", async () => {
    await zeige(daten({ ...REFERENZ, referenceData: null }));
    expect(gibtBereich("Prüfpunkte")).toBe(false);
    cleanup();
    await zeige(daten({ ...REFERENZ, gemeindeReferenz: null }));
    expect(within(bereich("Prüfpunkte")).queryByText("Gemeinde-Referenz")).toBeNull();
  });
});

// =============================================
// 6. Audit-Trail, Schluesseldaten, Fussvermerk
// =============================================

describe("Audit-Trail", () => {
  const LABELS = [
    "Angefordert durch HR",
    "Eingereicht durch Schulleitung",
    "Bekanntgabe-Link an Lehrkraft erstellt",
    "Quittiert durch Lehrkraft",
    "In Personalakte aufgenommen",
  ];

  it("Einträge in der gelieferten Reihenfolge, mit Wort, Person (falls bekannt) und Zeitpunkt in deutscher Zeit", async () => {
    await zeige();
    const b = bereich("Audit-Trail");
    const elemente = LABELS.map((l) => einzig(l, b));
    for (let i = 1; i < elemente.length; i++) expect(vorher(elemente[i - 1], elemente[i])).toBe(true);

    const angefordert = norm(blockVon(LABELS[0], LABELS, b).textContent);
    expect(angefordert).toContain("durch Petra Personal");
    expect(angefordert).toMatch(/27\.0?2\.2026, 16:00/);

    // Ohne Person (Schulleitung ueber ihren Link): kein „durch …“; 22:30 UTC ist schon der 21.04.
    const eingereicht = norm(blockVon(LABELS[1], LABELS, b).textContent).replace(LABELS[1], "");
    expect(eingereicht).not.toContain("durch");
    expect(eingereicht).toMatch(/21\.0?4\.2026, 0?0:30/);

    expect(norm(blockVon(LABELS[4], LABELS, b).textContent)).toMatch(/0?4\.0?5\.2026, 0?9:00/);
    nenntRechtsgrundlage(b, "BRL_14");
  });

  it("Gegenäußerung im Protokoll mit eigenem Wort", async () => {
    await zeige(
      daten(voll(), {
        auditLog: [
          { id: "r1", action: "ASSESSMENT_REBUTTAL_FILED", createdAt: "2026-04-24T10:05:00.000Z", actorName: null },
        ],
      }),
    );
    const b = bereich("Audit-Trail");
    expect(within(b).getByText("Gegenäußerung durch Lehrkraft")).toBeTruthy();
    expect(norm(b.textContent)).toMatch(/24\.0?4\.2026, 12:05/);
    expect(norm(b.textContent)).not.toContain("ASSESSMENT_REBUTTAL_FILED");
  });

  it("unbekannte Aktion steht roh da", async () => {
    await zeige(
      daten(voll(), {
        auditLog: [{ id: "x1", action: "SONDERFALL_X", createdAt: "2026-05-05T08:00:00.000Z", actorName: null }],
      }),
    );
    expect(within(bereich("Audit-Trail")).getByText("SONDERFALL_X")).toBeTruthy();
  });

  it("leer: „Keine protokollierten Aktionen.“", async () => {
    await zeige(daten(voll(), { auditLog: [] }));
    expect(within(bereich("Audit-Trail")).getByText("Keine protokollierten Aktionen.")).toBeTruthy();
  });
});

describe("Schlüsseldaten und Fußvermerk", () => {
  it("Tage in deutscher Zeit (eingereicht 22:30 UTC = 21.04. in Berlin)", async () => {
    await zeige();
    const b = bereich("Schlüsseldaten");
    expect(wertZu("Eingereicht am", b)).toMatch(datum(21, 4, 2026));
    expect(wertZu("Bekanntgegeben am", b)).toMatch(datum(22, 4, 2026));
    expect(wertZu("Quittiert am", b)).toMatch(datum(24, 4, 2026));
    expect(wertZu("In Personalakte", b)).toMatch(datum(4, 5, 2026));
  });

  it("leer: „—“", async () => {
    await zeige(daten(leer()));
    const b = bereich("Schlüsseldaten");
    for (const feld of ["Eingereicht am", "Bekanntgegeben am", "Quittiert am", "In Personalakte"]) {
      expect(wertZu(feld, b)).toBe("—");
    }
  });

  it("Fußvermerk zur Prüfseite Wort für Wort", async () => {
    await zeige();
    expect(
      screen.getByText(
        "Verifiziert durch das CREDO HR-Portal — diese Sicht ist nicht indiziert und kann nur mit dem vollständigen Verifikations-Token aufgerufen werden.",
      ),
    ).toBeTruthy();
  });

  it("die Bereiche der Beurteilung in fester Folge (Strukturprüfung)", async () => {
    await zeige();
    const folge = [
      "Stammdaten",
      "Vorbereitung",
      "Bewertungen",
      "Gesamturteil",
      "Gespräche",
      "Bekanntgabe & Gegenäußerung",
      "Audit-Trail",
      "Schlüsseldaten",
    ].map((t) => screen.getByRole("heading", { name: t }));
    for (let i = 1; i < folge.length; i++) expect(vorher(folge[i - 1], folge[i])).toBe(true);
    expect(vorher(screen.getByText("Workflow-Status"), folge[0])).toBe(true);
  });
});

// =============================================
// 7. Lader (echt, Prisma nachgebaut)
// =============================================

/** Die Teile von Prisma, die der Lader anfasst — nur in diesem Block belegt. */
interface PrismaNachbau {
  civilServiceAssessment?: { findUnique: jest.Mock };
  auditLog?: { findMany: jest.Mock; create: jest.Mock };
}

describe("Lader: Abfragen und Protokoll (echter Lader, Prisma nachgebaut)", () => {
  const { loadVerifyAssessment } = jest.requireActual<typeof import("@/lib/verify-assessment")>(
    "@/lib/verify-assessment",
  );
  const prismaNachbau = jest.requireMock<{ prisma: PrismaNachbau }>("@/lib/db").prisma;
  const IP = "2001:db8::7";
  const AKTIONEN = [
    "ASSESSMENT_REQUESTED",
    "ASSESSMENT_SUBMITTED",
    "ASSESSMENT_RELEASED_TO_EMPLOYEE",
    "ASSESSMENT_ACKNOWLEDGED",
    "ASSESSMENT_REBUTTAL_FILED",
    "ASSESSMENT_ARCHIVED",
  ];

  let findUnique: jest.Mock;
  let findMany: jest.Mock;
  let create: jest.Mock;

  beforeEach(() => {
    findUnique = jest.fn();
    findMany = jest.fn().mockResolvedValue([]);
    create = jest.fn().mockResolvedValue({});
    prismaNachbau.civilServiceAssessment = { findUnique };
    prismaNachbau.auditLog = { findMany, create };
  });

  afterEach(() => {
    // Andere Tests verlassen sich auf ein leeres Prisma.
    delete prismaNachbau.civilServiceAssessment;
    delete prismaNachbau.auditLog;
  });

  /** Eine Zeile wie aus der Datenbank — mit Feldern, die nie hinausgehen duerfen. */
  function zeile() {
    return {
      id: "ass-1",
      processId: "proc-1",
      token: "link-der-schulleitung-0001",
      tokenExpiresAt: new Date("2026-06-01T00:00:00.000Z"),
      employeeAckToken: "link-der-lehrkraft-0001",
      acknowledgedByEmployeeIp: "2001:db8::99",
      assessmentNumber: 1,
      assessmentType: "BEURTEILUNG",
      verifyToken: TOKEN,
      scheduledDate: new Date("2026-03-17T08:15:00.000Z"),
      announcedAt: null,
      fach: "Mathematik",
      klasse: "7b",
      vertrauenslehrkraft: null,
      unbiasedConfirmed: true,
      unbiasedConfirmedAt: new Date("2026-03-03T09:00:00.000Z"),
      scaleType: "BRL_1_5",
      templateSnapshot: snapshot(),
      ratingsData: { k1: 4 },
      meetsRequirementsManual: true,
      overallReasoning: BEGRUENDUNG,
      overallGrade: 3.94,
      referenceData: null,
      gemeindeReferenz: null,
      postReviewAt: null,
      postReviewNotes: null,
      beurteilungsgespraechAt: null,
      beurteilungsgespraechNotes: null,
      releasedToEmployeeAt: null,
      acknowledgedByEmployeeAt: null,
      rebuttalText: null,
      rebuttalAt: null,
      archivedAt: null,
      submittedAt: new Date("2026-04-20T22:30:00.000Z"),
      recipientEmail: "schulleitung@beispiel.invalid",
      recipientName: "Max Muster",
      process: {
        id: "proc-1",
        displayId: "VB-2026-GSH-0007",
        employeeFirstName: "Lena",
        employeeLastName: "Beispiel",
        employeePersonalNr: "100245",
        employeeEmail: "lena.beispiel@beispiel.invalid",
        applicationToken: "link-des-antrags-0001",
        organization: { name: "Gesamtschule Testhausen", mandantNumber: "101" },
      },
    };
  }

  it("bekannter Token: Beurteilung, Audit-Trail, Protokoll „gesehen“ — in dieser Reihenfolge und mit diesen Argumenten", async () => {
    findUnique.mockResolvedValue(zeile());
    findMany.mockResolvedValue([
      {
        id: "a1",
        action: "ASSESSMENT_REQUESTED",
        details: { assessmentId: "ass-1" },
        createdAt: new Date("2026-02-27T15:00:00.000Z"),
        user: { firstName: "Petra", lastName: "Personal" },
      },
      // eine andere Beurteilung desselben Vorgangs — faellt heraus
      {
        id: "a2",
        action: "ASSESSMENT_SUBMITTED",
        details: { assessmentId: "ass-2" },
        createdAt: new Date("2026-03-01T10:00:00.000Z"),
        user: null,
      },
      // ohne Details bzw. ohne Beurteilung in den Details — bleibt
      {
        id: "a3",
        action: "ASSESSMENT_RELEASED_TO_EMPLOYEE",
        details: null,
        createdAt: new Date("2026-04-22T08:00:00.000Z"),
        user: { firstName: "Petra", lastName: "" },
      },
      {
        id: "a4",
        action: "ASSESSMENT_ARCHIVED",
        details: { quelle: "hr" },
        createdAt: new Date("2026-05-04T07:00:00.000Z"),
        user: null,
      },
    ]);

    const ergebnis = await loadVerifyAssessment(TOKEN, IP);

    expect(findUnique.mock.calls).toEqual([
      [
        {
          where: { verifyToken: TOKEN },
          include: { process: { include: { organization: { select: { name: true, mandantNumber: true } } } } },
        },
      ],
    ]);
    expect(findMany.mock.calls).toEqual([
      [
        {
          where: { civilServiceId: "proc-1", action: { in: AKTIONEN } },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            action: true,
            details: true,
            createdAt: true,
            user: { select: { firstName: true, lastName: true } },
          },
        },
      ],
    ]);
    expect(create.mock.calls).toEqual([
      [
        {
          data: {
            civilServiceId: "proc-1",
            processType: "CIVIL_SERVICE",
            action: "VERIFY_PAGE_VIEWED",
            ipAddress: IP,
            details: { assessmentId: "ass-1", assessmentNumber: 1, assessmentType: "BEURTEILUNG" },
          },
        },
      ],
    ]);
    expect(findUnique.mock.invocationCallOrder[0]).toBeLessThan(findMany.mock.invocationCallOrder[0]);
    expect(findMany.mock.invocationCallOrder[0]).toBeLessThan(create.mock.invocationCallOrder[0]);

    expect(ergebnis).not.toBeNull();
    expect(ergebnis!.process).toEqual({
      displayId: "VB-2026-GSH-0007",
      employeeFirstName: "Lena",
      employeeLastName: "Beispiel",
      employeePersonalNr: "100245",
      organizationName: "Gesamtschule Testhausen",
      mandantNumber: "101",
    });
    expect(ergebnis!.auditLog).toEqual([
      { id: "a1", action: "ASSESSMENT_REQUESTED", createdAt: "2026-02-27T15:00:00.000Z", actorName: "Petra Personal" },
      { id: "a3", action: "ASSESSMENT_RELEASED_TO_EMPLOYEE", createdAt: "2026-04-22T08:00:00.000Z", actorName: "Petra" },
      { id: "a4", action: "ASSESSMENT_ARCHIVED", createdAt: "2026-05-04T07:00:00.000Z", actorName: null },
    ]);
    // Zeitpunkte als ISO-Text, leere als null.
    expect(ergebnis!.assessment.scheduledDate).toBe("2026-03-17T08:15:00.000Z");
    expect(ergebnis!.assessment.submittedAt).toBe("2026-04-20T22:30:00.000Z");
    expect(ergebnis!.assessment.announcedAt).toBeNull();
  });

  it("Datenzuschnitt: genau die Felder der Prüfseite, keine Links, keine Adresse der Lehrkraft, keine IP", async () => {
    findUnique.mockResolvedValue(zeile());
    const ergebnis = await loadVerifyAssessment(TOKEN, IP);
    expect(Object.keys(ergebnis!).sort()).toEqual(["assessment", "auditLog", "process"]);
    expect(Object.keys(ergebnis!.assessment).sort()).toEqual(Object.keys(leer()).sort());
    const text = JSON.stringify(ergebnis);
    for (const geheim of [
      "link-der-schulleitung-0001",
      "link-der-lehrkraft-0001",
      "link-des-antrags-0001",
      "lena.beispiel@beispiel.invalid",
      "2001:db8::99",
      "proc-1",
    ]) {
      expect(text).not.toContain(geheim);
    }
  });

  it("unbekannter Token: Protokoll „nicht gefunden“ nur mit den ersten 8 Zeichen, kein Audit-Trail, null", async () => {
    findUnique.mockResolvedValue(null);
    const fremd = "ffffffff-0000-4000-8000-000000000000";
    await expect(loadVerifyAssessment(fremd, IP)).resolves.toBeNull();
    expect(findUnique).toHaveBeenCalledTimes(1);
    expect(findMany).not.toHaveBeenCalled();
    expect(create.mock.calls).toEqual([
      [
        {
          data: {
            processType: "CIVIL_SERVICE",
            action: "VERIFY_PAGE_NOT_FOUND",
            ipAddress: IP,
            details: { verifyTokenPrefix: "ffffffff" },
          },
        },
      ],
    ]);
  });

  it("ein Fehler beim Protokollieren hält die Seite nicht auf", async () => {
    create.mockRejectedValue(new Error("Protokoll nicht schreibbar"));
    findUnique.mockResolvedValue(zeile());
    await expect(loadVerifyAssessment(TOKEN, IP)).resolves.toMatchObject({ assessment: { id: "ass-1" } });
    findUnique.mockResolvedValue(null);
    await expect(loadVerifyAssessment("ffffffff-0000-4000-8000-000000000000", IP)).resolves.toBeNull();
  });

  it("Länge des Tokens: 16 bis 64 Zeichen fragen die Datenbank, 15 und 65 nicht", async () => {
    findUnique.mockResolvedValue(null);
    await loadVerifyAssessment("a".repeat(15), IP);
    await loadVerifyAssessment("a".repeat(65), IP);
    expect(findUnique).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
    await loadVerifyAssessment("a".repeat(16), IP);
    await loadVerifyAssessment("a".repeat(64), IP);
    expect(findUnique.mock.calls.map(([arg]) => (arg as { where: { verifyToken: string } }).where.verifyToken.length)).toEqual([
      16, 64,
    ]);
  });
});

// =============================================
// 8. Bausteine und Barrierefreiheit (U5d.4)
// =============================================

describe("Bausteine und Barrierefreiheit (U5d.4)", () => {
  const KONTAKT = "personal@beispiel.invalid";

  const REFERENZ_DATEN = () =>
    daten(
      leer({
        assessmentType: "REFERENZ",
        assessmentNumber: 2,
        templateSnapshot: null,
        referenceData: { belastbarkeit: "Ja", klassenleitung: "Nein", andachtsbesuch: "Teilweise" },
        gemeindeReferenz: "Aktiv in der Jugendarbeit der Gemeinde Beispielstadt.",
      }),
    );

  /** 30 Aufrufe von einer IP, der 31. zeichnet die Sperrseite. */
  async function zeigeSperrseite() {
    kopf = { "x-forwarded-for": neueIp() };
    lader.mockResolvedValue(daten());
    for (let i = 0; i < 30; i++) await seite();
    const ergebnis = await seite();
    await act(async () => {
      render(ergebnis);
    });
  }

  async function zeigeNichtGefunden() {
    await act(async () => {
      render(
        <KontaktAnbieter kontakt={KONTAKT}>
          <PruefseiteNichtGefunden />
        </KontaktAnbieter>,
      );
    });
  }

  async function zeigeFehler(reset: () => void = jest.fn()) {
    await act(async () => {
      render(
        <KontaktAnbieter kontakt={KONTAKT}>
          <PruefseiteFehler error={new Error("Datenbank nicht erreichbar")} reset={reset} />
        </KontaktAnbieter>,
      );
    });
  }

  /** Ebenen aller Ueberschriften in Dokumentfolge. */
  const ebenen = () => Array.from(document.body.querySelectorAll("h1, h2, h3, h4, h5, h6, [role=heading]")).map(ebene);

  /** Genau eine h1, sie steht vorn, und keine Ebene wird uebersprungen. */
  function pruefeUeberschriften() {
    const folge = ebenen();
    expect(folge.filter((e) => e === 1)).toHaveLength(1);
    expect(folge[0]).toBe(1);
    for (let i = 1; i < folge.length; i++) expect(folge[i]).toBeLessThanOrEqual(folge[i - 1] + 1);
  }

  /** Zustands- und CI-Farben, die eine Note, ein Urteil oder eine Antwort nicht tragen (F9, E1). */
  const ZUSTANDSFARBE = /\b(bg|text|border|ring)-(credo-(gruen|rot|gelb|blau)|ok|critical|wait|info)(-soft)?\b/;

  it("je Ansicht genau eine h1 vorn, die Ebenen ohne Sprung (h1 → h2 Abschnitt → h3 Kategorie)", async () => {
    await zeige();
    pruefeUeberschriften();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Verifikation Dienstliche Beurteilung");
    expect(screen.getByRole("heading", { level: 3, name: "Unterricht oder Ausbildung" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "Zusammenarbeit" })).toBeTruthy();
    cleanup();
    for (const zeigen of [
      () => zeige(REFERENZ_DATEN()),
      () => zeige(daten(leer())),
      zeigeSperrseite,
      zeigeNichtGefunden,
      () => zeigeFehler(),
    ]) {
      await zeigen();
      pruefeUeberschriften();
      cleanup();
    }
  });

  it("Kopf im Rahmen (Titel und Einrichtung, keine h1), Abschnitte als benannte Bereiche, Fußvermerk außerhalb von main", async () => {
    await zeige();
    const kopfBereich = screen.getByRole("banner");
    expect(norm(kopfBereich.textContent)).toContain("Verifikation");
    expect(norm(kopfBereich.textContent)).toContain("Gesamtschule Testhausen");
    expect(within(kopfBereich).queryByRole("heading")).toBeNull();
    for (const titel of [
      "Stammdaten",
      "Vorbereitung",
      "Bewertungen",
      "Gesamturteil",
      "Gespräche",
      "Bekanntgabe & Gegenäußerung",
      "Audit-Trail",
      "Schlüsseldaten",
    ]) {
      expect(screen.getByRole("region", { name: titel })).toBeTruthy();
    }
    const fuss = screen.getByRole("contentinfo");
    expect(norm(fuss.textContent)).toContain("Verifiziert durch das CREDO HR-Portal");
    expect(norm(screen.getByRole("main").textContent)).not.toContain("Verifiziert durch das CREDO HR-Portal");
    // Pruefcode und Stand stehen im Inhalt, nicht im Kopf.
    expect(wertZu("Verifikations-Code", screen.getByRole("main"))).toBe(PRUEFCODE);
    expect(norm(kopfBereich.textContent)).not.toContain(PRUEFCODE);
  });

  it("Noten neutral (F9): Zahl und Wort sichtbar, für Screenreader „Note“; ohne Note „nicht bewertet“", async () => {
    await zeige();
    // Derselbe Baustein wie auf der Kenntnisnahme (`NoteMarke`): „Note 4: …“.
    const note = (el: Element) => lesbar(el).replace(/ :/g, ":");
    expect(note(noteVon("Unterrichtsvorbereitung", "Planung und Struktur").zeile)).toContain(
      "Note 4: Übertrifft die Anforderungen",
    );
    expect(note(noteVon("Teamfähigkeit", "Im Kollegium und mit Eltern").zeile)).toContain(
      "Note 5: Übertrifft die Anforderungen in besonderem Maße",
    );
    const ohne = noteVon("Kritikfähigkeit").zeile;
    expect(lesbar(ohne)).toContain("nicht bewertet");
    // Der Strich ist Zierde, gehoert wird „nicht bewertet“.
    expect(einzig("—", ohne).getAttribute("aria-hidden")).toBe("true");
    // Schulnoten ebenso mit Wort.
    cleanup();
    await zeige(daten(voll({ templateSnapshot: snapshot({ scaleType: "SCHULNOTEN_1_6" }), ratingsData: { k1: 2 } })));
    expect(note(noteVon("Unterrichtsvorbereitung", "Planung und Struktur").zeile)).toContain("Note 2: Gut");
  });

  it("keine Ampel und kein Tooltip: Noten, Urteil, Prüfpunkte und Rechtsgrundlagen ohne Zustandsfarbe, ohne title", async () => {
    for (const d of [daten(), daten(voll({ meetsRequirementsManual: false })), REFERENZ_DATEN()]) {
      await zeige(d);
      const inhalt = screen.getByRole("main");
      const farbig = Array.from(inhalt.querySelectorAll("[class]")).filter((el) =>
        ZUSTANDSFARBE.test(el.getAttribute("class") ?? ""),
      );
      expect(farbig).toEqual([]);
      expect(inhalt.querySelectorAll("[title]")).toHaveLength(0);
      expect(inhalt.querySelectorAll("[data-ton]")).toHaveLength(0);
      // Kein Haken- oder Kreuzzeichen als Bedeutungstraeger.
      expect(norm(inhalt.textContent)).not.toMatch(/[✓✗✕]/);
      cleanup();
    }
  });

  it("Rechtsgrundlagen mit Kurzform und voller Bezeichnung sichtbar im Text", async () => {
    await zeige();
    const je: [string, string[]][] = [
      ["Vorbereitung", ["BRL_4_10", "BRL_8_3"]],
      ["Gesamturteil", ["BRL_7_5"]],
      ["Gespräche", ["BRL_9_1", "BRL_10_1"]],
      ["Bekanntgabe & Gegenäußerung", ["LBG_92_1", "LBG_92_1_S6"]],
      ["Audit-Trail", ["BRL_14"]],
    ];
    for (const [titel, schluessel] of je) {
      const t = norm(bereich(titel).textContent);
      for (const k of schluessel) {
        expect(t).toContain(LEGAL_REFERENCES[k].shortLabel);
        expect(t).toContain(LEGAL_REFERENCES[k].title);
      }
    }
  });

  it("Schnitte sichtbar wie bisher („Ø 3.67“), gehört als „Schnitt“", async () => {
    await zeige();
    const kategorie = blockVon("Unterricht oder Ausbildung", KATEGORIEN);
    expect(norm(kategorie.textContent)).toMatch(/Ø\s*Schnitt\s*3\.67/);
    const zeichen = elementeMitText("Ø", kategorie);
    expect(zeichen).toHaveLength(1);
    expect(zeichen[0].getAttribute("aria-hidden")).toBe("true");
    expect(lesbar(kategorie)).toMatch(/bewertet 2 \/ 2/);
    expect(lesbar(bereich("Gesamturteil"))).toMatch(/Schnitt 3\.94/);
  });

  it("nichts wird abgeschnitten, und lange Texte brechen um statt zu verschwinden", async () => {
    const lang = "Unterrichtsvorbereitung mit einer sehr langen Beschreibung ".repeat(4).trim();
    await zeige(
      daten(
        voll({
          templateSnapshot: snapshot({
            categories: [
              {
                id: "kat-a",
                name: "Unterricht oder Ausbildung",
                orderIndex: 0,
                criteria: [{ id: "k1", name: "Unterrichtsvorbereitung", orderIndex: 0, weight: 1, description: lang }],
              },
            ],
          }),
        }),
      ),
    );
    expect(document.body.querySelectorAll(".truncate")).toHaveLength(0);
    expect(screen.getByText(lang)).toBeTruthy();
  });

  it("Datum und Uhrzeit nur in deutscher Schreibweise — nie ISO", async () => {
    for (const d of [daten(), REFERENZ_DATEN()]) {
      await zeige(d);
      expect(koerper()).not.toMatch(/\d{4}-\d{2}-\d{2}/);
      expect(koerper()).not.toMatch(/T\d{2}:\d{2}/);
      cleanup();
    }
    await zeige();
    expect(wertZu("Termin", bereich("Vorbereitung"))).toBe("17.03.2026, 09:15");
    expect(wertZu("Eingereicht am", bereich("Schlüsseldaten"))).toBe("21.04.2026");
  });

  it("Referenz ohne beantwortete Prüfpunkte und ohne Gemeinde-Referenz: benannter Bereich ohne neuen Satz (Wortlaut unverändert)", async () => {
    // Bestand: Die Gruppe steht leer da. Einen Leertext gab es vorher nicht; er
    // waere neuer Wortlaut und gehoert nicht in U5d.4.
    await zeige(daten({ ...REFERENZ_DATEN().assessment, referenceData: {}, gemeindeReferenz: null }));
    const leerer = screen.getByRole("region", { name: "Prüfpunkte" });
    expect(norm(leerer.textContent)).toBe("Prüfpunkte");
    cleanup();
    await zeige(REFERENZ_DATEN());
    const gefuellt = screen.getByRole("region", { name: "Prüfpunkte" });
    expect(within(gefuellt).getAllByText(/^(Ja|Nein|Teilweise)$/)).toHaveLength(3);
  });

  it("Sperrseite im Rahmen (F13): Titel aus dem Katalog, der eigene Satz, kein Knopf, keine Daten", async () => {
    await zeigeSperrseite();
    const zustand = document.querySelector("[data-link-zustand]");
    expect(zustand?.getAttribute("data-link-zustand")).toBe("ZU_VIELE");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(LINK_TEXTE.ZU_VIELE.titel);
    expect(norm(screen.getByRole("banner").textContent)).toContain("Verifikation");
    // Ohne Weg zum erneuten Laden kein Knopf (die Seite ist eine Server-Komponente).
    expect(screen.queryByRole("button")).toBeNull();
    expect(koerper()).not.toContain(LINK_TEXTE.ZU_VIELE.satz);
  });

  it("unbekannter Prüfcode (F13): eigene Seite im Rahmen mit Antwortadresse statt der allgemeinen 404", async () => {
    await zeigeNichtGefunden();
    expect(document.querySelector("[data-link-zustand]")?.getAttribute("data-link-zustand")).toBe("UNBEKANNT");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(LINK_TEXTE.UNBEKANNT.titel);
    expect(
      screen.getByText(
        "Bitte scannen Sie den QR-Code im Beurteilungs-PDF erneut oder öffnen Sie den vollständigen Link. Hilft das nicht, wenden Sie sich an die Personalabteilung.",
      ),
    ).toBeTruthy();
    // Der Satz des Katalogs spricht von einer E-Mail — hier kommt der Link aus dem PDF.
    expect(koerper()).not.toContain("E-Mail");
    expect(screen.getByRole("link", { name: KONTAKT }).getAttribute("href")).toBe(`mailto:${KONTAKT}`);
    expect(koerper()).not.toContain("Zur Startseite");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("Fehler beim Laden (F13): „Seite nicht erreichbar“; „Erneut versuchen“ holt neu und setzt zurück", async () => {
    const reset = jest.fn();
    routerNachbau.refresh.mockClear();
    await zeigeFehler(reset);
    expect(document.querySelector("[data-link-zustand]")?.getAttribute("data-link-zustand")).toBe("NETZ");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(LINK_TEXTE.NETZ.titel);
    expect(screen.getByText(LINK_TEXTE.NETZ.satz)).toBeTruthy();
    expect(screen.getByRole("link", { name: KONTAKT })).toBeTruthy();
    // Kein roher Fehlertext auf der Seite.
    expect(koerper()).not.toContain("Datenbank nicht erreichbar");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Erneut versuchen" }));
    });
    expect(routerNachbau.refresh).toHaveBeenCalledTimes(1);
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it("das Segment liest die Antwortadresse wie die anderen Link-Seiten (Layout)", () => {
    expect(PruefseiteLayout).toBe(KontaktLayout);
    expect(layoutDynamic).toBe("force-dynamic");
  });

  // axe ueber mehrere Zustaende braucht im Gesamtlauf mehr als die 5 s der Vorgabe.
  it("axe: Beurteilung vollständig, leer, Schulnoten mit eigenen Wörtern, ohne Prüfcode", async () => {
    for (const d of [
      daten(),
      daten(leer()),
      daten(voll({ templateSnapshot: snapshot({ scaleType: "SCHULNOTEN_1_6", scaleLabels: { "2": "Gut" } }), ratingsData: { k1: 2 } })),
      daten(voll({ verifyToken: null, rebuttalAt: null }), { auditLog: [] }),
    ]) {
      await zeige(d);
      expect(await axeVerstoesse(document.body)).toEqual([]);
      cleanup();
    }
  }, 30_000);

  // axe ueber mehrere Zustaende braucht im Gesamtlauf mehr als die 5 s der Vorgabe.
  it("axe: Referenz mit und ohne Prüfpunkte", async () => {
    for (const d of [REFERENZ_DATEN(), daten({ ...REFERENZ_DATEN().assessment, referenceData: {}, gemeindeReferenz: null })]) {
      await zeige(d);
      expect(await axeVerstoesse(document.body)).toEqual([]);
      cleanup();
    }
  }, 30_000);

  // axe ueber mehrere Zustaende braucht im Gesamtlauf mehr als die 5 s der Vorgabe.
  it("axe: Sperrseite, unbekannter Prüfcode, Fehler beim Laden", async () => {
    for (const zeigen of [zeigeSperrseite, zeigeNichtGefunden, () => zeigeFehler()]) {
      await zeigen();
      expect(await axeVerstoesse(document.body)).toEqual([]);
      cleanup();
    }
  }, 30_000);
});
