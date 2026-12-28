/**
 * @jest-environment jsdom
 */

/**
 * Oeffentliche Seite „Antrag auf Verbeamtung" (/civil-service-application/[token]):
 * Die Lehrkraft bestaetigt die Voraussetzungen fuer die Uebernahme ins
 * Planstelleninhaberverhaeltnis und reicht den Antrag ein.
 *
 * Gerendert wird die echte Seite (page.tsx) samt Formular; nur Netz, Router
 * und next/image sind ersetzt, die Uhr ist falsch (Entprellung 1200 ms). Der
 * Test beschreibt das Verhalten VOR dem Umbau auf die Bausteine (U5d.4) und
 * muss danach unveraendert gelten — er prueft nur, was Nutzer und
 * Schnittstelle sehen: sichtbare Texte, Namen der Bedienelemente, Adresse,
 * Methode und Body jedes Aufrufs. Texte mit Ersatzschreibung („Uebernahme",
 * „pruefen", „Faecher") stehen als regulaerer Ausdruck da, der beide
 * Schreibungen trifft; der Datenschutzsatz im Fuss ist ein Rechtstext und steht
 * woertlich da. Felder ohne verknuepfte Beschriftung findet `feldZu`
 * (Beschriftung daneben, vorher ohne `for`) bzw. `eingabe` (Platzhalter oder
 * Beschriftung — vorher hatten drei Felder nur einen Platzhalter).
 *
 *  1. Laden: GET auf die Adresse des Tokens; Ueberschrift, Person, zwoelf
 *     Voraussetzungen, Zaehler, Datenschutzsatz; Zustaende aus `LINK_TEXTE`
 *     (auch „bereits eingereicht", Antwort ohne JSON = Netz), „Erneut
 *     versuchen" mit erneutem Ladezustand.
 *  2. Vorbelegung: der gespeicherte Antrag geht vor den Voraussetzungen des
 *     Vorgangs.
 *  3. Voraussetzungen: was „erfuellt" heisst je Art (Ankreuzen, Zahl,
 *     Ankreuzen mit Text bzw. Datum, Text); Hinweis unter 75 %; abgewaehlte
 *     Angaben bleiben im Stand.
 *  4. Speichern: 1200 ms nach der letzten Aenderung EIN PUT mit der ganzen
 *     Nutzlast; Fehler mit Text des Servers bzw. festem Satz, der stehen
 *     bleibt, bis das naechste Speichern BEGINNT.
 *  5. Einreichen: erst mit allen acht Selbstangaben; PUT, dann POST …/submit;
 *     Erfolgsseite; Fehler bleiben im Formular, bis der naechste Versuch
 *     beginnt.
 *  6. Bausteine und Barrierefreiheit (U5d.4, nach dem Umbau ergaenzt):
 *     Ueberschriften, Beschriftungen, Pillen, Sperrgrund, Fehler, axe.
 *
 * Die Seite setzt nirgends selbst den Fokus — es gibt keine Fokusfuehrung zu
 * charakterisieren. Die rote Umrandung der Karten, die der Server als fehlend
 * meldet (`missingCriteria`), ist nur eine Klasse und hier bewusst nicht
 * geprueft.
 */
import "@testing-library/jest-dom";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import CivilServiceApplicationPage, { type ApplicationData } from "@/app/civil-service-application/[token]/page";
import { LINK_TEXTE, linkGrund } from "@/lib/oeffentliche-links";
import { axeVerstoesse } from "../hilfen/axe";

// React 19 verlangt diese Marke, bevor act() Zustandsaenderungen einsammeln darf.
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TOKEN = "vb-token-1";
const BASIS = `/api/civil-service-application/${TOKEN}`;
const SUBMIT = `${BASIS}/submit`;
/** Entprellung des Speicherns im Formular (`SAVE_DEBOUNCE_MS`). */
const ENTPRELLUNG = 1200;

jest.mock("next/navigation", () => ({ useParams: () => ({ token: "vb-token-1" }) }));
jest.mock("next/image", () => ({ __esModule: true, default: () => null }));

// =============================================
// Testdaten (fiktiv)
// =============================================

function daten(teil: Partial<ApplicationData> = {}): ApplicationData {
  return {
    processId: "vb-1",
    displayId: "VB-2026-GSH-0004",
    employeeName: "Lena Beispiel",
    employeeEmail: "lena.beispiel@beispiel.invalid",
    organizationName: "Gesamtschule Testhausen",
    organizationShortName: "GSH",
    prerequisites: null,
    applicationData: null,
    ...teil,
  };
}

/** Alle acht Selbstangaben erfuellt — so, wie die Seite sie speichert. */
const VOLLSTAENDIG = {
  hasUnlimitedContract: true,
  intendedLongTermStay: true,
  workloadPercent: 100,
  activeCommunityMembership: true,
  activeCommunityMembershipDetail: "Gemeinde Beispielstadt, Kinderkirche",
  vebsSeminarCompleted: true,
  vebsSeminarCompletedDate: "2025-03-14",
  statusErfueller: true,
  subjectCombination: "Deutsch, Mathematik",
  foerdervereinMember: true,
};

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

/** Koerper, der kein JSON ist (etwa eine HTML-Fehlerseite des Proxys). */
const KEIN_JSON = Symbol("kein JSON");

type Ergebnis = Antwort | Error | Promise<Antwort | Error>;

let anfragen: Anfrage[];
let geladen: ApplicationData;
let sonderfall: ((a: Anfrage) => Ergebnis | undefined) | null;
/** Wie der Server: nach dem Einreichen antworten PUT und POST mit 410. */
let eingereicht: boolean;

const BEREITS = { status: 410, body: { error: "Dieser Antrag wurde bereits eingereicht" } };

function standardAntwort(a: Anfrage): Antwort {
  if (a.method === "GET" && a.url === BASIS) return { status: 200, body: { data: geladen } };
  if (a.method === "PUT" && a.url === BASIS) return eingereicht ? BEREITS : { status: 200, body: { data: { success: true } } };
  if (a.method === "POST" && a.url === SUBMIT) {
    if (eingereicht) return BEREITS;
    eingereicht = true;
    return { status: 200, body: { data: { success: true, selfCheckableMet: 8, externalPending: 4 } } };
  }
  return { status: 500, body: { error: "unerwartet" } };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date("2026-12-17T09:30:00.000Z"));
  anfragen = [];
  geladen = daten();
  sonderfall = null;
  eingereicht = false;
  global.fetch = jest.fn(async (url: string, init?: RequestInit) => {
    const a: Anfrage = {
      url: String(url),
      method: init?.method ?? "GET",
      json: typeof init?.body === "string" ? JSON.parse(init.body) : null,
    };
    anfragen.push(a);
    const antwort = await (sonderfall?.(a) ?? standardAntwort(a));
    if (antwort instanceof Error) throw antwort;
    return {
      ok: antwort.status >= 200 && antwort.status < 300,
      status: antwort.status,
      json: async () => {
        if (antwort.body === KEIN_JSON) throw new SyntaxError("Unexpected token '<', \"<html>\" is not valid JSON");
        return antwort.body;
      },
    } as unknown as Response;
  }) as unknown as typeof fetch;
});

afterEach(() => {
  cleanup();
  jest.useRealTimers();
});

/** Eine Antwort, die erst auf Zuruf kommt (Laden bzw. Einreichen laeuft). */
function gehalten() {
  let loese!: (a: Antwort) => void;
  const versprechen = new Promise<Antwort>((r) => {
    loese = r;
  });
  return { versprechen, loese };
}

// =============================================
// Hilfen
// =============================================

/** Laesst die Promise-Ketten (fetch → Zustand) vollstaendig durchlaufen. */
async function ruhe() {
  await act(async () => {
    for (let i = 0; i < 80; i++) await Promise.resolve();
  });
}

async function zeigeSeite() {
  await act(async () => {
    render(<CivilServiceApplicationPage />);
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
  await ruhe();
}

/** Das Feld verlassen (Fokus geht weiter). */
async function verlasse(el: Element) {
  await act(async () => {
    fireEvent.blur(el);
  });
  await ruhe();
}

/** Die Uhr vorstellen (Entprellung). */
async function warte(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
  await ruhe();
}

type Eingabe = HTMLInputElement & HTMLTextAreaElement;

/** Text einer Beschriftung ohne Pflichtstern und ohne Doppelpunkt am Ende. */
function beschriftungstext(label: Element): string {
  return (label.textContent ?? "")
    .replace(/\s+/g, " ")
    .replace(/\s*\*\s*$/, "")
    .replace(/:\s*$/, "")
    .trim();
}

/**
 * Das Feld zu einer Beschriftung — ob die Beschriftung per `for` verweist, das
 * Feld umschliesst oder (vorher: „Stellenumfang:", „Datum:") nur daneben steht.
 */
function feldZu(beschriftung: RegExp): Eingabe {
  const labels = Array.from(document.querySelectorAll("label")).filter((l) => beschriftung.test(beschriftungstext(l)));
  if (labels.length !== 1) throw new Error(`${labels.length} Beschriftungen zu ${beschriftung}`);
  const label = labels[0];
  const ziel = label.getAttribute("for");
  const feld = ziel
    ? document.getElementById(ziel)
    : (label.querySelector("input, select, textarea") ?? label.parentElement?.querySelector("input, select, textarea"));
  if (!feld) throw new Error(`Kein Feld zu ${beschriftung}`);
  return feld as Eingabe;
}

/** Text- und Datumsfelder (ohne Ankreuzfelder), deren Platzhalter oder Beschriftung passt. */
function eingaben(muster: RegExp): Eingabe[] {
  return (Array.from(document.querySelectorAll("input, textarea")) as Eingabe[])
    .filter((f) => f.type !== "checkbox" && f.type !== "radio")
    .filter(
      (f) =>
        muster.test(f.getAttribute("placeholder") ?? "") ||
        Array.from(f.labels ?? []).some((l) => muster.test(beschriftungstext(l))),
    );
}

function eingabe(muster: RegExp): Eingabe {
  const treffer = eingaben(muster);
  if (treffer.length !== 1) throw new Error(`${treffer.length} Felder zu ${muster}`);
  return treffer[0];
}

/**
 * Ganzer Seitentext, Leerraum zusammengefasst (Texte duerfen auf Elemente verteilt sein).
 * Achtung: `textContent` setzt zwischen zwei Elemente KEIN Leerzeichen — Muster, die
 * ueber Elementgrenzen gehen koennen (Zaehler im `Fortschritt`), nehmen deshalb `\s*`.
 */
const seitenText = () => (document.body.textContent ?? "").replace(/\s+/g, " ");

/** „n von 12 Voraussetzungen erfuellt" im Kopf. */
function erfuelltVon12(): number {
  const treffer = seitenText().match(/(?<!\d)(\d+)\s*von\s*12\s*Voraussetzungen\s*erf(ü|ue)llt/);
  if (!treffer) throw new Error("Kein Zaehler „von 12 Voraussetzungen“");
  return Number(treffer[1]);
}

/** „n/8 Selbstpruefungen erfuellt" im Fuss. */
function selbstVon8(): number {
  const treffer = seitenText().match(/(?<!\d)(\d+)\s*\/\s*8\s*Selbstpr(ü|ue)fungen\s*erf(ü|ue)llt/);
  if (!treffer) throw new Error("Kein Zaehler „/8 Selbstpruefungen“");
  return Number(treffer[1]);
}

/**
 * Was ein Feld ueber sich sagt: Platzhalter, Beschriftung und verknuepfte Beschreibung.
 * Vorher stand alles im Platzhalter; mit `Feld`/`Textfeld` (sichtbare Beschriftung ist
 * Pflicht) kann ein Teil in die Beschriftung oder die Hilfe wandern.
 */
function feldTexte(feld: Eingabe): string {
  const teile = [feld.getAttribute("placeholder") ?? ""];
  for (const label of Array.from(feld.labels ?? [])) teile.push(label.textContent ?? "");
  for (const id of (feld.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean)) {
    teile.push(document.getElementById(id)?.textContent ?? "");
  }
  return teile.join(" ").replace(/\s+/g, " ");
}

const ERFUELLT = /^erf(ü|ue)llt$/i;
const WIRD_GEPRUEFT = /^wird gepr(ü|ue)ft$/i;
const OFFEN = /^offen$/i;
const pillen = (muster: RegExp) => screen.queryAllByText(muster).length;

const KREUZ = {
  vertrag: /Ich best(ä|ae)tige einen unbefristeten Arbeitsvertrag/,
  mitarbeit: /Ich beabsichtige mindestens 10 weitere Jahre an der FES zu arbeiten/,
  gemeinde: /Ich bin aktives Mitglied einer christlichen Gemeinde/,
  vebs: /Ich habe am VEBS-Grundlagenseminar teilgenommen/,
  examen: /Ich besitze das 2\. Staatsexamen mit 2 F(ä|ae)chern/,
  foerderverein: /Ich bin Mitglied im F(ö|oe)rderverein der FES Minden/,
};
const kreuz = (name: RegExp) => screen.getByRole("checkbox", { name }) as HTMLInputElement;

const STELLENUMFANG = /^Stellenumfang/;
const DATUM = /^Datum/;
const GEMEINDE_FELD = /Gemeinde und Dienstbereich/;
const FAECHER_FELD = /F(ä|ae)cher/;
const ERKLAERUNG_FELD = /pers(ö|oe)nliche Erkl(ä|ae)rung/i;
const HINWEIS_75 = /^Mindestens 75\s?% erforderlich\.?$/;

const UEBERSCHRIFT = /^Antrag auf (Ü|Ue)bernahme ins Planstelleninhaberverh(ä|ae)ltnis$/;
const einreichen = () => screen.getByRole("button", { name: /Antrag einreichen|Wird eingereicht/ });
const gibtEinreichen = () => screen.queryByRole("button", { name: /Antrag einreichen|Wird eingereicht/ }) !== null;
/** Gesperrt heisst `disabled` (vorher) oder `aria-disabled` (Baustein `Button`). */
const gesperrt = (el: Element) => (el as HTMLButtonElement).disabled || el.getAttribute("aria-disabled") === "true";
const anfragenMit = (method: string) => anfragen.filter((a) => a.method === method);

/** Alle acht Selbstangaben ueber die Oberflaeche, ohne die Uhr vorzustellen. */
async function alleSelbstangaben(stellenumfang = "100") {
  await klick(kreuz(KREUZ.vertrag));
  await klick(kreuz(KREUZ.mitarbeit));
  await tippe(feldZu(STELLENUMFANG), stellenumfang);
  // Wer weiterklickt, verlaesst das Feld (seit U5d.4 erscheint erst dann der Hinweis unter 75).
  await verlasse(feldZu(STELLENUMFANG));
  await klick(kreuz(KREUZ.gemeinde));
  await tippe(eingabe(GEMEINDE_FELD), "Gemeinde Beispielstadt, Kinderkirche");
  await klick(kreuz(KREUZ.vebs));
  await tippe(feldZu(DATUM), "2025-03-14");
  await klick(kreuz(KREUZ.examen));
  await tippe(eingabe(FAECHER_FELD), "Deutsch, Mathematik");
  await klick(kreuz(KREUZ.foerderverein));
}

/** Prueft, dass die Elemente in dieser Reihenfolge im Dokument stehen. */
function inReihenfolge(elemente: Element[]) {
  for (let i = 1; i < elemente.length; i++) {
    expect(elemente[i - 1].compareDocumentPosition(elemente[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }
}

const TITEL: RegExp[] = [
  /^Unbefristeter Arbeitsvertrag$/,
  /^Langfristige Mitarbeit \(10\+ Jahre\)$/,
  /^Mindestens 75\s?% Stellenumfang$/,
  /^Dienstliche Beurteilung < 3,0$/,
  /^Aktive Gemeindemitgliedschaft$/,
  /^Biblische Integration$/,
  /^VEBS-Grundlagenseminar$/,
  /^Status Erf(ü|ue)ller$/,
  /^Notwendige F(ä|ae)cherkombination$/,
  /^F(ö|oe)rderverein-Mitgliedschaft$/,
  /^Empfehlung Schulleitung$/,
  /^Amts(ä|ae)rztliche Gesundheitsuntersuchung$/,
];

const BESCHREIBUNG: RegExp[] = [
  /^Sie ben(ö|oe)tigen einen unbefristeten Arbeitsvertrag an der FES\.$/,
  /^Die Verbeamtung setzt die Absicht voraus, mindestens 10 weitere Jahre an der FES t(ä|ae)tig zu sein\.$/,
  /^Der aktuelle Stellenumfang muss mindestens 75\s?% betragen\.$/,
  /^Ihre dienstliche Beurteilung muss insgesamt besser als 3,0 sein\.$/,
  /^Eine aktive Mitgliedschaft in einer christlichen Gemeinde mit einem Dienstbereich wird vorausgesetzt\.$/,
  /^Die Integration biblischer Prinzipien in den Unterricht wird erwartet\.$/,
  /^Die Teilnahme am VEBS-Grundlagenseminar ist Voraussetzung f(ü|ue)r die Verbeamtung\.$/,
  /^Sie ben(ö|oe)tigen das 2\. Staatsexamen mit 2 F(ä|ae)chern \(Status: Erf(ü|ue)ller\)\.$/,
  /^Ihre F(ä|ae)cherkombination muss den schulischen Bedarf decken\.$/,
  /^Die Mitgliedschaft im F(ö|oe)rderverein der FES Minden ist erforderlich\.$/,
  /^Die Schulleitung muss eine Empfehlung f(ü|ue)r Ihre Verbeamtung aussprechen\.$/,
  /^Die amts(ä|ae)rztliche Gesundheitsuntersuchung ist der letzte Schritt vor der Verbeamtung\.$/,
];

/** Die vier Voraussetzungen, die andere pruefen — je mit der Nummer ihrer Karte (0-basiert). */
const PRUEFEN_ANDERE: [number, RegExp][] = [
  [3, /^Wird im n(ä|ae)chsten Schritt durch die Schulleitung gepr(ü|ue)ft\.$/],
  [5, /^Wird durch die Schulleitung beurteilt\.$/],
  [10, /^Wird von der Schulleitung erteilt\.$/],
  [11, /^Wird nach positiver Beiratsentscheidung veranlasst\.$/],
];

/** Rechtstext (Datenschutz) im Fuss — bleibt Wort fuer Wort, auch mit Ersatzschreibung. */
const DATENSCHUTZ =
  "Ihre Daten werden gemäß der DSGVO verarbeitet und ausschliesslich für den Verbeamtungsvorgang verwendet. " +
  "Die Speicherung erfolgt verschluesselt auf Servern der CREDO-Gruppe.";

// =============================================
// 1. Laden
// =============================================

describe("Laden", () => {
  it("holt die Daten mit GET über die Adresse des Tokens und zeigt Überschrift, Person und Einrichtung", async () => {
    await zeigeSeite();
    expect(anfragen).toEqual([{ url: BASIS, method: "GET", json: null }]);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: UEBERSCHRIFT })).toBeTruthy();
    const text = seitenText();
    expect(text).toContain("Lena Beispiel");
    expect(text).toContain("Gesamtschule Testhausen");
    expect(text).toMatch(
      /Bitte pr(ü|ue)fen Sie die folgenden 12 Voraussetzungen\. Einige Kriterien k(ö|oe)nnen Sie selbst best(ä|ae)tig(t)?en, andere werden durch die Schulleitung oder den Amtsarzt gepr(ü|ue)ft\. Ihre Angaben werden automatisch gespeichert\./,
    );
    // Ohne Aenderung kein Speichern.
    await warte(5000);
    expect(anfragen).toHaveLength(1);
  });

  it("zeigt die zwölf Voraussetzungen in fester Reihenfolge, je mit Beschreibung", async () => {
    await zeigeSeite();
    const titel = TITEL.map((t) => screen.getByText(t));
    inReihenfolge(titel);
    BESCHREIBUNG.forEach((b, i) => {
      const beschreibung = screen.getByText(b);
      inReihenfolge(i < 11 ? [titel[i], beschreibung, titel[i + 1]] : [titel[i], beschreibung]);
    });
  });

  it("vier Voraussetzungen prüfen andere: Hinweis statt Eingabe, Pille „wird geprüft“", async () => {
    await zeigeSeite();
    const titel = TITEL.map((t) => screen.getByText(t));
    for (const [karte, hinweis] of PRUEFEN_ANDERE) {
      const el = screen.getByText(hinweis);
      inReihenfolge(karte < 11 ? [titel[karte], el, titel[karte + 1]] : [titel[karte], el]);
    }
    expect(pillen(WIRD_GEPRUEFT)).toBe(4);
    expect(pillen(OFFEN)).toBe(8);
    expect(pillen(ERFUELLT)).toBe(0);
    // Eingaben gibt es nur fuer die acht Selbstangaben (Gemeinde-Text und Datum erst mit dem Haken).
    expect(screen.getAllByRole("checkbox")).toHaveLength(6);
    expect(eingaben(GEMEINDE_FELD)).toHaveLength(0);
    expect(document.querySelectorAll('input[type="date"]')).toHaveLength(0);
  });

  it("Zähler: 0 von 12 erfüllt, 4 werden später geprüft, 0/8 Selbstprüfungen, + 4 extern", async () => {
    await zeigeSeite();
    const text = seitenText();
    expect(erfuelltVon12()).toBe(0);
    expect(text).toMatch(/(?<!\d)4\s*werden\s*sp(ä|ae)ter\s*gepr(ü|ue)ft/);
    expect(selbstVon8()).toBe(0);
    expect(text).toMatch(/\+\s*4\s*extern/);
  });

  it("Persönliche Erklärung: optional, mit Hinweis", async () => {
    await zeigeSeite();
    // Ueberschrift heute, nach dem Umbau womoeglich Beschriftung des Felds („(optional)" ggf. eigenes Element).
    expect(seitenText()).toMatch(/Persönliche Erklärung\s*\(optional\)/);
    expect(
      screen.getByText(/^Hier k(ö|oe)nnen Sie eine persönliche Erklärung oder Anmerkungen zu Ihrem Antrag hinzuf(ü|ue)gen\.$/),
    ).toBeTruthy();
    const feld = eingabe(ERKLAERUNG_FELD);
    expect(feld.tagName).toBe("TEXTAREA");
    expect(feld.value).toBe("");
  });

  it("Rechtstext: der Datenschutzsatz steht Wort für Wort", async () => {
    await zeigeSeite();
    expect(screen.getByText(DATENSCHUTZ)).toBeTruthy();
  });

  it("zeigt während des Ladens den Ladezustand, danach das Formular", async () => {
    const antwort = gehalten();
    sonderfall = (a) => (a.method === "GET" ? antwort.versprechen : undefined);
    await zeigeSeite();
    expect(screen.getByText("Seite wird geladen.")).toBeTruthy();
    expect(screen.getByText("Antrag auf Verbeamtung")).toBeTruthy();
    expect(gibtEinreichen()).toBe(false);
    await act(async () => {
      antwort.loese({ status: 200, body: { data: geladen } });
    });
    await ruhe();
    expect(screen.getByRole("heading", { level: 1, name: UEBERSCHRIFT })).toBeTruthy();
    expect(gibtEinreichen()).toBe(true);
  });

  it.each([
    [404, "Ungueltiger Link"],
    [410, "Link ist abgelaufen"],
    [410, "Dieser Antrag wurde bereits eingereicht"],
    [429, "Zu viele Anfragen. Bitte warten Sie."],
    [500, "Interner Serverfehler"],
  ])("zeigt bei %i „%s“ den passenden Zustand statt des Formulars", async (status, text) => {
    sonderfall = (a) => (a.method === "GET" ? { status, body: { error: text } } : undefined);
    await zeigeSeite();
    const grund = linkGrund(status, text);
    expect(screen.getByText(LINK_TEXTE[grund].titel)).toBeTruthy();
    expect(screen.getByText(LINK_TEXTE[grund].satz)).toBeTruthy();
    expect(screen.getByText("Antrag auf Verbeamtung")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: UEBERSCHRIFT })).toBeNull();
    expect(gibtEinreichen()).toBe(false);
    // „Erneut versuchen" nur, wo ein zweiter Versuch helfen kann.
    expect(screen.queryByRole("button", { name: /Erneut versuchen/ }) !== null).toBe(LINK_TEXTE[grund].erneut);
  });

  it("„bereits eingereicht“ ist „Bereits abgesendet“, abgelaufen ist „abgelaufen“", async () => {
    sonderfall = (a) => (a.method === "GET" ? BEREITS : undefined);
    await zeigeSeite();
    expect(screen.getByText("Bereits abgesendet")).toBeTruthy();
    cleanup();
    sonderfall = (a) => (a.method === "GET" ? { status: 410, body: { error: "Link ist abgelaufen" } } : undefined);
    await zeigeSeite();
    expect(screen.getByText("Dieser Link ist abgelaufen")).toBeTruthy();
  });

  it("Netzfehler: Zustand mit „Erneut versuchen“, der neu lädt", async () => {
    let einmal = true;
    sonderfall = (a) => {
      if (a.method === "GET" && einmal) {
        einmal = false;
        return new Error("offline");
      }
      return undefined;
    };
    await zeigeSeite();
    expect(screen.getByText(LINK_TEXTE.NETZ.titel)).toBeTruthy();
    await klick(screen.getByRole("button", { name: /Erneut versuchen/ }));
    expect(anfragen).toEqual([
      { url: BASIS, method: "GET", json: null },
      { url: BASIS, method: "GET", json: null },
    ]);
    expect(screen.getByRole("heading", { level: 1, name: UEBERSCHRIFT })).toBeTruthy();
  });

  it("zu viele Anfragen: „Erneut versuchen“ zeigt wieder den Ladezustand und lädt neu", async () => {
    const zweite = gehalten();
    let gets = 0;
    sonderfall = (a) => {
      if (a.method !== "GET") return undefined;
      gets++;
      return gets === 1 ? { status: 429, body: { error: "Zu viele Anfragen. Bitte warten Sie." } } : zweite.versprechen;
    };
    await zeigeSeite();
    expect(screen.getByText(LINK_TEXTE.ZU_VIELE.titel)).toBeTruthy();
    await klick(screen.getByRole("button", { name: /Erneut versuchen/ }));
    expect(screen.getByText("Seite wird geladen.")).toBeTruthy();
    expect(screen.queryByText(LINK_TEXTE.ZU_VIELE.titel)).toBeNull();
    expect(gibtEinreichen()).toBe(false);
    await act(async () => {
      zweite.loese({ status: 200, body: { data: geladen } });
    });
    await ruhe();
    expect(anfragen).toEqual([
      { url: BASIS, method: "GET", json: null },
      { url: BASIS, method: "GET", json: null },
    ]);
    expect(screen.getByRole("heading", { level: 1, name: UEBERSCHRIFT })).toBeTruthy();
  });

  it("eine Antwort ohne JSON beim Laden (Fehlerseite des Proxys, kaputter Körper bei 200) gilt als Netzfehler", async () => {
    sonderfall = (a) => (a.method === "GET" ? { status: 502, body: KEIN_JSON } : undefined);
    await zeigeSeite();
    expect(screen.getByText(LINK_TEXTE.NETZ.titel)).toBeTruthy();
    expect(screen.queryByRole("heading", { name: UEBERSCHRIFT })).toBeNull();
    cleanup();
    sonderfall = (a) => (a.method === "GET" ? { status: 200, body: KEIN_JSON } : undefined);
    await zeigeSeite();
    expect(screen.getByText(LINK_TEXTE.NETZ.titel)).toBeTruthy();
    expect(screen.queryByRole("heading", { name: UEBERSCHRIFT })).toBeNull();
    expect(gibtEinreichen()).toBe(false);
  });
});

// =============================================
// 2. Vorbelegung
// =============================================

describe("Vorbelegung", () => {
  it("der gespeicherte Antrag kommt zurück und geht vor den Voraussetzungen des Vorgangs", async () => {
    geladen = daten({
      prerequisites: { hasUnlimitedContract: false, workloadPercent: 50 },
      applicationData: {
        prerequisites: VOLLSTAENDIG,
        employeeStatement: "Ich freue mich auf die Aufgabe.",
        lastSavedAt: "2026-12-16T08:00:00.000Z",
      },
    });
    await zeigeSeite();
    for (const name of Object.values(KREUZ)) expect(kreuz(name).checked).toBe(true);
    expect(feldZu(STELLENUMFANG).value).toBe("100");
    expect(eingabe(GEMEINDE_FELD).value).toBe("Gemeinde Beispielstadt, Kinderkirche");
    expect(feldZu(DATUM).value).toBe("2025-03-14");
    expect(eingabe(FAECHER_FELD).value).toBe("Deutsch, Mathematik");
    expect(eingabe(ERKLAERUNG_FELD).value).toBe("Ich freue mich auf die Aufgabe.");
    expect(pillen(ERFUELLT)).toBe(8);
    expect(pillen(OFFEN)).toBe(0);
    expect(pillen(WIRD_GEPRUEFT)).toBe(4);
    expect(erfuelltVon12()).toBe(8);
    expect(selbstVon8()).toBe(8);
    expect(gesperrt(einreichen())).toBe(false);
    // Vorbelegen schreibt nichts.
    await warte(5000);
    expect(anfragen).toHaveLength(1);
  });

  it("ohne gespeicherte Voraussetzungen im Antrag gelten die des Vorgangs", async () => {
    geladen = daten({
      prerequisites: { hasUnlimitedContract: true, workloadPercent: 80 },
      applicationData: { employeeStatement: "Bitte um Rückruf." },
    });
    await zeigeSeite();
    expect(kreuz(KREUZ.vertrag).checked).toBe(true);
    expect(kreuz(KREUZ.mitarbeit).checked).toBe(false);
    expect(feldZu(STELLENUMFANG).value).toBe("80");
    expect(eingabe(ERKLAERUNG_FELD).value).toBe("Bitte um Rückruf.");
    expect(pillen(ERFUELLT)).toBe(2);
    expect(selbstVon8()).toBe(2);
    expect(gesperrt(einreichen())).toBe(true);
  });
});

// =============================================
// 3. Voraussetzungen
// =============================================

describe("Voraussetzungen", () => {
  it("Ankreuzen erfüllt eine Voraussetzung, Abwählen nimmt es zurück", async () => {
    await zeigeSeite();
    await klick(kreuz(KREUZ.vertrag));
    expect(kreuz(KREUZ.vertrag).checked).toBe(true);
    expect(pillen(ERFUELLT)).toBe(1);
    expect(pillen(OFFEN)).toBe(7);
    expect(erfuelltVon12()).toBe(1);
    expect(selbstVon8()).toBe(1);
    await klick(kreuz(KREUZ.vertrag));
    expect(kreuz(KREUZ.vertrag).checked).toBe(false);
    expect(pillen(ERFUELLT)).toBe(0);
    expect(erfuelltVon12()).toBe(0);
  });

  it("Gemeinde: das Feld erscheint mit dem Haken, erfüllt erst mit Angabe (nicht nur Leerzeichen)", async () => {
    await zeigeSeite();
    expect(eingaben(GEMEINDE_FELD)).toHaveLength(0);
    await klick(kreuz(KREUZ.gemeinde));
    const feld = eingabe(GEMEINDE_FELD);
    expect(feld.tagName).toBe("TEXTAREA");
    // Vorher ein Platzhalter „Name der Gemeinde und Dienstbereich (z.B. Jugendarbeit, Worship, Kinderkirche...)".
    expect(feldTexte(feld)).toMatch(/Name der Gemeinde und Dienstbereich/);
    expect(feldTexte(feld)).toMatch(/z\.\s?B\.\s?Jugendarbeit, Worship, Kinderkirche/);
    expect(pillen(ERFUELLT)).toBe(0);
    await tippe(feld, "   ");
    expect(pillen(ERFUELLT)).toBe(0);
    await tippe(eingabe(GEMEINDE_FELD), "Gemeinde Beispielstadt, Kinderkirche");
    expect(pillen(ERFUELLT)).toBe(1);
    await klick(kreuz(KREUZ.gemeinde));
    expect(eingaben(GEMEINDE_FELD)).toHaveLength(0);
    expect(pillen(ERFUELLT)).toBe(0);
  });

  it("VEBS-Seminar: mit dem Haken ein Datumsfeld, erfüllt erst mit Datum", async () => {
    await zeigeSeite();
    await klick(kreuz(KREUZ.vebs));
    const datum = feldZu(DATUM);
    expect(datum.getAttribute("type")).toBe("date");
    expect(datum.value).toBe("");
    expect(pillen(ERFUELLT)).toBe(0);
    await tippe(datum, "2025-03-14");
    expect(pillen(ERFUELLT)).toBe(1);
    await klick(kreuz(KREUZ.vebs));
    expect(document.querySelectorAll('input[type="date"]')).toHaveLength(0);
    expect(pillen(ERFUELLT)).toBe(0);
  });

  it("(Bestand) abgewählt: Gemeinde-Angabe und Datum bleiben im Stand, gehen beim Speichern mit und kommen mit dem Haken zurück", async () => {
    await zeigeSeite();
    await klick(kreuz(KREUZ.gemeinde));
    await tippe(eingabe(GEMEINDE_FELD), "Gemeinde Beispielstadt");
    await klick(kreuz(KREUZ.vebs));
    await tippe(feldZu(DATUM), "2025-03-14");
    await klick(kreuz(KREUZ.gemeinde));
    await klick(kreuz(KREUZ.vebs));
    expect(eingaben(GEMEINDE_FELD)).toHaveLength(0);
    expect(document.querySelectorAll('input[type="date"]')).toHaveLength(0);
    await warte(ENTPRELLUNG);
    // Die ausgeblendeten Felder gehen trotzdem hinaus (Datenzuschnitt des PUT).
    expect(anfragenMit("PUT")).toEqual([
      {
        url: BASIS,
        method: "PUT",
        json: {
          prerequisites: {
            activeCommunityMembership: false,
            activeCommunityMembershipDetail: "Gemeinde Beispielstadt",
            vebsSeminarCompleted: false,
            vebsSeminarCompletedDate: "2025-03-14",
          },
        },
      },
    ]);
    await klick(kreuz(KREUZ.gemeinde));
    await klick(kreuz(KREUZ.vebs));
    expect(eingabe(GEMEINDE_FELD).value).toBe("Gemeinde Beispielstadt");
    expect(feldZu(DATUM).value).toBe("2025-03-14");
    expect(pillen(ERFUELLT)).toBe(2);
  });

  it("Fächerkombination: Textfeld, erfüllt erst mit Text (nicht nur Leerzeichen)", async () => {
    await zeigeSeite();
    const feld = eingabe(FAECHER_FELD);
    expect(feld.getAttribute("type")).toBe("text");
    // Vorher ein Platzhalter „Meine Faecher: z.B. Deutsch, Mathematik".
    expect(feldTexte(feld)).toMatch(/Meine F(ä|ae)cher/);
    expect(feldTexte(feld)).toMatch(/z\.\s?B\.\s?Deutsch, Mathematik/);
    await tippe(feld, "  ");
    expect(pillen(ERFUELLT)).toBe(0);
    await tippe(feld, "Deutsch, Mathematik");
    expect(pillen(ERFUELLT)).toBe(1);
  });

  it("Stellenumfang: Zahlenfeld 0–100 in Fünferschritten, unter 75 der Hinweis", async () => {
    await zeigeSeite();
    const feld = feldZu(STELLENUMFANG);
    expect(feld.getAttribute("type")).toBe("number");
    expect(feld.getAttribute("min")).toBe("0");
    expect(feld.getAttribute("max")).toBe("100");
    expect(feld.getAttribute("step")).toBe("5");
    expect(feldTexte(feld)).toMatch(/z\.\s?B\.\s?100/);
    expect(screen.queryByText(HINWEIS_75)).toBeNull();
    await tippe(feld, "74");
    // Seit U5d.4 erst nach dem Verlassen des Felds (vorher schon beim Tippen).
    expect(screen.queryByText(HINWEIS_75)).toBeNull();
    await verlasse(feldZu(STELLENUMFANG));
    expect(screen.getByText(HINWEIS_75)).toBeTruthy();
    await tippe(feldZu(STELLENUMFANG), "75");
    expect(screen.queryByText(HINWEIS_75)).toBeNull();
    // Die Grenze: Auch nach dem Verlassen reichen 75.
    await verlasse(feldZu(STELLENUMFANG));
    expect(screen.queryByText(HINWEIS_75)).toBeNull();
    expect(pillen(ERFUELLT)).toBe(1);
    await tippe(feldZu(STELLENUMFANG), "");
    expect(screen.queryByText(HINWEIS_75)).toBeNull();
    expect(pillen(ERFUELLT)).toBe(0);
  });

  it("(Bestand) ein Stellenumfang unter 75 zählt trotzdem als erfüllt", async () => {
    await zeigeSeite();
    await tippe(feldZu(STELLENUMFANG), "50");
    await verlasse(feldZu(STELLENUMFANG));
    expect(screen.getByText(HINWEIS_75)).toBeTruthy();
    expect(pillen(ERFUELLT)).toBe(1);
    expect(erfuelltVon12()).toBe(1);
    expect(selbstVon8()).toBe(1);
    await tippe(feldZu(STELLENUMFANG), "0");
    expect(pillen(ERFUELLT)).toBe(1);
    // Die Grenze liegt bei 0 (`min` der Voraussetzung), nicht bei 75: erst eine negative Zahl ist offen.
    await tippe(feldZu(STELLENUMFANG), "-5");
    expect(screen.getByText(HINWEIS_75)).toBeTruthy();
    expect(pillen(ERFUELLT)).toBe(0);
    expect(selbstVon8()).toBe(0);
  });

  it("alle acht Selbstangaben: 8 von 12, 8/8, „Antrag einreichen“ frei", async () => {
    await zeigeSeite();
    expect(gesperrt(einreichen())).toBe(true);
    await alleSelbstangaben();
    expect(pillen(ERFUELLT)).toBe(8);
    expect(pillen(OFFEN)).toBe(0);
    expect(pillen(WIRD_GEPRUEFT)).toBe(4);
    expect(erfuelltVon12()).toBe(8);
    expect(selbstVon8()).toBe(8);
    expect(gesperrt(einreichen())).toBe(false);
  });
});

// =============================================
// 4. Speichern
// =============================================

describe("Speichern", () => {
  it("speichert 1200 ms nach der Änderung per PUT und meldet „Gespeichert“", async () => {
    await zeigeSeite();
    await klick(kreuz(KREUZ.vertrag));
    await warte(ENTPRELLUNG - 1);
    expect(anfragenMit("PUT")).toHaveLength(0);
    expect(screen.queryByText(/^Gespeichert/)).toBeNull();
    await warte(1);
    // Nicht gesetzte Werte fallen weg, Gemeinde-Angabe und Datum gehen leer mit; ohne Erklaerung kein Feld.
    expect(anfragenMit("PUT")).toEqual([
      {
        url: BASIS,
        method: "PUT",
        json: {
          prerequisites: { hasUnlimitedContract: true, activeCommunityMembershipDetail: "", vebsSeminarCompletedDate: "" },
        },
      },
    ]);
    expect(screen.getByText(/^Gespeichert/)).toBeTruthy();
  });

  it("jede Änderung startet die Frist neu; die Erklärung geht im selben Aufruf mit", async () => {
    await zeigeSeite();
    await klick(kreuz(KREUZ.vertrag));
    await warte(600);
    await tippe(eingabe(ERKLAERUNG_FELD), "Ich freue mich auf die Aufgabe.");
    await warte(ENTPRELLUNG - 1);
    expect(anfragenMit("PUT")).toHaveLength(0);
    await warte(1);
    expect(anfragenMit("PUT")).toEqual([
      {
        url: BASIS,
        method: "PUT",
        json: {
          prerequisites: { hasUnlimitedContract: true, activeCommunityMembershipDetail: "", vebsSeminarCompletedDate: "" },
          employeeStatement: "Ich freue mich auf die Aufgabe.",
        },
      },
    ]);
  });

  it("umgekehrt: eine Änderung nach der Erklärung nimmt die Erklärung mit, wieder EIN Aufruf", async () => {
    await zeigeSeite();
    await tippe(eingabe(ERKLAERUNG_FELD), "Ich freue mich auf die Aufgabe.");
    await warte(600);
    await klick(kreuz(KREUZ.vertrag));
    await warte(ENTPRELLUNG - 1);
    expect(anfragenMit("PUT")).toHaveLength(0);
    await warte(1);
    expect(anfragenMit("PUT")).toEqual([
      {
        url: BASIS,
        method: "PUT",
        json: {
          prerequisites: { hasUnlimitedContract: true, activeCommunityMembershipDetail: "", vebsSeminarCompletedDate: "" },
          employeeStatement: "Ich freue mich auf die Aufgabe.",
        },
      },
    ]);
    await warte(5000);
    expect(anfragenMit("PUT")).toHaveLength(1);
  });

  it("die ganze Nutzlast: acht Selbstangaben samt Gemeinde-Angabe und Datum, in EINEM Aufruf", async () => {
    await zeigeSeite();
    await alleSelbstangaben();
    await warte(ENTPRELLUNG);
    expect(anfragenMit("PUT")).toEqual([{ url: BASIS, method: "PUT", json: { prerequisites: VOLLSTAENDIG } }]);
    await warte(5000);
    expect(anfragenMit("PUT")).toHaveLength(1);
  });

  it("schickt nur die Selbstangaben — andere Schlüssel der Vorbelegung fallen weg; leere Erklärung ohne Feld", async () => {
    geladen = daten({
      applicationData: {
        prerequisites: { hasUnlimitedContract: true, dienstlicheBeurteilung: 2.1, notizHr: "nur intern" },
        employeeStatement: "Alt",
      },
    });
    await zeigeSeite();
    await tippe(eingabe(ERKLAERUNG_FELD), "");
    await warte(ENTPRELLUNG);
    expect(anfragenMit("PUT")).toEqual([
      {
        url: BASIS,
        method: "PUT",
        json: {
          prerequisites: { hasUnlimitedContract: true, activeCommunityMembershipDetail: "", vebsSeminarCompletedDate: "" },
        },
      },
    ]);
  });

  it("Stellenumfang geht als Zahl hinaus, ein geleertes Feld gar nicht", async () => {
    await zeigeSeite();
    await tippe(feldZu(STELLENUMFANG), "85");
    await warte(ENTPRELLUNG);
    expect((anfragenMit("PUT")[0].json as { prerequisites: Record<string, unknown> }).prerequisites.workloadPercent).toBe(85);
    await tippe(feldZu(STELLENUMFANG), "");
    await warte(ENTPRELLUNG);
    expect(anfragenMit("PUT")[1].json).toEqual({
      prerequisites: { activeCommunityMembershipDetail: "", vebsSeminarCompletedDate: "" },
    });
  });

  it("zeigt während des Speicherns den Speicherstand, danach „Gespeichert“", async () => {
    const antwort = gehalten();
    sonderfall = (a) => (a.method === "PUT" ? antwort.versprechen : undefined);
    await zeigeSeite();
    await klick(kreuz(KREUZ.vertrag));
    await warte(ENTPRELLUNG);
    expect(screen.getByText(/^(Speichern\s*(\.\.\.|…)|Wird gespeichert)/)).toBeTruthy();
    expect(screen.queryByText(/^Gespeichert/)).toBeNull();
    await act(async () => {
      antwort.loese({ status: 200, body: { data: { success: true } } });
    });
    await ruhe();
    expect(screen.getByText(/^Gespeichert/)).toBeTruthy();
    expect(screen.queryByText(/^(Speichern\s*(\.\.\.|…)|Wird gespeichert)/)).toBeNull();
  });

  it("Fehler: Text des Servers, sonst „Speichern fehlgeschlagen“; er bleibt bis zum nächsten Speichern", async () => {
    sonderfall = (a) => (a.method === "PUT" ? { status: 410, body: { error: "Link ist abgelaufen" } } : undefined);
    await zeigeSeite();
    await klick(kreuz(KREUZ.vertrag));
    await warte(ENTPRELLUNG);
    expect(screen.getByText("Link ist abgelaufen")).toBeTruthy();
    // Kein Zustand aus LINK_TEXTE: das Formular bleibt stehen.
    expect(screen.queryByText(LINK_TEXTE.ABGELAUFEN.titel)).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: UEBERSCHRIFT })).toBeTruthy();
    await warte(10000);
    expect(screen.getByText("Link ist abgelaufen")).toBeTruthy();

    sonderfall = (a) => (a.method === "PUT" ? { status: 500, body: {} } : undefined);
    await klick(kreuz(KREUZ.mitarbeit));
    await warte(ENTPRELLUNG);
    expect(screen.getByText("Speichern fehlgeschlagen")).toBeTruthy();
    expect(screen.queryByText("Link ist abgelaufen")).toBeNull();

    sonderfall = (a) => (a.method === "PUT" ? { status: 502, body: KEIN_JSON } : undefined);
    await klick(kreuz(KREUZ.examen));
    await warte(ENTPRELLUNG);
    expect(screen.getByText("Speichern fehlgeschlagen")).toBeTruthy();

    sonderfall = null;
    await klick(kreuz(KREUZ.foerderverein));
    await warte(ENTPRELLUNG);
    expect(screen.queryByText("Speichern fehlgeschlagen")).toBeNull();
    expect(anfragenMit("PUT")).toHaveLength(4);
  });

  it("ein Fehler bleibt während der Entprellung stehen und verschwindet erst, wenn das nächste Speichern beginnt", async () => {
    sonderfall = (a) => (a.method === "PUT" ? { status: 400, body: { error: "prerequisites ist erforderlich" } } : undefined);
    await zeigeSeite();
    await klick(kreuz(KREUZ.vertrag));
    await warte(ENTPRELLUNG);
    expect(screen.getByText("prerequisites ist erforderlich")).toBeTruthy();
    const antwort = gehalten();
    sonderfall = (a) => (a.method === "PUT" ? antwort.versprechen : undefined);
    // Eine neue Eingabe allein raeumt den Fehler nicht ab ...
    await klick(kreuz(KREUZ.mitarbeit));
    await warte(ENTPRELLUNG - 1);
    expect(screen.getByText("prerequisites ist erforderlich")).toBeTruthy();
    // ... erst der Beginn des naechsten Speicherns.
    await warte(1);
    expect(anfragenMit("PUT")).toHaveLength(2);
    expect(screen.queryByText("prerequisites ist erforderlich")).toBeNull();
    await act(async () => {
      antwort.loese({ status: 200, body: { data: { success: true } } });
    });
    await ruhe();
    expect(screen.queryByText("prerequisites ist erforderlich")).toBeNull();
    expect(screen.getByText(/^Gespeichert/)).toBeTruthy();
  });

  it("(Bestand) ein Netzfehler beim Speichern zeigt die rohe Meldung des Browsers", async () => {
    sonderfall = (a) => (a.method === "PUT" ? new TypeError("Failed to fetch") : undefined);
    await zeigeSeite();
    await klick(kreuz(KREUZ.vertrag));
    await warte(ENTPRELLUNG);
    expect(screen.getByText("Failed to fetch")).toBeTruthy();
  });

  it("nach einem gescheiterten Speichern sagt der Kopf „Nicht gespeichert“, bis das nächste Speichern gelingt", async () => {
    // Bis U5d.4 stand hier „Gespeichert“ vom letzten Erfolg weiter da (Bestand);
    // seit der Kopf eine Statusmeldung ist, wuerde das nach dem Fehler angesagt.
    await zeigeSeite();
    await klick(kreuz(KREUZ.vertrag));
    await warte(ENTPRELLUNG);
    expect(screen.getByText(/^Gespeichert/)).toBeTruthy();
    sonderfall = (a) => (a.method === "PUT" ? { status: 500, body: { error: "Interner Serverfehler" } } : undefined);
    await klick(kreuz(KREUZ.mitarbeit));
    await warte(ENTPRELLUNG);
    expect(screen.getByText("Interner Serverfehler")).toBeTruthy();
    expect(screen.queryByText(/^Gespeichert/)).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("Nicht gespeichert");
    sonderfall = null;
    await klick(kreuz(KREUZ.examen));
    await warte(ENTPRELLUNG);
    expect(screen.getByRole("status").textContent).toMatch(/^Gespeichert/);
  });
});

// =============================================
// 5. Einreichen
// =============================================

describe("Einreichen", () => {
  /** Ein gespeicherter, vollstaendiger Antrag samt Erklaerung. */
  function vollstaendigGespeichert() {
    geladen = daten({
      applicationData: { prerequisites: VOLLSTAENDIG, employeeStatement: "Ich freue mich auf die Aufgabe." },
    });
  }

  it("gesperrt, solange eine Selbstangabe fehlt — ein Klick schickt nichts", async () => {
    geladen = daten({ applicationData: { prerequisites: { ...VOLLSTAENDIG, foerdervereinMember: false } } });
    await zeigeSeite();
    expect(selbstVon8()).toBe(7);
    expect(gesperrt(einreichen())).toBe(true);
    await klick(einreichen());
    expect(anfragen).toHaveLength(1);
    await klick(kreuz(KREUZ.foerderverein));
    expect(gesperrt(einreichen())).toBe(false);
  });

  it("schickt sofort PUT mit dem Stand, dann POST …/submit ohne Body, und zeigt die Erfolgsseite", async () => {
    vollstaendigGespeichert();
    await zeigeSeite();
    await klick(einreichen());
    expect(anfragen).toEqual([
      { url: BASIS, method: "GET", json: null },
      {
        url: BASIS,
        method: "PUT",
        json: { prerequisites: VOLLSTAENDIG, employeeStatement: "Ich freue mich auf die Aufgabe." },
      },
      { url: SUBMIT, method: "POST", json: null },
    ]);
    expect(screen.getByRole("heading", { level: 1, name: "Antrag erfolgreich eingereicht" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: UEBERSCHRIFT })).toBeNull();
    expect(gibtEinreichen()).toBe(false);
    // Ohne offene Aenderung kein weiterer Aufruf.
    await warte(5000);
    expect(anfragen).toHaveLength(3);
  });

  it("Erfolgsseite: Titel, Einrichtung, Dank und die nächsten Schritte", async () => {
    vollstaendigGespeichert();
    await zeigeSeite();
    await klick(einreichen());
    expect(screen.getByText("Antrag auf Verbeamtung")).toBeTruthy();
    expect(screen.getByText("Gesamtschule Testhausen")).toBeTruthy();
    expect(
      screen.getByText(
        "Ihr Antrag auf Übernahme ins Planstelleninhaberverhältnis wurde erfolgreich eingereicht. Die Schulleitung und der Beirat werden über Ihren Antrag informiert.",
      ),
    ).toBeTruthy();
    const schritte = [
      screen.getByText("Nächste Schritte"),
      screen.getByText("Die Schulleitung prüft Ihre Angaben und erstellt eine Beurteilung"),
      screen.getByText("Der Beirat entscheidet über Ihren Antrag"),
      screen.getByText("Bei positiver Entscheidung folgt die amtsärztliche Untersuchung"),
      screen.getByText("Sie können dieses Fenster jetzt schließen."),
    ];
    inReihenfolge(schritte);
  });

  it("über die Oberfläche ausgefüllt: PUT trägt alle Eingaben", async () => {
    await zeigeSeite();
    await alleSelbstangaben();
    await tippe(eingabe(ERKLAERUNG_FELD), "Ich freue mich auf die Aufgabe.");
    await warte(ENTPRELLUNG);
    const vorher = anfragen.length;
    await klick(einreichen());
    expect(anfragen.slice(vorher)).toEqual([
      {
        url: BASIS,
        method: "PUT",
        json: { prerequisites: VOLLSTAENDIG, employeeStatement: "Ich freue mich auf die Aufgabe." },
      },
      { url: SUBMIT, method: "POST", json: null },
    ]);
    expect(screen.getByText("Antrag erfolgreich eingereicht")).toBeTruthy();
  });

  it("(Bestand) eine noch offene Entprellung schickt nach dem Einreichen einen weiteren PUT", async () => {
    await zeigeSeite();
    await alleSelbstangaben();
    await klick(einreichen());
    expect(anfragen.slice(1).map((a) => `${a.method} ${a.url}`)).toEqual([`PUT ${BASIS}`, `POST ${SUBMIT}`]);
    await warte(ENTPRELLUNG);
    expect(anfragen.slice(1).map((a) => `${a.method} ${a.url}`)).toEqual([
      `PUT ${BASIS}`,
      `POST ${SUBMIT}`,
      `PUT ${BASIS}`,
    ]);
    // Der Server antwortet 410; die Erfolgsseite bleibt ohne Fehler stehen.
    expect(screen.getByText("Antrag erfolgreich eingereicht")).toBeTruthy();
    expect(screen.queryByText("Dieser Antrag wurde bereits eingereicht")).toBeNull();
  });

  it("während des Einreichens gesperrt; ein zweiter Klick schickt nichts", async () => {
    vollstaendigGespeichert();
    const antwort = gehalten();
    sonderfall = (a) => (a.method === "POST" ? antwort.versprechen : undefined);
    await zeigeSeite();
    expect(screen.getByRole("button", { name: /^Antrag einreichen$/ })).toBeTruthy();
    await klick(einreichen());
    expect(anfragenMit("POST")).toHaveLength(1);
    expect(gesperrt(einreichen())).toBe(true);
    expect(einreichen().textContent).toMatch(/Wird eingereicht/);
    await klick(einreichen());
    expect(anfragenMit("POST")).toHaveLength(1);
    expect(anfragenMit("PUT")).toHaveLength(1);
    await act(async () => {
      eingereicht = true;
      antwort.loese({ status: 200, body: { data: { success: true } } });
    });
    await ruhe();
    expect(screen.getByText("Antrag erfolgreich eingereicht")).toBeTruthy();
  });

  it("(Bestand) Stellenumfang 50: Einreichen ist frei, der Server meldet die fehlende Voraussetzung", async () => {
    sonderfall = (a) =>
      a.method === "POST"
        ? {
            status: 400,
            body: {
              error: "Es fehlen noch 1 Voraussetzung(en). Bitte ueberpruefen Sie Ihre Angaben.",
              missingCriteria: ["workloadPercent"],
            },
          }
        : undefined;
    await zeigeSeite();
    await alleSelbstangaben("50");
    expect(screen.getByText(HINWEIS_75)).toBeTruthy();
    expect(gesperrt(einreichen())).toBe(false);
    await klick(einreichen());
    expect(anfragen.slice(-2)).toEqual([
      { url: BASIS, method: "PUT", json: { prerequisites: { ...VOLLSTAENDIG, workloadPercent: 50 } } },
      { url: SUBMIT, method: "POST", json: null },
    ]);
    // Text des Servers im Formular; das Formular bleibt, der Knopf ist wieder frei.
    expect(screen.getByText("Es fehlen noch 1 Voraussetzung(en). Bitte ueberpruefen Sie Ihre Angaben.")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: UEBERSCHRIFT })).toBeTruthy();
    expect(screen.queryByText("Antrag erfolgreich eingereicht")).toBeNull();
    expect(gesperrt(einreichen())).toBe(false);
  });

  it("Fehler ohne Text des Servers: „Einreichen fehlgeschlagen“; der nächste Versuch räumt ihn sofort ab", async () => {
    vollstaendigGespeichert();
    sonderfall = (a) => (a.method === "POST" ? { status: 500, body: {} } : undefined);
    await zeigeSeite();
    await klick(einreichen());
    expect(screen.getByText("Einreichen fehlgeschlagen")).toBeTruthy();
    // Der Fehler bleibt ohne Zeitablauf stehen.
    await warte(10000);
    expect(screen.getByText("Einreichen fehlgeschlagen")).toBeTruthy();
    expect(gesperrt(einreichen())).toBe(false);
    // Zweiter Versuch: schon waehrend er laeuft, ist der Fehler weg.
    const antwort = gehalten();
    sonderfall = (a) => (a.method === "POST" ? antwort.versprechen : undefined);
    await klick(einreichen());
    expect(screen.queryByText("Einreichen fehlgeschlagen")).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: UEBERSCHRIFT })).toBeTruthy();
    await act(async () => {
      antwort.loese({ status: 200, body: { data: { success: true } } });
    });
    await ruhe();
    expect(screen.getByText("Antrag erfolgreich eingereicht")).toBeTruthy();
    expect(anfragen.slice(1).map((a) => `${a.method} ${a.url}`)).toEqual([
      `PUT ${BASIS}`,
      `POST ${SUBMIT}`,
      `PUT ${BASIS}`,
      `POST ${SUBMIT}`,
    ]);
  });

  it("(Bestand) 410 beim Einreichen: Text der Schnittstelle im Formular, kein Zustand aus LINK_TEXTE", async () => {
    vollstaendigGespeichert();
    sonderfall = (a) => (a.method === "POST" ? BEREITS : undefined);
    await zeigeSeite();
    await klick(einreichen());
    expect(screen.getByText("Dieser Antrag wurde bereits eingereicht")).toBeTruthy();
    expect(screen.queryByText(LINK_TEXTE.BEREITS_ABGEGEBEN.titel)).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: UEBERSCHRIFT })).toBeTruthy();
  });

  it("(Bestand) Netzfehler bzw. Antwort ohne JSON beim Einreichen: die rohe Meldung", async () => {
    vollstaendigGespeichert();
    sonderfall = (a) => (a.method === "POST" ? new TypeError("Failed to fetch") : undefined);
    await zeigeSeite();
    await klick(einreichen());
    expect(screen.getByText("Failed to fetch")).toBeTruthy();
    sonderfall = (a) => (a.method === "POST" ? { status: 502, body: KEIN_JSON } : undefined);
    await klick(einreichen());
    expect(screen.queryByText("Failed to fetch")).toBeNull();
    expect(screen.getByText(/^Unexpected token/)).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: UEBERSCHRIFT })).toBeTruthy();
  });

  it("(Bestand) scheitert das Speichern vor dem Einreichen, geht der Antrag trotzdem hinaus", async () => {
    vollstaendigGespeichert();
    sonderfall = (a) => (a.method === "PUT" ? { status: 500, body: { error: "Interner Serverfehler" } } : undefined);
    await zeigeSeite();
    await klick(einreichen());
    expect(anfragen.slice(1).map((a) => `${a.method} ${a.url}`)).toEqual([`PUT ${BASIS}`, `POST ${SUBMIT}`]);
    expect(screen.getByText("Antrag erfolgreich eingereicht")).toBeTruthy();
  });
});

// =============================================
// 6. Bausteine und Barrierefreiheit (U5d.4)
// =============================================

describe("Bausteine und Barrierefreiheit (U5d.4)", () => {
  /** Ebenen aller Ueberschriften in Dokumentreihenfolge. */
  const ebenen = () => Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, h6")).map((h) => Number(h.tagName[1]));

  /** Beginnt mit h1 und steigt nie um mehr als eine Ebene. */
  function ohneSprung() {
    const liste = ebenen();
    expect(liste[0]).toBe(1);
    for (let i = 1; i < liste.length; i++) expect(liste[i] - liste[i - 1]).toBeLessThanOrEqual(1);
  }

  const karte = (schluessel: string) => document.querySelector(`[data-voraussetzung="${schluessel}"]`) as HTMLElement;
  const fuss = () => document.querySelector("[data-antrag-fuss]") as HTMLElement;

  it("eine h1 je Ansicht; je Voraussetzung eine h2 mit hörbarer Nummer; keine Ebene übersprungen", async () => {
    geladen = daten({ applicationData: { prerequisites: VOLLSTAENDIG } });
    await zeigeSeite();
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([
      "Antrag auf Übernahme ins Planstelleninhaberverhältnis",
    ]);
    const h2 = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent ?? "");
    expect(h2).toHaveLength(13);
    TITEL.forEach((titel, i) => {
      expect(h2[i]).toMatch(new RegExp(`^Voraussetzung ${i + 1}: `));
      expect(h2[i].replace(/^Voraussetzung \d+: /, "")).toMatch(titel);
    });
    expect(h2[12]).toBe("Persönliche Erklärung (optional)");
    // Die Nummer im Kreis ist Zierde.
    expect(karte("hasUnlimitedContract").querySelector('[aria-hidden="true"]')?.textContent).toBe("1");
    ohneSprung();

    // Erfolgsseite
    await klick(einreichen());
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Antrag erfolgreich eingereicht"]);
    ohneSprung();
    cleanup();

    // Zustand eines Links
    sonderfall = (a) => (a.method === "GET" ? { status: 404, body: { error: "Ungueltiger Link" } } : undefined);
    await zeigeSeite();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    ohneSprung();
  });

  it("Umlaute in den Texten der Seite; die Selbsterklärungen und der Datenschutzsatz bleiben Wort für Wort", async () => {
    await zeigeSeite();
    await klick(kreuz(KREUZ.gemeinde));
    const text = seitenText();
    expect(text).toContain(
      "Bitte prüfen Sie die folgenden 12 Voraussetzungen. Einige Kriterien können Sie selbst bestätigten, andere werden durch die Schulleitung oder den Amtsarzt geprüft.",
    );
    for (const satz of [
      "Status Erfüller",
      "Notwendige Fächerkombination",
      "Förderverein-Mitgliedschaft",
      "Amtsärztliche Gesundheitsuntersuchung",
      "Wird im nächsten Schritt durch die Schulleitung geprüft.",
      "Selbstprüfungen erfüllt",
    ]) {
      expect(text).toContain(satz);
    }
    expect(text).not.toMatch(
      /Uebernahme|verhaeltnis|pruefen|geprueft|koennen|bestaetigten|benoetigen|\btaetig|naechsten|Erfueller|Faecherkombination|Foerderverein-|aerztliche|erfuellt|spaeter|Selbstpruefungen|hinzufuegen|Persoenliche/,
    );
    // Rechtstexte (F10): genau so, mit Ersatzschreibung.
    for (const name of [
      "Ich bestaetige einen unbefristeten Arbeitsvertrag",
      "Ich beabsichtige mindestens 10 weitere Jahre an der FES zu arbeiten",
      "Ich bin aktives Mitglied einer christlichen Gemeinde",
      "Ich habe am VEBS-Grundlagenseminar teilgenommen",
      "Ich besitze das 2. Staatsexamen mit 2 Faechern",
      "Ich bin Mitglied im Foerderverein der FES Minden",
    ]) {
      expect(screen.getByRole("checkbox", { name })).toBeTruthy();
    }
    expect(screen.getByText(DATENSCHUTZ)).toBeTruthy();
  });

  it("Liste der zwölf Voraussetzungen; Ankreuzfelder mit Namen, die Auswahl ist hörbar", async () => {
    await zeigeSeite();
    const liste = screen.getByRole("list");
    expect(within(liste).getAllByRole("listitem")).toHaveLength(12);
    const vertrag = kreuz(KREUZ.vertrag);
    expect(vertrag.checked).toBe(false);
    await klick(vertrag);
    expect(kreuz(KREUZ.vertrag).checked).toBe(true);
    expect(kreuz(KREUZ.vertrag)).toBeChecked();
  });

  it("Stand je Voraussetzung als Pille mit Wort: offen (info), wird geprüft (wait), erfüllt (ok)", async () => {
    await zeigeSeite();
    const pille = (schluessel: string) => within(karte(schluessel)).getByText(/^(offen|wird geprüft|erfüllt)$/).parentElement!;
    expect(pille("hasUnlimitedContract").textContent).toBe("offen");
    expect(pille("hasUnlimitedContract").getAttribute("data-ton")).toBe("info");
    expect(pille("dienstlicheBeurteilung").textContent).toBe("wird geprüft");
    expect(pille("dienstlicheBeurteilung").getAttribute("data-ton")).toBe("wait");
    await klick(kreuz(KREUZ.vertrag));
    expect(pille("hasUnlimitedContract").textContent).toBe("erfüllt");
    expect(pille("hasUnlimitedContract").getAttribute("data-ton")).toBe("ok");
    // Wer prueft, steht als Satz mit Symbol (kein Eingabefeld).
    expect(within(karte("dienstlicheBeurteilung")).getByText("Wird im nächsten Schritt durch die Schulleitung geprüft.")).toBeTruthy();
  });

  it("Zähler über den Baustein Anzahlstand: Stand in Worten, Zusatz zu den vier später geprüften", async () => {
    await zeigeSeite();
    const zaehler = document.querySelector("[data-zaehler]")!;
    expect(zaehler.textContent).toContain("0 von 12 Voraussetzungen erfüllt");
    expect(zaehler.textContent).toContain("4 werden später geprüft");
    await klick(kreuz(KREUZ.vertrag));
    expect(document.querySelector("[data-zaehler]")!.textContent).toContain("1 von 12 Voraussetzungen erfüllt");
  });

  it("Beschriftungen sind mit den Feldern verknüpft", async () => {
    await zeigeSeite();
    await klick(kreuz(KREUZ.gemeinde));
    await klick(kreuz(KREUZ.vebs));
    for (const feld of Array.from(document.querySelectorAll("input, textarea")) as Eingabe[]) {
      expect(feld.labels?.length ?? 0).toBeGreaterThan(0);
    }
    expect(screen.getByRole("spinbutton", { name: "Stellenumfang" })).toBeTruthy();
    expect((screen.getByLabelText("Datum") as HTMLInputElement).type).toBe("date");
    expect(screen.getByRole("textbox", { name: "Name der Gemeinde und Dienstbereich" }).tagName).toBe("TEXTAREA");
    expect(screen.getByRole("textbox", { name: "Meine Fächer" })).toBeTruthy();
    const erklaerung = screen.getByRole("textbox", { name: "Persönliche Erklärung (optional)" });
    expect(erklaerung).toHaveAccessibleDescription(
      "Hier können Sie eine persönliche Erklärung oder Anmerkungen zu Ihrem Antrag hinzufügen.",
    );
    // Die Platzhalter bleiben Wort fuer Wort (nur Umlaute), auch wo die neue Beschriftung sie wiederholt
    // — wie in U5d.2/U5d.3 („Wunsch zur Vertrauensperson“, „Begründung zur Feriensperrfrist“).
    const platzhalter = (name: string) => screen.getByRole(name === "Stellenumfang" ? "spinbutton" : "textbox", { name }).getAttribute("placeholder");
    expect(platzhalter("Stellenumfang")).toBe("z.B. 100");
    expect(platzhalter("Name der Gemeinde und Dienstbereich")).toBe(
      "Name der Gemeinde und Dienstbereich (z.B. Jugendarbeit, Worship, Kinderkirche...)",
    );
    expect(platzhalter("Meine Fächer")).toBe("Meine Fächer: z.B. Deutsch, Mathematik");
    expect(platzhalter("Persönliche Erklärung (optional)")).toBe("Ihre persönliche Erklärung...");
    // Das Datumsfeld hatte nie einen Platzhalter.
    expect(screen.getByLabelText("Datum").getAttribute("placeholder")).toBeNull();
  });

  it("Stellenumfang unter 75: der Hinweis steht erst nach dem Verlassen am Feld, wird angesagt, das Feld ist ungültig", async () => {
    await zeigeSeite();
    const feld = () => screen.getByRole("spinbutton", { name: "Stellenumfang" });
    expect(feld().getAttribute("aria-invalid")).toBeNull();
    // Beim Tippen von „80“ ist „8“ ein Zwischenstand — keine Ansage, kein „ungültig“.
    await tippe(feld(), "8");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(feld().getAttribute("aria-invalid")).toBeNull();
    await tippe(feld(), "74");
    expect(screen.queryByRole("alert")).toBeNull();
    await verlasse(feld());
    expect(feld().getAttribute("aria-invalid")).toBe("true");
    expect(feld()).toHaveAccessibleDescription("Mindestens 75% erforderlich");
    expect(screen.getByRole("alert").textContent).toBe("Mindestens 75% erforderlich");
    // Ein stehender Hinweis verschwindet, sobald der Wert reicht — auch nach dem Verlassen.
    await tippe(feld(), "80");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(feld().getAttribute("aria-invalid")).toBeNull();
    await verlasse(feld());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(feld().getAttribute("aria-invalid")).toBeNull();
  });

  it("ein geladener Stellenumfang unter 75 zeigt den Hinweis gleich", async () => {
    geladen = daten({ prerequisites: { workloadPercent: 50 } });
    await zeigeSeite();
    expect(screen.getByRole("spinbutton", { name: "Stellenumfang" }).getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText(HINWEIS_75)).toBeTruthy();
  });

  it("ein geladener Stellenumfang wird überschrieben: der Hinweis wartet wieder auf das Verlassen", async () => {
    geladen = daten({ prerequisites: { workloadPercent: 80 } });
    await zeigeSeite();
    const feld = () => screen.getByRole("spinbutton", { name: "Stellenumfang" });
    expect(screen.queryByRole("alert")).toBeNull();
    // „8“ auf dem Weg zu „85“ — keine Ansage, kein „ungültig“.
    await tippe(feld(), "8");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(feld().getAttribute("aria-invalid")).toBeNull();
    await tippe(feld(), "70");
    expect(screen.queryByRole("alert")).toBeNull();
    await verlasse(feld());
    expect(screen.getByRole("alert").textContent).toMatch(HINWEIS_75);
    expect(feld().getAttribute("aria-invalid")).toBe("true");
  });

  it("ein stehender Hinweis bleibt beim Tippen unter 75 stehen und verschwindet ab 75; ein neuer kommt erst beim Verlassen", async () => {
    geladen = daten({ prerequisites: { workloadPercent: 50 } });
    await zeigeSeite();
    const feld = () => screen.getByRole("spinbutton", { name: "Stellenumfang" });
    const erste = screen.getByRole("alert");
    expect(erste.textContent).toMatch(HINWEIS_75);
    // Pfeil hoch auf 55: Der Hinweis bleibt stehen — dasselbe Element, keine neue Ansage.
    await tippe(feld(), "55");
    expect(screen.getByRole("alert")).toBe(erste);
    expect(feld().getAttribute("aria-invalid")).toBe("true");
    // Ab 75 ist er sofort weg.
    await tippe(feld(), "75");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(feld().getAttribute("aria-invalid")).toBeNull();
    // Wieder darunter: erst beim Verlassen.
    await tippe(feld(), "70");
    expect(screen.queryByRole("alert")).toBeNull();
    await verlasse(feld());
    expect(screen.getByRole("alert").textContent).toMatch(HINWEIS_75);
  });

  it("Sperrgrund: sichtbar unter dem Stand und Beschreibung des Knopfs — dieselben Bedingungen wie vorher", async () => {
    await zeigeSeite();
    expect(einreichen().getAttribute("aria-disabled")).toBe("true");
    expect(einreichen()).toHaveAccessibleDescription("Noch offen: Voraussetzungen 1, 2, 3, 5, 7, 8, 9, 10");
    expect(within(fuss()).getByText("Noch offen: Voraussetzungen 1, 2, 3, 5, 7, 8, 9, 10")).toBeTruthy();
    // Gemeinde angekreuzt, aber ohne Angabe: weiter offen (wie `canSubmit`).
    await klick(kreuz(KREUZ.gemeinde));
    expect(einreichen()).toHaveAccessibleDescription("Noch offen: Voraussetzungen 1, 2, 3, 5, 7, 8, 9, 10");
    await klick(kreuz(KREUZ.gemeinde));
    // (Bestand) Stellenumfang 50 zaehlt als erfuellt — auch im Sperrgrund.
    await alleSelbstangaben("50");
    await klick(kreuz(KREUZ.foerderverein));
    expect(einreichen()).toHaveAccessibleDescription("Noch offen: Voraussetzung 10");
    await klick(kreuz(KREUZ.foerderverein));
    expect(einreichen().getAttribute("aria-disabled")).toBeNull();
    expect(einreichen().getAttribute("aria-describedby")).toBeNull();
    expect(seitenText()).not.toContain("Noch offen");
  });

  it("F8: ein Fehler steht angesagt im Fuß und bleibt, bis das nächste Speichern beginnt", async () => {
    sonderfall = (a) => (a.method === "PUT" ? { status: 500, body: { error: "Interner Serverfehler" } } : undefined);
    await zeigeSeite();
    expect(screen.queryByRole("alert")).toBeNull();
    await klick(kreuz(KREUZ.vertrag));
    await warte(ENTPRELLUNG);
    const meldung = screen.getByRole("alert");
    expect(meldung.textContent).toContain("Das hat nicht geklappt");
    expect(meldung.textContent).toContain("Interner Serverfehler");
    expect(fuss().contains(meldung)).toBe(true);
    await warte(30_000);
    expect(screen.getByRole("alert").textContent).toContain("Interner Serverfehler");
    sonderfall = null;
    await klick(kreuz(KREUZ.mitarbeit));
    await warte(ENTPRELLUNG);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("fehlende Voraussetzung laut Server: Rahmen und ein Satz an der Karte, bis sie geändert wird", async () => {
    sonderfall = (a) =>
      a.method === "POST"
        ? { status: 400, body: { error: "Es fehlen noch 1 Voraussetzung(en).", missingCriteria: ["workloadPercent"] } }
        : undefined;
    geladen = daten({ applicationData: { prerequisites: { ...VOLLSTAENDIG, workloadPercent: 50 } } });
    await zeigeSeite();
    expect(screen.queryByText("Beim Einreichen als nicht erfüllt gemeldet.")).toBeNull();
    await klick(einreichen());
    expect(within(karte("workloadPercent")).getByText("Beim Einreichen als nicht erfüllt gemeldet.")).toBeTruthy();
    expect(screen.getAllByText("Beim Einreichen als nicht erfüllt gemeldet.")).toHaveLength(1);
    expect(karte("workloadPercent").className).toContain("ring-critical");
    expect(karte("hasUnlimitedContract").className).not.toContain("ring-critical");
    await tippe(feldZu(STELLENUMFANG), "80");
    expect(screen.queryByText("Beim Einreichen als nicht erfüllt gemeldet.")).toBeNull();
    expect(karte("workloadPercent").className).not.toContain("ring-critical");
  });

  it("Speicherstand im Kopf als Statusmeldung, Uhrzeit in deutscher Zeit", async () => {
    await zeigeSeite();
    expect(screen.queryByRole("status")).toBeNull();
    await klick(kreuz(KREUZ.vertrag));
    await warte(ENTPRELLUNG);
    // 09:30 UTC ist im Dezember 10:30 in Berlin.
    expect(screen.getByRole("status").textContent).toBe("Gespeichert 10:30");
  });

  it("der Fuß klebt (sticky statt fixed) und trägt den Datenschutzsatz unter dem Knopf, wie vorher der feste Fuß", async () => {
    await zeigeSeite();
    const leiste = fuss();
    expect(leiste.className).toContain("sticky");
    expect(leiste.className).not.toMatch(/\bfixed\b/);
    const datenschutz = screen.getByText(DATENSCHUTZ);
    expect(leiste.contains(datenschutz)).toBe(true);
    inReihenfolge([einreichen(), datenschutz]);
  });

  describe("Höhe des Fußes (scroll-padding-bottom, WCAG 2.4.11)", () => {
    // jsdom kennt weder Hoehen noch ResizeObserver: beides als Attrappe.
    let hoehe: number;
    let beobachter: (() => void)[];
    let hoeheSpion: jest.SpyInstance;
    const echtesRO = global.ResizeObserver;
    const echtesScroll = Element.prototype.scrollIntoView;
    beforeEach(() => {
      hoehe = 80;
      beobachter = [];
      hoeheSpion = jest.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(() => hoehe);
      global.ResizeObserver = class {
        constructor(private rueckruf: () => void) {
          beobachter.push(() => this.rueckruf());
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      } as unknown as typeof ResizeObserver;
      document.documentElement.style.scrollPaddingBottom = "12px";
    });
    afterEach(() => {
      hoeheSpion.mockRestore();
      global.ResizeObserver = echtesRO;
      Element.prototype.scrollIntoView = echtesScroll;
      document.documentElement.style.scrollPaddingBottom = "";
    });

    it("hält die Höhe frei, folgt ihr beim Wachsen und stellt beim Abbauen den alten Wert her", async () => {
      await zeigeSeite();
      expect(document.documentElement.style.scrollPaddingBottom).toBe("88px");
      hoehe = 180;
      act(() => beobachter.forEach((b) => b()));
      expect(document.documentElement.style.scrollPaddingBottom).toBe("188px");
      cleanup();
      expect(document.documentElement.style.scrollPaddingBottom).toBe("12px");
    });

    it("wächst der Fuß über ein Feld mit Fokus, rollt das Feld wieder frei — sonst nicht", async () => {
      const gerollt = jest.fn();
      Element.prototype.scrollIntoView = gerollt;
      await zeigeSeite();
      const feld = eingabe(ERKLAERUNG_FELD);
      act(() => feld.focus());
      jest.spyOn(fuss(), "getBoundingClientRect").mockReturnValue({ top: 600 } as DOMRect);
      const lage = jest.spyOn(feld, "getBoundingClientRect").mockReturnValue({ bottom: 560 } as DOMRect);
      act(() => beobachter.forEach((b) => b()));
      expect(gerollt).not.toHaveBeenCalled();
      lage.mockReturnValue({ bottom: 640 } as DOMRect);
      act(() => beobachter.forEach((b) => b()));
      expect(gerollt).toHaveBeenCalledTimes(1);
      expect(gerollt.mock.contexts[0]).toBe(feld);
      expect(gerollt).toHaveBeenCalledWith({ block: "nearest" });
    });
  });

  // axe ueber mehrere Zustaende braucht im Gesamtlauf mehr als die 5 s der Vorgabe.
  it("axe findet nichts: leer, ausgefüllt mit Hinweis am Feld, Fehler mit fehlender Voraussetzung, eingereicht", async () => {
    // axe arbeitet mit Timern — unter der falschen Uhr kaeme es nie zurueck. Die
    // Zustaende entstehen ohne Entprellung (Vorbelegung, Einreichen).
    jest.useRealTimers();
    await zeigeSeite();
    expect(await axeVerstoesse(document.body)).toEqual([]);
    cleanup();

    geladen = daten({
      applicationData: {
        prerequisites: { ...VOLLSTAENDIG, workloadPercent: 70 },
        employeeStatement: "Ich freue mich auf die Aufgabe.",
      },
    });
    sonderfall = (a) =>
      a.method === "POST"
        ? { status: 400, body: { error: "Es fehlen noch 1 Voraussetzung(en).", missingCriteria: ["workloadPercent"] } }
        : undefined;
    await zeigeSeite();
    expect(screen.getByText(HINWEIS_75)).toBeTruthy();
    expect(await axeVerstoesse(document.body)).toEqual([]);

    await klick(einreichen());
    expect(screen.getByText("Beim Einreichen als nicht erfüllt gemeldet.")).toBeTruthy();
    expect(screen.getByText("Es fehlen noch 1 Voraussetzung(en).")).toBeTruthy();
    expect(await axeVerstoesse(document.body)).toEqual([]);

    sonderfall = null;
    await klick(einreichen());
    expect(screen.getByText("Antrag erfolgreich eingereicht")).toBeTruthy();
    expect(await axeVerstoesse(document.body)).toEqual([]);
  }, 30_000);
});
