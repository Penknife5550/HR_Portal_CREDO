/**
 * @jest-environment jsdom
 */

/**
 * Oeffentliche Seite „Endgültiger Elternzeit-Antrag" (/elternzeit-antrag-endg/[token]).
 *
 * Gerendert wird die echte Seite (page.tsx) samt Formular; nur Netz, Router
 * und next/image sind ersetzt. Der Test beschreibt das Verhalten VOR dem
 * Umbau auf die Bausteine (U5d.2) und muss danach unveraendert gelten — er
 * prueft nur, was Nutzer und Schnittstelle sehen. Texte mit Ersatzschreibung
 * stehen als regulaerer Ausdruck da (Umlaute sind die eine erlaubte
 * Textaenderung), ebenso das Geburtsdatum der Zusammenfassung.
 *
 *  1. Laden: GET auf die Adresse des Tokens; Kopf; Vorbelegung durch HR;
 *     Fehler der Schnittstelle als Zustand aus `LINK_TEXTE`.
 *  2. Kind-Daten: Vorname, Geburtsdatum und Geschlecht sind Pflicht.
 *  3. Geburtsurkunde: Hochladen per POST …/upload (multipart, Feld `file`),
 *     erst danach geht es weiter — ausser HR hat sie schon.
 *  4. Absenden: beide Bestaetigungen Pflicht, genau EIN POST mit dem Antrag.
 *  5. Fehler: Text des Servers bzw. feste Texte.
 *  6. Nach dem Umbau (U5d.2): eine h1, Schritt als h2, Beschriftungen mit
 *     ihren Feldern verknuepft, Sperrgrund in Worten, Stand des Hochladens
 *     angesagt, Datum in deutscher Schreibweise, axe.
 */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import ElternzeitAntragEndgPage, { type ElternzeitAntragEndgData } from "@/app/elternzeit-antrag-endg/[token]/page";
import { LINK_TEXTE, linkGrund } from "@/lib/oeffentliche-links";
import { axeVerstoesse } from "../hilfen/axe";

// React 19 verlangt diese Marke, bevor act() Zustandsaenderungen einsammeln darf.
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TOKEN = "ez-endg-1";
const BASIS = `/api/elternzeit-antrag-endg/${TOKEN}`;

jest.mock("next/navigation", () => ({ useParams: () => ({ token: "ez-endg-1" }) }));
jest.mock("next/image", () => ({ __esModule: true, default: () => null }));

window.scrollTo = jest.fn() as unknown as typeof window.scrollTo;

// =============================================
// Testdaten (fiktiv)
// =============================================

function daten(teil: Partial<ElternzeitAntragEndgData> = {}): ElternzeitAntragEndgData {
  return {
    elternzeitId: "ez-1",
    displayId: "EZ-2026-GSH-0007",
    employeeName: "Lena Beispiel",
    employeeFirstName: "Lena",
    employeeLastName: "Beispiel",
    organizationName: "Gesamtschule Testhausen",
    mandantNumber: "712",
    personalgruppe: "TARIF_TV_L",
    geschlecht: "MUTTER",
    kindNummer: 2,
    kindName: null,
    kindGeburtsdatum: null,
    kindGeschlecht: null,
    fruehgeburt: false,
    mehrlinge: false,
    geburtsurkundeBereitsHochgeladen: false,
    abschnitte: [{ abschnittNr: 1, von: "2027-03-01", bis: "2027-08-31" }],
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
  datei: File | null;
}

interface Antwort {
  status: number;
  body: unknown;
}

let anfragen: Anfrage[];
let geladen: ElternzeitAntragEndgData;
let sonderfall: ((a: Anfrage) => Antwort | Error | undefined) | null;

function standardAntwort(a: Anfrage): Antwort {
  if (a.method === "GET" && a.url === BASIS) return { status: 200, body: { data: geladen } };
  if (a.method === "POST" && a.url === `${BASIS}/upload`) return { status: 201, body: { data: { id: "dok-1" } } };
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
      datei: init?.body instanceof FormData ? (init.body.get("file") as File) : null,
    };
    anfragen.push(a);
    const antwort = sonderfall?.(a) ?? standardAntwort(a);
    if (antwort instanceof Error) throw antwort;
    return {
      ok: antwort.status >= 200 && antwort.status < 300,
      status: antwort.status,
      json: async () => {
        if (antwort.body === undefined) throw new SyntaxError("kein JSON");
        return antwort.body;
      },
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
    render(<ElternzeitAntragEndgPage />);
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

/**
 * Feld zu einer Beschriftung. Vor dem Umbau stand die Beschriftung OHNE
 * Verknuepfung ueber dem Feld (Befund, U5d.2) — dann das Feld im selben Block.
 */
function feld<T extends HTMLElement = HTMLInputElement>(text: RegExp): T {
  try {
    return screen.getByLabelText(text) as T;
  } catch {
    const label = screen.getAllByText(text).find((el) => el.tagName === "LABEL");
    const control = label?.parentElement?.querySelector("input, select");
    if (!control) throw new Error(`Kein Feld zu ${text}`);
    return control as T;
  }
}
const ueberschrift = (name: RegExp) => screen.queryByRole("heading", { name });
const postAnfragen = () => anfragen.filter((a) => a.method === "POST");
const dateiFeld = () => document.querySelector<HTMLInputElement>('input[type="file"]')!;
const URKUNDE = () => new File(["%PDF-1.4"], "urkunde.pdf", { type: "application/pdf" });

async function hochladen(datei: File = URKUNDE()) {
  await act(async () => {
    fireEvent.change(dateiFeld(), { target: { files: [datei] } });
  });
  await ruhe();
}

async function kindAusfuellen() {
  await tippe(feld(/Vorname des Kindes/), "Lina");
  await tippe(feld(/^Geburtsdatum/), "2026-11-03");
  await tippe(feld(/^Geschlecht/), "TOCHTER");
}

async function bisZumAbschluss() {
  await zeigeSeite();
  await kindAusfuellen();
  await klick(knopf("Weiter"));
  await hochladen();
  await klick(knopf("Weiter"));
}

async function bestaetigen() {
  await klick(screen.getByRole("checkbox", { name: /Ich best(ä|ae)tige, dass meine Angaben/ }));
  await klick(screen.getByRole("checkbox", { name: /Ich willige in die Verarbeitung/ }));
}

// =============================================
// 1. Laden
// =============================================

describe("Laden", () => {
  it("holt die Daten mit GET über die Adresse des Tokens und zeigt den Kopf", async () => {
    await zeigeSeite();
    expect(anfragen).toEqual([{ url: BASIS, method: "GET", json: null, datei: null }]);
    expect(screen.getByRole("heading", { level: 1, name: "Endgültiger Elternzeit-Antrag" })).toBeTruthy();
    expect(screen.getByText(/Lena Beispiel · Gesamtschule Testhausen/)).toBeTruthy();
    expect(screen.getByText("EZ-2026-GSH-0007")).toBeTruthy();
    expect(ueberschrift(/Angaben zum Kind/)).toBeTruthy();
  });

  it("belegt die Angaben von HR vor", async () => {
    geladen = daten({ kindName: "Lina", kindGeburtsdatum: "2026-11-03", kindGeschlecht: "TOCHTER", mehrlinge: true });
    await zeigeSeite();
    expect(feld(/Vorname des Kindes/).value).toBe("Lina");
    expect(feld(/^Geburtsdatum/).value).toBe("2026-11-03");
    expect(feld<HTMLSelectElement>(/^Geschlecht/).value).toBe("TOCHTER");
    expect((screen.getByRole("checkbox", { name: /Mehrlingsgeburt/ }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole("checkbox", { name: /Fr(ü|ue)hgeburt/ }) as HTMLInputElement).checked).toBe(false);
  });

  it.each([
    [404, "Token ungültig oder abgelaufen"],
    [403, "Token ist abgelaufen"],
    [410, "Dieser Antrag wurde bereits eingereicht"],
  ])("zeigt bei %i „%s“ den passenden Zustand", async (status, text) => {
    sonderfall = (a) => (a.method === "GET" ? { status, body: { error: text } } : undefined);
    await zeigeSeite();
    expect(screen.getByText(LINK_TEXTE[linkGrund(status, text)].titel)).toBeTruthy();
    expect(screen.queryByText("Endgültiger Elternzeit-Antrag")).toBeNull();
  });
});

// =============================================
// 2. Kind-Daten
// =============================================

describe("Kind-Daten", () => {
  it("Vorname, Geburtsdatum und Geschlecht sind Pflicht", async () => {
    await zeigeSeite();
    expect(feld<HTMLSelectElement>(/^Geschlecht/).value).toBe("");
    expect(screen.getByRole("option", { name: /Bitte w(ä|ae)hlen/ })).toBeTruthy();
    await klick(knopf("Weiter"));
    expect(ueberschrift(/Angaben zum Kind/)).toBeTruthy();
    await tippe(feld(/Vorname des Kindes/), "   ");
    await tippe(feld(/^Geburtsdatum/), "2026-11-03");
    await tippe(feld(/^Geschlecht/), "SOHN");
    await klick(knopf("Weiter"));
    expect(ueberschrift(/Angaben zum Kind/)).toBeTruthy();
    await tippe(feld(/Vorname des Kindes/), "Ben");
    await klick(knopf("Weiter"));
    expect(ueberschrift(/Geburtsurkunde hochladen/)).toBeTruthy();
    expect(anfragen).toHaveLength(1);
  });
});

// =============================================
// 3. Geburtsurkunde
// =============================================

describe("Geburtsurkunde", () => {
  async function bisZurUrkunde() {
    await zeigeSeite();
    await kindAusfuellen();
    await klick(knopf("Weiter"));
  }

  it("lädt per POST …/upload hoch, nennt die Datei und gibt Weiter frei", async () => {
    await bisZurUrkunde();
    expect(screen.getByText(/Erlaubte Formate: PDF, JPG, PNG, WebP\. Maximale Gr(ö|oe)(ß|ss)e: 10 MB\./)).toBeTruthy();
    expect(dateiFeld().getAttribute("accept")).toBe("application/pdf,image/jpeg,image/png,image/webp");
    await klick(knopf("Weiter"));
    expect(ueberschrift(/Geburtsurkunde hochladen/)).toBeTruthy();

    await hochladen();
    expect(postAnfragen()).toHaveLength(1);
    expect(postAnfragen()[0].url).toBe(`${BASIS}/upload`);
    expect(postAnfragen()[0].datei?.name).toBe("urkunde.pdf");
    expect(screen.getByText(/Hochgeladen: urkunde\.pdf/)).toBeTruthy();
    await klick(knopf("Weiter"));
    expect(ueberschrift(/Best(ä|ae)tigung & Absenden/)).toBeTruthy();
  });

  it("hat HR die Urkunde schon, geht es ohne Hochladen weiter", async () => {
    geladen = daten({ geburtsurkundeBereitsHochgeladen: true });
    await bisZurUrkunde();
    expect(screen.getByText("Hochgeladen")).toBeTruthy();
    await klick(knopf("Weiter"));
    expect(ueberschrift(/Best(ä|ae)tigung & Absenden/)).toBeTruthy();
  });

  it("zeigt den Fehler des Servers, Weiter bleibt gesperrt", async () => {
    sonderfall = (a) => (a.url.endsWith("/upload") ? { status: 415, body: { error: "Dateityp nicht erlaubt" } } : undefined);
    await bisZurUrkunde();
    await hochladen();
    expect(screen.getByText("Dateityp nicht erlaubt")).toBeTruthy();
    await klick(knopf("Weiter"));
    expect(ueberschrift(/Geburtsurkunde hochladen/)).toBeTruthy();
  });

  it("ohne lesbare Antwort: „Upload fehlgeschlagen“; Netzfehler: eigener Text", async () => {
    let fall = 0;
    sonderfall = (a) => {
      if (!a.url.endsWith("/upload")) return undefined;
      fall++;
      return fall === 1 ? { status: 500, body: undefined } : new Error("offline");
    };
    await bisZurUrkunde();
    await hochladen();
    expect(screen.getByText("Upload fehlgeschlagen")).toBeTruthy();
    await hochladen();
    expect(screen.getByText("Verbindungsfehler beim Upload")).toBeTruthy();
    expect(screen.queryByText("Upload fehlgeschlagen")).toBeNull();
  });

  it("ein erfolgreicher Upload nimmt den alten Fehler weg", async () => {
    let einmal = true;
    sonderfall = (a) => {
      if (a.url.endsWith("/upload") && einmal) {
        einmal = false;
        return { status: 400, body: { error: "Datei erforderlich" } };
      }
      return undefined;
    };
    await bisZurUrkunde();
    await hochladen();
    expect(screen.getByText("Datei erforderlich")).toBeTruthy();
    await hochladen();
    expect(screen.queryByText("Datei erforderlich")).toBeNull();
    expect(screen.getByText(/Hochgeladen: urkunde\.pdf/)).toBeTruthy();
  });
});

// =============================================
// 4. Absenden
// =============================================

describe("Absenden", () => {
  it("fasst zusammen, verlangt beide Bestätigungen und schickt genau einen POST", async () => {
    await zeigeSeite();
    await tippe(feld(/Vorname des Kindes/), "  Lina ");
    await tippe(feld(/^Geburtsdatum/), "2026-11-03");
    await tippe(feld(/^Geschlecht/), "TOCHTER");
    await klick(screen.getByRole("checkbox", { name: /Fr(ü|ue)hgeburt/ }));
    await klick(knopf("Weiter"));
    await hochladen();
    await klick(knopf("Weiter"));

    expect(screen.getByText(/Lina/)).toBeTruthy();
    expect(screen.getByText(/^(2026-11-03|03\.11\.2026)$/)).toBeTruthy();
    expect(screen.getByText("Tochter")).toBeTruthy();
    expect(screen.getByText("Hochgeladen")).toBeTruthy();

    await klick(knopf("Antrag absenden"));
    await klick(screen.getByRole("checkbox", { name: /Ich best(ä|ae)tige, dass meine Angaben/ }));
    await klick(knopf("Antrag absenden"));
    expect(postAnfragen()).toHaveLength(1);

    await klick(screen.getByRole("checkbox", { name: /Ich willige in die Verarbeitung/ }));
    await klick(knopf("Antrag absenden"));
    expect(postAnfragen()[1]).toEqual({
      url: BASIS,
      method: "POST",
      datei: null,
      json: {
        kindName: "Lina",
        kindGeburtsdatum: "2026-11-03",
        kindGeschlecht: "TOCHTER",
        fruehgeburt: true,
        mehrlinge: false,
        geburtsurkundeHochgeladen: true,
        dsgvoEinwilligung: true,
        bestaetigungAngabenKorrekt: true,
      },
    });
    expect(screen.getByText("Antrag erfolgreich abgesendet")).toBeTruthy();
    expect(screen.getByText(/endgültigen Elternzeit-Antrag und die Geburtsurkunde erhalten/)).toBeTruthy();
  });

  it("Zurück behält die Angaben", async () => {
    await bisZumAbschluss();
    await klick(knopf("Zurück"));
    expect(ueberschrift(/Geburtsurkunde hochladen/)).toBeTruthy();
    expect(screen.getByText(/Hochgeladen: urkunde\.pdf/)).toBeTruthy();
    await klick(knopf("Zurück"));
    expect(feld(/Vorname des Kindes/).value).toBe("Lina");
  });
});

// =============================================
// 5. Fehler
// =============================================

describe("Fehler", () => {
  it("zeigt den Text des Servers und bleibt auf dem Antrag", async () => {
    sonderfall = (a) =>
      a.method === "POST" && a.url === BASIS ? { status: 400, body: { error: "Geburtsurkunde fehlt" } } : undefined;
    await bisZumAbschluss();
    await bestaetigen();
    await klick(knopf("Antrag absenden"));
    expect(screen.getByText("Geburtsurkunde fehlt")).toBeTruthy();
    expect(screen.queryByText("Antrag erfolgreich abgesendet")).toBeNull();
    expect(knopf("Antrag absenden")).toBeTruthy();
  });

  it("ohne lesbare Antwort: „Antrag konnte nicht abgesendet werden“", async () => {
    sonderfall = (a) => (a.method === "POST" && a.url === BASIS ? { status: 500, body: undefined } : undefined);
    await bisZumAbschluss();
    await bestaetigen();
    await klick(knopf("Antrag absenden"));
    expect(screen.getByText("Antrag konnte nicht abgesendet werden")).toBeTruthy();
  });

  it("Netzfehler: „Verbindungsfehler beim Absenden“", async () => {
    sonderfall = (a) => (a.method === "POST" && a.url === BASIS ? new Error("offline") : undefined);
    await bisZumAbschluss();
    await bestaetigen();
    await klick(knopf("Antrag absenden"));
    expect(screen.getByText("Verbindungsfehler beim Absenden")).toBeTruthy();
  });
});

// =============================================
// 6. Bausteine und Barrierefreiheit (U5d.2)
// =============================================

describe("Bausteine und Barrierefreiheit (U5d.2)", () => {
  const beschreibung = (el: Element) =>
    (el.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ")
      .trim();

  it("eine h1, der Schritt als h2, Fortschritt in Worten", async () => {
    await zeigeSeite();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 2, name: "Angaben zum Kind" })).toBeTruthy();
    expect(screen.getByText("Schritt 1 von 3 · Kind-Daten")).toBeTruthy();
  });

  it("rollt bei jedem Schrittwechsel nach oben", async () => {
    await zeigeSeite();
    (window.scrollTo as jest.Mock).mockClear();
    await kindAusfuellen();
    await klick(knopf("Weiter"));
    expect((window.scrollTo as jest.Mock).mock.calls).toEqual([[{ top: 0, behavior: "smooth" }]]);
  });

  it("Beschriftungen sind mit ihren Feldern verknüpft und als Pflicht markiert", async () => {
    await zeigeSeite();
    expect(screen.getByRole("textbox", { name: "Vorname des Kindes" })).toHaveProperty("required", true);
    expect(screen.getByRole("combobox", { name: "Geschlecht" })).toHaveProperty("required", true);
    expect(screen.getByLabelText(/^Geburtsdatum/).getAttribute("type")).toBe("date");
  });

  it("nennt unter „Weiter“, was noch fehlt", async () => {
    await zeigeSeite();
    expect(beschreibung(knopf("Weiter"))).toBe("Noch offen: Vorname des Kindes, Geburtsdatum, Geschlecht");
    await kindAusfuellen();
    expect(knopf("Weiter").hasAttribute("aria-disabled")).toBe(false);
    await klick(knopf("Weiter"));
    expect(beschreibung(knopf("Weiter"))).toBe("Noch offen: Geburtsurkunde");
    await hochladen();
    await klick(knopf("Weiter"));
    expect(beschreibung(knopf("Antrag absenden"))).toBe(
      "Noch offen: Bestätigung der Angaben, Einwilligung zum Datenschutz",
    );
  });

  it("der Knopf zum Hochladen ist das Label des Dateifelds; der Stand wird angesagt", async () => {
    await zeigeSeite();
    await kindAusfuellen();
    await klick(knopf("Weiter"));
    expect(screen.getByLabelText("Geburtsurkunde wählen")).toBe(dateiFeld());
    const stand = screen.getByRole("status");
    expect(stand.textContent).toBe("");
    await hochladen();
    expect(stand.textContent).toBe("Hochgeladen: urkunde.pdf");
    expect(stand.querySelector("[data-ton]")?.getAttribute("data-ton")).toBe("ok");
    expect(screen.getByLabelText("Andere Datei wählen")).toBe(dateiFeld());
  });

  it("eine hineingezogene Urkunde lädt genauso hoch wie die gewählte", async () => {
    await zeigeSeite();
    await kindAusfuellen();
    await klick(knopf("Weiter"));
    const ablage = document.querySelector("[data-datei-ablage]")!;
    expect(ablage.contains(dateiFeld())).toBe(true);
    await act(async () => {
      const dataTransfer = { types: ["Files"], files: [URKUNDE()], dropEffect: "none" };
      fireEvent.dragOver(ablage, { dataTransfer });
      fireEvent.drop(ablage, { dataTransfer });
    });
    await ruhe();
    expect(postAnfragen()).toHaveLength(1);
    expect(postAnfragen()[0].url).toBe(`${BASIS}/upload`);
    expect(postAnfragen()[0].datei?.name).toBe("urkunde.pdf");
    expect(screen.getByRole("status").textContent).toBe("Hochgeladen: urkunde.pdf");
  });

  it("Geburtsdatum der Zusammenfassung in deutscher Schreibweise", async () => {
    await bisZumAbschluss();
    expect(screen.getByText("03.11.2026")).toBeTruthy();
    expect(screen.getByRole("region", { name: "Zusammenfassung" })).toBeTruthy();
  });

  it("ein Fehler wird angesagt", async () => {
    sonderfall = (a) => (a.url.endsWith("/upload") ? { status: 415, body: { error: "Dateityp nicht erlaubt" } } : undefined);
    await zeigeSeite();
    await kindAusfuellen();
    await klick(knopf("Weiter"));
    await hochladen();
    expect(screen.getByRole("alert").textContent).toContain("Dateityp nicht erlaubt");
  });

  // axe ueber mehrere Zustaende braucht im Gesamtlauf mehr als die 5 s der Vorgabe.
  it("axe: Kind-Daten, Urkunde hochgeladen, Abschluss, Fehler", async () => {
    sonderfall = (a) =>
      a.method === "POST" && a.url === BASIS ? { status: 400, body: { error: "Geburtsurkunde fehlt" } } : undefined;
    await zeigeSeite();
    const { body } = document;
    expect(await axeVerstoesse(body)).toEqual([]);
    await kindAusfuellen();
    await klick(knopf("Weiter"));
    await hochladen();
    expect(await axeVerstoesse(body)).toEqual([]);
    await klick(knopf("Weiter"));
    expect(await axeVerstoesse(body)).toEqual([]);
    await bestaetigen();
    await klick(knopf("Antrag absenden"));
    expect(await axeVerstoesse(body)).toEqual([]);
  }, 30_000);
});
