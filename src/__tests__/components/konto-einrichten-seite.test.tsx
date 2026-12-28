/**
 * @jest-environment jsdom
 */

/**
 * Oeffentliche Seite „Portal-Zugang einrichten" (/konto-einrichten/[token]).
 *
 * Gerendert wird die echte Ansicht; nur das Netz ist ersetzt. Der Test
 * beschreibt das Verhalten VOR dem Umbau auf die Bausteine (U5d.3) und muss
 * danach unveraendert gelten. Die Passwortfelder findet er ueber ihren Typ
 * (vorher waren die Beschriftungen nicht mit den Feldern verknuepft).
 *
 *  1. Laden: GET mit dem Token als Parameter; Konto-Adresse; ungueltiger Link
 *     mit eigenem Satz und Verweis zur Anmeldung; Fehler der Schnittstelle
 *     als Zustand aus `LINK_TEXTE`.
 *  2. Pruefen vor dem Absenden: Laenge, Zeichenarten, Wiederholung — in
 *     dieser Reihenfolge, ohne Aufruf.
 *  3. Absenden: POST mit Token und Passwort; Fertig mit „Zur Anmeldung";
 *     Fehler bleiben auf der Seite.
 *  4. Nach dem Umbau (U5d.3): Felder beschriftet und Pflicht, Regel als Hilfe,
 *     Hinweise der Pruefung am betroffenen Feld, Fehler der Schnittstelle
 *     angesagt, Knopf aus dem Baustein, axe.
 */
import "@testing-library/jest-dom";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SetupContent } from "@/app/konto-einrichten/[token]/setup-content";
import { LINK_TEXTE, linkGrund } from "@/lib/oeffentliche-links";
import { BUTTON_FARBEN } from "@/components/ui/button";
import { axeVerstoesse } from "../hilfen/axe";

// React 19 verlangt diese Marke, bevor act() Zustandsaenderungen einsammeln darf.
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Ein Token mit Zeichen, die in der Adresse kodiert werden muessen.
const TOKEN = "konto+1/a=b";
const GET_ADRESSE = `/api/auth/setup?token=${encodeURIComponent(TOKEN)}`;
const POST_ADRESSE = "/api/auth/setup";
const GUT = "Sommer2026Wind";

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
let gueltig: { valid: boolean; email?: string };
let sonderfall: ((a: Anfrage) => Antwort | Error | undefined) | null;

function standardAntwort(a: Anfrage): Antwort {
  if (a.method === "GET" && a.url === GET_ADRESSE) return { status: 200, body: gueltig };
  if (a.method === "POST" && a.url === POST_ADRESSE) return { status: 200, body: { success: true } };
  return { status: 500, body: { error: "unerwartet" } };
}

beforeEach(() => {
  anfragen = [];
  gueltig = { valid: true, email: "neu.konto@beispiel.invalid" };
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
    render(<SetupContent token={TOKEN} />);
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

const passwortFelder = () => Array.from(document.querySelectorAll<HTMLInputElement>('input[type="password"]'));
const einrichten = () => screen.getByRole("button", { name: "Passwort einrichten" });
const postAnfragen = () => anfragen.filter((a) => a.method === "POST");

async function gibEin(pw: string, pw2: string) {
  const [a, b] = passwortFelder();
  await tippe(a, pw);
  await tippe(b, pw2);
}

// =============================================
// 1. Laden
// =============================================

describe("Laden", () => {
  it("prüft den Link mit GET (Token kodiert) und zeigt das Formular", async () => {
    await zeigeSeite();
    expect(anfragen).toEqual([{ url: GET_ADRESSE, method: "GET", json: null }]);
    expect(screen.getByRole("heading", { level: 1, name: "Passwort festlegen" })).toBeTruthy();
    expect(screen.getByText("neu.konto@beispiel.invalid")).toBeTruthy();
    expect(screen.getByText(/Konto:/)).toBeTruthy();
    expect(passwortFelder()).toHaveLength(2);
    for (const f of passwortFelder()) expect(f.getAttribute("autocomplete")).toBe("new-password");
    expect(screen.getByText("Passwort")).toBeTruthy();
    expect(screen.getByText("Passwort wiederholen")).toBeTruthy();
    expect(screen.getByText(/Mindestens 12 Zeichen, mit Gro(ß|ss)- und Kleinbuchstaben und einer Ziffer\./)).toBeTruthy();
  });

  it("ohne Adresse in der Antwort keine Zeile „Konto“", async () => {
    gueltig = { valid: true };
    await zeigeSeite();
    expect(screen.queryByText(/Konto:/)).toBeNull();
    expect(passwortFelder()).toHaveLength(2);
  });

  it("ungültiger Link: eigener Satz und Verweis zur Anmeldung", async () => {
    gueltig = { valid: false };
    await zeigeSeite();
    expect(screen.getByText(/Dieser Link ist ung(ü|ue)ltig oder abgelaufen/)).toBeTruthy();
    expect(screen.getByText("Bitte wenden Sie sich an Ihre Ansprechperson, um einen neuen Link zu erhalten.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Zur Anmeldung" }).getAttribute("href")).toBe("/login");
    expect(passwortFelder()).toHaveLength(0);
  });

  it.each([
    [429, "Zu viele Anfragen."],
    [500, "Interner Serverfehler"],
  ])("zeigt bei %i „%s“ den passenden Zustand", async (status, text) => {
    sonderfall = (a) => (a.method === "GET" ? { status, body: { error: text } } : undefined);
    await zeigeSeite();
    expect(screen.getByText(LINK_TEXTE[linkGrund(status, text)].titel)).toBeTruthy();
    expect(passwortFelder()).toHaveLength(0);
  });

  it("Netzfehler: Zustand mit „Erneut versuchen“, der neu prüft", async () => {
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
    expect(passwortFelder()).toHaveLength(2);
  });
});

// =============================================
// 2. Pruefen vor dem Absenden
// =============================================

describe("Prüfen vor dem Absenden", () => {
  it.each([
    ["kurz", "Kurz2026", "Kurz2026", "Das Passwort muss mindestens 12 Zeichen lang sein."],
    ["ohne Ziffer", "SommerWindHerbst", "SommerWindHerbst", "Das Passwort muss Groß- und Kleinbuchstaben und Ziffern enthalten."],
    ["ohne Großbuchstaben", "sommer2026wind", "sommer2026wind", "Das Passwort muss Groß- und Kleinbuchstaben und Ziffern enthalten."],
    ["ohne Kleinbuchstaben", "SOMMER2026WIND", "SOMMER2026WIND", "Das Passwort muss Groß- und Kleinbuchstaben und Ziffern enthalten."],
    ["verschieden", GUT, `${GUT}x`, "Die Passwörter stimmen nicht überein."],
    // Die Laenge zaehlt vor der Wiederholung.
    ["kurz und verschieden", "Kurz2026", "anders", "Das Passwort muss mindestens 12 Zeichen lang sein."],
  ])("%s: Hinweis, kein Aufruf", async (_fall, pw, pw2, satz) => {
    await zeigeSeite();
    await gibEin(pw, pw2);
    await klick(einrichten());
    expect(screen.getByText(satz)).toBeTruthy();
    expect(postAnfragen()).toHaveLength(0);
  });

  it("ein Hinweis verschwindet mit dem nächsten Versuch", async () => {
    await zeigeSeite();
    await gibEin("Kurz2026", "Kurz2026");
    await klick(einrichten());
    expect(screen.getByText("Das Passwort muss mindestens 12 Zeichen lang sein.")).toBeTruthy();
    await gibEin(GUT, GUT);
    await klick(einrichten());
    expect(screen.queryByText("Das Passwort muss mindestens 12 Zeichen lang sein.")).toBeNull();
  });
});

// =============================================
// 3. Absenden
// =============================================

describe("Absenden", () => {
  it("schickt Token und Passwort und zeigt den Abschluss mit Verweis zur Anmeldung", async () => {
    await zeigeSeite();
    await gibEin(GUT, GUT);
    await klick(einrichten());
    expect(postAnfragen()).toEqual([{ url: POST_ADRESSE, method: "POST", json: { token: TOKEN, password: GUT } }]);
    expect(screen.getByText("Ihr Passwort wurde gesetzt")).toBeTruthy();
    expect(
      screen.getByText(/Sie k(ö|oe)nnen sich jetzt mit Ihrer E-Mail-Adresse und dem gew(ä|ae)hlten Passwort anmelden\./),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Zur Anmeldung" }).getAttribute("href")).toBe("/login");
  });

  it("Enter im Feld schickt das Formular ab", async () => {
    await zeigeSeite();
    await gibEin(GUT, GUT);
    await act(async () => {
      fireEvent.submit(passwortFelder()[1].closest("form") as HTMLFormElement);
    });
    await ruhe();
    expect(postAnfragen()).toHaveLength(1);
  });

  it("zeigt den Text des Servers und bleibt auf der Seite", async () => {
    sonderfall = (a) => (a.method === "POST" ? { status: 400, body: { error: "Link ungültig oder abgelaufen." } } : undefined);
    await zeigeSeite();
    await gibEin(GUT, GUT);
    await klick(einrichten());
    expect(screen.getByText("Link ungültig oder abgelaufen.")).toBeTruthy();
    expect(passwortFelder()).toHaveLength(2);
  });

  it("ohne Text des Servers: fester Satz", async () => {
    sonderfall = (a) => (a.method === "POST" ? { status: 500, body: {} } : undefined);
    await zeigeSeite();
    await gibEin(GUT, GUT);
    await klick(einrichten());
    expect(screen.getByText("Das Passwort konnte nicht gesetzt werden.")).toBeTruthy();
  });

  it("Netzfehler: fester Satz; ein zweiter Versuch geht", async () => {
    let einmal = true;
    sonderfall = (a) => {
      if (a.method === "POST" && einmal) {
        einmal = false;
        return new Error("offline");
      }
      return undefined;
    };
    await zeigeSeite();
    await gibEin(GUT, GUT);
    await klick(einrichten());
    expect(screen.getByText("Verbindungsfehler. Bitte erneut versuchen.")).toBeTruthy();
    await klick(einrichten());
    expect(postAnfragen()).toHaveLength(2);
    expect(screen.getByText("Ihr Passwort wurde gesetzt")).toBeTruthy();
  });

  it("während des Speicherns: „Wird gespeichert…“ und kein zweiter Aufruf", async () => {
    let freigeben: (() => void) | undefined;
    await zeigeSeite();
    await gibEin(GUT, GUT);
    global.fetch = jest.fn(
      () =>
        new Promise<Response>((resolve) => {
          freigeben = () => resolve({ ok: true, status: 200, json: async () => ({ success: true }) } as unknown as Response);
        }),
    ) as unknown as typeof fetch;
    await klick(einrichten());
    const laeuft = screen.getByRole("button", { name: /Wird gespeichert/ });
    await klick(laeuft);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    await act(async () => freigeben?.());
    await ruhe();
    expect(screen.getByText("Ihr Passwort wurde gesetzt")).toBeTruthy();
  });
});

// =============================================
// 4. Bausteine und Barrierefreiheit (U5d.3)
// =============================================

describe("Bausteine und Barrierefreiheit (U5d.3)", () => {
  // Der Pflichtstern gehoert zur Beschriftung, nicht zum Namen des Felds.
  const feld1 = () => screen.getByLabelText(/^Passwort\s*\*?$/);
  const feld2 = () => screen.getByLabelText(/^Passwort wiederholen\s*\*?$/);

  it("beide Felder beschriftet und Pflicht; die Regel beschreibt das erste", async () => {
    await zeigeSeite();
    expect(feld1()).toBe(passwortFelder()[0]);
    expect(feld2()).toBe(passwortFelder()[1]);
    expect(feld1()).toBeRequired();
    expect(feld2()).toBeRequired();
    expect(feld1()).toHaveAccessibleDescription("Mindestens 12 Zeichen, mit Groß- und Kleinbuchstaben und einer Ziffer.");
    expect(einrichten().className).toContain(BUTTON_FARBEN.primary.ruhe.split(" ")[0]);
  });

  it("Hinweise der Prüfung am betroffenen Feld, angesagt", async () => {
    await zeigeSeite();
    await gibEin("Kurz2026", "Kurz2026");
    await klick(einrichten());
    expect(feld1().getAttribute("aria-invalid")).toBe("true");
    expect(feld1()).toHaveAccessibleDescription(
      "Mindestens 12 Zeichen, mit Groß- und Kleinbuchstaben und einer Ziffer. Das Passwort muss mindestens 12 Zeichen lang sein.",
    );
    expect(screen.getByRole("alert").textContent).toBe("Das Passwort muss mindestens 12 Zeichen lang sein.");
    await gibEin(GUT, `${GUT}x`);
    await klick(einrichten());
    expect(feld1().hasAttribute("aria-invalid")).toBe(false);
    expect(feld2().getAttribute("aria-invalid")).toBe("true");
    expect(feld2()).toHaveAccessibleDescription("Die Passwörter stimmen nicht überein.");
  });

  it("derselbe Hinweis bei einem zweiten Versuch wird erneut angesagt (neues Element)", async () => {
    await zeigeSeite();
    await gibEin("Kurz2026", "Kurz2026");
    await klick(einrichten());
    const erste = screen.getByRole("alert");
    await klick(einrichten());
    const zweite = screen.getByRole("alert");
    expect(zweite.textContent).toBe("Das Passwort muss mindestens 12 Zeichen lang sein.");
    // Angesagt wird eine Meldung, wenn sie erscheint — bliebe das Element
    // stehen, hoerte beim zweiten Versuch niemand etwas.
    expect(zweite).not.toBe(erste);
  });

  it("ein Fehler der Schnittstelle wird angesagt", async () => {
    sonderfall = (a) => (a.method === "POST" ? { status: 400, body: { error: "Link ungültig oder abgelaufen." } } : undefined);
    await zeigeSeite();
    await gibEin(GUT, GUT);
    await klick(einrichten());
    const meldung = screen.getByRole("alert");
    expect(meldung.textContent).toContain("Das hat nicht geklappt");
    expect(meldung.textContent).toContain("Link ungültig oder abgelaufen.");
  });

  it("während des Speicherns löst auch Enter kein zweites Absenden aus", async () => {
    let freigeben: (() => void) | undefined;
    await zeigeSeite();
    await gibEin(GUT, GUT);
    global.fetch = jest.fn(
      () =>
        new Promise<Response>((resolve) => {
          freigeben = () => resolve({ ok: true, status: 200, json: async () => ({ success: true }) } as unknown as Response);
        }),
    ) as unknown as typeof fetch;
    await klick(einrichten());
    const laeuft = screen.getByRole("button", { name: /Wird gespeichert/ });
    expect(laeuft.getAttribute("aria-disabled")).toBe("true");
    // Enter im Feld: der Browser klickt den Absendeknopf — der ist gesperrt.
    await klick(laeuft);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    await act(async () => freigeben?.());
    await ruhe();
    expect(screen.getByText("Ihr Passwort wurde gesetzt")).toBeTruthy();
  });

  // axe ueber mehrere Zustaende braucht im Gesamtlauf mehr als die 5 s der Vorgabe.
  it("axe: Formular, Hinweis am Feld, Fehler", async () => {
    await zeigeSeite();
    const { body } = document;
    expect(await axeVerstoesse(body)).toEqual([]);
    await gibEin("Kurz2026", "anders");
    await klick(einrichten());
    expect(await axeVerstoesse(body)).toEqual([]);
    sonderfall = (a) => (a.method === "POST" ? { status: 400, body: { error: "Link ungültig oder abgelaufen." } } : undefined);
    await gibEin(GUT, GUT);
    await klick(einrichten());
    expect(await axeVerstoesse(body)).toEqual([]);
  }, 30_000);
});
