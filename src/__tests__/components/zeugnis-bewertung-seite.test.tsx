/**
 * @jest-environment jsdom
 */

/**
 * Oeffentliche Seite „Zeugnis-Bewertung" (/zeugnis-bewertung/[token]).
 *
 * Gerendert wird die echte Seite (page.tsx) samt Bewertungsbogen; nur Netz,
 * Router und next/image sind ersetzt, die Uhr ist falsch (Entprellung). Der
 * Test beschreibt das Verhalten VOR dem Umbau auf die Bausteine (U5d.1) und
 * muss danach unveraendert gelten — er prueft nur, was Nutzer und
 * Schnittstelle sehen.
 *
 *  1. Laden: GET auf die Adresse des Tokens; Kopfdaten (Person, Einrichtung,
 *     Berufsgruppe, letzter Arbeitstag in deutscher Schreibweise, Bewerter);
 *     Fehler als Zustand aus `LINK_TEXTE`.
 *  2. Noten: Ein Klick speichert nach 800 ms per PUT `{ ratings }`; Klicks
 *     innerhalb der Frist gehen gesammelt in EINEM Aufruf hinaus. Schnitte je
 *     Kategorie und Gesamtnote gewichtet.
 *  3. Kommentar: nur gespeichert, wenn das Kriterium schon eine Note hat.
 *  4. Einreichen: erst, wenn alles bewertet ist; offene Aenderungen gehen vor
 *     dem POST …/submit hinaus. Danach die Zusammenfassung.
 *  5. Fehler: Text des Servers, beim Einreichen bleibt der Bogen stehen.
 *  6. Nach dem Umbau (U5d.1): eine h1, Kategorien als Akkordeon, Zaehler in
 *     Worten, Skalen mit dem Kriterium benannt und ohne Ampel, Sperrgrund am
 *     Knopf, Speicherstand im Kopf, Fehler bleibt bis zum naechsten Speichern
 *     (F8), axe.
 */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import ZeugnisBewertungPage, { type ZeugnisBewertungData } from "@/app/zeugnis-bewertung/[token]/page";
import { LINK_TEXTE, linkGrund } from "@/lib/oeffentliche-links";
import { axeVerstoesse } from "../hilfen/axe";

// React 19 verlangt diese Marke, bevor act() Zustandsaenderungen einsammeln darf.
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TOKEN = "zb-token-1";
const BASIS = `/api/zeugnis-bewertung/${TOKEN}`;

jest.mock("next/navigation", () => ({ useParams: () => ({ token: "zb-token-1" }) }));
jest.mock("next/image", () => ({ __esModule: true, default: () => null }));

// =============================================
// Testdaten (fiktiv)
// =============================================

function daten(teil: Partial<ZeugnisBewertungData> = {}): ZeugnisBewertungData {
  return {
    id: "zb-1",
    status: "IN_PROGRESS",
    supervisorName: "Max Muster",
    jobGroup: "PAEDAGOGISCH",
    overallGrade: null,
    overallGradeRounded: null,
    employee: {
      name: "Erika Beispiel",
      organizationName: "Gesamtschule Testhausen",
      lastWorkingDay: "2026-12-31T00:00:00.000Z",
    },
    ratings: [
      { id: "r-a1", snapshotCriterionId: "a1", snapshotCategoryId: "kat-a", grade: 2, comment: "Sehr solide" },
    ],
    templateSnapshot: {
      templateId: "tpl-1",
      templateName: "Pädagogisch",
      version: 1,
      jobGroup: "PAEDAGOGISCH",
      formulierungen: [],
      categories: [
        {
          id: "kat-b",
          name: "Sozialverhalten",
          description: null,
          weight: 1,
          orderIndex: 2,
          criteria: [{ id: "b1", name: "Verhalten gegenüber Vorgesetzten", description: null, weight: 1, orderIndex: 1 }],
        },
        {
          id: "kat-a",
          name: "Arbeitsleistung",
          description: "Fachliches und Ergebnisse",
          weight: 2,
          orderIndex: 1,
          criteria: [
            { id: "a2", name: "Arbeitsqualität", description: "Sorgfalt und Genauigkeit", weight: 1, orderIndex: 2 },
            { id: "a1", name: "Fachwissen", description: null, weight: 1, orderIndex: 1 },
          ],
        },
      ],
    },
    ...teil,
  };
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

let anfragen: Anfrage[];
let geladen: ZeugnisBewertungData;
let sonderfall: ((a: Anfrage) => Antwort | undefined) | null;

function standardAntwort(a: Anfrage): Antwort {
  if (a.method === "GET" && a.url === BASIS) return { status: 200, body: { data: geladen } };
  if (a.method === "PUT" && a.url === BASIS) return { status: 200, body: { data: { ok: true } } };
  if (a.method === "POST" && a.url === `${BASIS}/submit`) return { status: 200, body: { data: { success: true } } };
  return { status: 500, body: { error: "unerwartet" } };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date("2026-12-14T09:30:00.000Z"));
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
    render(<ZeugnisBewertungPage />);
  });
  await ruhe();
}

async function klick(el: Element) {
  await act(async () => {
    fireEvent.click(el);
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

const GRADE_LABELS: Record<number, string> = {
  1: "Sehr gut",
  2: "Gut",
  3: "Befriedigend",
  4: "Ausreichend",
  5: "Mangelhaft",
  6: "Ungenügend",
};

/** Notenknopf je Kriterium in Anzeigereihenfolge: 0 = Fachwissen, 1 = Arbeitsqualität, 2 = Verhalten. */
function note(kriterium: number, wert: number): Element {
  return screen.getAllByLabelText(`Note ${wert}: ${GRADE_LABELS[wert]}`)[kriterium];
}

const putAnfragen = () => anfragen.filter((a) => a.method === "PUT");
const einreichen = () => screen.getByRole("button", { name: /Bewertung einreichen|Bewertung(en)? offen/ });

// =============================================
// 1. Laden
// =============================================

describe("Laden", () => {
  it("holt den Bogen mit GET und zeigt die Kopfdaten", async () => {
    await zeigeSeite();
    expect(anfragen).toEqual([{ url: BASIS, method: "GET", json: null }]);
    expect(screen.getByText("Zeugnis-Bewertungsbogen")).toBeTruthy();
    expect(screen.getByText("Bewerter: Max Muster")).toBeTruthy();
    expect(screen.getByText("Erika Beispiel")).toBeTruthy();
    expect(screen.getAllByText("Gesamtschule Testhausen").length).toBeGreaterThan(0);
    expect(screen.getByText("Pädagogisch")).toBeTruthy();
    expect(screen.getByText("31.12.2026")).toBeTruthy();
  });

  it("schreibt „Nicht-Pädagogisch“ für andere Berufsgruppen", async () => {
    geladen = daten({ jobGroup: "NICHT_PAEDAGOGISCH" });
    await zeigeSeite();
    expect(screen.getByText("Nicht-Pädagogisch")).toBeTruthy();
  });

  it("zeigt Kategorien und Kriterien nach orderIndex mit Beschreibung", async () => {
    await zeigeSeite();
    // Die ersten fuenf Treffer: der Bogen (das Gesamtergebnis nennt die Kategorien noch einmal)
    const namen = screen
      .getAllByText(/^(Arbeitsleistung|Sozialverhalten|Fachwissen|Arbeitsqualität|Verhalten gegenüber Vorgesetzten)$/)
      .slice(0, 5)
      .map((el) => el.textContent);
    expect(namen).toEqual(["Arbeitsleistung", "Fachwissen", "Arbeitsqualität", "Sozialverhalten", "Verhalten gegenüber Vorgesetzten"]);
    expect(screen.getByText("Fachliches und Ergebnisse")).toBeTruthy();
    expect(screen.getByText("Sorgfalt und Genauigkeit")).toBeTruthy();
  });

  it.each([
    [404, "Ungültiger Link"],
    [410, "Link ist abgelaufen"],
    [410, "Diese Bewertung kann nicht mehr bearbeitet werden"],
  ])("zeigt bei %i „%s“ den passenden Zustand", async (status, text) => {
    sonderfall = (a) => (a.method === "GET" ? { status, body: { error: text } } : undefined);
    await zeigeSeite();
    expect(screen.getByText(LINK_TEXTE[linkGrund(status, text)].titel)).toBeTruthy();
    expect(screen.queryByText("Zeugnis-Bewertungsbogen")).toBeNull();
  });
});

// =============================================
// 2. Noten
// =============================================

describe("Noten", () => {
  it("zeigt die gespeicherte Note mit Wort und zählt bewertete Kriterien", async () => {
    await zeigeSeite();
    // unter dem Kriterium und als Wort zur Gesamtnote
    expect(screen.getAllByText("Gut")).toHaveLength(2);
    expect(screen.getByText("1/2")).toBeTruthy();
    expect(screen.getByText("0/1")).toBeTruthy();
    expect(einreichen().textContent).toContain("Noch 2 Bewertungen offen");
    expect(screen.getByText("Bitte bewerten Sie alle Kriterien, bevor Sie die Bewertung einreichen.")).toBeTruthy();
  });

  it("speichert eine Note nach 800 ms per PUT und meldet „Gespeichert“", async () => {
    await zeigeSeite();
    await klick(note(1, 1));
    await warte(799);
    expect(putAnfragen()).toHaveLength(0);
    await warte(1);
    expect(putAnfragen()).toEqual([
      {
        url: BASIS,
        method: "PUT",
        json: { ratings: [{ snapshotCriterionId: "a2", snapshotCategoryId: "kat-a", grade: 1, comment: null }] },
      },
    ]);
    expect(screen.getByText(/^Gespeichert/)).toBeTruthy();
    expect(screen.getByText("Sehr gut")).toBeTruthy();
    expect(einreichen().textContent).toContain("Noch 1 Bewertung offen");
  });

  it("sammelt Klicks innerhalb der Frist in einem Aufruf; die letzte Note je Kriterium gilt", async () => {
    await zeigeSeite();
    await klick(note(1, 4));
    await warte(300);
    await klick(note(1, 2));
    await klick(note(2, 3));
    await warte(800);
    expect(putAnfragen()).toHaveLength(1);
    expect(putAnfragen()[0].json).toEqual({
      ratings: [
        { snapshotCriterionId: "a2", snapshotCategoryId: "kat-a", grade: 2, comment: null },
        { snapshotCriterionId: "b1", snapshotCategoryId: "kat-b", grade: 3, comment: null },
      ],
    });
  });

  it("zeigt ohne jede Note keine Gesamtnote, sondern den Hinweis", async () => {
    geladen = daten({ ratings: [] });
    await zeigeSeite();
    expect(screen.getByText("Gesamtergebnis")).toBeTruthy();
    expect(screen.getByText("Bewerten Sie alle Kriterien, um die Gesamtnote zu sehen.")).toBeTruthy();
    expect(einreichen().textContent).toContain("Noch 3 Bewertungen offen");
  });

  it("rechnet Schnitte gewichtet und zeigt die Gesamtnote mit Wort", async () => {
    await zeigeSeite();
    // schon mit einer Note: Arbeitsleistung 2, Sozialverhalten ohne Note
    expect(screen.getAllByText("2.00")).toHaveLength(2);
    await klick(note(1, 1));
    await klick(note(2, 4));
    // Arbeitsleistung (2 + 1) / 2 = 1,5; Sozialverhalten 4; gesamt (2 · 1,5 + 1 · 4) / 3 = 2,33
    expect(screen.getByText("2.33")).toBeTruthy();
    expect(screen.getAllByText("Gut").length).toBeGreaterThan(0);
    // Kopf der Kategorie mit einer, Gesamtergebnis mit zwei Nachkommastellen
    expect(screen.getByText("1.5")).toBeTruthy();
    expect(screen.getByText("4.0")).toBeTruthy();
    expect(screen.getByText("1.50")).toBeTruthy();
    expect(screen.getByText("4.00")).toBeTruthy();
  });

  it("klappt eine Kategorie über ihren Kopf zu und wieder auf", async () => {
    await zeigeSeite();
    await klick(screen.getByRole("button", { name: /Arbeitsleistung/ }));
    expect(screen.queryByText("Fachwissen")).toBeNull();
    expect(screen.getByText("Verhalten gegenüber Vorgesetzten")).toBeTruthy();
    await klick(screen.getByRole("button", { name: /Arbeitsleistung/ }));
    expect(screen.getByText("Fachwissen")).toBeTruthy();
  });
});

// =============================================
// 3. Kommentar
// =============================================

describe("Kommentar", () => {
  it("speichert den Kommentar eines benoteten Kriteriums mit seiner Note", async () => {
    await zeigeSeite();
    await klick(screen.getByRole("button", { name: "Kommentar bearbeiten" }));
    const feld = screen.getByPlaceholderText("Optionaler Kommentar zur Bewertung...") as HTMLTextAreaElement;
    expect(feld.value).toBe("Sehr solide");
    await act(async () => {
      fireEvent.change(feld, { target: { value: "Sehr solide, immer hilfsbereit" } });
    });
    await warte(800);
    expect(putAnfragen()[0].json).toEqual({
      ratings: [{ snapshotCriterionId: "a1", snapshotCategoryId: "kat-a", grade: 2, comment: "Sehr solide, immer hilfsbereit" }],
    });
    expect(screen.getByRole("button", { name: "Kommentar ausblenden" })).toBeTruthy();
  });

  it("speichert den Kommentar eines noch nicht benoteten Kriteriums nicht — er geht mit der Note hinaus", async () => {
    await zeigeSeite();
    const knoepfe = screen.getAllByRole("button", { name: "Kommentar hinzufügen" });
    await klick(knoepfe[knoepfe.length - 1]);
    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText("Optionaler Kommentar zur Bewertung..."), { target: { value: "Freundlich" } });
    });
    await warte(800);
    expect(putAnfragen()).toHaveLength(0);
    await klick(note(2, 2));
    await warte(800);
    expect(putAnfragen()[0].json).toEqual({
      ratings: [{ snapshotCriterionId: "b1", snapshotCategoryId: "kat-b", grade: 2, comment: "Freundlich" }],
    });
  });
});

// =============================================
// 4. Einreichen
// =============================================

describe("Einreichen", () => {
  it("geht erst, wenn alles bewertet ist", async () => {
    await zeigeSeite();
    await klick(einreichen());
    expect(anfragen.filter((a) => a.url.endsWith("/submit"))).toHaveLength(0);
  });

  it("schickt offene Änderungen vor dem POST …/submit und zeigt danach die Zusammenfassung", async () => {
    await zeigeSeite();
    await klick(note(1, 1));
    await klick(note(2, 3));
    expect(einreichen().textContent).toBe("Bewertung einreichen");
    const vorher = anfragen.length;
    await klick(einreichen());
    expect(anfragen.slice(vorher)).toEqual([
      {
        url: BASIS,
        method: "PUT",
        json: {
          ratings: [
            { snapshotCriterionId: "a2", snapshotCategoryId: "kat-a", grade: 1, comment: null },
            { snapshotCriterionId: "b1", snapshotCategoryId: "kat-b", grade: 3, comment: null },
          ],
        },
      },
      { url: `${BASIS}/submit`, method: "POST", json: null },
    ]);
    expect(screen.getByText("Bewertung eingereicht")).toBeTruthy();
    expect(screen.getByText(/Vielen Dank für Ihre Bewertung von/)).toBeTruthy();
    expect(screen.getByText("Erika Beispiel")).toBeTruthy();
    expect(screen.getByText("Gesamtnote")).toBeTruthy();
    expect(screen.getByText("2.00")).toBeTruthy();
    expect(screen.getByText("(Gut)")).toBeTruthy();
    expect(screen.getByText(/Die Personalabteilung wird die Bewertung prüfen/)).toBeTruthy();
    // Ohne erneute Aenderung kein weiterer Aufruf
    await warte(2000);
    expect(anfragen).toHaveLength(vorher + 2);
  });

  it("schickt ohne offene Änderung nur den POST", async () => {
    await zeigeSeite();
    await klick(note(1, 1));
    await klick(note(2, 3));
    await warte(800);
    const vorher = anfragen.length;
    await klick(einreichen());
    expect(anfragen.slice(vorher)).toEqual([{ url: `${BASIS}/submit`, method: "POST", json: null }]);
  });
});

// =============================================
// 5. Fehler
// =============================================

describe("Fehler", () => {
  it("zeigt den Text des Servers, wenn das Speichern scheitert", async () => {
    sonderfall = (a) => (a.method === "PUT" ? { status: 400, body: { error: "Note muss zwischen 1 und 6 liegen" } } : undefined);
    await zeigeSeite();
    await klick(note(1, 1));
    await warte(800);
    expect(screen.getByText("Note muss zwischen 1 und 6 liegen")).toBeTruthy();
  });

  it("bleibt beim Bogen, wenn das Einreichen scheitert", async () => {
    sonderfall = (a) =>
      a.url.endsWith("/submit") ? { status: 400, body: { error: "Es fehlen noch Bewertungen für 1 Kriterium(en)." } } : undefined;
    await zeigeSeite();
    await klick(note(1, 1));
    await klick(note(2, 3));
    await klick(einreichen());
    expect(screen.getByText("Es fehlen noch Bewertungen für 1 Kriterium(en).")).toBeTruthy();
    expect(screen.getByText("Zeugnis-Bewertungsbogen")).toBeTruthy();
    expect(screen.queryByText("Bewertung eingereicht")).toBeNull();
  });
});

// =============================================
// 6. Bausteine und Barrierefreiheit (U5d.1)
// =============================================

describe("Bausteine und Barrierefreiheit (U5d.1)", () => {
  it("eine h1; Kategorien als h2 mit Knopf zum Auf- und Zuklappen", async () => {
    await zeigeSeite();
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Zeugnis-Bewertungsbogen"]);
    const kopf = screen.getByRole("button", { name: /Arbeitsleistung/ });
    expect(kopf.closest("h2")).toBeTruthy();
    expect(kopf.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(kopf.getAttribute("aria-controls")!)).toBeTruthy();
    await klick(kopf);
    expect(screen.getByRole("button", { name: /Arbeitsleistung/ }).getAttribute("aria-expanded")).toBe("false");
  });

  it("zählt in Worten und benennt jede Skala mit dem Kriterium", async () => {
    await zeigeSeite();
    expect(screen.getByText("1 von 3 Kriterien bewertet")).toBeTruthy();
    const skala = screen.getByRole("radiogroup", { name: "Arbeitsqualität" });
    expect(screen.getByRole("radiogroup", { name: "Fachwissen" })).toBeTruthy();
    expect(skala.querySelectorAll('[aria-checked="true"]')).toHaveLength(0);
    await klick(note(1, 2));
    expect(skala.querySelector('[aria-checked="true"]')?.getAttribute("aria-label")).toBe("Note 2: Gut");
    expect(screen.getByText("2 von 3 Kriterien bewertet")).toBeTruthy();
  });

  it("keine Ampel: Noten ohne Zustands- oder Palettenfarbe", async () => {
    const { container } = render(<ZeugnisBewertungPage />);
    await ruhe();
    await klick(note(1, 6));
    const skalen = [...container.querySelectorAll('[role="radiogroup"]')].map((g) => g.innerHTML).join("");
    expect(skalen).not.toMatch(/\b(bg|text|border|ring)-(ok|wait|critical|info|green|red|yellow|orange|credo)/);
  });

  it("sperrt „einreichen“ mit Begründung, solange etwas offen ist", async () => {
    await zeigeSeite();
    expect(einreichen().getAttribute("aria-disabled")).toBe("true");
    const hinweis = document.getElementById(einreichen().getAttribute("aria-describedby")!);
    expect(hinweis?.textContent).toBe("Bitte bewerten Sie alle Kriterien, bevor Sie die Bewertung einreichen.");
    await klick(note(1, 1));
    await klick(note(2, 1));
    expect(einreichen().getAttribute("aria-disabled")).toBeNull();
    expect(einreichen().getAttribute("aria-describedby")).toBeNull();
  });

  it("Kommentar: Knopf mit aria-expanded, Feld mit Namen", async () => {
    await zeigeSeite();
    const knopf = screen.getByRole("button", { name: "Kommentar bearbeiten" });
    expect(knopf.getAttribute("aria-expanded")).toBe("false");
    await klick(knopf);
    expect(screen.getByRole("button", { name: "Kommentar ausblenden" }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("textbox", { name: "Kommentar zu Fachwissen" })).toBeTruthy();
  });

  it("meldet den Speicherstand im Kopf", async () => {
    await zeigeSeite();
    expect(screen.queryByRole("status")).toBeNull();
    await klick(note(1, 1));
    await warte(800);
    expect(screen.getByRole("status").textContent).toMatch(/^Gespeichert \d{2}:\d{2}$/);
  });

  it("nach einem gescheiterten Speichern sagt der Kopf „Nicht gespeichert“, bis das nächste Speichern gelingt (Befund U5d.4)", async () => {
    await zeigeSeite();
    await klick(note(1, 1));
    await warte(800);
    sonderfall = (a) => (a.method === "PUT" ? { status: 500, body: {} } : undefined);
    await klick(note(1, 2));
    await warte(800);
    expect(screen.getByRole("status").textContent).toBe("Nicht gespeichert");
    sonderfall = null;
    await klick(note(1, 3));
    await warte(800);
    expect(screen.getByRole("status").textContent).toMatch(/^Gespeichert/);
  });

  it("F8: ein Fehler bleibt stehen, bis das nächste Speichern beginnt", async () => {
    let scheitern = true;
    sonderfall = (a) => (a.method === "PUT" && scheitern ? { status: 400, body: { error: "Gerade nicht möglich" } } : undefined);
    await zeigeSeite();
    await klick(note(1, 1));
    await warte(800);
    expect(screen.getByRole("alert").textContent).toContain("Gerade nicht möglich");
    await warte(6000);
    expect(screen.getByText("Gerade nicht möglich")).toBeTruthy();
    scheitern = false;
    await klick(note(2, 3));
    await warte(800);
    expect(screen.queryByText("Gerade nicht möglich")).toBeNull();
  });

  // axe ueber mehrere Zustaende braucht im Gesamtlauf mehr als die 5 s der Vorgabe.
  it("axe findet nichts: Bogen, Kommentar offen, Fehler, eingereicht", async () => {
    // axe arbeitet mit Timern — unter der falschen Uhr kaeme es nie zurueck.
    jest.useRealTimers();
    sonderfall = (a) => (a.method === "PUT" ? { status: 400, body: { error: "Gerade nicht möglich" } } : undefined);
    const { container } = render(<ZeugnisBewertungPage />);
    await ruhe();
    expect(await axeVerstoesse(container)).toEqual([]);
    await klick(screen.getByRole("button", { name: "Kommentar bearbeiten" }));
    await klick(note(1, 1));
    await act(async () => {
      await new Promise((fertig) => setTimeout(fertig, 850));
    });
    await ruhe();
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(await axeVerstoesse(container)).toEqual([]);
    sonderfall = null;
    await klick(note(2, 3));
    await klick(einreichen());
    expect(screen.getByText("Bewertung eingereicht")).toBeTruthy();
    expect(await axeVerstoesse(container)).toEqual([]);
  }, 30_000);
});
