/**
 * @jest-environment jsdom
 */

/**
 * Rahmen und Ganzseiten-Zustaende der oeffentlichen Link-Seiten (U5a).
 *
 * Geprueft werden die Regeln der Kopfkommentare: genau eine `h1` (die des
 * Zustands, nie der Formulartitel im Kopf), Haken statt Warnzeichen fuer
 * „bereits abgesendet", Antwortadresse nur unter Fehlern und nur, wenn eine
 * gepflegt ist, „Erneut versuchen" nur wo es hilft, Speicherstand mit Uhrzeit
 * in deutscher Zeit. Dazu axe ueber jede Zusammenstellung.
 */
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { Anzahlstand, anteilBegrenzt } from "@/components/oeffentlich/anzahlstand";
import { DateiAblage } from "@/components/oeffentlich/datei-ablage";
import { Feld } from "@/components/oeffentlich/feld";
import { Fortschritt, fortschrittText } from "@/components/oeffentlich/fortschritt";
import { FormularRahmen, speicherstandText } from "@/components/oeffentlich/formular-rahmen";
import { KontaktAnbieter } from "@/components/oeffentlich/kontakt";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { SchrittFuss } from "@/components/oeffentlich/schritt-fuss";
import { LINK_GRUENDE, LINK_TEXTE } from "@/lib/oeffentliche-links";
import { axeVerstoesse } from "../hilfen/axe";

jest.mock("next/image", () => ({
  __esModule: true,
  // eslint-disable-next-line @next/next/no-img-element
  default: (p: { alt: string }) => <img alt={p.alt} />,
}));

describe("FormularRahmen", () => {
  it("Formulartitel steht im Kopf, aber nicht als Ueberschrift", async () => {
    const { container } = render(
      <FormularRahmen titel="Personalfragebogen" unterzeile="Berufskolleg">
        <h1>Schritt 1</h1>
      </FormularRahmen>,
    );
    expect(screen.getByText("Personalfragebogen")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Schritt 1");
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(await axeVerstoesse(container)).toEqual([]);
  });

  it("Speicherstand ist eine Statusmeldung mit Uhrzeit in deutscher Zeit", () => {
    render(
      <FormularRahmen titel="T" speicherstand={{ art: "gespeichert", um: "2026-12-02T13:02:00Z" }}>
        <h1>x</h1>
      </FormularRahmen>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Gespeichert 14:02");
  });

  it("speicherstandText", () => {
    expect(speicherstandText({ art: "speichert" })).toBe("Wird gespeichert …");
    expect(speicherstandText({ art: "gespeichert" })).toBe("Gespeichert");
    expect(speicherstandText({ art: "fehler" })).toBe("Nicht gespeichert");
    expect(speicherstandText({ art: "gespeichert", um: "2026-07-01T06:30:00Z" })).toBe("Gespeichert 08:30");
  });

  it("klebender Kopf haelt seine Hoehe per scroll-padding-top frei und gibt den alten Wert zurueck", () => {
    document.documentElement.style.scrollPaddingTop = "12px";
    const { unmount } = render(
      <FormularRahmen titel="T" kopfKlebt>
        <h1>x</h1>
      </FormularRahmen>,
    );
    // jsdom kennt kein Layout: offsetHeight ist 0, es bleibt die Luft.
    expect(document.documentElement.style.scrollPaddingTop).toBe("8px");
    unmount();
    expect(document.documentElement.style.scrollPaddingTop).toBe("12px");
    document.documentElement.style.scrollPaddingTop = "";
  });

  it("ein mitrollender Kopf laesst scroll-padding-top in Ruhe", () => {
    render(
      <FormularRahmen titel="T">
        <h1>x</h1>
      </FormularRahmen>,
    );
    expect(document.documentElement.style.scrollPaddingTop).toBe("");
  });
});

describe("LinkZustand", () => {
  it("laedt: Skelett mit Ansage, keine Ueberschrift", () => {
    render(<LinkZustand titel="Fragebogen" art="laedt" />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it.each(LINK_GRUENDE)("%s: Titel als h1, Satz, axe sauber", async (grund) => {
    const { container } = render(
      <KontaktAnbieter kontakt="personal@beispiel.de">
        <LinkZustand titel="Fragebogen" art="grund" grund={grund} onErneut={() => {}} />
      </KontaktAnbieter>,
    );
    const text = LINK_TEXTE[grund];
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(text.titel);
    expect(screen.getByText(text.satz)).toBeInTheDocument();
    const kontakt = screen.queryByRole("link", { name: "personal@beispiel.de" });
    if (text.kontakt) expect(kontakt).toHaveAttribute("href", "mailto:personal@beispiel.de");
    else expect(kontakt).toBeNull();
    const knopf = screen.queryByRole("button", { name: "Erneut versuchen" });
    if (text.erneut) expect(knopf).toBeInTheDocument();
    else expect(knopf).toBeNull();
    expect(await axeVerstoesse(container)).toEqual([]);
  });

  it("ohne gepflegte Adresse steht nur der Satz", () => {
    render(<LinkZustand titel="Fragebogen" art="grund" grund="ABGELAUFEN" />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText(LINK_TEXTE.ABGELAUFEN.satz)).toBeInTheDocument();
  });

  it("Erneut versuchen ruft die Seite", () => {
    const erneut = jest.fn();
    render(<LinkZustand titel="Fragebogen" art="grund" grund="NETZ" onErneut={erneut} />);
    fireEvent.click(screen.getByRole("button", { name: "Erneut versuchen" }));
    expect(erneut).toHaveBeenCalledTimes(1);
  });

  it("bereits abgegeben ist eine Erfolgsmeldung, fertig mit eigenem Text", async () => {
    const { container, rerender } = render(<LinkZustand titel="Exit-Interview" art="grund" grund="BEREITS_ABGEGEBEN" />);
    expect(container.querySelector("[data-link-zustand]")?.querySelector("span.bg-ok-soft")).not.toBeNull();
    rerender(
      <LinkZustand titel="Exit-Interview" art="fertig" ueberschrift="Vielen Dank!">
        Ihre Antworten sind eingegangen.
      </LinkZustand>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Vielen Dank!");
    expect(screen.getByText("Ihre Antworten sind eingegangen.")).toBeInTheDocument();
    expect(await axeVerstoesse(container)).toEqual([]);
  });
});

describe("Fortschritt", () => {
  const schritte = ["Persönliche Angaben", "Adresse", "Bank", "Zusammenfassung"].map((titel) => ({ titel }));

  it("nennt den Stand in Worten; die Liste ist zu, bis man sie aufklappt", async () => {
    const { container } = render(
      <main>
        <h1>x</h1>
        <Fortschritt schritte={schritte} aktuell={2} erreicht={2} onSprung={() => {}} />
      </main>,
    );
    expect(screen.getByText(fortschrittText(2, schritte))).toHaveTextContent("Schritt 3 von 4 · Bank");
    const knopf = screen.getByRole("button", { name: "Alle Schritte" });
    expect(knopf).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("list")).toBeNull();
    fireEvent.click(knopf);
    expect(knopf).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("list")).toBeInTheDocument();
    expect(await axeVerstoesse(container)).toEqual([]);
  });

  it("springt nur auf erreichte Schritte; jede Zeile nennt ihren Zustand", () => {
    const sprung = jest.fn();
    render(<Fortschritt schritte={schritte} aktuell={1} erreicht={2} onSprung={sprung} />);
    fireEvent.click(screen.getByRole("button", { name: "Alle Schritte" }));
    expect(screen.getByTitle("Schritt 1: Persönliche Angaben")).toHaveTextContent("erledigt");
    expect(screen.getByTitle("Schritt 2: Adresse")).toHaveTextContent("aktuell");
    expect(screen.getByTitle("Schritt 3: Bank")).toHaveTextContent("begonnen");
    const gesperrt = screen.getByTitle("Schritt 4: Zusammenfassung — noch nicht erreicht");
    expect(gesperrt).toBeDisabled();
    fireEvent.click(screen.getByTitle("Schritt 3: Bank"));
    expect(sprung).toHaveBeenCalledWith(2);
  });

  it("gesperrt: nichts anspringbar", () => {
    const sprung = jest.fn();
    render(<Fortschritt schritte={schritte} aktuell={2} erreicht={2} onSprung={sprung} gesperrt />);
    fireEvent.click(screen.getByRole("button", { name: "Alle Schritte" }));
    expect(screen.getByTitle("Schritt 1: Persönliche Angaben")).toBeDisabled();
  });

  it("freie Wahl (U5d.4): jeder Schritt anspringbar, das Wort kommt aus „erledigt“ des Schritts", async () => {
    const sprung = jest.fn();
    const frei = [
      { titel: "Vorbereitung", erledigt: true },
      { titel: "Beobachtung", erledigt: false },
      { titel: "Gesamturteil" },
      { titel: "Einreichen", erledigt: false },
    ];
    const { container } = render(
      <main>
        <h1>x</h1>
        <Fortschritt schritte={frei} aktuell={1} erreicht={0} onSprung={sprung} freieWahl />
      </main>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Alle Schritte" }));
    expect(screen.getByTitle("Schritt 1: Vorbereitung")).toHaveTextContent("erledigt");
    expect(screen.getByTitle("Schritt 2: Beobachtung")).toHaveTextContent("aktuell");
    expect(screen.getByTitle("Schritt 3: Gesamturteil")).toHaveTextContent("offen");
    const vorn = screen.getByTitle("Schritt 4: Einreichen");
    expect(vorn).toHaveTextContent("offen");
    expect(vorn).toBeEnabled();
    fireEvent.click(vorn);
    expect(sprung).toHaveBeenCalledWith(3);
    expect(await axeVerstoesse(container)).toEqual([]);
  });

  it("freie Wahl: der aktuelle Schritt ist kein Sprungziel, „gesperrt“ sperrt jeden Schritt", () => {
    const sprung = jest.fn();
    const frei = [{ titel: "Vorbereitung", erledigt: true }, { titel: "Beobachtung" }, { titel: "Einreichen" }];
    const { rerender } = render(<Fortschritt schritte={frei} aktuell={1} erreicht={0} onSprung={sprung} freieWahl />);
    fireEvent.click(screen.getByRole("button", { name: "Alle Schritte" }));
    fireEvent.click(screen.getByTitle("Schritt 2: Beobachtung"));
    expect(sprung).not.toHaveBeenCalled();
    rerender(<Fortschritt schritte={frei} aktuell={1} erreicht={0} onSprung={sprung} freieWahl gesperrt />);
    for (const titel of ["Schritt 1: Vorbereitung", "Schritt 3: Einreichen"]) {
      expect(screen.getByTitle(titel)).toBeDisabled();
      fireEvent.click(screen.getByTitle(titel));
    }
    expect(sprung).not.toHaveBeenCalled();
  });

  it("nach einem Sprung liegt der Fokus auf „Alle Schritte“, nicht auf der Seite (U5d.4)", () => {
    // Der gewaehlte Knopf verschwindet mit der zugeklappten Liste.
    const sprung = jest.fn();
    render(<Fortschritt schritte={schritte} aktuell={2} erreicht={2} onSprung={sprung} />);
    const umschalter = screen.getByRole("button", { name: "Alle Schritte" });
    fireEvent.click(umschalter);
    const ziel = screen.getByTitle("Schritt 1: Persönliche Angaben");
    ziel.focus();
    fireEvent.click(ziel);
    expect(sprung).toHaveBeenCalledWith(0);
    expect(umschalter).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toBe(umschalter);
  });
});

describe("SchrittFuss", () => {
  it("Weiter sendet das Formular, Zurück ruft die Seite", async () => {
    const senden = jest.fn((e: React.FormEvent) => e.preventDefault());
    const zurueck = jest.fn();
    const { container } = render(
      <main>
        <h1>x</h1>
        <form onSubmit={senden}>
          <SchrittFuss onZurueck={zurueck} />
        </form>
      </main>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Weiter" }));
    expect(senden).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Zurück" }));
    expect(zurueck).toHaveBeenCalledTimes(1);
    expect(await axeVerstoesse(container)).toEqual([]);
  });

  it("ohne onZurueck kein Zurück", () => {
    render(<SchrittFuss />);
    expect(screen.queryByRole("button", { name: "Zurück" })).toBeNull();
  });

  it("Sperrgrund: sichtbar, am Knopf beschrieben, und der Klick sendet nicht", () => {
    const senden = jest.fn((e: React.FormEvent) => e.preventDefault());
    render(
      <form onSubmit={senden}>
        <SchrittFuss weiterText="Absenden" sperrGrund="Noch offen: Ort" />
      </form>,
    );
    const knopf = screen.getByRole("button", { name: "Absenden" });
    expect(knopf).toHaveAttribute("aria-disabled", "true");
    expect(knopf).toHaveAccessibleDescription("Noch offen: Ort");
    fireEvent.click(knopf);
    expect(senden).not.toHaveBeenCalled();
  });

  it("leerer Sperrgrund sperrt nicht", () => {
    render(<SchrittFuss sperrGrund="  " />);
    expect(screen.getByRole("button", { name: "Weiter" })).not.toHaveAttribute("aria-disabled");
  });

  it("haelt ihre Hoehe per scroll-padding-bottom frei und gibt den alten Wert zurueck", () => {
    document.documentElement.style.scrollPaddingBottom = "12px";
    const { unmount } = render(<SchrittFuss />);
    // jsdom kennt kein Layout: offsetHeight ist 0, es bleibt die Luft.
    expect(document.documentElement.style.scrollPaddingBottom).toBe("8px");
    unmount();
    expect(document.documentElement.style.scrollPaddingBottom).toBe("12px");
    document.documentElement.style.scrollPaddingBottom = "";
  });
});

describe("DateiAblage (U5d.2)", () => {
  const PDF = () => new File(["%PDF-1.4"], "a.pdf", { type: "application/pdf" });

  function ablegen(ziel: Element, typen: string[], dateien: File[]) {
    const dataTransfer = { types: typen, files: dateien, dropEffect: "none" };
    const ueber = fireEvent.dragOver(ziel, { dataTransfer });
    const ab = fireEvent.drop(ziel, { dataTransfer });
    // fireEvent liefert false, wenn die Seite preventDefault() gerufen hat.
    return { abgefangen: !ueber && !ab, dropEffect: dataTransfer.dropEffect };
  }

  it("nimmt hineingezogene Dateien an und gibt sie weiter", () => {
    const onDateien = jest.fn();
    render(
      <DateiAblage onDateien={onDateien}>
        <span>Knopf</span>
      </DateiAblage>,
    );
    const r = ablegen(screen.getByText("Knopf"), ["Files"], [PDF()]);
    expect(r).toEqual({ abgefangen: true, dropEffect: "copy" });
    expect(onDateien).toHaveBeenCalledTimes(1);
    expect(onDateien.mock.calls[0][0].map((f: File) => f.name)).toEqual(["a.pdf"]);
  });

  it("laesst gezogenen Text beim Browser", () => {
    const onDateien = jest.fn();
    render(
      <DateiAblage onDateien={onDateien}>
        <span>Knopf</span>
      </DateiAblage>,
    );
    expect(ablegen(screen.getByText("Knopf"), ["text/plain"], []).abgefangen).toBe(false);
    expect(onDateien).not.toHaveBeenCalled();
  });

  it("gesperrt: faengt die Ablage ab, nimmt aber nichts an", () => {
    const onDateien = jest.fn();
    render(
      <DateiAblage onDateien={onDateien} gesperrt>
        <span>Knopf</span>
      </DateiAblage>,
    );
    expect(ablegen(screen.getByText("Knopf"), ["Files"], [PDF()])).toEqual({ abgefangen: true, dropEffect: "none" });
    expect(onDateien).not.toHaveBeenCalled();
  });
});

describe("Feld (U5d.2)", () => {
  it("verknuepft Beschriftung und Feld; der Pflichtstern gehoert nicht zum Namen", async () => {
    const { container } = render(
      <main>
        <h1>x</h1>
        <Feld label="Geburtsdatum" pflicht>
          {(p) => <input {...p} type="date" />}
        </Feld>
        <Feld label="Anmerkung">{(p) => <textarea {...p} />}</Feld>
      </main>,
    );
    const datum = screen.getByLabelText(/^Geburtsdatum/);
    expect(datum).toBeRequired();
    expect(datum).not.toHaveAttribute("aria-invalid");
    expect(screen.getByRole("textbox", { name: "Anmerkung" })).not.toBeRequired();
    expect(container.querySelector('[aria-hidden="true"]')?.textContent).toBe(" *");
    expect(await axeVerstoesse(container)).toEqual([]);
  });

  it("Fehler: unter dem Feld, beschreibt es, setzt aria-invalid und wird angesagt", async () => {
    const { container } = render(
      <main>
        <h1>x</h1>
        <Feld label="Anmerkung" fehler="Bitte mind. 10 Zeichen Begründung angeben.">
          {(p) => <textarea {...p} />}
        </Feld>
      </main>,
    );
    const feld = screen.getByRole("textbox", { name: "Anmerkung" });
    expect(feld).toHaveAttribute("aria-invalid", "true");
    expect(feld).toHaveAccessibleDescription("Bitte mind. 10 Zeichen Begründung angeben.");
    expect(screen.getByRole("alert")).toHaveTextContent("Bitte mind. 10 Zeichen Begründung angeben.");
    expect(await axeVerstoesse(container)).toEqual([]);
  });

  it("ein leerer Fehler ist keiner", () => {
    render(<Feld label="Anmerkung" fehler="  ">{(p) => <textarea {...p} />}</Feld>);
    expect(screen.getByRole("textbox", { name: "Anmerkung" })).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Hilfe (U5d.3): zwischen Beschriftung und Feld, beschreibt es vor dem Fehler", async () => {
    const { container, rerender } = render(
      <main>
        <h1>x</h1>
        <Feld label="Begründung" hilfe="Diese Begründung sieht nur die Personalabteilung.">
          {(p) => <textarea {...p} />}
        </Feld>
      </main>,
    );
    const feld = screen.getByRole("textbox", { name: "Begründung" });
    expect(feld).toHaveAccessibleDescription("Diese Begründung sieht nur die Personalabteilung.");
    const hilfe = screen.getByText("Diese Begründung sieht nur die Personalabteilung.");
    // Reihenfolge im Dokument: Beschriftung, Hilfe, Feld.
    expect(container.querySelector("label")?.compareDocumentPosition(hilfe)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(hilfe.compareDocumentPosition(feld)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(await axeVerstoesse(container)).toEqual([]);
    rerender(
      <main>
        <h1>x</h1>
        <Feld label="Begründung" hilfe="Diese Begründung sieht nur die Personalabteilung." fehler="Bitte ausfüllen.">
          {(p) => <textarea {...p} />}
        </Feld>
      </main>,
    );
    expect(screen.getByRole("textbox", { name: "Begründung" })).toHaveAccessibleDescription(
      "Diese Begründung sieht nur die Personalabteilung. Bitte ausfüllen.",
    );
  });
});

describe("Anzahlstand (U5d.4)", () => {
  it("nennt den Stand in Worten; der Balken ist Zierde und folgt dem Anteil", async () => {
    const { container } = render(
      <main>
        <Anzahlstand text="7 von 12 Voraussetzungen erfüllt" zusatz="4 werden später geprüft" anteil={58.3} />
      </main>,
    );
    expect(screen.getByText("7 von 12 Voraussetzungen erfüllt")).toBeInTheDocument();
    expect(screen.getByText("4 werden später geprüft")).toBeInTheDocument();
    const balken = container.querySelector('[aria-hidden="true"]');
    expect(balken).not.toBeNull();
    expect((balken!.firstElementChild as HTMLElement).style.width).toBe("58%");
    expect(await axeVerstoesse(container)).toEqual([]);
  });

  it("begrenzt den Anteil auf 0 bis 100; ungültige Werte zählen als 0", () => {
    expect(anteilBegrenzt(-5)).toBe(0);
    expect(anteilBegrenzt(140)).toBe(100);
    expect(anteilBegrenzt(Number.NaN)).toBe(0);
    expect(anteilBegrenzt(Infinity)).toBe(0);
    expect(anteilBegrenzt(66.6)).toBe(67);
  });
});
