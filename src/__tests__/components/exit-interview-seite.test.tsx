/**
 * @jest-environment jsdom
 */

/**
 * Oeffentliche Seite „Exit-Interview" (/exit-interview/[token]).
 *
 * Gerendert wird die echte Seite (page.tsx) samt Formular; nur Netz, Router
 * und next/image sind ersetzt. Der Test beschreibt das Verhalten VOR dem
 * Umbau auf die Bausteine (U5d.1) und muss danach unveraendert gelten —
 * er prueft deshalb nur, was Nutzer und Schnittstelle sehen: sichtbare
 * Texte, Namen der Bedienelemente, Adresse, Methode und Body jedes Aufrufs.
 *
 *  1. Laden: GET auf die Adresse des Tokens; Fehler der Schnittstelle als
 *     Zustand aus `LINK_TEXTE` (auch „bereits abgeschlossen").
 *  2. Hauptweg: Einwilligung → Kategorien → Zusammenfassung → Absenden.
 *     „Weiter" speichert ALLE Antworten per PUT (im ersten Schritt mit
 *     `dsgvoAccepted: true`), Absenden speichert noch einmal und schickt
 *     dann POST …/submit. Ohne Einwilligung bzw. ohne Pflichtantworten
 *     geht es nicht weiter (kein Aufruf).
 *  3. Vorbelegung: gespeicherte Antworten und Einwilligung stehen wieder da.
 *  4. Fehler: Ein gescheitertes Speichern zeigt den Text des Servers und
 *     wechselt trotzdem den Schritt (Bestand); ein gescheitertes Absenden
 *     zeigt den Text und bleibt auf der Zusammenfassung.
 *  5. Nach dem Umbau (U5d.1): eine h1 je Schritt, Fortschritt in Worten,
 *     Sperrgrund unter „Weiter", Skalen und Gruppen mit der Frage benannt,
 *     Speicherstand im Kopf, Fehler bleibt bis zur naechsten Aktion (F8), axe.
 */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import ExitInterviewPage, {
  type ExitInterviewData,
  type ExitInterviewResponse,
} from "@/app/exit-interview/[token]/page";
import { LINK_TEXTE, linkGrund } from "@/lib/oeffentliche-links";
import { axeVerstoesse } from "../hilfen/axe";

// React 19 verlangt diese Marke, bevor act() Zustandsaenderungen einsammeln darf.
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TOKEN = "ei-token-1";
const BASIS = `/api/exit-interview/${TOKEN}`;

jest.mock("next/navigation", () => ({ useParams: () => ({ token: "ei-token-1" }) }));
jest.mock("next/image", () => ({ __esModule: true, default: () => null }));

// jsdom kennt kein scrollTo; das Formular rollt bei jedem Schrittwechsel nach oben.
window.scrollTo = jest.fn() as unknown as typeof window.scrollTo;
Element.prototype.scrollTo = jest.fn() as unknown as typeof Element.prototype.scrollTo;

// =============================================
// Testdaten (fiktiv)
// =============================================

function daten(teil: Partial<ExitInterviewData> = {}): ExitInterviewData {
  return {
    employeeFirstName: "Max",
    organizationName: "Gesamtschule Testhausen",
    dsgvoAccepted: false,
    responses: [],
    templateSnapshot: {
      templateId: "tpl-1",
      name: "Standard",
      description: null,
      version: 1,
      introText: "Schön, dass Sie sich Zeit nehmen.",
      dsgvoText: null,
      categories: [
        {
          id: "kat-b",
          name: "Rückblick",
          description: null,
          orderIndex: 2,
          questions: [
            { id: "q3", questionText: "Was möchten Sie uns mitgeben?", questionType: "FREE_TEXT", isRequired: false, orderIndex: 1, options: null, roleFilter: null },
            { id: "q4", questionText: "Was hat Ihnen gefallen?", questionType: "MULTIPLE_CHOICE", isRequired: true, orderIndex: 2, options: ["Gehalt", "Team", "Arbeitsweg"], roleFilter: null },
            { id: "q5", questionText: "Würden Sie wiederkommen?", questionType: "SINGLE_CHOICE", isRequired: false, orderIndex: 3, options: ["Ja", "Nein"], roleFilter: null },
          ],
        },
        {
          id: "kat-a",
          name: "Arbeitsumfeld",
          description: "Wie haben Sie Ihren Arbeitsplatz erlebt?",
          orderIndex: 1,
          questions: [
            { id: "q2", questionText: "Wie wahrscheinlich empfehlen Sie uns weiter?", questionType: "ENPS", isRequired: true, orderIndex: 2, options: null, roleFilter: null },
            { id: "q1", questionText: "Wie zufrieden waren Sie insgesamt?", questionType: "RATING_5_STAR", isRequired: true, orderIndex: 1, options: null, roleFilter: null },
          ],
        },
      ],
    },
    ...teil,
  };
}

function antwort(teil: Partial<ExitInterviewResponse> & { snapshotQuestionId: string }): ExitInterviewResponse {
  return { id: `r-${teil.snapshotQuestionId}`, ratingValue: null, textValue: null, choiceValues: null, singleChoiceValue: null, ...teil };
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
let geladen: ExitInterviewData;
let sonderfall: ((a: Anfrage) => Antwort | Error | undefined) | null;

function standardAntwort(a: Anfrage): Antwort {
  if (a.method === "GET" && a.url === BASIS) return { status: 200, body: { data: geladen } };
  if (a.method === "PUT" && a.url === BASIS) return { status: 200, body: { data: { success: true } } };
  if (a.method === "POST" && a.url === `${BASIS}/submit`) return { status: 200, body: { data: { success: true } } };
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
    render(<ExitInterviewPage />);
  });
  await ruhe();
}

async function klick(el: Element) {
  await act(async () => {
    fireEvent.click(el);
  });
  await ruhe();
}

const knopf = (name: string | RegExp) => screen.getByRole("button", { name });
const putAnfragen = () => anfragen.filter((a) => a.method === "PUT");

function leer(id: string) {
  return { snapshotQuestionId: id, ratingValue: null, textValue: null, choiceValues: null, singleChoiceValue: null };
}

async function einwilligen() {
  await klick(screen.getByRole("checkbox", { name: /Datenschutzhinweis gelesen/ }));
}

/** Von der Einwilligung bis in die erste Kategorie, Pflichtfragen beantwortet. */
async function bisZurZweitenKategorie() {
  await einwilligen();
  await klick(knopf("Weiter"));
  await klick(screen.getByLabelText("4 Sterne"));
  await klick(screen.getByLabelText("8 von 10"));
  await klick(knopf("Weiter"));
}

// =============================================
// 1. Laden
// =============================================

describe("Laden", () => {
  it("holt die Daten mit GET über die Adresse des Tokens und begrüßt mit Vornamen", async () => {
    await zeigeSeite();
    expect(anfragen).toEqual([{ url: BASIS, method: "GET", json: null }]);
    expect(screen.getByText("Willkommen, Max")).toBeTruthy();
    expect(screen.getByText("Schön, dass Sie sich Zeit nehmen.")).toBeTruthy();
    expect(screen.getByText("Datenschutzhinweis (DSGVO)")).toBeTruthy();
    // Ohne eigenen Datenschutztext der Vorlage steht der feste Satz da.
    expect(screen.getByText(/DSGVO Art\. 6 Abs\. 1 lit\. a/)).toBeTruthy();
    expect(screen.getByText(/Schritt 1 (\/|von) 4/)).toBeTruthy();
  });

  it.each([
    [404, "Ungültiger Link"],
    [410, "Link ist abgelaufen"],
    [403, "Exit-Interview wurde noch nicht freigeschaltet"],
    [400, "Exit-Interview wurde bereits abgeschlossen"],
  ])("zeigt bei %i „%s“ den passenden Zustand", async (status, text) => {
    sonderfall = (a) => (a.method === "GET" ? { status, body: { error: text } } : undefined);
    await zeigeSeite();
    expect(screen.getByText(LINK_TEXTE[linkGrund(status, text)].titel)).toBeTruthy();
    expect(screen.queryByText("Willkommen, Max")).toBeNull();
  });
});

// =============================================
// 2. Hauptweg
// =============================================

describe("Hauptweg", () => {
  it("geht ohne Einwilligung nicht weiter", async () => {
    await zeigeSeite();
    await klick(knopf("Weiter"));
    expect(anfragen).toHaveLength(1);
    expect(screen.getByText("Willkommen, Max")).toBeTruthy();
  });

  it("speichert die Einwilligung mit dem ersten „Weiter“ und zeigt die erste Kategorie", async () => {
    await zeigeSeite();
    await einwilligen();
    await klick(knopf("Weiter"));
    expect(putAnfragen()).toEqual([{ url: BASIS, method: "PUT", json: { responses: [], dsgvoAccepted: true } }]);
    // Kategorien nach orderIndex, Fragen darin ebenso
    expect(screen.getByText("Arbeitsumfeld")).toBeTruthy();
    expect(screen.getByText("Wie haben Sie Ihren Arbeitsplatz erlebt?")).toBeTruthy();
    expect(screen.getByText("Kategorie 1 von 2")).toBeTruthy();
    const fragen = screen.getAllByText(/^Wie (zufrieden|wahrscheinlich)/).map((el) => el.textContent);
    expect(fragen).toEqual(["Wie zufrieden waren Sie insgesamt?", "Wie wahrscheinlich empfehlen Sie uns weiter?"]);
    expect(screen.getByText("Überhaupt nicht")).toBeTruthy();
    expect(screen.getByText("Sehr wahrscheinlich")).toBeTruthy();
  });

  it("hält eine Kategorie fest, solange eine Pflichtfrage offen ist", async () => {
    await zeigeSeite();
    await einwilligen();
    await klick(knopf("Weiter"));
    await klick(screen.getByLabelText("4 Sterne"));
    await klick(knopf("Weiter"));
    expect(putAnfragen()).toHaveLength(1);
    expect(screen.getByText("Arbeitsumfeld")).toBeTruthy();
  });

  it("speichert je „Weiter“ alle Antworten ohne erneute Einwilligung", async () => {
    await zeigeSeite();
    await bisZurZweitenKategorie();
    expect(putAnfragen()[1]).toEqual({
      url: BASIS,
      method: "PUT",
      json: { responses: [{ ...leer("q1"), ratingValue: 4 }, { ...leer("q2"), ratingValue: 8 }] },
    });
    expect(screen.getByText("Rückblick")).toBeTruthy();
    expect(screen.getByText("Kategorie 2 von 2")).toBeTruthy();
  });

  it("„Zurück“ wechselt ohne Aufruf in den vorigen Schritt", async () => {
    await zeigeSeite();
    await bisZurZweitenKategorie();
    const vorher = anfragen.length;
    await klick(knopf("Zurück"));
    expect(anfragen).toHaveLength(vorher);
    expect(screen.getByText("Arbeitsumfeld")).toBeTruthy();
  });

  it("verlangt bei Mehrfachauswahl mindestens eine Wahl; Freitext zählt bis 2000", async () => {
    await zeigeSeite();
    await bisZurZweitenKategorie();
    const vorher = putAnfragen().length;
    await klick(knopf("Weiter"));
    expect(putAnfragen()).toHaveLength(vorher);

    const feld = screen.getByPlaceholderText("Ihre Antwort...");
    await act(async () => {
      fireEvent.change(feld, { target: { value: "Danke für alles." } });
    });
    expect(screen.getByText("16 / 2000")).toBeTruthy();
  });

  it("führt über die Zusammenfassung zum Absenden: erst PUT, dann POST …/submit", async () => {
    await zeigeSeite();
    await bisZurZweitenKategorie();
    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText("Ihre Antwort..."), { target: { value: "Danke für alles." } });
    });
    await klick(screen.getByRole("checkbox", { name: "Team" }));
    await klick(screen.getByRole("checkbox", { name: "Arbeitsweg" }));
    await klick(screen.getByRole("radio", { name: "Ja" }));
    await klick(knopf("Weiter"));

    const alle = {
      responses: [
        { ...leer("q1"), ratingValue: 4 },
        { ...leer("q2"), ratingValue: 8 },
        { ...leer("q3"), textValue: "Danke für alles." },
        { ...leer("q4"), choiceValues: ["Team", "Arbeitsweg"] },
        { ...leer("q5"), singleChoiceValue: "Ja" },
      ],
    };
    expect(putAnfragen()[2].json).toEqual(alle);

    // Zusammenfassung
    expect(screen.getByText("Zusammenfassung")).toBeTruthy();
    expect(screen.getByText("Bitte prüfen Sie Ihre Antworten, bevor Sie das Interview absenden.")).toBeTruthy();
    expect(screen.getByText("Beantwortete Fragen")).toBeTruthy();
    expect(screen.getByText("5 / 5")).toBeTruthy();
    expect(screen.getByText("4/5")).toBeTruthy();
    expect(screen.getByText("8/10")).toBeTruthy();
    expect(screen.getByText("Danke für alles.")).toBeTruthy();
    expect(screen.getByText("Team")).toBeTruthy();
    expect(screen.getByText("Arbeitsweg")).toBeTruthy();
    expect(screen.getByText("Ja")).toBeTruthy();
    expect(screen.getByText(/Was möchten Sie uns mitgeben\? \(optional\)/)).toBeTruthy();
    expect(screen.getByText(/werden Ihre Antworten endgültig übermittelt/)).toBeTruthy();

    const vorher = anfragen.length;
    await klick(knopf("Absenden"));
    expect(anfragen.slice(vorher)).toEqual([
      { url: BASIS, method: "PUT", json: alle },
      { url: `${BASIS}/submit`, method: "POST", json: null },
    ]);
    expect(screen.getByText("Vielen Dank!")).toBeTruthy();
    expect(screen.getByText("Ihre Antworten wurden erfolgreich übermittelt.")).toBeTruthy();
    expect(screen.getByText(/Vielen Dank, Max, dass Sie sich die Zeit genommen haben/)).toBeTruthy();
  });

  it("zeigt nicht beantwortete Fragen in der Zusammenfassung als „Keine Antwort“", async () => {
    geladen = daten({
      dsgvoAccepted: true,
      responses: [
        antwort({ snapshotQuestionId: "q1", ratingValue: 2 }),
        antwort({ snapshotQuestionId: "q2", ratingValue: 10 }),
        antwort({ snapshotQuestionId: "q4", choiceValues: ["Gehalt"] }),
      ],
    });
    await zeigeSeite();
    await klick(knopf("Weiter"));
    await klick(knopf("Weiter"));
    await klick(knopf("Weiter"));
    expect(screen.getByText("3 / 5")).toBeTruthy();
    expect(screen.getAllByText("Keine Antwort")).toHaveLength(2);
  });
});

// =============================================
// 3. Vorbelegung
// =============================================

describe("Vorbelegung", () => {
  it("übernimmt Einwilligung und gespeicherte Antworten", async () => {
    geladen = daten({
      dsgvoAccepted: true,
      responses: [antwort({ snapshotQuestionId: "q1", ratingValue: 3 }), antwort({ snapshotQuestionId: "q2", ratingValue: 7 })],
    });
    await zeigeSeite();
    expect((screen.getByRole("checkbox", { name: /Datenschutzhinweis gelesen/ }) as HTMLInputElement).checked).toBe(true);
    await klick(knopf("Weiter"));
    expect(putAnfragen()[0].json).toEqual({
      responses: [{ ...leer("q1"), ratingValue: 3 }, { ...leer("q2"), ratingValue: 7 }],
      dsgvoAccepted: true,
    });
    expect(screen.getByText("3/5")).toBeTruthy();
    // Pflichtfragen schon beantwortet: weiter ohne neue Wahl
    await klick(knopf("Weiter"));
    expect(screen.getByText("Rückblick")).toBeTruthy();
  });
});

// =============================================
// 4. Fehler
// =============================================

describe("Fehler", () => {
  it("zeigt den Text des Servers, wenn das Speichern scheitert, und wechselt trotzdem den Schritt", async () => {
    sonderfall = (a) =>
      a.method === "PUT" ? { status: 400, body: { error: "Exit-Interview kann nicht mehr bearbeitet werden" } } : undefined;
    await zeigeSeite();
    await einwilligen();
    await klick(knopf("Weiter"));
    expect(screen.getByText("Exit-Interview kann nicht mehr bearbeitet werden")).toBeTruthy();
    expect(screen.getByText("Arbeitsumfeld")).toBeTruthy();
  });

  it("nimmt ohne Text des Servers „Fehler beim Speichern“", async () => {
    sonderfall = (a) => (a.method === "PUT" ? { status: 500, body: {} } : undefined);
    await zeigeSeite();
    await einwilligen();
    await klick(knopf("Weiter"));
    expect(screen.getByText("Fehler beim Speichern")).toBeTruthy();
  });

  it("bleibt auf der Zusammenfassung, wenn das Absenden scheitert", async () => {
    geladen = daten({
      dsgvoAccepted: true,
      responses: [
        antwort({ snapshotQuestionId: "q1", ratingValue: 2 }),
        antwort({ snapshotQuestionId: "q2", ratingValue: 10 }),
        antwort({ snapshotQuestionId: "q4", choiceValues: ["Gehalt"] }),
      ],
    });
    sonderfall = (a) =>
      a.url.endsWith("/submit") ? { status: 400, body: { error: "Die DSGVO-Einwilligung muss vor dem Einreichen erteilt werden" } } : undefined;
    await zeigeSeite();
    await klick(knopf("Weiter"));
    await klick(knopf("Weiter"));
    await klick(knopf("Weiter"));
    await klick(knopf("Absenden"));
    expect(screen.getByText("Die DSGVO-Einwilligung muss vor dem Einreichen erteilt werden")).toBeTruthy();
    expect(screen.getByText("Zusammenfassung")).toBeTruthy();
    expect(screen.queryByText("Vielen Dank!")).toBeNull();
  });

  it("nimmt ohne Text des Servers beim Absenden „Fehler beim Einreichen“", async () => {
    geladen = daten({ dsgvoAccepted: true, responses: [antwort({ snapshotQuestionId: "q1", ratingValue: 2 }), antwort({ snapshotQuestionId: "q2", ratingValue: 1 }), antwort({ snapshotQuestionId: "q4", choiceValues: ["Team"] })] });
    sonderfall = (a) => (a.url.endsWith("/submit") ? { status: 500, body: {} } : undefined);
    await zeigeSeite();
    await klick(knopf("Weiter"));
    await klick(knopf("Weiter"));
    await klick(knopf("Weiter"));
    await klick(knopf("Absenden"));
    expect(screen.getByText("Fehler beim Einreichen")).toBeTruthy();
  });
});

// =============================================
// 5. Bausteine und Barrierefreiheit (U5d.1)
// =============================================

describe("Bausteine und Barrierefreiheit (U5d.1)", () => {
  it("eine h1 je Schritt; der Stand steht in Worten im Fortschritt", async () => {
    await zeigeSeite();
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Willkommen, Max"]);
    expect(screen.getByText("Schritt 1 von 4 · Willkommen")).toBeTruthy();
    await einwilligen();
    await klick(knopf("Weiter"));
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Arbeitsumfeld"]);
    expect(screen.getByText("Schritt 2 von 4 · Arbeitsumfeld")).toBeTruthy();
  });

  it("nennt den Grund, warum „Weiter“ noch nicht geht", async () => {
    await zeigeSeite();
    expect(knopf("Weiter").getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByText("Bitte stimmen Sie zuerst dem Datenschutzhinweis zu.")).toBeTruthy();
    await einwilligen();
    expect(knopf("Weiter").getAttribute("aria-disabled")).toBeNull();
    await klick(knopf("Weiter"));
    expect(screen.getByText("Noch offen: Frage 1, Frage 2")).toBeTruthy();
    await klick(screen.getByLabelText("4 Sterne"));
    expect(screen.getByText("Noch offen: Frage 2")).toBeTruthy();
    await klick(screen.getByLabelText("8 von 10"));
    expect(screen.queryByText(/^Noch offen/)).toBeNull();
  });

  it("benennt Skalen, Ankreuzgruppen und Textfeld mit der Frage", async () => {
    await zeigeSeite();
    await einwilligen();
    await klick(knopf("Weiter"));
    const sterne = screen.getByRole("radiogroup", { name: "Frage 1: Wie zufrieden waren Sie insgesamt?" });
    expect(screen.getByRole("radiogroup", { name: "Frage 2: Wie wahrscheinlich empfehlen Sie uns weiter?" })).toBeTruthy();
    await klick(screen.getByRole("radio", { name: "4 Sterne" }));
    expect(screen.getByRole("radio", { name: "4 Sterne" }).getAttribute("aria-checked")).toBe("true");
    expect(sterne.getAttribute("data-bewertungsskala")).toBe("stern");
    await klick(screen.getByRole("radio", { name: "8 von 10" }));
    await klick(knopf("Weiter"));
    expect(screen.getByRole("group", { name: /^Frage 2: Was hat Ihnen gefallen\?/ })).toBeTruthy();
    expect(screen.getByRole("group", { name: /^Frage 3: Würden Sie wiederkommen\?/ })).toBeTruthy();
    // Die Nummer ist hoerbar: Der Sperrgrund nennt offene Fragen nach ihr.
    expect(screen.getByRole("textbox", { name: "Frage 1: Was möchten Sie uns mitgeben?" })).toBeTruthy();
  });

  it("meldet den Speicherstand im Kopf", async () => {
    await zeigeSeite();
    expect(screen.queryByText(/^Gespeichert/)).toBeNull();
    await einwilligen();
    await klick(knopf("Weiter"));
    expect(screen.getByRole("status").textContent).toMatch(/^Gespeichert \d{2}:\d{2}$/);
  });

  it("nach einem gescheiterten Speichern sagt der Kopf „Nicht gespeichert“, nicht den alten Stand (Befund U5d.4)", async () => {
    await zeigeSeite();
    await einwilligen();
    await klick(knopf("Weiter"));
    expect(screen.getByRole("status").textContent).toMatch(/^Gespeichert/);
    // „Zurück“ speichert nicht; das zweite „Weiter“ von der Einwilligung aus scheitert.
    await klick(knopf("Zurück"));
    sonderfall = (a) => (a.method === "PUT" ? { status: 500, body: {} } : undefined);
    await klick(knopf("Weiter"));
    expect(screen.getByRole("status").textContent).toBe("Nicht gespeichert");
  });

  it("F8: ein Fehler bleibt stehen, bis die nächste Aktion beginnt", async () => {
    jest.useFakeTimers();
    try {
      let scheitern = true;
      sonderfall = (a) => (a.method === "PUT" && scheitern ? { status: 400, body: { error: "Gerade nicht möglich" } } : undefined);
      await zeigeSeite();
      await einwilligen();
      await klick(knopf("Weiter"));
      expect(screen.getByRole("alert").textContent).toContain("Gerade nicht möglich");
      await act(async () => {
        jest.advanceTimersByTime(6000);
      });
      await ruhe();
      expect(screen.getByText("Gerade nicht möglich")).toBeTruthy();

      scheitern = false;
      await klick(screen.getByLabelText("4 Sterne"));
      await klick(screen.getByLabelText("8 von 10"));
      expect(screen.getByText("Gerade nicht möglich")).toBeTruthy();
      await klick(knopf("Weiter"));
      expect(screen.queryByText("Gerade nicht möglich")).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  // axe ueber mehrere Zustaende braucht im Gesamtlauf mehr als die 5 s der Vorgabe.
  it("axe findet nichts: Einwilligung, Kategorie, Zusammenfassung, Fehler", async () => {
    sonderfall = (a) => (a.url.endsWith("/submit") ? { status: 400, body: { error: "Gerade nicht möglich" } } : undefined);
    const { container } = render(<ExitInterviewPage />);
    await ruhe();
    expect(await axeVerstoesse(container)).toEqual([]);
    await einwilligen();
    await klick(knopf("Weiter"));
    await klick(screen.getByLabelText("4 Sterne"));
    expect(await axeVerstoesse(container)).toEqual([]);
    await klick(screen.getByLabelText("8 von 10"));
    await klick(knopf("Weiter"));
    await klick(screen.getByRole("checkbox", { name: "Team" }));
    expect(await axeVerstoesse(container)).toEqual([]);
    await klick(knopf("Weiter"));
    expect(await axeVerstoesse(container)).toEqual([]);
    await klick(knopf("Absenden"));
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(await axeVerstoesse(container)).toEqual([]);
  }, 30_000);
});
