/**
 * @jest-environment jsdom
 */

/**
 * Oeffentliche Seite „Elternzeit: Stellungnahme" der Einrichtungsleitung
 * (/elternzeit-leiter/[token]).
 *
 * Gerendert wird die echte Seite; nur Netz und Router sind ersetzt. Der Test
 * beschreibt das Verhalten VOR dem Umbau auf die Bausteine (U5d.2) und muss
 * danach unveraendert gelten. Texte mit Ersatzschreibung stehen als
 * regulaerer Ausdruck da, ebenso die Daten der Zeitraeume (vorher ohne
 * fuehrende Null).
 *
 *  1. Laden: GET auf die Adresse des Tokens; Kopf und beantragte Zeitraeume;
 *     Fehler der Schnittstelle als Zustand aus `LINK_TEXTE`.
 *  2. Entscheidung: Genehmigen schickt KEINE Anmerkung mit (Bestand);
 *     Ablehnen verlangt mindestens zehn Zeichen und schickt sie mit.
 *  3. Fehler: Text des Servers bzw. feste Texte, die Seite bleibt.
 */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import LeiterPage from "@/app/elternzeit-leiter/[token]/page";
import { LINK_TEXTE, linkGrund } from "@/lib/oeffentliche-links";

// React 19 verlangt diese Marke, bevor act() Zustandsaenderungen einsammeln darf.
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TOKEN = "ez-leiter-1";
const BASIS = `/api/elternzeit-leiter/${TOKEN}`;

jest.mock("next/navigation", () => ({ useParams: () => ({ token: "ez-leiter-1" }) }));

// =============================================
// Testdaten (fiktiv)
// =============================================

interface LeiterDaten {
  elternzeitId: string;
  displayId: string;
  employeeName: string;
  organizationName: string;
  kindNummer: number;
  geschlecht: "MUTTER" | "VATER";
  einrichtungsleiterName: string | null;
  abschnitte: {
    abschnittNr: number;
    von: string;
    bis: string;
    uebertragung3bis8: boolean;
    teilzeit: boolean;
    teilzeitStunden: number | null;
  }[];
}

function daten(teil: Partial<LeiterDaten> = {}): LeiterDaten {
  return {
    elternzeitId: "ez-1",
    displayId: "EZ-2026-GSH-0007",
    employeeName: "Lena Beispiel",
    organizationName: "Gesamtschule Testhausen",
    kindNummer: 2,
    geschlecht: "MUTTER",
    einrichtungsleiterName: "Frieda Testleitung",
    abschnitte: [
      { abschnittNr: 1, von: "2027-03-01", bis: "2027-08-31", uebertragung3bis8: false, teilzeit: true, teilzeitStunden: 20 },
      { abschnittNr: 2, von: "2028-01-01", bis: "2028-02-29", uebertragung3bis8: true, teilzeit: false, teilzeitStunden: null },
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
let geladen: LeiterDaten;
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

async function ruhe() {
  await act(async () => {
    for (let i = 0; i < 50; i++) await Promise.resolve();
  });
}

async function zeigeSeite() {
  await act(async () => {
    render(<LeiterPage />);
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
const anmerkung = () => screen.getByPlaceholderText(/Optionale Anmerkung — bei Ablehnung Pflicht \(mind\. 10 Zeichen\)/);
const postAnfragen = () => anfragen.filter((a) => a.method === "POST");
const MIN_ZEICHEN = /Bitte mind\. 10 Zeichen Begr(ü|ue)ndung angeben\./;

// =============================================
// 1. Laden
// =============================================

describe("Laden", () => {
  it("holt die Daten mit GET über die Adresse des Tokens und zeigt den Antrag", async () => {
    await zeigeSeite();
    expect(anfragen).toEqual([{ url: BASIS, method: "GET", json: null }]);
    expect(screen.getByRole("heading", { level: 1, name: "Stellungnahme zur Elternzeit" })).toBeTruthy();
    expect(screen.getByText(/Gesamtschule Testhausen · Lena Beispiel · 2\. Kind/)).toBeTruthy();
    expect(screen.getByText("EZ-2026-GSH-0007")).toBeTruthy();
    expect(screen.getByRole("heading", { name: /Beantragte Zeitr(ä|ae)ume/ })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Ihre Entscheidung" })).toBeTruthy();
    expect(screen.getByText(/Bitte best(ä|ae)tigen Sie den Antrag oder lehnen Sie mit Begr(ü|ue)ndung ab\./)).toBeTruthy();
  });

  it("nennt je Abschnitt Zeitraum, Übertragung und Teilzeit", async () => {
    await zeigeSeite();
    const text = document.body.textContent ?? "";
    expect(text).toMatch(/Abschnitt 1:?\s*0?1\.0?3\.2027 bis 31\.0?8\.2027/);
    expect(text).toMatch(/\(Teilzeit 20 h\/Woche\)/);
    expect(text).toMatch(/Abschnitt 2:?\s*0?1\.0?1\.2028 bis 29\.0?2\.2028/);
    expect(text).toMatch(/\((Ü|Ue)bertragung 3\.–8\. Lj\.\)/);
    // Uebertragung nur am zweiten, Teilzeit nur am ersten Abschnitt.
    expect(text.match(/bertragung 3\.–8\. Lj\./g)).toHaveLength(1);
    expect(text.match(/h\/Woche/g)).toHaveLength(1);
  });

  it.each([
    [404, "Token ungültig oder abgelaufen"],
    [403, "Token ist abgelaufen"],
    [410, "Diese Genehmigung wurde bereits abgegeben"],
  ])("zeigt bei %i „%s“ den passenden Zustand", async (status, text) => {
    sonderfall = (a) => (a.method === "GET" ? { status, body: { error: text } } : undefined);
    await zeigeSeite();
    expect(screen.getByText(LINK_TEXTE[linkGrund(status, text)].titel)).toBeTruthy();
    expect(screen.queryByText("Stellungnahme zur Elternzeit")).toBeNull();
  });
});

// =============================================
// 2. Entscheidung
// =============================================

describe("Entscheidung", () => {
  it("Genehmigen schickt die Entscheidung ohne Anmerkung (Bestand) und bestätigt", async () => {
    await zeigeSeite();
    await tippe(anmerkung(), "Vertretung ist geregelt.");
    await klick(knopf("Genehmigen"));
    expect(postAnfragen()).toEqual([
      { url: BASIS, method: "POST", json: { entscheidung: "GENEHMIGT", ablehnungGrund: null } },
    ]);
    expect(screen.getByText("Genehmigung erfasst")).toBeTruthy();
    expect(screen.getByText("Vielen Dank für Ihre Rückmeldung. Die Personalabteilung wurde benachrichtigt.")).toBeTruthy();
  });

  it("Ablehnen verlangt mindestens zehn Zeichen und schickt bis dahin nichts", async () => {
    await zeigeSeite();
    await klick(knopf("Ablehnen"));
    expect(screen.getByText(MIN_ZEICHEN)).toBeTruthy();
    await tippe(anmerkung(), "   kurz   ");
    await klick(knopf("Ablehnen"));
    expect(screen.getByText(MIN_ZEICHEN)).toBeTruthy();
    expect(postAnfragen()).toHaveLength(0);
  });

  it("Ablehnen mit Begründung schickt sie unverändert mit", async () => {
    await zeigeSeite();
    await tippe(anmerkung(), " Vertretung nicht gesichert ");
    await klick(knopf("Ablehnen"));
    expect(postAnfragen()).toEqual([
      { url: BASIS, method: "POST", json: { entscheidung: "ABGELEHNT", ablehnungGrund: " Vertretung nicht gesichert " } },
    ]);
    expect(screen.getByText("Ablehnung erfasst")).toBeTruthy();
  });

  it("der Hinweis zur Mindestlänge verschwindet mit dem nächsten Absenden", async () => {
    await zeigeSeite();
    await klick(knopf("Ablehnen"));
    expect(screen.getByText(MIN_ZEICHEN)).toBeTruthy();
    sonderfall = (a) => (a.method === "POST" ? { status: 400, body: { error: "Bereits entschieden" } } : undefined);
    await klick(knopf("Genehmigen"));
    expect(screen.queryByText(MIN_ZEICHEN)).toBeNull();
    expect(screen.getByText("Bereits entschieden")).toBeTruthy();
  });
});

// =============================================
// 3. Fehler
// =============================================

describe("Fehler", () => {
  it("zeigt den Text des Servers und bleibt auf der Seite", async () => {
    sonderfall = (a) => (a.method === "POST" ? { status: 410, body: { error: "Diese Genehmigung wurde bereits abgegeben" } } : undefined);
    await zeigeSeite();
    await klick(knopf("Genehmigen"));
    expect(screen.getByText("Diese Genehmigung wurde bereits abgegeben")).toBeTruthy();
    expect(knopf("Genehmigen")).toBeTruthy();
    expect(screen.queryByText("Genehmigung erfasst")).toBeNull();
  });

  it("ohne Text des Servers: „Fehler beim Absenden“", async () => {
    sonderfall = (a) => (a.method === "POST" ? { status: 500, body: {} } : undefined);
    await zeigeSeite();
    await klick(knopf("Genehmigen"));
    expect(screen.getByText("Fehler beim Absenden")).toBeTruthy();
  });

  it("Netzfehler: „Verbindungsfehler“; ein zweiter Versuch geht", async () => {
    let einmal = true;
    sonderfall = (a) => {
      if (a.method === "POST" && einmal) {
        einmal = false;
        return new Error("offline");
      }
      return undefined;
    };
    await zeigeSeite();
    await klick(knopf("Genehmigen"));
    expect(screen.getByText("Verbindungsfehler")).toBeTruthy();
    await klick(knopf("Genehmigen"));
    expect(postAnfragen()).toHaveLength(2);
    expect(screen.getByText("Genehmigung erfasst")).toBeTruthy();
  });
});
