/**
 * @jest-environment jsdom
 */

/**
 * Oeffentliche Seite „BEM: Einwilligung" (/bem/einwilligung/[token]).
 *
 * Gerendert wird die echte Ansicht; nur das Netz ist ersetzt. Der Test
 * beschreibt das Verhalten VOR dem Umbau auf die Bausteine (U5d.3) und muss
 * danach unveraendert gelten.
 *
 *  1. Laden: GET auf die Adresse des Tokens; Anrede, Text der Einwilligung
 *     (je Absatz), Datenschutzhinweis; Wunsch-Ansprechperson und
 *     Vertrauensperson nur bei der Art DURCHFUEHRUNG; Zustaende aus
 *     `LINK_TEXTE` (Fehler, abgelaufen, erledigt).
 *  2. Entscheidung: Name Pflicht (mindestens zwei Zeichen); Zustimmen schickt
 *     Ansprechperson und Vertrauensperson mit, Ablehnen nie.
 *  3. Fehler: Text des Servers bzw. feste Texte, die Seite bleibt; der Fehler
 *     verschwindet mit dem naechsten Absenden.
 *  4. Nach dem Umbau (U5d.3): Felder beschriftet (`Feld`), Hinweis zum Namen
 *     am Feld, Fehler der Schnittstelle angesagt, Ladezustand am gewaehlten
 *     Knopf, Datenschutzhinweis als Bereich, axe.
 */
import "@testing-library/jest-dom";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { BemEinwilligungContent } from "@/app/bem/einwilligung/[token]/einwilligung-content";
import { LINK_TEXTE, linkGrund } from "@/lib/oeffentliche-links";
import { BUTTON_FARBEN } from "@/components/ui/button";
import { axeVerstoesse } from "../hilfen/axe";

// React 19 verlangt diese Marke, bevor act() Zustandsaenderungen einsammeln darf.
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TOKEN = "bem-einw-1";
const BASIS = `/api/bem/einwilligung/${TOKEN}`;

// =============================================
// Testdaten (fiktiv)
// =============================================

interface Info {
  employeeName: string;
  organizationName: string | null;
  art: string;
  artLabel: string;
  text: { titel: string; koerper: string };
  status: string;
  expired: boolean;
  erledigt: boolean;
  ansprechpartner: { id: string; name: string; funktion: string | null }[];
}

function info(teil: Partial<Info> = {}): Info {
  return {
    employeeName: "Lena Beispiel",
    organizationName: "Gesamtschule Testhausen",
    art: "DURCHFUEHRUNG",
    artLabel: "Durchführung des BEM",
    text: {
      titel: "Einwilligung in das BEM",
      koerper: "Erster Absatz des Einladungstexts.\n\nZweiter Absatz mit Einzelheiten.\n   \nDritter Absatz.",
    },
    status: "VERSENDET",
    expired: false,
    erledigt: false,
    ansprechpartner: [
      { id: "ap-1", name: "Frieda Testperson", funktion: "BEM-Beauftragte" },
      { id: "ap-2", name: "Otto Beispielmann", funktion: null },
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
let geladen: Info;
let sonderfall: ((a: Anfrage) => Antwort | Error | undefined) | null;

function standardAntwort(a: Anfrage): Antwort {
  if (a.method === "GET" && a.url === BASIS) return { status: 200, body: { data: geladen } };
  if (a.method === "POST" && a.url === BASIS) return { status: 200, body: { data: { ok: true } } };
  return { status: 500, body: { error: "unerwartet" } };
}

beforeEach(() => {
  anfragen = [];
  geladen = info();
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
    render(<BemEinwilligungContent token={TOKEN} />);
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
const nameFeld = () => screen.getByRole("textbox", { name: /^Ihr Name/ });
const ansprechAuswahl = () => screen.getByRole("combobox");
const vpKreuz = () => screen.getByRole("checkbox");
const vpText = () => screen.getByPlaceholderText(/Optional: Wen oder was w(ü|ue)nschen Sie\? \(z\. B\. konkrete Person\)/);
const postAnfragen = () => anfragen.filter((a) => a.method === "POST");
const ZUSTIMMEN = /Ich stimme dem BEM zu/;
const ABLEHNEN = /Ich lehne ab/;

// =============================================
// 1. Laden
// =============================================

describe("Laden", () => {
  it("holt die Daten mit GET über die Adresse des Tokens und zeigt Anrede und Text", async () => {
    await zeigeSeite();
    expect(anfragen).toEqual([{ url: BASIS, method: "GET", json: null }]);
    expect(screen.getByRole("heading", { level: 1, name: "Einwilligung in das BEM" })).toBeTruthy();
    expect(screen.getByText("Guten Tag Lena Beispiel (Gesamtschule Testhausen),")).toBeTruthy();
    // Je nicht leerem Absatz ein eigener Absatz.
    expect(screen.getByText("Erster Absatz des Einladungstexts.").tagName).toBe("P");
    expect(screen.getByText("Zweiter Absatz mit Einzelheiten.").tagName).toBe("P");
    expect(screen.getByText("Dritter Absatz.").tagName).toBe("P");
    expect(screen.getByText(/Bitte best(ä|ae)tigen Sie Ihre Entscheidung:/)).toBeTruthy();
    expect(knopf(ZUSTIMMEN)).toBeTruthy();
    expect(knopf(ABLEHNEN)).toBeTruthy();
  });

  it("ohne Einrichtung steht die Anrede ohne Klammer", async () => {
    geladen = info({ organizationName: null });
    await zeigeSeite();
    expect(screen.getByText("Guten Tag Lena Beispiel,")).toBeTruthy();
  });

  it("zeigt den Datenschutzhinweis Wort für Wort", async () => {
    await zeigeSeite();
    const text = (document.body.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toContain("Datenschutzhinweis");
    expect(text).toContain(
      "Ihre Angaben werden ausschließlich zur Durchführung des BEM verarbeitet (§ 167 Abs. 2 SGB IX, Art. 9 DSGVO), streng vertraulich und getrennt von Ihrer Personalakte behandelt und nur den dafür freigegebenen Personen zugänglich gemacht. Die Teilnahme ist freiwillig; Sie können eine erteilte Einwilligung jederzeit ohne Nachteile widerrufen. Nach Ablauf der Aufbewahrungsfrist werden die BEM-Daten gelöscht. Bei Fragen wenden Sie sich bitte an Ihre Personalabteilung (Gesamtschule Testhausen).",
    );
  });

  it("Durchführung: Auswahl der Ansprechperson, Vertrauensperson und Hinweis auf weitere Formulare", async () => {
    await zeigeSeite();
    const auswahl = ansprechAuswahl() as HTMLSelectElement;
    expect(Array.from(auswahl.options).map((o) => [o.value, o.textContent])).toEqual([
      ["", "Keine Auswahl"],
      ["ap-1", "Frieda Testperson — BEM-Beauftragte"],
      ["ap-2", "Otto Beispielmann"],
    ]);
    expect(screen.getByText(/Wunsch-Ansprechpartner:in \(optional\)/)).toBeTruthy();
    expect(screen.getByText(/Die ausgew(ä|ae)hlte Person wird informiert und kann sich mit Ihnen in\s+Verbindung setzen\./)).toBeTruthy();
    expect((vpKreuz() as HTMLInputElement).checked).toBe(false);
    expect(screen.getByText(/Ich w(ü|ue)nsche die Begleitung durch eine Vertrauensperson/)).toBeTruthy();
    // Das Feld zur Vertrauensperson erst nach dem Haken.
    expect(screen.queryByPlaceholderText(/Optional: Wen oder was/)).toBeNull();
    await klick(vpKreuz());
    expect(vpText()).toBeTruthy();
    expect(screen.getByText(/Nach Ihrer Zustimmung erhalten Sie automatisch weitere kurze\s+Online-Formulare/)).toBeTruthy();
  });

  it("Durchführung ohne Ansprechpersonen: keine Auswahl, Vertrauensperson bleibt", async () => {
    geladen = info({ ansprechpartner: [] });
    await zeigeSeite();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(vpKreuz()).toBeTruthy();
  });

  it("andere Art: weder Auswahl noch Vertrauensperson noch Hinweis", async () => {
    geladen = info({ art: "DATENSCHUTZ", artLabel: "Datenschutz" });
    await zeigeSeite();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByText(/Nach Ihrer Zustimmung erhalten Sie/)).toBeNull();
    expect(nameFeld()).toBeTruthy();
  });

  it.each([
    [404, "Ungültiger Link"],
    [429, "Zu viele Anfragen."],
    [500, "Interner Serverfehler"],
  ])("zeigt bei %i „%s“ den passenden Zustand", async (status, text) => {
    sonderfall = (a) => (a.method === "GET" ? { status, body: { error: text } } : undefined);
    await zeigeSeite();
    expect(screen.getByText(LINK_TEXTE[linkGrund(status, text)].titel)).toBeTruthy();
    expect(screen.queryByRole("button", { name: ZUSTIMMEN })).toBeNull();
  });

  it("abgelaufen und erledigt sind eigene Zustände", async () => {
    geladen = info({ expired: true });
    await zeigeSeite();
    expect(screen.getByText(LINK_TEXTE.ABGELAUFEN.titel)).toBeTruthy();
    cleanup();
    geladen = info({ erledigt: true });
    await zeigeSeite();
    expect(screen.getByText(LINK_TEXTE.BEREITS_ABGEGEBEN.titel)).toBeTruthy();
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
    expect(anfragen.filter((a) => a.method === "GET")).toHaveLength(2);
    expect(screen.getByRole("heading", { level: 1, name: "Einwilligung in das BEM" })).toBeTruthy();
  });
});

// =============================================
// 2. Entscheidung
// =============================================

describe("Entscheidung", () => {
  it("ohne Namen (oder mit einem Zeichen) geht nichts hinaus", async () => {
    await zeigeSeite();
    await klick(knopf(ZUSTIMMEN));
    expect(screen.getByText("Bitte geben Sie Ihren Namen an.")).toBeTruthy();
    await tippe(nameFeld(), "  L  ");
    await klick(knopf(ABLEHNEN));
    expect(screen.getByText("Bitte geben Sie Ihren Namen an.")).toBeTruthy();
    expect(postAnfragen()).toHaveLength(0);
  });

  it("Zustimmen schickt Name, Ansprechperson und Vertrauensperson (getrimmt)", async () => {
    await zeigeSeite();
    await tippe(nameFeld(), "  Lena Beispiel ");
    await act(async () => {
      fireEvent.change(ansprechAuswahl(), { target: { value: "ap-2" } });
    });
    await klick(vpKreuz());
    await tippe(vpText(), "  Betriebsrat, Frau Muster ");
    await klick(knopf(ZUSTIMMEN));
    expect(postAnfragen()).toEqual([
      {
        url: BASIS,
        method: "POST",
        json: {
          entscheidung: "ERTEILT",
          name: "Lena Beispiel",
          ansprechpartnerId: "ap-2",
          vertrauenspersonWunsch: true,
          vertrauenspersonText: "Betriebsrat, Frau Muster",
        },
      },
    ]);
    expect(screen.getByText("Vielen Dank")).toBeTruthy();
    expect(
      screen.getByText("Ihre Zustimmung wurde gespeichert. Die Personalabteilung wird sich mit Ihnen in Verbindung setzen."),
    ).toBeTruthy();
  });

  it("Zustimmen ohne Auswahl und mit leerem Wunschtext schickt null", async () => {
    await zeigeSeite();
    await tippe(nameFeld(), "Lena Beispiel");
    await klick(vpKreuz());
    await tippe(vpText(), "   ");
    await klick(knopf(ZUSTIMMEN));
    expect(postAnfragen()[0].json).toEqual({
      entscheidung: "ERTEILT",
      name: "Lena Beispiel",
      ansprechpartnerId: null,
      vertrauenspersonWunsch: true,
      vertrauenspersonText: null,
    });
  });

  it("Ablehnen schickt weder Ansprechperson noch Vertrauensperson mit", async () => {
    await zeigeSeite();
    await tippe(nameFeld(), "Lena Beispiel");
    await act(async () => {
      fireEvent.change(ansprechAuswahl(), { target: { value: "ap-1" } });
    });
    await klick(vpKreuz());
    await tippe(vpText(), "Betriebsrat");
    await klick(knopf(ABLEHNEN));
    expect(postAnfragen()[0].json).toEqual({
      entscheidung: "ABGELEHNT",
      name: "Lena Beispiel",
      ansprechpartnerId: null,
      vertrauenspersonWunsch: false,
      vertrauenspersonText: null,
    });
    expect(screen.getByText("Ihre Ablehnung wurde gespeichert. Ihnen entstehen dadurch keine Nachteile.")).toBeTruthy();
  });
});

// =============================================
// 3. Fehler
// =============================================

describe("Fehler", () => {
  it("zeigt den Text des Servers und bleibt auf der Seite", async () => {
    sonderfall = (a) => (a.method === "POST" ? { status: 409, body: { error: "Diese Einwilligung wurde bereits beantwortet." } } : undefined);
    await zeigeSeite();
    await tippe(nameFeld(), "Lena Beispiel");
    await klick(knopf(ZUSTIMMEN));
    expect(screen.getByText("Diese Einwilligung wurde bereits beantwortet.")).toBeTruthy();
    expect(knopf(ZUSTIMMEN)).toBeTruthy();
    expect(screen.queryByText("Vielen Dank")).toBeNull();
  });

  it("ohne Text des Servers: fester Satz", async () => {
    sonderfall = (a) => (a.method === "POST" ? { status: 500, body: {} } : undefined);
    await zeigeSeite();
    await tippe(nameFeld(), "Lena Beispiel");
    await klick(knopf(ZUSTIMMEN));
    expect(screen.getByText("Die Antwort konnte nicht gespeichert werden.")).toBeTruthy();
  });

  it("Netzfehler: fester Satz; ein zweiter Versuch geht und der Fehler verschwindet", async () => {
    let einmal = true;
    sonderfall = (a) => {
      if (a.method === "POST" && einmal) {
        einmal = false;
        return new Error("offline");
      }
      return undefined;
    };
    await zeigeSeite();
    await tippe(nameFeld(), "Lena Beispiel");
    await klick(knopf(ABLEHNEN));
    expect(screen.getByText(/Verbindungsfehler\. Bitte sp(ä|ae)ter erneut versuchen\./)).toBeTruthy();
    await klick(knopf(ABLEHNEN));
    expect(postAnfragen()).toHaveLength(2);
    expect(screen.getByText("Vielen Dank")).toBeTruthy();
  });

  it("der Hinweis zum Namen verschwindet mit dem nächsten Absenden", async () => {
    sonderfall = (a) => (a.method === "POST" ? { status: 400, body: { error: "Ungültige Eingabe" } } : undefined);
    await zeigeSeite();
    await klick(knopf(ZUSTIMMEN));
    expect(screen.getByText("Bitte geben Sie Ihren Namen an.")).toBeTruthy();
    await tippe(nameFeld(), "Lena Beispiel");
    await klick(knopf(ZUSTIMMEN));
    expect(screen.queryByText("Bitte geben Sie Ihren Namen an.")).toBeNull();
    expect(screen.getByText("Ungültige Eingabe")).toBeTruthy();
  });
});

// =============================================
// 4. Bausteine und Barrierefreiheit (U5d.3)
// =============================================

describe("Bausteine und Barrierefreiheit (U5d.3)", () => {
  it("Felder beschriftet; die Hilfe beschreibt die Auswahl", async () => {
    await zeigeSeite();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(nameFeld()).toBeRequired();
    expect(nameFeld().getAttribute("autocomplete")).toBe("name");
    expect(screen.getByRole("combobox", { name: "Wunsch-Ansprechpartner:in (optional)" })).toHaveAccessibleDescription(
      "Die ausgewählte Person wird informiert und kann sich mit Ihnen in Verbindung setzen.",
    );
    await klick(screen.getByRole("checkbox", { name: /Ich wünsche die Begleitung durch eine Vertrauensperson/ }));
    expect(screen.getByRole("textbox", { name: "Wunsch zur Vertrauensperson" })).toBe(vpText());
    expect(screen.getByRole("region", { name: "Datenschutzhinweis" })).toBeTruthy();
  });

  it("der Hinweis zum Namen steht am Feld und wird angesagt", async () => {
    await zeigeSeite();
    expect(nameFeld().hasAttribute("aria-invalid")).toBe(false);
    await klick(knopf(ZUSTIMMEN));
    expect(nameFeld().getAttribute("aria-invalid")).toBe("true");
    expect(nameFeld()).toHaveAccessibleDescription("Bitte geben Sie Ihren Namen an.");
    expect(screen.getByRole("alert").textContent).toBe("Bitte geben Sie Ihren Namen an.");
    expect(screen.queryByText("Das hat nicht geklappt")).toBeNull();
  });

  it("derselbe Hinweis zum Namen bei einem zweiten Versuch wird erneut angesagt (neues Element)", async () => {
    await zeigeSeite();
    await klick(knopf(ZUSTIMMEN));
    const erste = screen.getByRole("alert");
    await klick(knopf(ABLEHNEN));
    const zweite = screen.getByRole("alert");
    expect(zweite.textContent).toBe("Bitte geben Sie Ihren Namen an.");
    // Angesagt wird eine Meldung, wenn sie erscheint — bliebe das Element
    // stehen, hoerte beim zweiten Versuch niemand etwas.
    expect(zweite).not.toBe(erste);
  });

  it("ein Fehler der Schnittstelle wird angesagt", async () => {
    sonderfall = (a) => (a.method === "POST" ? { status: 409, body: { error: "Bereits beantwortet." } } : undefined);
    await zeigeSeite();
    await tippe(nameFeld(), "Lena Beispiel");
    await klick(knopf(ZUSTIMMEN));
    const meldung = screen.getByRole("alert");
    expect(meldung.textContent).toContain("Das hat nicht geklappt");
    expect(meldung.textContent).toContain("Bereits beantwortet.");
  });

  it("Zustimmen ist der Hauptknopf; während des Sendens lädt er, der andere ist gesperrt", async () => {
    let freigeben: (() => void) | undefined;
    await zeigeSeite();
    expect(knopf(ZUSTIMMEN).className).toContain(BUTTON_FARBEN.primary.ruhe.split(" ")[0]);
    expect(knopf(ABLEHNEN).className).toContain(BUTTON_FARBEN.secondary.ruhe.split(" ")[0]);
    await tippe(nameFeld(), "Lena Beispiel");
    global.fetch = jest.fn(
      () =>
        new Promise<Response>((resolve) => {
          freigeben = () => resolve({ ok: true, status: 200, json: async () => ({ data: { ok: true } }) } as unknown as Response);
        }),
    ) as unknown as typeof fetch;
    await klick(knopf(ZUSTIMMEN));
    expect(knopf(ZUSTIMMEN).getAttribute("aria-disabled")).toBe("true");
    expect(knopf(ABLEHNEN).getAttribute("aria-disabled")).toBe("true");
    await klick(knopf(ABLEHNEN));
    expect(global.fetch).toHaveBeenCalledTimes(1);
    await act(async () => freigeben?.());
    await ruhe();
    expect(screen.getByText("Vielen Dank")).toBeTruthy();
  });

  // axe ueber mehrere Zustaende braucht im Gesamtlauf mehr als die 5 s der Vorgabe.
  it("axe: Formular, Vertrauensperson, Hinweis am Namen, Fehler", async () => {
    await zeigeSeite();
    const { body } = document;
    expect(await axeVerstoesse(body)).toEqual([]);
    await klick(vpKreuz());
    expect(await axeVerstoesse(body)).toEqual([]);
    await klick(knopf(ZUSTIMMEN));
    expect(await axeVerstoesse(body)).toEqual([]);
    sonderfall = (a) => (a.method === "POST" ? { status: 409, body: { error: "Bereits beantwortet." } } : undefined);
    await tippe(nameFeld(), "Lena Beispiel");
    await klick(knopf(ZUSTIMMEN));
    expect(await axeVerstoesse(body)).toEqual([]);
  }, 30_000);
});
