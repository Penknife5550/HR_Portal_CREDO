/**
 * @jest-environment jsdom
 */

/**
 * Einstellungsmodalitaeten: feldweises Speichern (UX-Umbau U5b, Feinplan 4.6)
 *
 * Die Mechanik teilt die Seite mit dem Fragebogen
 * (src/components/oeffentlich/entwurf-speicher.ts, dort ausfuehrlich
 * getestet). Hier steht, was nur an DIESER Seite zu belegen ist:
 *   - welche Schritte speichern (Stelle, Arbeitszeit, Vergütung) und welche
 *     nicht (Zusätzliche Angaben: ein gesendetes `kostenstellen: []` loeschte
 *     die Aufteilung),
 *   - dass der Entwurf ohne `currentStep` hinausgeht,
 *   - dass „Zurück" Gesammeltes mitnimmt und „Weiter" es ersetzt.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import ModalitaetenPage from "@/app/modalitaeten/[token]/page";
import { ENTWURF_PAUSE_MS } from "@/components/oeffentlich/entwurf-speicher";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock("next/navigation", () => ({
  useParams: () => ({ token: "supervisor-token-1234567890" }),
}));
jest.mock("next/image", () => ({ __esModule: true, default: () => null }));

type Rumpf = Record<string, unknown>;

let puts: Rumpf[] = [];
let gespeichert: Rumpf | null = null;

function seite(supervisorData: Rumpf | null) {
  return {
    onboardingId: "ob1",
    employeeName: "Maria Muster",
    organization: { name: "FES Minden", mandantNumber: "100", type: "SCHULE" },
    organizations: [],
    supervisorData,
    status: "IN_PROGRESS",
  };
}

const STELLE: Rumpf = {
  currentStep: 0,
  betriebsstaette: "Minden",
  stellenbeschreibung: "Lehrkraft",
  vertragsbeginn: "2027-01-01T00:00:00.000Z",
  befristet: false,
};

beforeEach(() => {
  jest.useFakeTimers();
  puts = [];
  gespeichert = null;
  global.fetch = jest.fn(async (_url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    if (method === "GET") {
      return { ok: true, status: 200, json: async () => seite(gespeichert) } as unknown as Response;
    }
    if (method === "PUT") puts.push(JSON.parse(String(init?.body)) as Rumpf);
    return { ok: true, status: 200, json: async () => ({ success: true }) } as unknown as Response;
  }) as unknown as typeof fetch;
  window.scrollTo = jest.fn();
});

afterEach(() => {
  jest.useRealTimers();
});

const stepTitel = () => document.querySelector("main h1")?.textContent ?? "";
const feld = (name: string) => document.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${name}"]`)!;

async function zeige(supervisorData: Rumpf) {
  gespeichert = supervisorData;
  render(<ModalitaetenPage />);
  await act(async () => {});
}

async function tippe(name: string, wert: string) {
  await act(async () => {
    fireEvent.change(feld(name), { target: { value: wert } });
  });
}

async function warte(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
  await act(async () => {});
}

async function klicke(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
  await act(async () => {});
}

describe("Modalitäten: feldweises Speichern", () => {
  it("speichert „Stelle & Vertrag“ nach der Pause, ohne currentStep", async () => {
    await zeige(STELLE);
    expect(stepTitel()).toBe("Stelle & Vertrag");

    await tippe("betriebsstaette", "Bad Oeynhausen");
    await warte(ENTWURF_PAUSE_MS - 100);
    expect(puts).toHaveLength(0);
    await warte(200);

    expect(puts).toHaveLength(1);
    expect(puts[0].betriebsstaette).toBe("Bad Oeynhausen");
    expect(puts[0]).not.toHaveProperty("currentStep");
    // Der Kopf meldet die Uhrzeit.
    expect(screen.getByText(/Gespeichert/)).toBeTruthy();
  });

  it("„Weiter“ ersetzt den Entwurf: genau eine Sendung, mit currentStep", async () => {
    await zeige(STELLE);
    await tippe("betriebsstaette", "Bad Oeynhausen");
    await klicke("Weiter");
    await warte(ENTWURF_PAUSE_MS * 2);

    expect(puts).toHaveLength(1);
    expect(puts[0]).toMatchObject({ betriebsstaette: "Bad Oeynhausen", currentStep: 1 });
    expect(stepTitel()).toBe("Arbeitszeit & Arbeitgeber");
  });

  it("„Zurück“ nimmt Gesammeltes mit, ohne currentStep", async () => {
    await zeige({ ...STELLE, currentStep: 2, bemerkungVerguetung: "" });
    expect(stepTitel()).toBe("Vergütung");
    await tippe("bemerkungVerguetung", "Zulage ab dem zweiten Jahr");

    await klicke("Zurück");
    expect(stepTitel()).toBe("Arbeitszeit & Arbeitgeber");
    await act(async () => {});
    expect(puts).toHaveLength(1);
    expect(puts[0].bemerkungVerguetung).toBe("Zulage ab dem zweiten Jahr");
    expect(puts[0]).not.toHaveProperty("currentStep");
  });

  it("„Zusätzliche Angaben“ speichert erst mit „Weiter“ (Kostenstellen)", async () => {
    await zeige({
      ...STELLE,
      currentStep: 3,
      probezeit: true,
      probezeitMonate: 6,
      urlaubstageProJahr: 30,
      zeiterfassung: true,
      zusatzvereinbarungen: "",
      kostenstellen: [{ bezeichnung: "4711", anteil: 100 }],
    });
    expect(stepTitel()).toBe("Zusätzliche Angaben");
    await tippe("zusatzvereinbarungen", "Etwas Neues");
    await warte(ENTWURF_PAUSE_MS * 3);
    expect(puts).toHaveLength(0);
  });

  it("„Zurück“ mit Ungueltigem fragt nach und verwirft es nur auf Wunsch", async () => {
    await zeige({ ...STELLE, currentStep: 1 });
    expect(stepTitel()).toBe("Arbeitszeit & Arbeitgeber");
    await tippe("hauptarbeitgeberStunden", "500");
    await warte(ENTWURF_PAUSE_MS * 2);
    expect(puts.filter((p) => "hauptarbeitgeberStunden" in p)).toHaveLength(0);

    await klicke("Zurück");
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(stepTitel()).toBe("Arbeitszeit & Arbeitgeber");
    await klicke("Ohne Speichern wechseln");
    expect(stepTitel()).toBe("Stelle & Vertrag");
    expect(puts.filter((p) => "hauptarbeitgeberStunden" in p)).toHaveLength(0);
  });

  it("ein schon durchlaufener Schritt speichert nur als Ganzes", async () => {
    await zeige({ ...STELLE, currentStep: 1 });
    await klicke("Zurück");
    expect(stepTitel()).toBe("Stelle & Vertrag");

    // Pflichtfeld geleert: der Schritt ist ungueltig — auch die gueltige
    // Betriebsstaette geht nicht hinaus.
    await tippe("betriebsstaette", "Bad Oeynhausen");
    await tippe("stellenbeschreibung", "");
    await warte(ENTWURF_PAUSE_MS * 2);
    expect(puts).toHaveLength(0);

    await tippe("stellenbeschreibung", "Lehrkraft");
    await warte(ENTWURF_PAUSE_MS + 100);
    expect(puts).toHaveLength(1);
    expect(puts[0]).toEqual({ betriebsstaette: "Bad Oeynhausen" });
  });
});
