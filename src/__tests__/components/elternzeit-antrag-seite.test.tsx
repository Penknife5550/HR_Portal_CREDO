/**
 * @jest-environment jsdom
 */

/**
 * Oeffentliche Seite „Antrag auf Elternzeit (vorläufig)" (/elternzeit-antrag/[token]).
 *
 * Gerendert wird die echte Seite (page.tsx) samt Formular; nur Netz, Router
 * und next/image sind ersetzt. Der Test beschreibt das Verhalten VOR dem
 * Umbau auf die Bausteine (U5d.2) und muss danach unveraendert gelten — er
 * prueft deshalb nur, was Nutzer und Schnittstelle sehen: sichtbare Texte,
 * Namen der Bedienelemente, Adresse, Methode und Body jedes Aufrufs.
 * Beschriftungen mit Ersatzschreibung („Strasse", „Uebertragung") stehen als
 * regulaerer Ausdruck da — Umlaute sind die eine erlaubte Textaenderung.
 *
 *  1. Laden: GET auf die Adresse des Tokens; Kopfdaten; Fehler der
 *     Schnittstelle als Zustand aus `LINK_TEXTE`.
 *  2. Schritte: Jeder Schritt haelt fest, solange Pflichtangaben fehlen (kein
 *     Aufruf); Abschnitte hinzufuegen (hoechstens drei) und entfernen;
 *     Feriensperrfrist als Hinweis, Begruendung nur bei Pflicht.
 *  3. Absenden: genau EIN POST mit dem ganzen Antrag; danach „Antrag
 *     eingereicht".
 *  4. Fehler: Text des Servers bzw. feste Texte, der Antrag bleibt stehen.
 *  5. Nach dem Umbau (U5d.2): eine h1, Schritt als h2, Sperrgrund unter
 *     „Weiter" in Worten, Felder mit Beschriftung und Pflicht, Abschnitte als
 *     benannte Gruppen, Fehler angesagt, axe.
 */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import ElternzeitAntragPage, { type ElternzeitAntragData } from "@/app/elternzeit-antrag/[token]/page";
import { LINK_TEXTE, linkGrund } from "@/lib/oeffentliche-links";
import { axeVerstoesse } from "../hilfen/axe";

// React 19 verlangt diese Marke, bevor act() Zustandsaenderungen einsammeln darf.
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TOKEN = "ez-token-1";
const BASIS = `/api/elternzeit-antrag/${TOKEN}`;

jest.mock("next/navigation", () => ({ useParams: () => ({ token: "ez-token-1" }) }));
jest.mock("next/image", () => ({ __esModule: true, default: () => null }));

window.scrollTo = jest.fn() as unknown as typeof window.scrollTo;

// =============================================
// Testdaten (fiktiv)
// =============================================

function daten(teil: Partial<ElternzeitAntragData> = {}): ElternzeitAntragData {
  return {
    elternzeitId: "ez-1",
    displayId: "EZ-2026-GSH-0007",
    employeeName: "Lena Beispiel",
    employeeFirstName: "Lena",
    employeeLastName: "Beispiel",
    employeePersonalNr: "4711",
    organizationName: "Gesamtschule Testhausen",
    mandantNumber: "712",
    personalgruppe: "TARIF_TV_L",
    geschlecht: "MUTTER",
    kindNummer: 2,
    ferienBegruendungPflicht: false,
    schulferien: [
      { bezeichnung: "Sommerferien 2027", von: "2027-07-15", bis: "2027-08-27", ferienTyp: "SOMMER" },
      { bezeichnung: "Herbstferien 2027", von: "2027-10-11", bis: "2027-10-23", ferienTyp: "SONSTIGE" },
    ],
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

let anfragen: Anfrage[];
let geladen: ElternzeitAntragData;
let sonderfall: ((a: Anfrage) => Antwort | Error | undefined) | null;

function standardAntwort(a: Anfrage): Antwort {
  if (a.method === "GET" && a.url === BASIS) return { status: 200, body: { data: geladen } };
  if (a.method === "POST" && a.url === BASIS) return { status: 200, body: { data: { success: true } } };
  return { status: 500, body: { error: "unerwartet" } };
}

beforeEach(() => {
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
    const antwort = sonderfall?.(a) ?? standardAntwort(a);
    if (antwort instanceof Error) throw antwort;
    return {
      ok: antwort.status >= 200 && antwort.status < 300,
      status: antwort.status,
      json: async () => antwort.body,
    } as unknown as Response;
  }) as unknown as typeof fetch;
});

afterEach(() => cleanup());

// =============================================
// Hilfen
// =============================================

/** Laesst die Promise-Ketten (fetch → Zustand) vollstaendig durchlaufen. */
async function ruhe() {
  await act(async () => {
    for (let i = 0; i < 50; i++) await Promise.resolve();
  });
}

async function zeigeSeite() {
  await act(async () => {
    render(<ElternzeitAntragPage />);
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

const knopf = (name: string | RegExp) => screen.getByRole("button", { name });
const schritt = (n: number) => screen.queryByText(new RegExp(`Schritt ${n} von 5`));
const postAnfragen = () => anfragen.filter((a) => a.method === "POST");

async function weiter() {
  await klick(knopf("Weiter"));
}

async function schritt1Ausfuellen() {
  await tippe(screen.getByLabelText(/Stra(ß|ss)e \+ Hausnummer/), "Musterweg 1");
  await tippe(screen.getByLabelText(/^PLZ/), "32423");
  await tippe(screen.getByLabelText(/^Ort/), "Minden");
  await tippe(screen.getByLabelText(/Dienst-\/Tarifbezeichnung/), "Lehrerin");
}

async function schritt2Ausfuellen() {
  await tippe(screen.getByLabelText(/Erklärung zur Betreuungsabsicht/), "Ich betreue mein Kind selbst.");
}

async function abschnittAusfuellen(index: number, von: string, bis: string) {
  await tippe(screen.getAllByLabelText(/^Von/)[index], von);
  await tippe(screen.getAllByLabelText(/^Bis/)[index], bis);
}

/** Bis in Schritt 3 mit gueltigen Angaben in Schritt 1 und 2. */
async function bisSchritt3() {
  await schritt1Ausfuellen();
  await weiter();
  await schritt2Ausfuellen();
  await weiter();
}

// =============================================
// 1. Laden
// =============================================

describe("Laden", () => {
  it("holt die Daten mit GET über die Adresse des Tokens und zeigt den Kopf", async () => {
    await zeigeSeite();
    expect(anfragen).toEqual([{ url: BASIS, method: "GET", json: null }]);
    expect(screen.getByRole("heading", { level: 1, name: "Antrag auf Elternzeit (vorläufig)" })).toBeTruthy();
    expect(screen.getByText(/Lena Beispiel — Mutter — 2\. Kind/)).toBeTruthy();
    expect(screen.getByText("EZ-2026-GSH-0007")).toBeTruthy();
    expect(screen.getAllByText("Gesamtschule Testhausen").length).toBeGreaterThan(0);
    expect(schritt(1)).toBeTruthy();
    expect(screen.getByText(/Personalnummer: 4711/)).toBeTruthy();
  });

  it("nennt den Vater", async () => {
    geladen = daten({ geschlecht: "VATER", kindNummer: 1 });
    await zeigeSeite();
    expect(screen.getByText(/Lena Beispiel — Vater — 1\. Kind/)).toBeTruthy();
  });

  it.each([
    [404, "Token ungültig oder abgelaufen"],
    [403, "Token ist abgelaufen"],
    [410, "Dieser Antrag wurde bereits eingereicht"],
  ])("zeigt bei %i „%s“ den passenden Zustand", async (status, text) => {
    sonderfall = (a) => (a.method === "GET" ? { status, body: { error: text } } : undefined);
    await zeigeSeite();
    expect(screen.getByText(LINK_TEXTE[linkGrund(status, text)].titel)).toBeTruthy();
    expect(screen.queryByText("Antrag auf Elternzeit (vorläufig)")).toBeNull();
  });

  it("zeigt bei einem Netzfehler den Zustand NETZ", async () => {
    sonderfall = (a) => (a.method === "GET" ? new Error("offline") : undefined);
    await zeigeSeite();
    expect(screen.getByText(LINK_TEXTE.NETZ.titel)).toBeTruthy();
  });
});

// =============================================
// 2. Schritte
// =============================================

describe("Schritte", () => {
  it("Schritt 1 hält fest, solange Adresse, gültige PLZ oder Bezeichnung fehlen", async () => {
    await zeigeSeite();
    await weiter();
    expect(schritt(1)).toBeTruthy();
    await schritt1Ausfuellen();
    await tippe(screen.getByLabelText(/^PLZ/), "3242");
    await weiter();
    expect(schritt(1)).toBeTruthy();
    await tippe(screen.getByLabelText(/^PLZ/), "32423");
    await weiter();
    expect(schritt(2)).toBeTruthy();
    expect(anfragen).toHaveLength(1);
  });

  it("die Schulnummer ist freiwillig", async () => {
    await zeigeSeite();
    expect(screen.getByLabelText(/Schulnummer/)).toBeTruthy();
    await schritt1Ausfuellen();
    await weiter();
    expect(schritt(2)).toBeTruthy();
  });

  it("Schritt 2 verlangt mindestens zehn Zeichen Betreuungsabsicht", async () => {
    await zeigeSeite();
    await schritt1Ausfuellen();
    await weiter();
    await tippe(screen.getByLabelText(/Erklärung zur Betreuungsabsicht/), "Kurz");
    await weiter();
    expect(schritt(2)).toBeTruthy();
    await schritt2Ausfuellen();
    await weiter();
    expect(schritt(3)).toBeTruthy();
  });

  it("Zurück behält die Eingaben", async () => {
    await zeigeSeite();
    await schritt1Ausfuellen();
    await weiter();
    await klick(knopf("Zurück"));
    expect(schritt(1)).toBeTruthy();
    expect((screen.getByLabelText(/^Ort/) as HTMLInputElement).value).toBe("Minden");
  });

  it("Schritt 3 verlangt Von und Bis, Bis nicht vor Von", async () => {
    await zeigeSeite();
    await bisSchritt3();
    await weiter();
    expect(schritt(3)).toBeTruthy();
    await abschnittAusfuellen(0, "2027-03-01", "2027-02-01");
    await weiter();
    expect(schritt(3)).toBeTruthy();
    await abschnittAusfuellen(0, "2027-03-01", "2027-05-31");
    await weiter();
    expect(schritt(4)).toBeTruthy();
  });

  it("höchstens drei Abschnitte; Entfernen nummeriert neu", async () => {
    await zeigeSeite();
    await bisSchritt3();
    expect(screen.queryByRole("button", { name: /entfernen/i })).toBeNull();
    const hinzu = /Weiteren Abschnitt hinzuf(ü|ue)gen \(max\. 3\)/;
    await klick(knopf(hinzu));
    await klick(knopf(hinzu));
    expect(screen.getAllByLabelText(/^Von/)).toHaveLength(3);
    expect(screen.queryByRole("button", { name: hinzu })).toBeNull();
    expect(screen.getByText("Abschnitt 3")).toBeTruthy();

    await abschnittAusfuellen(1, "2028-01-01", "2028-02-01");
    await klick(screen.getAllByRole("button", { name: /entfernen/i })[0]);
    expect(screen.getAllByLabelText(/^Von/)).toHaveLength(2);
    expect(screen.queryByText("Abschnitt 3")).toBeNull();
    // Der fruehere zweite Abschnitt ist jetzt der erste.
    expect((screen.getAllByLabelText(/^Von/)[0] as HTMLInputElement).value).toBe("2028-01-01");
    expect(screen.getByRole("button", { name: hinzu })).toBeTruthy();
  });

  it("Feriensperrfrist: Hinweis je Abschnitt, ohne Pflicht keine Begründung", async () => {
    await zeigeSeite();
    await bisSchritt3();
    await abschnittAusfuellen(0, "2027-03-01", "2027-05-31");
    expect(screen.queryByText(/Feriensperrfrist-Hinweis/)).toBeNull();
    await abschnittAusfuellen(0, "2027-03-01", "2027-08-31");
    expect(screen.getByText(/Feriensperrfrist-Hinweis/)).toBeTruthy();
    expect(screen.getByText("Liegt in der Sperrzone der Sommerferien 2027 (§ 11 FrUrlV NRW)")).toBeTruthy();
    expect(screen.queryByText(/Herbstferien/)).toBeNull();
    expect(screen.queryByPlaceholderText(/sachgerechte Begr(ü|ue)ndung/)).toBeNull();
    // Der Hinweis haelt nicht fest.
    await weiter();
    expect(schritt(4)).toBeTruthy();
  });

  it("Feriensperrfrist mit Pflicht (Beamte): Feld für die Begründung", async () => {
    geladen = daten({ personalgruppe: "BEAMTER", ferienBegruendungPflicht: true });
    await zeigeSeite();
    await bisSchritt3();
    await abschnittAusfuellen(0, "2027-03-01", "2027-08-31");
    expect(screen.getByPlaceholderText(/sachgerechte Begr(ü|ue)ndung gem\. § 11 FrUrlV NRW/)).toBeTruthy();
  });

  it("Schritt 4: Teilzeit verlangt Stunden, höchstens 32", async () => {
    await zeigeSeite();
    await bisSchritt3();
    await abschnittAusfuellen(0, "2027-03-01", "2027-05-31");
    await weiter();
    expect(screen.getByText(/max\. 32 Stunden\/Woche, § 15 Abs\. 7 BEEG/)).toBeTruthy();
    expect(screen.queryByLabelText(/Stunden\/Woche \(max\. 32\)/)).toBeNull();
    await klick(screen.getByRole("checkbox", { name: /Teilzeit w(ä|ae)hrend dieses Abschnitts gew(ü|ue)nscht/ }));
    await weiter();
    expect(schritt(4)).toBeTruthy();
    await tippe(screen.getByLabelText(/Stunden\/Woche \(max\. 32\)/), "33");
    await weiter();
    expect(schritt(4)).toBeTruthy();
    await tippe(screen.getByLabelText(/Stunden\/Woche \(max\. 32\)/), "32");
    await weiter();
    expect(schritt(5)).toBeTruthy();
  });

  it("Schritt 5 sendet ohne Einwilligung nicht", async () => {
    await zeigeSeite();
    await bisSchritt3();
    await abschnittAusfuellen(0, "2027-03-01", "2027-05-31");
    await weiter();
    await weiter();
    expect(schritt(5)).toBeTruthy();
    await klick(knopf("Antrag absenden"));
    expect(postAnfragen()).toHaveLength(0);
  });
});

// =============================================
// 3. Absenden
// =============================================

describe("Absenden", () => {
  it("schickt genau einen POST mit dem ganzen Antrag und zeigt die Bestätigung", async () => {
    geladen = daten({ ferienBegruendungPflicht: true });
    await zeigeSeite();
    await schritt1Ausfuellen();
    await weiter();
    await schritt2Ausfuellen();
    await klick(screen.getByRole("radio", { name: "Ja" }));
    await weiter();

    await abschnittAusfuellen(0, "2027-03-01", "2027-08-31");
    await tippe(screen.getByPlaceholderText(/sachgerechte Begr/), "Abschluss der Prüfungen");
    await klick(screen.getAllByRole("checkbox", { name: /bertragung auf 3\.–8\. Lebensjahr/ })[0]);
    await klick(knopf(/Weiteren Abschnitt hinzuf/));
    await abschnittAusfuellen(1, "2028-01-01", "2028-02-29");
    await weiter();

    const teilzeit = screen.getAllByRole("checkbox", { name: /Teilzeit w(ä|ae)hrend dieses Abschnitts/ });
    await klick(teilzeit[0]);
    await tippe(screen.getByLabelText(/Stunden\/Woche \(max\. 32\)/), "19.5");
    // Abgewaehlte Teilzeit verwirft die Stunden.
    await klick(teilzeit[1]);
    await tippe(screen.getAllByLabelText(/Stunden\/Woche \(max\. 32\)/)[1], "10");
    await klick(screen.getAllByRole("checkbox", { name: /Teilzeit w(ä|ae)hrend dieses Abschnitts/ })[1]);
    await weiter();

    expect(screen.getByText((_, el) => el?.textContent === "2 Abschnitt(e), 1 mit Teilzeit")).toBeTruthy();
    await klick(screen.getByRole("checkbox", { name: /Ich willige in die Verarbeitung meiner personenbezogenen/ }));
    await klick(knopf("Antrag absenden"));

    expect(postAnfragen()).toEqual([
      {
        url: BASIS,
        method: "POST",
        json: {
          adresseStrasse: "Musterweg 1",
          adressePlz: "32423",
          adresseOrt: "Minden",
          dienstbezeichnung: "Lehrerin",
          schulnummer: null,
          betreuungsabsicht: "Ich betreue mein Kind selbst.",
          gleichzeitigeEZ: true,
          abschnitte: [
            {
              abschnittNr: 1,
              von: "2027-03-01",
              bis: "2027-08-31",
              uebertragung3bis8: true,
              teilzeit: true,
              teilzeitStunden: 19.5,
              ferienBegruendung: "Abschluss der Prüfungen",
            },
            {
              abschnittNr: 2,
              von: "2028-01-01",
              bis: "2028-02-29",
              uebertragung3bis8: false,
              teilzeit: false,
              teilzeitStunden: null,
              ferienBegruendung: null,
            },
          ],
          dsgvoEinwilligung: true,
        },
      },
    ]);
    expect(screen.getByText("Antrag eingereicht")).toBeTruthy();
    expect(screen.getByText(/Ihr vorläufiger Elternzeit-Antrag ist bei der Personalabteilung eingegangen/)).toBeTruthy();
  });

  it("schickt die Schulnummer mit, wenn sie angegeben ist", async () => {
    await zeigeSeite();
    await schritt1Ausfuellen();
    await tippe(screen.getByLabelText(/Schulnummer/), "123456");
    await weiter();
    await schritt2Ausfuellen();
    await weiter();
    await abschnittAusfuellen(0, "2027-03-01", "2027-05-31");
    await weiter();
    await weiter();
    await klick(screen.getByRole("checkbox", { name: /Ich willige/ }));
    await klick(knopf("Antrag absenden"));
    expect((postAnfragen()[0].json as { schulnummer: string; gleichzeitigeEZ: boolean }).schulnummer).toBe("123456");
    expect((postAnfragen()[0].json as { gleichzeitigeEZ: boolean }).gleichzeitigeEZ).toBe(false);
  });
});

// =============================================
// 4. Fehler
// =============================================

describe("Fehler", () => {
  async function bisZumAbsenden() {
    await zeigeSeite();
    await bisSchritt3();
    await abschnittAusfuellen(0, "2027-03-01", "2027-05-31");
    await weiter();
    await weiter();
    await klick(screen.getByRole("checkbox", { name: /Ich willige/ }));
  }

  it("zeigt den Text des Servers und bleibt auf dem Antrag", async () => {
    sonderfall = (a) => (a.method === "POST" ? { status: 400, body: { error: "Zeitraum überschneidet sich" } } : undefined);
    await bisZumAbsenden();
    await klick(knopf("Antrag absenden"));
    expect(screen.getByText("Zeitraum überschneidet sich")).toBeTruthy();
    expect(screen.queryByText("Antrag eingereicht")).toBeNull();
    expect(knopf("Antrag absenden")).toBeTruthy();
  });

  it("ohne Text des Servers: „Fehler beim Absenden.“", async () => {
    sonderfall = (a) => (a.method === "POST" ? { status: 500, body: {} } : undefined);
    await bisZumAbsenden();
    await klick(knopf("Antrag absenden"));
    expect(screen.getByText("Fehler beim Absenden.")).toBeTruthy();
  });

  it("Netzfehler: Verbindungsfehler; ein zweiter Versuch geht", async () => {
    let einmal = true;
    sonderfall = (a) => {
      if (a.method === "POST" && einmal) {
        einmal = false;
        return new Error("offline");
      }
      return undefined;
    };
    await bisZumAbsenden();
    await klick(knopf("Antrag absenden"));
    expect(screen.getByText("Verbindungsfehler. Bitte versuchen Sie es erneut.")).toBeTruthy();
    await klick(knopf("Antrag absenden"));
    expect(postAnfragen()).toHaveLength(2);
    expect(screen.getByText("Antrag eingereicht")).toBeTruthy();
  });
});

// =============================================
// 5. Bausteine und Barrierefreiheit (U5d.2)
// =============================================

describe("Bausteine und Barrierefreiheit (U5d.2)", () => {
  const weiterKnopf = () => knopf("Weiter");
  /** Text der Beschreibung (`aria-describedby`) eines Elements. */
  const beschreibung = (el: Element) =>
    (el.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ")
      .trim();

  it("eine h1; der Schritt ist die h2; Fortschritt in Worten", async () => {
    await zeigeSeite();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 2, name: "Persönliche Daten" })).toBeTruthy();
    expect(screen.getByText("Schritt 1 von 5 · Persönliche Daten")).toBeTruthy();
    await bisSchritt3();
    expect(screen.getByRole("heading", { level: 2, name: "Elternzeit-Zeiträume" })).toBeTruthy();
  });

  it("rollt bei jedem Schrittwechsel nach oben", async () => {
    await zeigeSeite();
    (window.scrollTo as jest.Mock).mockClear();
    await bisSchritt3();
    expect((window.scrollTo as jest.Mock).mock.calls).toEqual([
      [{ top: 0, behavior: "smooth" }],
      [{ top: 0, behavior: "smooth" }],
    ]);
  });

  it("Pflichtfelder sind beschriftet und als Pflicht markiert; „Zurück“ erst ab Schritt 2", async () => {
    await zeigeSeite();
    // Der Stern ist Zierde (aria-hidden) und gehoert nicht zum Namen.
    expect(screen.getByRole("textbox", { name: "Straße + Hausnummer" })).toHaveProperty("required", true);
    expect(screen.getByRole("textbox", { name: "PLZ" })).toHaveProperty("required", true);
    expect(screen.getByRole("textbox", { name: "Schulnummer (optional)" })).toHaveProperty("required", false);
    expect(screen.queryByRole("button", { name: "Zurück" })).toBeNull();
  });

  it("nennt unter „Weiter“, was noch fehlt", async () => {
    await zeigeSeite();
    expect(weiterKnopf().getAttribute("aria-disabled")).toBe("true");
    expect(beschreibung(weiterKnopf())).toBe(
      "Noch offen: Straße + Hausnummer, PLZ (5 Ziffern), Ort, Dienst-/Tarifbezeichnung",
    );
    await schritt1Ausfuellen();
    expect(weiterKnopf().hasAttribute("aria-disabled")).toBe(false);
    await weiter();
    expect(screen.getByText("Noch offen: Erklärung zur Betreuungsabsicht (mind. 10 Zeichen)")).toBeTruthy();
    await schritt2Ausfuellen();
    await weiter();
    expect(screen.getByText("Noch offen: Zeitraum in Abschnitt 1")).toBeTruthy();
    await abschnittAusfuellen(0, "2027-03-01", "2027-02-01");
    expect(screen.getByText("Noch offen: Zeitraum in Abschnitt 1 (Bis liegt vor Von)")).toBeTruthy();
    await abschnittAusfuellen(0, "2027-03-01", "2027-05-31");
    await weiter();
    await klick(screen.getByRole("checkbox", { name: "Teilzeit während dieses Abschnitts gewünscht" }));
    expect(screen.getByText("Noch offen: Stunden/Woche in Abschnitt 1 (höchstens 32)")).toBeTruthy();
    await tippe(screen.getByRole("spinbutton", { name: "Stunden/Woche (max. 32)" }), "20");
    await weiter();
    expect(screen.getByText("Noch offen: Einwilligung zum Datenschutz")).toBeTruthy();
  });

  it("Abschnitte sind benannte Gruppen; „Entfernen“ nennt den Abschnitt", async () => {
    await zeigeSeite();
    await bisSchritt3();
    await klick(knopf("Weiteren Abschnitt hinzufügen (max. 3)"));
    const zweiter = screen.getByRole("group", { name: "Abschnitt 2" });
    expect(zweiter.querySelectorAll('input[type="date"]')).toHaveLength(2);
    expect(knopf("Abschnitt 2 entfernen")).toBeTruthy();
  });

  it("Auswahl der Betreuung ist eine Gruppe mit gemeinsamem Namen", async () => {
    await zeigeSeite();
    await schritt1Ausfuellen();
    await weiter();
    const gruppe = screen.getByRole("group", { name: "Nimmt der/die andere Elternteil gleichzeitig Elternzeit?" });
    const knoepfe = gruppe.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    expect(knoepfe).toHaveLength(2);
    expect(knoepfe[0].name).toBe(knoepfe[1].name);
  });

  it("Feriensperrfrist als Hinweis „wait“; Begründung mit Beschriftung", async () => {
    geladen = daten({ ferienBegruendungPflicht: true });
    await zeigeSeite();
    await bisSchritt3();
    await abschnittAusfuellen(0, "2027-03-01", "2027-08-31");
    const hinweis = screen.getByRole("region", { name: "Feriensperrfrist-Hinweis" });
    expect(hinweis.getAttribute("data-ton")).toBe("wait");
    expect(screen.getByRole("textbox", { name: "Begründung zur Feriensperrfrist" })).toBeTruthy();
  });

  it("ein Fehler des Servers wird angesagt", async () => {
    sonderfall = (a) => (a.method === "POST" ? { status: 400, body: { error: "Zeitraum überschneidet sich" } } : undefined);
    await zeigeSeite();
    await bisSchritt3();
    await abschnittAusfuellen(0, "2027-03-01", "2027-05-31");
    await weiter();
    await weiter();
    await klick(screen.getByRole("checkbox", { name: /Ich willige/ }));
    await klick(knopf("Antrag absenden"));
    expect(screen.getByRole("alert").textContent).toContain("Zeitraum überschneidet sich");
  });

  // axe ueber mehrere Zustaende braucht im Gesamtlauf mehr als die 5 s der Vorgabe.
  it("axe: Schritt 1, Zeiträume mit Hinweis, Abschluss, Fehler", async () => {
    sonderfall = (a) => (a.method === "POST" ? { status: 400, body: { error: "Zeitraum überschneidet sich" } } : undefined);
    geladen = daten({ ferienBegruendungPflicht: true });
    await zeigeSeite();
    const { body } = document;
    expect(await axeVerstoesse(body)).toEqual([]);
    await bisSchritt3();
    await abschnittAusfuellen(0, "2027-03-01", "2027-08-31");
    await klick(knopf("Weiteren Abschnitt hinzufügen (max. 3)"));
    expect(await axeVerstoesse(body)).toEqual([]);
    await abschnittAusfuellen(1, "2028-01-01", "2028-02-01");
    await weiter();
    await weiter();
    expect(await axeVerstoesse(body)).toEqual([]);
    await klick(screen.getByRole("checkbox", { name: /Ich willige/ }));
    await klick(knopf("Antrag absenden"));
    expect(await axeVerstoesse(body)).toEqual([]);
  }, 30_000);
});
