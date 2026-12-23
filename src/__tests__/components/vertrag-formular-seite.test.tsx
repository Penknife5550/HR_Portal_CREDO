/**
 * @jest-environment jsdom
 */

/**
 * Oeffentliche Seite „Vertragsdaten erfassen" (/vertrag-formular/[token]):
 * Die Fuehrungskraft entscheidet ueber die Weiterbeschaeftigung und erfasst
 * bei Ja die neuen Vertragsdaten.
 *
 * Gerendert wird die echte Seite; nur Netz und Router sind ersetzt. Der Test
 * beschreibt das Verhalten VOR dem Umbau auf die Bausteine (U5d.3) und muss
 * danach unveraendert gelten. Felder findet er ueber ihre Beschriftung
 * (`feldZu`: vorher stand die Beschriftung NEBEN dem Feld, ohne `for`),
 * das Datum des Vertragsendes als regulaeren Ausdruck (vorher ohne fuehrende
 * Null).
 *
 *  1. Laden: GET auf die Adresse des Tokens; Vorbefuellung nur leerer Felder,
 *     gespeicherter Zwischenstand vorn; Zustaende aus `LINK_TEXTE`,
 *     „bereits abgegeben".
 *  2. Entscheidung und Felder: Sichtbarkeit, Pflicht und Beschriftung je
 *     Mandant; Befristung, Probezeit und Vorstand blenden Felder ein.
 *  3. Zwischenspeichern: PUT mit derselben Nutzlast wie das Absenden.
 *  4. Absenden: Pruefungen in fester Reihenfolge, Rueckfrage, POST, Fehler
 *     im Dialog.
 *  5. Nach dem Umbau (U5d.3): Entscheidung und Vorstand-Frage als
 *     Auswahlgruppen, Felder beschriftet mit Pflicht nach der Konfiguration,
 *     Datum ueber formatDatumDE, Meldungen angesagt, axe.
 */
import "@testing-library/jest-dom";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import VertragFormularPage from "@/app/vertrag-formular/[token]/page";
import { getDefaultContractEndFieldConfig, type ContractEndFieldConfig } from "@/lib/contract-end-fields";
import { LINK_TEXTE, linkGrund } from "@/lib/oeffentliche-links";
import { BUTTON_FARBEN } from "@/components/ui/button";
import { axeVerstoesse } from "../hilfen/axe";

// React 19 verlangt diese Marke, bevor act() Zustandsaenderungen einsammeln darf.
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TOKEN = "vertrag-1";
const BASIS = `/api/vertrag-formular/${TOKEN}`;

jest.mock("next/navigation", () => ({ useParams: () => ({ token: "vertrag-1" }) }));

// =============================================
// Testdaten (fiktiv)
// =============================================

interface Seite {
  displayId: string;
  employeeName: string;
  contractStartDate: string | null;
  contractEndDate: string;
  organization: string;
  organizationId: string;
  fieldConfig: ContractEndFieldConfig[];
  betriebsstaetten: { id: string; name: string; mandantNumber: string }[];
  status: string;
  decision: string | null;
  declineReason: string | null;
  alreadySubmitted: boolean;
  renewalData: Record<string, unknown> | null;
  vorstandAbgestimmt?: boolean | null;
  vorstandAbstimmungVermerk?: string | null;
  vorbefuellung?: Record<string, unknown> | null;
}

function seite(teil: Partial<Seite> = {}): Seite {
  return {
    displayId: "VE-2027-GSH-0003",
    employeeName: "Lena Beispiel",
    contractStartDate: "2025-08-01T00:00:00.000Z",
    contractEndDate: "2027-07-31T00:00:00.000Z",
    organization: "Gesamtschule Testhausen",
    organizationId: "org-1",
    fieldConfig: getDefaultContractEndFieldConfig(),
    betriebsstaetten: [
      { id: "org-1", name: "Gesamtschule Testhausen", mandantNumber: "101" },
      { id: "org-2", name: "Grundschule Beispieldorf", mandantNumber: "102" },
    ],
    status: "ANFRAGE_VORGESETZTER",
    decision: null,
    declineReason: null,
    alreadySubmitted: false,
    renewalData: null,
    vorstandAbgestimmt: null,
    vorstandAbstimmungVermerk: null,
    vorbefuellung: {
      vertragsbeginn: "2027-08-01",
      wochenstunden: 20,
      entgeltgruppe: "E9",
      stufe: "2",
      stellenbeschreibung: "Lehrkraft\nMathematik",
    },
    ...teil,
  };
}

/** Standardkonfiguration, einzelne Felder geaendert. */
function konfig(aenderung: Record<string, Partial<ContractEndFieldConfig>>): ContractEndFieldConfig[] {
  return getDefaultContractEndFieldConfig().map((f) => ({ ...f, ...(aenderung[f.name] ?? {}) }));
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
let geladen: Seite;
let sonderfall: ((a: Anfrage) => Antwort | Error | undefined) | null;

function standardAntwort(a: Anfrage): Antwort {
  if (a.url !== BASIS) return { status: 500, body: { error: "unerwartet" } };
  if (a.method === "GET") return { status: 200, body: geladen };
  if (a.method === "PUT") return { status: 200, body: { success: true } };
  if (a.method === "POST") return { status: 200, body: { success: true } };
  return { status: 500, body: { error: "unerwartet" } };
}

beforeEach(() => {
  anfragen = [];
  geladen = seite();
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
    render(<VertragFormularPage />);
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

type Eingabe = HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement;

/** Text einer Beschriftung ohne Pflichtstern. */
function beschriftungstext(label: Element): string {
  return (label.textContent ?? "").replace(/\s*\*\s*$/, "").trim();
}

/**
 * Das Feld zu einer Beschriftung — ob die Beschriftung per `for` verweist, das
 * Feld umschliesst oder (vorher) nur daneben steht.
 */
function feldZu(beschriftung: string): Eingabe {
  const label = Array.from(document.querySelectorAll("label")).find((l) => beschriftungstext(l) === beschriftung);
  if (!label) throw new Error(`Keine Beschriftung „${beschriftung}“`);
  const ziel = label.getAttribute("for");
  const feld = ziel
    ? document.getElementById(ziel)
    : (label.querySelector("input, select, textarea") ??
      label.parentElement?.querySelector("input, select, textarea"));
  if (!feld) throw new Error(`Kein Feld zu „${beschriftung}“`);
  return feld as Eingabe;
}

const gibtFeld = (beschriftung: string) =>
  Array.from(document.querySelectorAll("label")).some((l) => beschriftungstext(l) === beschriftung);

/** Alle Beschriftungen, wie sie dastehen (mit Pflichtstern). */
const beschriftungen = () =>
  Array.from(document.querySelectorAll("label")).map((l) => (l.textContent ?? "").replace(/\s+/g, " ").trim());

const UEBERNAHME = /Ja, weiterbesch(ä|ae)ftigen/;
const KEINE = /Nein, nicht weiterbesch(ä|ae)ftigen/;
const waehle = (text: RegExp) => klick(screen.getByText(text));
const vorstand = (antwort: "Ja" | "Nein") => klick(screen.getByText(antwort));
const knopf = (name: string | RegExp) => screen.getByRole("button", { name });
const anfragenMit = (method: string) => anfragen.filter((a) => a.method === method);
const dialog = () => screen.getByRole("alertdialog");

/** Uebernahme mit allem, was die Standardkonfiguration verlangt. */
async function uebernahmeVollstaendig() {
  await waehle(UEBERNAHME);
  await vorstand("Ja");
  await tippe(feldZu("Abgestimmt mit (Name/Funktion), am (Datum)"), "Frau Vorstand, 05.07.2027");
}

// =============================================
// 1. Laden
// =============================================

describe("Laden", () => {
  it("holt die Daten mit GET über die Adresse des Tokens und nennt das bisherige Vertragsende", async () => {
    await zeigeSeite();
    expect(anfragen).toEqual([{ url: BASIS, method: "GET", json: null }]);
    expect(screen.getByText("für Lena Beispiel · Gesamtschule Testhausen")).toBeTruthy();
    const text = (document.body.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toMatch(/Bisheriges Vertragsende: 31\.0?7\.2027\./);
    expect(text).toContain("Bitte entscheiden Sie, ob der Mitarbeiter über das Vertragsende hinaus weiterbeschäftigt wird.");
    expect(screen.getByText(UEBERNAHME)).toBeTruthy();
    expect(screen.getByText("Neue Vertragsdaten erfassen.")).toBeTruthy();
    expect(screen.getByText(KEINE)).toBeTruthy();
    expect(screen.getByText("Das Arbeitsverhältnis endet mit dem Vertragsende.")).toBeTruthy();
    // Vor der Entscheidung weder Felder noch Knoepfe zum Speichern.
    expect(gibtFeld("Neuer Vertragsbeginn")).toBe(false);
    expect(screen.queryByRole("button", { name: /Zwischenspeichern|Verbindlich absenden|Nicht-(Ü|Ue)bernahme melden/ })).toBeNull();
  });

  it("Vorbefüllung füllt leere Felder; mehrzeilige Stellenbezeichnung wird einzeilig", async () => {
    await zeigeSeite();
    await waehle(UEBERNAHME);
    expect(feldZu("Neuer Vertragsbeginn").value).toBe("2027-08-01");
    expect(feldZu("Wochenstunden").value).toBe("20");
    expect(feldZu("Entgeltgruppe").value).toBe("E9");
    expect(feldZu("Stufe").value).toBe("2");
    expect(feldZu("Stellenbezeichnung").value).toBe("Lehrkraft, Mathematik");
  });

  it("ein Zwischenstand geht vor; Entscheidung und Vorstand-Antwort kommen zurück", async () => {
    geladen = seite({
      decision: "UEBERNAHME",
      vorstandAbgestimmt: true,
      vorstandAbstimmungVermerk: "Herr Vorstand, 01.07.2027",
      renewalData: {
        vertragsbeginn: "2027-09-01T00:00:00.000Z",
        befristet: true,
        vertragsende: "2028-08-31",
        befristungSachgrund: "Vertretung",
        vollzeit: false,
        wochenstunden: 25.5,
        entgeltgruppe: null,
        stufe: "4",
        urlaubstageProJahr: 30,
        betriebsstaetteOrgId: "org-2",
        stellenbeschreibung: "Erzieherin",
        zusatzvereinbarungen: "Keine",
      },
    });
    await zeigeSeite();
    expect(feldZu("Neuer Vertragsbeginn").value).toBe("2027-09-01");
    expect(feldZu("Befristeter Vertrag").checked).toBe(true);
    expect(feldZu("Neues Vertragsende").value).toBe("2028-08-31");
    expect(feldZu("Sachgrund der Befristung").value).toBe("Vertretung");
    expect(feldZu("Vollzeit").checked).toBe(false);
    expect(feldZu("Wochenstunden").value).toBe("25.5");
    // Leer gespeichert: die Vorbefuellung fuellt nach.
    expect(feldZu("Entgeltgruppe").value).toBe("E9");
    expect(feldZu("Stufe").value).toBe("4");
    expect(feldZu("Urlaubstage / Jahr").value).toBe("30");
    expect(feldZu("Betriebsstätte").value).toBe("org-2");
    expect(feldZu("Stellenbezeichnung").value).toBe("Erzieherin");
    expect(feldZu("Zusätzliche Vereinbarungen").value).toBe("Keine");
    expect(feldZu("Abgestimmt mit (Name/Funktion), am (Datum)").value).toBe("Herr Vorstand, 01.07.2027");
  });

  it("eine gespeicherte Nicht-Übernahme kommt mit Begründung zurück", async () => {
    geladen = seite({ decision: "KEINE_UEBERNAHME", declineReason: "Stelle entfällt" });
    await zeigeSeite();
    expect(feldZu("Begründung der Nicht-Weiterbeschäftigung").value).toBe("Stelle entfällt");
    expect(knopf(/Nicht-(Ü|Ue)bernahme melden/)).toBeTruthy();
  });

  it.each([
    [410, "Link ungültig oder abgelaufen"],
    [410, "Die Rückmeldung wurde bereits abgegeben"],
    [429, "Zu viele Anfragen"],
    [500, "Interner Serverfehler"],
  ])("zeigt bei %i „%s“ den passenden Zustand", async (status, text) => {
    sonderfall = (a) => (a.method === "GET" ? { status, body: { error: text } } : undefined);
    await zeigeSeite();
    expect(screen.getByText(LINK_TEXTE[linkGrund(status, text)].titel)).toBeTruthy();
    expect(screen.queryByText(UEBERNAHME)).toBeNull();
  });

  it("bereits abgegeben: Dank je nach Entscheidung", async () => {
    geladen = seite({ alreadySubmitted: true, decision: "KEINE_UEBERNAHME" });
    await zeigeSeite();
    expect(screen.getByText("Vielen Dank!")).toBeTruthy();
    expect(
      screen.getByText(
        "Ihre Rückmeldung (keine Weiterbeschäftigung) wurde übermittelt. Die Personalabteilung übernimmt alles Weitere.",
      ),
    ).toBeTruthy();
    cleanup();
    geladen = seite({ alreadySubmitted: true, decision: "UEBERNAHME" });
    await zeigeSeite();
    expect(
      screen.getByText("Die Vertragsdaten wurden erfolgreich übermittelt. Die Personalabteilung übernimmt alles Weitere."),
    ).toBeTruthy();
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
    expect(anfragenMit("GET")).toHaveLength(2);
    expect(screen.getByText(UEBERNAHME)).toBeTruthy();
  });
});

// =============================================
// 2. Entscheidung und Felder
// =============================================

describe("Entscheidung und Felder", () => {
  it("Übernahme: Felder der Standardkonfiguration, Pflichtfelder mit Stern", async () => {
    await zeigeSeite();
    await waehle(UEBERNAHME);
    expect(beschriftungen()).toEqual(
      expect.arrayContaining([
        "Neuer Vertragsbeginn *",
        "Befristeter Vertrag",
        "Wochenstunden *",
        "Vollzeit",
        "Entgeltgruppe",
        "Stufe",
        "Urlaubstage / Jahr",
        "Betriebsstätte",
        "Stellenbezeichnung",
        "Zusätzliche Vereinbarungen",
      ]),
    );
    // Ausgeblendet in der Standardkonfiguration bzw. erst mit Befristung.
    for (const aus of ["Tage pro Woche", "Vergütungsmodell", "Probezeit", "Probezeit (Monate)", "Neues Vertragsende", "Sachgrund der Befristung"]) {
      expect(gibtFeld(aus)).toBe(false);
    }
    expect(screen.queryByText(/erneute Probezeit/)).toBeNull();
    // Die Frage mit Pflichtstern (der Stern darf in einem eigenen Element stehen).
    const frage = screen.getByText(/^Wurde das mit dem Vorstand\/Gesch(ä|ae)ftsf(ü|ue)hrung abgestimmt\?/);
    expect((frage.textContent ?? "").replace(/\s+/g, " ").trim()).toBe("Wurde das mit dem Vorstand/Geschäftsführung abgestimmt? *");
    expect(knopf("Zwischenspeichern")).toBeTruthy();
    expect(knopf("Verbindlich absenden")).toBeTruthy();
  });

  it("Betriebsstätte: Auswahl mit Mandantennummer", async () => {
    await zeigeSeite();
    await waehle(UEBERNAHME);
    const auswahl = feldZu("Betriebsstätte") as HTMLSelectElement;
    expect(Array.from(auswahl.options).map((o) => [o.value, o.textContent])).toEqual([
      ["", "— bitte wählen —"],
      ["org-1", "Gesamtschule Testhausen (101)"],
      ["org-2", "Grundschule Beispieldorf (102)"],
    ]);
  });

  it("Befristung blendet Vertragsende und Sachgrund ein", async () => {
    await zeigeSeite();
    await waehle(UEBERNAHME);
    await klick(feldZu("Befristeter Vertrag"));
    expect(feldZu("Neues Vertragsende").getAttribute("type")).toBe("date");
    expect(gibtFeld("Sachgrund der Befristung")).toBe(true);
  });

  it("Beschriftung und Pflicht je Mandant; Probezeit mit Hinweis", async () => {
    geladen = seite({
      fieldConfig: konfig({
        wochenstunden: { label: "Stunden je Woche", required: false },
        tageProWoche: { visible: true, required: true },
        probezeit: { visible: true },
        probezeitMonate: { visible: true },
        entgeltgruppe: { visible: false },
      }),
    });
    await zeigeSeite();
    await waehle(UEBERNAHME);
    expect(beschriftungen()).toEqual(expect.arrayContaining(["Stunden je Woche", "Tage pro Woche *", "Probezeit"]));
    expect(gibtFeld("Entgeltgruppe")).toBe(false);
    expect(
      screen.getByText(/Hinweis: Bei Verl(ä|ae)ngerung desselben Arbeitsverh(ä|ae)ltnisses ist eine erneute Probezeit i\.d\.R\. unzul(ä|ae)ssig\./),
    ).toBeTruthy();
    expect(gibtFeld("Probezeit (Monate)")).toBe(false);
    await klick(feldZu("Probezeit"));
    expect(gibtFeld("Probezeit (Monate)")).toBe(true);
  });

  it("Vorstand: Ja verlangt den Vermerk, Nein zeigt den Hinweis", async () => {
    await zeigeSeite();
    await waehle(UEBERNAHME);
    expect(gibtFeld("Abgestimmt mit (Name/Funktion), am (Datum)")).toBe(false);
    await vorstand("Ja");
    const vermerk = feldZu("Abgestimmt mit (Name/Funktion), am (Datum)");
    expect(vermerk.getAttribute("maxlength")).toBe("300");
    expect(vermerk.getAttribute("placeholder")).toBe("z.B. Hr. Mustermann (Vorstand), 05.07.2026");
    await vorstand("Nein");
    expect(gibtFeld("Abgestimmt mit (Name/Funktion), am (Datum)")).toBe(false);
    expect(
      screen.getByText(/Hinweis: Die Personalabteilung wird auf die fehlende Abstimmung hingewiesen\.\s+Bitte holen Sie die Abstimmung zeitnah nach\./),
    ).toBeTruthy();
  });

  it("ohne sichtbare Vorstand-Frage keine Frage", async () => {
    geladen = seite({ fieldConfig: konfig({ vorstandAbstimmung: { visible: false } }) });
    await zeigeSeite();
    await waehle(UEBERNAHME);
    expect(screen.queryByText(/Wurde das mit dem Vorstand/)).toBeNull();
  });

  it("Nicht-Übernahme: Begründung nur für die Personalabteilung, ein Knopf", async () => {
    await zeigeSeite();
    await waehle(KEINE);
    const begruendung = feldZu("Begründung der Nicht-Weiterbeschäftigung");
    expect(begruendung.tagName).toBe("TEXTAREA");
    expect(begruendung.getAttribute("placeholder")).toBe("z.B. Stelle entfällt, Vertretung ausgelaufen, Bedarf gedeckt …");
    expect(screen.getByText("Diese Begründung sieht nur die Personalabteilung.")).toBeTruthy();
    expect(gibtFeld("Neuer Vertragsbeginn")).toBe(false);
    expect(knopf(/Nicht-(Ü|Ue)bernahme melden/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Zwischenspeichern" })).toBeNull();
  });

  it("zu lange Stellenbezeichnung: Zähler am Feld", async () => {
    geladen = seite({ renewalData: { stellenbeschreibung: "x".repeat(1250) } });
    await zeigeSeite();
    await waehle(UEBERNAHME);
    expect(feldZu("Stellenbezeichnung").getAttribute("maxlength")).toBe("200");
    expect(screen.getByText(/1\.250 \/ 200 Zeichen – bitte k(ü|ue)rzen Sie die Angabe\./)).toBeTruthy();
  });
});

// =============================================
// 3. Zwischenspeichern
// =============================================

describe("Zwischenspeichern", () => {
  it("schickt die Nutzlast mit PUT und meldet „Zwischengespeichert.“", async () => {
    await zeigeSeite();
    await waehle(UEBERNAHME);
    await tippe(feldZu("Wochenstunden"), "25,5");
    await tippe(feldZu("Urlaubstage / Jahr"), "");
    await klick(knopf("Zwischenspeichern"));
    expect(anfragenMit("PUT")).toEqual([
      {
        url: BASIS,
        method: "PUT",
        json: {
          decision: "UEBERNAHME",
          vertragsbeginn: "2027-08-01",
          befristet: false,
          vollzeit: true,
          wochenstunden: 25.5,
          entgeltgruppe: "E9",
          stufe: "2",
          probezeit: false,
          stellenbeschreibung: "Lehrkraft, Mathematik",
        },
      },
    ]);
    expect(screen.getByText("Zwischengespeichert.")).toBeTruthy();
  });

  it("Fehler: Text des Servers, sonst fester Satz; Netzfehler", async () => {
    sonderfall = (a) => (a.method === "PUT" ? { status: 400, body: { error: "Wochenstunden ungültig" } } : undefined);
    await zeigeSeite();
    await waehle(UEBERNAHME);
    await klick(knopf("Zwischenspeichern"));
    expect(screen.getByText("Wochenstunden ungültig")).toBeTruthy();
    sonderfall = (a) => (a.method === "PUT" ? { status: 500, body: {} } : undefined);
    await klick(knopf("Zwischenspeichern"));
    expect(screen.getByText("Speichern fehlgeschlagen.")).toBeTruthy();
    expect(screen.queryByText("Wochenstunden ungültig")).toBeNull();
    sonderfall = (a) => (a.method === "PUT" ? new Error("offline") : undefined);
    await klick(knopf("Zwischenspeichern"));
    expect(screen.getByText("Verbindungsfehler.")).toBeTruthy();
  });
});

// =============================================
// 4. Absenden
// =============================================

describe("Absenden", () => {
  it("Übernahme: Prüfungen in fester Reihenfolge, ohne Aufruf", async () => {
    await zeigeSeite();
    await waehle(UEBERNAHME);
    await tippe(feldZu("Wochenstunden"), "");
    await klick(knopf("Verbindlich absenden"));
    expect(
      screen.getByText(/Bitte beantworten Sie die Frage zur Abstimmung mit Vorstand\/Gesch(ä|ae)ftsf(ü|ue)hrung\./),
    ).toBeTruthy();
    await vorstand("Ja");
    await klick(knopf("Verbindlich absenden"));
    expect(screen.getByText("Bitte geben Sie an, mit wem und wann die Abstimmung erfolgt ist.")).toBeTruthy();
    await tippe(feldZu("Abgestimmt mit (Name/Funktion), am (Datum)"), "Frau Vorstand");
    await klick(knopf("Verbindlich absenden"));
    expect(screen.getByText("Bitte füllen Sie das Pflichtfeld „Wochenstunden\" aus.")).toBeTruthy();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(anfragenMit("POST")).toHaveLength(0);
  });

  it("Nein beim Vorstand genügt der Pflicht", async () => {
    await zeigeSeite();
    await waehle(UEBERNAHME);
    await vorstand("Nein");
    await klick(knopf("Verbindlich absenden"));
    expect(screen.getByRole("alertdialog")).toBeTruthy();
  });

  it("zu lange Stellenbezeichnung hält vor der Rückfrage an", async () => {
    geladen = seite({ renewalData: { stellenbeschreibung: "x".repeat(250) } });
    await zeigeSeite();
    await uebernahmeVollstaendig();
    await klick(knopf("Verbindlich absenden"));
    expect(
      screen.getByText(/„Stellenbezeichnung" ist zu lang: h(ö|oe)chstens 200 Zeichen\. Bitte k(ü|ue)rzen Sie die Angabe\./),
    ).toBeTruthy();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("Übernahme: Rückfrage, dann POST mit der ganzen Nutzlast und Dank", async () => {
    await zeigeSeite();
    await uebernahmeVollstaendig();
    await klick(feldZu("Befristeter Vertrag"));
    await tippe(feldZu("Neues Vertragsende"), "2028-07-31");
    await tippe(feldZu("Sachgrund der Befristung"), "Vertretung");
    await klick(feldZu("Vollzeit"));
    await tippe(feldZu("Wochenstunden"), "25,5");
    await tippe(feldZu("Entgeltgruppe"), "E11");
    await tippe(feldZu("Stufe"), "3");
    await tippe(feldZu("Urlaubstage / Jahr"), "30");
    await tippe(feldZu("Betriebsstätte"), "org-2");
    await tippe(feldZu("Stellenbezeichnung"), "Lehrkraft für Mathematik");
    await tippe(feldZu("Zusätzliche Vereinbarungen"), "Keine");
    await klick(knopf("Verbindlich absenden"));
    expect(within(dialog()).getByText("Vertragsdaten verbindlich absenden?")).toBeTruthy();
    expect(within(dialog()).getByText(/Danach ist keine (Ä|Ae)nderung mehr m(ö|oe)glich\./)).toBeTruthy();
    expect(anfragenMit("POST")).toHaveLength(0);
    await klick(within(dialog()).getByRole("button", { name: "Verbindlich absenden" }));
    expect(anfragenMit("POST")).toEqual([
      {
        url: BASIS,
        method: "POST",
        json: {
          decision: "UEBERNAHME",
          vorstandAbgestimmt: true,
          vorstandAbstimmungVermerk: "Frau Vorstand, 05.07.2027",
          vertragsbeginn: "2027-08-01",
          befristet: true,
          vertragsende: "2028-07-31",
          befristungSachgrund: "Vertretung",
          vollzeit: false,
          wochenstunden: 25.5,
          entgeltgruppe: "E11",
          stufe: "3",
          urlaubstageProJahr: 30,
          probezeit: false,
          stellenbeschreibung: "Lehrkraft für Mathematik",
          betriebsstaetteOrgId: "org-2",
          zusatzvereinbarungen: "Keine",
        },
      },
    ]);
    expect(screen.getByText("Vielen Dank!")).toBeTruthy();
    expect(
      screen.getByText("Die Vertragsdaten wurden erfolgreich übermittelt. Die Personalabteilung übernimmt alles Weitere."),
    ).toBeTruthy();
  });

  it("Abbrechen in der Rückfrage schickt nichts", async () => {
    await zeigeSeite();
    await uebernahmeVollstaendig();
    await klick(knopf("Verbindlich absenden"));
    await klick(within(dialog()).getByRole("button", { name: "Abbrechen" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(anfragenMit("POST")).toHaveLength(0);
  });

  it("Nicht-Übernahme: Begründung Pflicht; die Formularfelder gehen trotzdem mit (Bestand)", async () => {
    await zeigeSeite();
    await waehle(KEINE);
    await klick(knopf(/Nicht-(Ü|Ue)bernahme melden/));
    expect(screen.getByText(/Bitte geben Sie eine kurze Begr(ü|ue)ndung f(ü|ue)r die Nicht-(Ü|Ue)bernahme an\./)).toBeTruthy();
    await tippe(feldZu("Begründung der Nicht-Weiterbeschäftigung"), "Stelle entfällt");
    await klick(knopf(/Nicht-(Ü|Ue)bernahme melden/));
    expect(within(dialog()).getByText("Nicht-Übernahme verbindlich melden?")).toBeTruthy();
    await klick(within(dialog()).getByRole("button", { name: "Verbindlich absenden" }));
    expect(anfragenMit("POST")[0].json).toEqual({
      decision: "KEINE_UEBERNAHME",
      declineReason: "Stelle entfällt",
      vertragsbeginn: "2027-08-01",
      befristet: false,
      vollzeit: true,
      wochenstunden: 20,
      entgeltgruppe: "E9",
      stufe: "2",
      probezeit: false,
      stellenbeschreibung: "Lehrkraft, Mathematik",
    });
    expect(
      screen.getByText(
        "Ihre Rückmeldung (keine Weiterbeschäftigung) wurde übermittelt. Die Personalabteilung übernimmt alles Weitere.",
      ),
    ).toBeTruthy();
  });

  it("ein Fehler beim Absenden bleibt im Dialog; ein zweiter Versuch geht", async () => {
    let einmal = true;
    sonderfall = (a) => {
      if (a.method === "POST" && einmal) {
        einmal = false;
        return { status: 410, body: { error: "Die Rückmeldung wurde bereits abgegeben" } };
      }
      return undefined;
    };
    await zeigeSeite();
    await uebernahmeVollstaendig();
    await klick(knopf("Verbindlich absenden"));
    await klick(within(dialog()).getByRole("button", { name: "Verbindlich absenden" }));
    expect(within(dialog()).getByText("Die Rückmeldung wurde bereits abgegeben")).toBeTruthy();
    await klick(within(dialog()).getByRole("button", { name: "Verbindlich absenden" }));
    expect(anfragenMit("POST")).toHaveLength(2);
    expect(screen.getByText("Vielen Dank!")).toBeTruthy();
  });

  it("Fehler ohne Text und Netzfehler: feste Sätze im Dialog", async () => {
    sonderfall = (a) => (a.method === "POST" ? { status: 500, body: {} } : undefined);
    await zeigeSeite();
    await uebernahmeVollstaendig();
    await klick(knopf("Verbindlich absenden"));
    await klick(within(dialog()).getByRole("button", { name: "Verbindlich absenden" }));
    expect(within(dialog()).getByText("Absenden fehlgeschlagen.")).toBeTruthy();
    sonderfall = (a) => (a.method === "POST" ? new Error("offline") : undefined);
    await klick(within(dialog()).getByRole("button", { name: "Verbindlich absenden" }));
    expect(within(dialog()).getByText("Verbindungsfehler. Bitte versuchen Sie es gleich noch einmal.")).toBeTruthy();
  });

  it("ein Hinweis verschwindet, sobald die Rückfrage aufgeht", async () => {
    await zeigeSeite();
    await waehle(UEBERNAHME);
    await klick(knopf("Verbindlich absenden"));
    expect(screen.getByText(/Bitte beantworten Sie die Frage zur Abstimmung/)).toBeTruthy();
    await vorstand("Nein");
    await klick(knopf("Verbindlich absenden"));
    expect(screen.queryByText(/Bitte beantworten Sie die Frage zur Abstimmung/)).toBeNull();
  });
});

// =============================================
// 5. Bausteine und Barrierefreiheit (U5d.3)
// =============================================

describe("Bausteine und Barrierefreiheit (U5d.3)", () => {
  const ALLE_SICHTBAR = konfig({
    tageProWoche: { visible: true },
    verguetungsmodell: { visible: true },
    probezeit: { visible: true },
    probezeitMonate: { visible: true },
  });

  it("eine Überschrift, Datum in deutscher Schreibweise", async () => {
    await zeigeSeite();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Weiterbeschäftigung nach dem Vertragsende");
    expect(document.body.textContent).toContain("Bisheriges Vertragsende: 31.07.2027.");
  });

  it("Entscheidung als benannte Auswahlgruppe; die Auswahl ist hörbar", async () => {
    await zeigeSeite();
    const gruppe = screen.getByRole("group", { name: "Ihre Entscheidung" });
    const ja = within(gruppe).getByRole("radio", { name: "Ja, weiterbeschäftigen" });
    const nein = within(gruppe).getByRole("radio", { name: "Nein, nicht weiterbeschäftigen" });
    expect(ja).toHaveAccessibleDescription("Neue Vertragsdaten erfassen.");
    expect(nein).toHaveAccessibleDescription("Das Arbeitsverhältnis endet mit dem Vertragsende.");
    expect((ja as HTMLInputElement).checked).toBe(false);
    await klick(ja);
    expect((ja as HTMLInputElement).checked).toBe(true);
    expect((nein as HTMLInputElement).checked).toBe(false);
  });

  it("Vorstand-Frage als Auswahlgruppe; Pflichtfelder nach der Konfiguration", async () => {
    await zeigeSeite();
    await waehle(UEBERNAHME);
    const frage = screen.getByRole("group", { name: "Wurde das mit dem Vorstand/Geschäftsführung abgestimmt?" });
    expect(within(frage).getAllByRole("radio").map((r) => r.getAttribute("name"))).toEqual(["vorstandAbgestimmt", "vorstandAbgestimmt"]);
    expect(screen.getByLabelText(/^Neuer Vertragsbeginn/)).toBeRequired();
    expect(screen.getByLabelText(/^Wochenstunden/)).toBeRequired();
    expect(screen.getByLabelText(/^Entgeltgruppe/)).not.toBeRequired();
    expect(screen.getByRole("checkbox", { name: "Befristeter Vertrag" })).toBeTruthy();
    await klick(within(frage).getByRole("radio", { name: "Ja" }));
    expect(screen.getByLabelText(/^Abgestimmt mit \(Name\/Funktion\), am \(Datum\)/)).toBeRequired();
  });

  it("Nicht-Übernahme: Begründung Pflicht, die Hilfe beschreibt sie", async () => {
    await zeigeSeite();
    await waehle(KEINE);
    const begruendung = screen.getByRole("textbox", { name: "Begründung der Nicht-Weiterbeschäftigung" });
    expect(begruendung).toBeRequired();
    expect(begruendung).toHaveAccessibleDescription("Diese Begründung sieht nur die Personalabteilung.");
    expect(knopf(/Nicht-Übernahme melden/).className).toContain(BUTTON_FARBEN.primary.ruhe.split(" ")[0]);
  });

  it("zu lange Stellenbezeichnung: das Feld ist ungültig und nennt den Zähler", async () => {
    geladen = seite({ renewalData: { stellenbeschreibung: "x".repeat(250) } });
    await zeigeSeite();
    await waehle(UEBERNAHME);
    const feld = screen.getByRole("textbox", { name: "Stellenbezeichnung" });
    expect(feld.getAttribute("aria-invalid")).toBe("true");
    expect(feld).toHaveAccessibleDescription("250 / 200 Zeichen – bitte kürzen Sie die Angabe.");
    // Der Zaehler steht schon beim Laden und aendert sich mit jedem Zeichen —
    // als Ansage hoerte man ihn bei jedem Tastendruck.
    expect(screen.queryByRole("alert")).toBeNull();
    await tippe(feld, "x".repeat(230));
    expect(feld).toHaveAccessibleDescription("230 / 200 Zeichen – bitte kürzen Sie die Angabe.");
    expect(screen.queryByRole("alert")).toBeNull();
    await tippe(feld, "x".repeat(200));
    expect(feld.hasAttribute("aria-invalid")).toBe(false);
  });

  it("Fehler angesagt über den Knöpfen; „Zwischengespeichert.“ als Statusmeldung", async () => {
    await zeigeSeite();
    await waehle(UEBERNAHME);
    await klick(knopf("Verbindlich absenden"));
    const meldung = screen.getByRole("alert");
    expect(meldung.textContent).toContain("Bitte beantworten Sie die Frage zur Abstimmung mit Vorstand/Geschäftsführung.");
    expect(knopf("Zwischenspeichern").className).toContain(BUTTON_FARBEN.secondary.ruhe.split(" ")[0]);
    await klick(knopf("Zwischenspeichern"));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("Zwischengespeichert.");
  });

  it("derselbe Fehler bei einem zweiten Absenden wird erneut angesagt (neues Element)", async () => {
    await zeigeSeite();
    await waehle(UEBERNAHME);
    await klick(knopf("Verbindlich absenden"));
    const erste = screen.getByRole("alert");
    expect(erste.textContent).toContain("Bitte beantworten Sie die Frage zur Abstimmung mit Vorstand/Geschäftsführung.");
    await klick(knopf("Verbindlich absenden"));
    const zweite = screen.getByRole("alert");
    expect(zweite.textContent).toContain("Bitte beantworten Sie die Frage zur Abstimmung mit Vorstand/Geschäftsführung.");
    // Angesagt wird eine Meldung, wenn sie erscheint — bliebe das Element
    // stehen, hoerte beim zweiten Versuch niemand etwas.
    expect(zweite).not.toBe(erste);
  });

  it("während des Zwischenspeicherns lädt der Knopf, Absenden ist gesperrt", async () => {
    let freigeben: (() => void) | undefined;
    await zeigeSeite();
    await waehle(UEBERNAHME);
    global.fetch = jest.fn(
      () =>
        new Promise<Response>((resolve) => {
          freigeben = () => resolve({ ok: true, status: 200, json: async () => ({ success: true }) } as unknown as Response);
        }),
    ) as unknown as typeof fetch;
    await klick(knopf("Zwischenspeichern"));
    expect(knopf(/Speichern…/).getAttribute("aria-disabled")).toBe("true");
    expect(knopf("Verbindlich absenden").getAttribute("aria-disabled")).toBe("true");
    await klick(knopf("Verbindlich absenden"));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await act(async () => freigeben?.());
    await ruhe();
    expect(screen.getByRole("status").textContent).toBe("Zwischengespeichert.");
  });

  // axe ueber mehrere Zustaende braucht im Gesamtlauf mehr als die 5 s der Vorgabe.
  it("axe: Entscheidung offen, Übernahme mit allen Feldern, Nicht-Übernahme, Meldungen", async () => {
    geladen = seite({ fieldConfig: ALLE_SICHTBAR });
    await zeigeSeite();
    const { body } = document;
    expect(await axeVerstoesse(body)).toEqual([]);
    await waehle(UEBERNAHME);
    await klick(feldZu("Befristeter Vertrag"));
    await klick(feldZu("Probezeit"));
    await vorstand("Ja");
    expect(await axeVerstoesse(body)).toEqual([]);
    await vorstand("Nein");
    await klick(knopf("Zwischenspeichern"));
    expect(await axeVerstoesse(body)).toEqual([]);
    await waehle(KEINE);
    await klick(knopf(/Nicht-Übernahme melden/));
    expect(await axeVerstoesse(body)).toEqual([]);
  }, 30_000);
});
