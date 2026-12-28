/**
 * Stand der Beurteilung in Worten (UX-Umbau U5d.4): ersetzt auf den
 * oeffentlichen Seiten den Stepper, der den aktuellen Schritt nur per Farbe
 * und mit Abkuerzungen zeigt.
 */
import { ALL_STATUS_STEPS, beurteilungStandText } from "@/lib/beurteilung-status";

describe("beurteilungStandText", () => {
  it("nennt den Schritt ausgeschrieben samt Stelle im Ablauf", () => {
    expect(beurteilungStandText("REQUESTED")).toBe("Angefordert (Schritt 1 von 9)");
    expect(beurteilungStandText("RELEASED")).toBe("Bekanntgegeben (Schritt 7 von 9)");
    expect(beurteilungStandText("COMPLETED")).toBe("Abgeschlossen (Schritt 9 von 9)");
  });

  it("jeder Status hat einen Satz ohne Abkürzung", () => {
    for (const schritt of ALL_STATUS_STEPS) {
      const text = beurteilungStandText(schritt.key);
      expect(text.startsWith(schritt.label)).toBe(true);
      expect(text).not.toContain(".");
    }
  });
});
