/**
 * @jest-environment jsdom
 */

/**
 * Aufgabenliste im Reiter „Checkliste“ der neuen Onboarding-Detailseite
 * (Feinplan Onboarding 3.3, Tag 4).
 *
 * Die Karten (Ausstattung, Abteilungen) und die Zählregeln (entfallene
 * Aufgaben) prüfen `ausstattung-karte.test.tsx` und `abteilungen-karte.test.tsx`
 * gegen denselben Reiter. Hier: wer welchen Haken bekommt (wie die Route
 * `PATCH …/checklist/[itemId]`), die Reihenfolge, der Fokus nach der Notiz,
 * Farben des Hakens und axe.
 */
import "@testing-library/jest-dom";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import {
  HAKEN_FARBEN,
  ReiterCheckliste,
  type ReiterChecklisteProps,
} from "@/app/(portal)/vorgaenge/onboarding/[id]/reiter-checkliste";
import type { ChecklistItemData } from "@/app/(portal)/vorgaenge/onboarding/[id]/typen";
import { AA_BEDIENELEMENT, AA_TEXT, kontrast } from "@/lib/ui/kontrast";
import { axeVerstoesse } from "../hilfen/axe";
import { AUSSTATTUNG_KATEGORIE, ausstattungsUebersichtBauen } from "@/lib/ausstattung";
import { FLAECHEN, token } from "../hilfen/farb-tokens";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function aufgabe(teil: Partial<ChecklistItemData> & { id: string }): ChecklistItemData {
  return {
    title: `Aufgabe ${teil.id}`,
    category: "Vor dem ersten Tag",
    orderIndex: 0,
    isCompleted: false,
    completedAt: null,
    completedBy: null,
    dueDate: null,
    assignee: null,
    notes: null,
    ...teil,
  };
}

function zeigen(items: ChecklistItemData[], extra: Partial<ReiterChecklisteProps> = {}) {
  const umschalten = jest.fn();
  const ergebnis = render(
    <ReiterCheckliste
      checklistItems={items}
      togglingItems={new Set()}
      toggleChecklistItem={umschalten}
      editingNoteId={null}
      setEditingNoteId={jest.fn()}
      checklistNoteText=""
      setChecklistNoteText={jest.fn()}
      savingChecklistNote={false}
      saveChecklistNote={jest.fn()}
      checklistFehler={null}
      darfAbhaken
      darfAusstattungBearbeiten
      onAbteilungsAktion={jest.fn()}
      abteilungenDialogOffen={false}
      setAbteilungenDialogOffen={jest.fn()}
      {...extra}
    />,
  );
  return { umschalten, ...ergebnis };
}

const karte = (id: string) => document.querySelector(`[data-aufgabe="${id}"]`) as HTMLElement;
const haken = (id: string) => within(karte(id)).queryByRole("button", { name: /Als (erledigt|offen) markieren/ });
const notizKnopf = (id: string) => within(karte(id)).queryByRole("button", { name: "Interne Notiz" });

describe("Haken wie die Route", () => {
  it("mit Recht: Haken als Knopf, ein Klick schaltet um", () => {
    const { umschalten } = zeigen([aufgabe({ id: "a" })]);
    fireEvent.click(haken("a")!);
    expect(umschalten).toHaveBeenCalledWith("a", false);
  });

  it("ohne `CHECKLIST_ROLES`: nur der Stand, kein Knopf, keine Notiz", () => {
    zeigen([aufgabe({ id: "a", isCompleted: true }), aufgabe({ id: "b" })], { darfAbhaken: false });
    expect(haken("a")).toBeNull();
    expect(within(karte("a")).getByRole("img", { name: "Erledigt" })).toBeInTheDocument();
    expect(within(karte("b")).getByRole("img", { name: "Offen" })).toBeInTheDocument();
    expect(notizKnopf("a")).toBeNull();
  });

  it("Aufgabe mit `herkunft` ohne `HR_EDIT_ROLES`: kein Haken, keine Notiz (Route 403)", () => {
    zeigen([aufgabe({ id: "v" }), aufgabe({ id: "h", herkunft: "AUSSTATTUNG" })], { darfAusstattungBearbeiten: false });
    expect(haken("v")).not.toBeNull();
    expect(haken("h")).toBeNull();
    expect(notizKnopf("h")).toBeNull();
  });

  it("abgesagter Vorgang: kein Haken (Route 409), die interne Notiz bleibt", () => {
    zeigen([aufgabe({ id: "a" })], { vorgangAbgesagt: true });
    expect(haken("a")).toBeNull();
    expect(notizKnopf("a")).not.toBeNull();
  });

  it("während die Seite lädt bzw. die Aufgabe speichert: gesperrt, aber fokussierbar, kein Aufruf", () => {
    const { umschalten } = zeigen([aufgabe({ id: "a" })], { gesperrt: true });
    expect(haken("a")).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(haken("a")!);
    expect(umschalten).not.toHaveBeenCalled();
    document.body.innerHTML = "";
    const zwei = zeigen([aufgabe({ id: "b" })], { togglingItems: new Set(["b"]) });
    fireEvent.click(haken("b")!);
    expect(zwei.umschalten).not.toHaveBeenCalled();
    expect(haken("b")).toHaveAttribute("aria-busy", "true");
  });

  it("entfallene Aufgabe: gesperrter Haken „Entfällt“", () => {
    zeigen([aufgabe({ id: "e", isCompleted: true, herkunft: "AUSSTATTUNG", entfaelltAm: "2027-01-02T10:00:00.000Z" })]);
    expect(haken("e")).toBeNull();
    expect(karte("e").querySelector('[data-haken="entfaellt"]')).not.toBeNull();
  });
});

describe("Gruppen und Reihenfolge", () => {
  it("orderIndex zuerst, gruppiert nach erstem Auftreten — nicht alphabetisch nach Kategorie", () => {
    zeigen([
      aufgabe({ id: "d", title: "Unterlagen prüfen", category: "Dokumente", orderIndex: 2 }),
      aufgabe({ id: "v1", title: "Konto anlegen", category: "Vor Arbeitsbeginn", orderIndex: 0 }),
      aufgabe({ id: "v2", title: "Schlüssel", category: "Vor Arbeitsbeginn", orderIndex: 3 }),
      aufgabe({ id: "e", title: "Begrüßung", category: "Erster Tag", orderIndex: 1 }),
    ]);
    const titel = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(titel).toEqual(["Vor Arbeitsbeginn", "Erster Tag", "Dokumente"]);
    const vor = screen.getByRole("region", { name: "Vor Arbeitsbeginn" });
    expect(within(vor).getAllByText(/Konto anlegen|Schlüssel/).map((e) => e.textContent)).toEqual([
      "Konto anlegen",
      "Schlüssel",
    ]);
  });

  it("Zuständigkeit als Name, Fälligkeit in deutscher Zeit", () => {
    zeigen([aufgabe({ id: "a", assignee: "VORGESETZTER", faelligAm: "2027-01-14T23:30:00.000Z" })]);
    expect(karte("a").textContent).toContain("Führungskraft");
    expect(karte("a").textContent).not.toContain("VORGESETZTER");
    expect(karte("a").textContent).toContain("fällig 15.01.2027");
  });
});

describe("Interne Notiz", () => {
  function MitEditor({ items }: { items: ChecklistItemData[] }) {
    const [offen, setOffen] = useState<string | null>(null);
    const [text, setText] = useState("");
    return (
      <ReiterCheckliste
        checklistItems={items}
        togglingItems={new Set()}
        toggleChecklistItem={jest.fn()}
        editingNoteId={offen}
        setEditingNoteId={setOffen}
        checklistNoteText={text}
        setChecklistNoteText={setText}
        savingChecklistNote={false}
        saveChecklistNote={() => setOffen(null)}
        checklistFehler={null}
        darfAbhaken
        onAbteilungsAktion={jest.fn()}
        abteilungenDialogOffen={false}
        setAbteilungenDialogOffen={jest.fn()}
      />
    );
  }

  it("öffnet mit dem gespeicherten Text, „Abbrechen“ gibt den Fokus an den Notiz-Knopf zurück", () => {
    render(<MitEditor items={[aufgabe({ id: "a", notes: "Rückfrage IT" })]} />);
    fireEvent.click(notizKnopf("a")!);
    expect(notizKnopf("a")).toHaveAttribute("aria-expanded", "true");
    const feld = screen.getByLabelText("Interne Notiz (nur im Portal)") as HTMLTextAreaElement;
    expect(feld.value).toBe("Rückfrage IT");
    const abbrechen = screen.getByRole("button", { name: "Abbrechen" });
    act(() => abbrechen.focus());
    fireEvent.click(abbrechen);
    expect(document.activeElement).toBe(notizKnopf("a"));
  });

  it("nach dem Speichern ebenso", () => {
    render(<MitEditor items={[aufgabe({ id: "a" })]} />);
    fireEvent.click(notizKnopf("a")!);
    const speichern = screen.getByRole("button", { name: "Speichern" });
    act(() => speichern.focus());
    fireEvent.click(speichern);
    expect(document.activeElement).toBe(notizKnopf("a"));
  });
});

it("Fehler des Servers wird angesagt", () => {
  zeigen([aufgabe({ id: "a" })], { checklistFehler: "Der Vorgang ist abgelaufen." });
  expect(screen.getByRole("alert")).toHaveTextContent("Der Vorgang ist abgelaufen.");
});

it("Leerzustand ohne Aufgaben, ohne Fortschritt", () => {
  zeigen([]);
  expect(document.querySelector('[data-leer="checkliste"]')).toHaveTextContent("Keine Checkliste");
  expect(screen.queryByRole("progressbar")).toBeNull();
});

it("Fortschritt als progressbar mit Wert", () => {
  zeigen([aufgabe({ id: "a", isCompleted: true }), aufgabe({ id: "b" })]);
  expect(screen.getByRole("progressbar", { name: "Fortschritt der Checkliste" })).toHaveAttribute("aria-valuenow", "50");
});

describe("Farben des Hakens", () => {
  const klasse = (s: string, praefix: string) => s.split(" ").find((k) => k.startsWith(praefix))!.slice(praefix.length);

  it("Rand des offenen Hakens 3:1 auf beiden Flächen, Häkchen im erledigten Haken lesbar", () => {
    for (const flaeche of FLAECHEN) {
      expect(kontrast(token(klasse(HAKEN_FARBEN.offen, "border-")), token(flaeche))).toBeGreaterThanOrEqual(
        AA_BEDIENELEMENT,
      );
      expect(kontrast(token(klasse(HAKEN_FARBEN.erledigt, "bg-")), token(flaeche))).toBeGreaterThanOrEqual(
        AA_BEDIENELEMENT,
      );
    }
    expect(
      kontrast(token(klasse(HAKEN_FARBEN.erledigt, "text-")), token(klasse(HAKEN_FARBEN.erledigt, "bg-"))),
    ).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it("das Markup nimmt die Tabelle", () => {
    zeigen([aufgabe({ id: "a" }), aufgabe({ id: "b", isCompleted: true })]);
    for (const k of HAKEN_FARBEN.offen.split(" ")) expect(haken("a")).toHaveClass(k);
    for (const k of HAKEN_FARBEN.erledigt.split(" ")) expect(haken("b")).toHaveClass(k);
  });
});

it("neben der Karte „Ausstattung & Zugänge“ heißt die gleichnamige Kategorie anders (axe `landmark-unique`)", async () => {
  const ausstattung = ausstattungsUebersichtBauen({
    vorgang: {
      status: "SUPERVISOR_SUBMITTED",
      supervisorSubmittedAt: "2027-01-02T09:00:00.000Z",
      supervisorData: { isComplete: true, mitAusstattung: true, vertragsbeginn: "2027-01-15" },
    },
    darfBearbeiten: true,
    zeilen: [],
    hinweise: [],
    arbeitsortId: "ort-1",
    konfigs: [],
    katalog: [],
    erfasser: {},
    aufgaben: [],
    verknuepfungen: [],
    jetzt: new Date("2027-01-05T09:00:00.000Z"),
  });
  const { container } = zeigen(
    [aufgabe({ id: "a", category: AUSSTATTUNG_KATEGORIE, herkunft: "AUSSTATTUNG" }), aufgabe({ id: "b" })],
    { ausstattung, onAusstattungAktion: jest.fn(), onAusgabenAktion: jest.fn() },
  );
  const titel = screen.getAllByRole("heading").map((h) => h.textContent);
  expect(titel.filter((x) => x === AUSSTATTUNG_KATEGORIE)).toHaveLength(1);
  expect(titel).toContain(`Aufgaben: ${AUSSTATTUNG_KATEGORIE}`);
  expect(await axeVerstoesse(container)).toEqual([]);
});

it("axe: keine Verstöße", async () => {
  const { container } = zeigen([
    aufgabe({ id: "a", assignee: "IT", notes: "intern", abteilungKommentar: "Erledigt bis Freitag" }),
    aufgabe({ id: "b", isCompleted: true, completedAt: "2027-01-03T09:00:00.000Z", category: "Erster Tag" }),
  ]);
  expect(await axeVerstoesse(container)).toEqual([]);
});
