/**
 * @jest-environment jsdom
 */

/**
 * Baustein `Bewertungsskala` (U5d.1, Feinplan U5 4.8, F9): Auswahlgruppe mit
 * Namen je Stufe, Tastatur wie eine Skala (ohne Rundlauf), gewaehlte Stufe
 * ueber Flaeche und Schrift aus `SKALA_FARBEN`, Sterne mit Vorschau.
 */
import { useState } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Bewertungsskala, SKALA_FARBEN, type BewertungsStufe } from "@/components/oeffentlich/bewertungsskala";
import { axeVerstoesse } from "../hilfen/axe";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => cleanup());

const NOTEN: BewertungsStufe[] = [1, 2, 3].map((n) => ({ wert: n, name: `Note ${n}` }));
const STERNE: BewertungsStufe[] = [1, 2, 3, 4, 5].map((n) => ({ wert: n, name: `${n} Sterne` }));

function Gesteuert({ stufen = NOTEN, start = null as number | null, art = "zahl" as "zahl" | "stern", onWahl = jest.fn() }) {
  const [wert, setWert] = useState<number | null>(start);
  return (
    <div>
      <p id="frage">Wie war es?</p>
      <Bewertungsskala
        art={art}
        stufen={stufen}
        wert={wert}
        beschriftungVon="frage"
        onWahl={(v) => {
          onWahl(v);
          setWert(v);
        }}
      />
    </div>
  );
}

const radios = () => screen.getAllByRole("radio") as HTMLButtonElement[];

describe("Auswahlgruppe", () => {
  it("heißt wie die Frage und nennt jede Stufe in Worten", () => {
    render(<Gesteuert />);
    expect(screen.getByRole("radiogroup", { name: "Wie war es?" })).toBeTruthy();
    expect(radios().map((r) => r.getAttribute("aria-label"))).toEqual(["Note 1", "Note 2", "Note 3"]);
    expect(radios().map((r) => r.textContent)).toEqual(["1", "2", "3"]);
  });

  it("nimmt ohne sichtbare Frage den Namen aus `label`", () => {
    render(<Bewertungsskala label="Note" stufen={NOTEN} wert={null} onWahl={() => {}} />);
    expect(screen.getByRole("radiogroup", { name: "Note" })).toBeTruthy();
  });

  it("meldet die Wahl über aria-checked und hält Tab auf der gewählten Stufe", () => {
    render(<Gesteuert start={2} />);
    expect(radios().map((r) => r.getAttribute("aria-checked"))).toEqual(["false", "true", "false"]);
    expect(radios().map((r) => r.tabIndex)).toEqual([-1, 0, -1]);
  });

  it("hält Tab ohne Wahl auf der ersten Stufe", () => {
    render(<Gesteuert />);
    expect(radios().map((r) => r.tabIndex)).toEqual([0, -1, -1]);
  });

  it("wählt per Klick", () => {
    const onWahl = jest.fn();
    render(<Gesteuert onWahl={onWahl} />);
    fireEvent.click(radios()[2]);
    expect(onWahl).toHaveBeenCalledWith(3);
    expect(radios()[2].getAttribute("aria-checked")).toBe("true");
  });
});

describe("Tastatur", () => {
  it("Pfeiltasten wählen die nächste bzw. vorige Stufe und nehmen den Fokus mit", () => {
    render(<Gesteuert start={1} />);
    radios()[0].focus();
    fireEvent.keyDown(radios()[0], { key: "ArrowRight" });
    expect(radios()[1].getAttribute("aria-checked")).toBe("true");
    expect(document.activeElement).toBe(radios()[1]);
    fireEvent.keyDown(radios()[1], { key: "ArrowDown" });
    expect(radios()[2].getAttribute("aria-checked")).toBe("true");
    fireEvent.keyDown(radios()[2], { key: "ArrowLeft" });
    fireEvent.keyDown(radios()[1], { key: "ArrowUp" });
    expect(radios()[0].getAttribute("aria-checked")).toBe("true");
    expect(document.activeElement).toBe(radios()[0]);
  });

  it("geht nicht rundum: an den Enden bleibt die Stufe", () => {
    const onWahl = jest.fn();
    render(<Gesteuert start={1} onWahl={onWahl} />);
    fireEvent.keyDown(radios()[0], { key: "ArrowLeft" });
    expect(onWahl).toHaveBeenLastCalledWith(1);
    fireEvent.keyDown(radios()[0], { key: "End" });
    expect(onWahl).toHaveBeenLastCalledWith(3);
    fireEvent.keyDown(radios()[2], { key: "ArrowRight" });
    expect(onWahl).toHaveBeenLastCalledWith(3);
    fireEvent.keyDown(radios()[2], { key: "Home" });
    expect(onWahl).toHaveBeenLastCalledWith(1);
  });

  it("lässt andere Tasten durch", () => {
    const onWahl = jest.fn();
    render(<Gesteuert onWahl={onWahl} />);
    fireEvent.keyDown(radios()[0], { key: "Tab" });
    fireEvent.keyDown(radios()[0], { key: "a" });
    expect(onWahl).not.toHaveBeenCalled();
  });
});

describe("Zeichnung", () => {
  it("zahl: die gewählte Stufe trägt Fläche und Schrift aus SKALA_FARBEN.gewaehlt, die übrigen die Ruhe", () => {
    render(<Gesteuert start={2} />);
    const klassen = (r: Element) => r.getAttribute("class") ?? "";
    for (const k of SKALA_FARBEN.gewaehlt.split(" ")) expect(klassen(radios()[1])).toContain(k);
    expect(klassen(radios()[1])).toContain("font-bold");
    for (const r of [radios()[0], radios()[2]]) {
      for (const k of SKALA_FARBEN.ruhe.split(" ")) expect(klassen(r)).toContain(k);
      expect(klassen(r)).not.toContain("font-bold");
    }
  });

  it("keine Ampel: keine Zustands- oder Palettenfarbe in der Skala", () => {
    const { container } = render(<Gesteuert start={2} />);
    expect(container.innerHTML).not.toMatch(/\b(bg|text|border|ring)-(ok|wait|critical|info|green|red|yellow|orange|credo)\b/);
  });

  it("stern: gefüllt bis zur Wahl, beim Überfahren die Vorschau", () => {
    render(<Gesteuert art="stern" stufen={STERNE} start={2} />);
    const voll = () =>
      radios().map((r) => (r.querySelector("svg")?.getAttribute("class") ?? "").includes(SKALA_FARBEN.sternVoll));
    expect(voll()).toEqual([true, true, false, false, false]);
    expect(radios().map((r) => r.textContent)).toEqual(["", "", "", "", ""]);
    act(() => {
      fireEvent.mouseEnter(radios()[3]);
    });
    expect(voll()).toEqual([true, true, true, true, false]);
    // gewaehlt ist weiter die 2
    expect(radios()[1].getAttribute("aria-checked")).toBe("true");
    act(() => {
      fireEvent.mouseLeave(screen.getByRole("radiogroup"));
    });
    expect(voll()).toEqual([true, true, false, false, false]);
  });

  it("stern: eine Wahl per Tastatur beendet die Vorschau (Touch kennt kein mouseleave)", () => {
    render(<Gesteuert art="stern" stufen={STERNE} start={2} />);
    const voll = () =>
      radios().map((r) => (r.querySelector("svg")?.getAttribute("class") ?? "").includes(SKALA_FARBEN.sternVoll));
    // Tippen: mouseenter und Klick, danach kein mouseleave
    act(() => {
      fireEvent.mouseEnter(radios()[1]);
      fireEvent.click(radios()[1]);
    });
    act(() => {
      fireEvent.keyDown(radios()[1], { key: "ArrowRight" });
      fireEvent.keyDown(radios()[2], { key: "ArrowRight" });
    });
    expect(radios()[3].getAttribute("aria-checked")).toBe("true");
    expect(voll()).toEqual([true, true, true, true, false]);
  });

  it.each([
    ["zahl", NOTEN],
    ["stern", STERNE],
  ] as const)("axe findet nichts (%s)", async (art, stufen) => {
    const { container } = render(<Gesteuert art={art} stufen={stufen} start={2} />);
    expect(await axeVerstoesse(container)).toEqual([]);
  });
});
