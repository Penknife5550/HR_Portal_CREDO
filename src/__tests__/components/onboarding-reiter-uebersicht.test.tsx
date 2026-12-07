/**
 * @jest-environment jsdom
 */

/**
 * Reiter „Übersicht“ der neuen Onboarding-Detailseite (Feinplan Onboarding
 * 3.3): Gruppen Person, Führungskraft, Stand, Notizen.
 *
 * Ersetzt `onboarding-uebersicht-spuren.test.tsx` (alter Stepper und Karte
 * „Status-Übersicht“, beide entfallen). Schritte, „Jetzt dran“ und Menü prüft
 * `prozess-onboarding.test.ts`; hier geht es um die Gruppen, den EINEN Knopf
 * „An andere Adresse senden …“ und die Notizen.
 */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { ReiterUebersicht } from "@/app/(portal)/vorgaenge/onboarding/[id]/reiter-uebersicht";
import { axeVerstoesse } from "../hilfen/axe";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const toastOk = jest.fn();
const toastFehler = jest.fn();
jest.mock("@/components/ui/toast", () => ({
  toast: {
    ok: (text: string) => toastOk(text),
    fehler: (text: string) => toastFehler(text),
    hinweis: jest.fn(),
  },
}));

const JETZT = new Date("2026-09-15T10:00:00.000Z");

/** Nur die Felder, die der Reiter liest — bewusst verengt. */
function vorgang(teil: Record<string, unknown> = {}) {
  return {
    id: "onb-1",
    displayId: "2026-GYM-014",
    email: "anna.beispiel@example.org",
    firstName: "Anna",
    lastName: "Beispiel",
    status: "IN_PROGRESS",
    token: "tok-fb",
    tokenExpiresAt: "2026-10-08T12:00:00.000Z",
    invitedAt: "2026-09-08T12:00:00.000Z",
    submittedAt: null,
    supervisorSubmittedAt: null,
    supervisorToken: null,
    supervisorEmail: null,
    supervisorTokenExpiresAt: null,
    supervisorLinkSentAt: null,
    reviewedAt: null,
    completedAt: null,
    organization: { id: "org-1", name: "FES Gymnasium", mandantNumber: "10" },
    arbeitsortId: null,
    arbeitsort: null,
    fragebogenFortschritt: { position: 4, total: 9, titel: "Sozialversicherung", prozent: 44 },
    requiredDocuments: [],
    personalData: { firstName: "Anna", lastName: "Beispiel", isComplete: false, currentStep: 4 },
    supervisorData: null,
    documents: [],
    checklistItems: [],
    notes: [],
    _count: { notes: 0 },
    ...teil,
  };
}

const MIT_LINK = {
  supervisorToken: "tok-sv",
  supervisorEmail: "leitung@example.org",
  supervisorTokenExpiresAt: "2026-10-20T12:00:00.000Z",
  supervisorLinkSentAt: "2026-09-08T12:05:00.000Z",
};

function zeigen(
  teil: Record<string, unknown> = {},
  { darfBearbeiten = true, gesperrt = false, offeneNachweise = 0 } = {},
) {
  const neu = jest.fn();
  const geaendert = jest.fn();
  const ergebnis = render(
    <ReiterUebersicht
      data={vorgang(teil) as unknown as React.ComponentProps<typeof ReiterUebersicht>["data"]}
      jetzt={JETZT}
      darfBearbeiten={darfBearbeiten}
      gesperrt={gesperrt}
      offeneNachweise={offeneNachweise}
      onModalitaetenLinkNeu={neu}
      onGeaendert={geaendert}
    />,
  );
  return { neu, geaendert, ...ergebnis };
}

const gruppe = (name: string) => screen.getByRole("region", { name });

/** Der Wert der Zeile `label` in einer Gruppe. */
function zeile(gruppenName: string, label: string): string {
  const el = within(gruppe(gruppenName)).getByText(label).parentElement as HTMLElement;
  return el.lastElementChild?.textContent ?? "";
}

const ANDERE_ADRESSE = "An andere Adresse senden …";

beforeEach(() => {
  toastOk.mockReset();
  toastFehler.mockReset();
});

describe("Gruppe „Führungskraft“", () => {
  it("ohne Link: Stand „Noch kein Link gesendet“, kein Knopf (das Senden steht in „Jetzt dran“)", () => {
    zeigen();
    expect(zeile("Führungskraft", "Modalitäten")).toBe("Noch kein Link gesendet");
    expect(zeile("Führungskraft", "E-Mail")).toBe("—");
    expect(screen.queryByRole("button", { name: ANDERE_ADRESSE })).toBeNull();
  });

  it("gültiger Link: „Link gültig bis“ und der eine Knopf „An andere Adresse senden …“", () => {
    const { neu } = zeigen(MIT_LINK);
    expect(zeile("Führungskraft", "Link gültig bis")).toBe("20.10.2026");
    fireEvent.click(within(gruppe("Führungskraft")).getByRole("button", { name: ANDERE_ADRESSE }));
    expect(neu).toHaveBeenCalledTimes(1);
  });

  it("abgelaufener Link: „Link abgelaufen“, kein Knopf (ein neuer Link steht in „Jetzt dran“)", () => {
    zeigen({ ...MIT_LINK, supervisorTokenExpiresAt: "2026-09-10T12:00:00.000Z" });
    expect(zeile("Führungskraft", "Link abgelaufen")).toBe("am 10.09.2026");
    expect(screen.queryByRole("button", { name: ANDERE_ADRESSE })).toBeNull();
  });

  it("Link ohne Ablaufdatum gilt als abgelaufen — wie im Adapter", () => {
    zeigen({ ...MIT_LINK, supervisorTokenExpiresAt: null });
    expect(zeile("Führungskraft", "Link abgelaufen")).toBe("ja");
    expect(screen.queryByRole("button", { name: ANDERE_ADRESSE })).toBeNull();
  });

  it("ohne Bearbeitungsrecht kein Knopf", () => {
    zeigen(MIT_LINK, { darfBearbeiten: false });
    expect(screen.queryByRole("button", { name: ANDERE_ADRESSE })).toBeNull();
  });

  it("Modalitäten eingereicht: kein Knopf, keine Zeile zum Link", () => {
    zeigen({ ...MIT_LINK, supervisorSubmittedAt: "2026-09-12T09:00:00.000Z", supervisorData: { isComplete: true, currentStep: 4 } });
    expect(zeile("Führungskraft", "Modalitäten")).toBe("Eingereicht am 12.09.2026");
    expect(screen.queryByText("Link gültig bis")).toBeNull();
    expect(screen.queryByRole("button", { name: ANDERE_ADRESSE })).toBeNull();
  });

  it("während die Seite auf den neuen Stand wartet: Knopf gesperrt, aber fokussierbar", () => {
    const { neu } = zeigen(MIT_LINK, { gesperrt: true });
    const knopf = screen.getByRole("button", { name: ANDERE_ADRESSE });
    expect(knopf.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(knopf);
    expect(neu).not.toHaveBeenCalled();
  });

  it("Formular mit Ausstattungsschritt: „Schritt 5 von 6“, ohne Merker „von 5“", () => {
    zeigen({ ...MIT_LINK, supervisorData: { isComplete: false, currentStep: 4, mitAusstattung: true } });
    expect(zeile("Führungskraft", "Modalitäten")).toBe("Schritt 5 von 6 · Ausstattung & Zugänge");
    document.body.innerHTML = "";
    zeigen({ ...MIT_LINK, supervisorData: { isComplete: false, currentStep: 4, mitAusstattung: false } });
    expect(zeile("Führungskraft", "Modalitäten")).toBe("Schritt 5 von 5 · Zusammenfassung");
  });
});

describe("Gruppe „Stand“", () => {
  it("je Spur eine Zeile, aus denselben Funktionen wie Leiste und Liste", () => {
    zeigen(MIT_LINK);
    expect(zeile("Stand", "Fragebogen")).toBe("Schritt 4 von 9 · Sozialversicherung");
    expect(zeile("Stand", "Modalitäten")).toBe("noch nicht begonnen");
    expect(zeile("Stand", "Checkliste")).toBe("Keine Aufgaben");
  });

  it("Fragebogen eingereicht: das Datum der Spur, nicht `isComplete` (Altfall)", () => {
    zeigen({ submittedAt: "2026-09-10T12:00:00.000Z", personalData: { isComplete: false, currentStep: 4 } });
    expect(zeile("Stand", "Fragebogen")).toBe("Eingereicht am 10.09.2026");
  });

  it("Checkliste ohne entfallene Aufgaben (F2)", () => {
    zeigen({
      checklistItems: [
        { id: "a", isCompleted: true },
        { id: "b", isCompleted: false },
        { id: "c", isCompleted: true, entfaelltAm: "2026-09-12T09:00:00.000Z" },
      ],
    });
    expect(zeile("Stand", "Checkliste")).toBe("1 von 2 erledigt");
  });

  it("Nachweise nennen fehlende Pflichtnachweise", () => {
    zeigen({ documents: [{ id: "d1" }] }, { offeneNachweise: 2 });
    expect(zeile("Stand", "Nachweise")).toBe("1 Dokument · 2 Pflichtnachweise fehlen");
  });
});

describe("Notizen", () => {
  function antwort(ok: boolean, koerper: unknown) {
    return { ok, status: ok ? 201 : 403, json: async () => koerper } as unknown as Response;
  }

  it("ohne Text ist „Notiz speichern“ gesperrt", () => {
    zeigen();
    expect(screen.getByRole("button", { name: "Notiz speichern" }).getAttribute("aria-disabled")).toBe("true");
  });

  it("speichert, leert das Feld, meldet und lädt neu", async () => {
    const f = jest.fn().mockResolvedValue(antwort(true, { data: { id: "n1" } }));
    global.fetch = f as unknown as typeof fetch;
    const { geaendert } = zeigen();
    const feld = screen.getByLabelText("Neue Notiz") as HTMLTextAreaElement;
    fireEvent.change(feld, { target: { value: "  Rückruf am Montag  " } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Notiz speichern" }));
    });
    expect(f).toHaveBeenCalledWith("/api/onboarding/onb-1/notes", expect.objectContaining({ method: "POST" }));
    expect(JSON.parse(String((f.mock.calls[0][1] as RequestInit).body))).toEqual({ content: "Rückruf am Montag" });
    expect(feld.value).toBe("");
    expect(toastOk).toHaveBeenCalledWith("Notiz gespeichert.");
    expect(geaendert).toHaveBeenCalledTimes(1);
  });

  it("ein Fehler der Route wird gemeldet (bisher verschluckt), der Text bleibt", async () => {
    global.fetch = jest.fn().mockResolvedValue(antwort(false, { error: "Keine Berechtigung" })) as unknown as typeof fetch;
    const { geaendert } = zeigen();
    const feld = screen.getByLabelText("Neue Notiz") as HTMLTextAreaElement;
    fireEvent.change(feld, { target: { value: "Rückruf" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Notiz speichern" }));
    });
    expect(toastFehler).toHaveBeenCalledWith("Keine Berechtigung");
    expect(feld.value).toBe("Rückruf");
    expect(geaendert).not.toHaveBeenCalled();
  });

  it("zeigt vorhandene Notizen mit Verfasser und Zeitpunkt in deutscher Zeit", () => {
    zeigen({
      notes: [
        { id: "n1", content: "Erste Notiz", createdAt: "2026-09-10T06:30:00.000Z", createdBy: { firstName: "Lea", lastName: "Leitung" } },
      ],
    });
    const notizen = gruppe("Notizen");
    expect(notizen.textContent).toContain("Erste Notiz");
    expect(notizen.textContent).toContain("Lea Leitung · 10.09.2026, 08:30");
  });
});

it("axe: keine Verstöße", async () => {
  const { container } = zeigen(MIT_LINK);
  expect(await axeVerstoesse(container)).toEqual([]);
});
