/**
 * Feldweises Speichern im Fragebogen (U5b): Helfer und Waechter.
 *
 * Der Waechter haelt die Voraussetzung fest, unter der ein Sprung ohne
 * Rueckfrage sicher ist: Ein Schritt in `ENTWURF_SCHRITTE` fuehrt seine
 * Eingaben ausschliesslich in react-hook-form. Bekommt er eigenen Zustand
 * (`useState`), ginge dieser beim Sprung still verloren — dann gehoert er aus
 * der Liste heraus (zurueck zur Rueckfrage).
 */
import fs from "fs";
import path from "path";
import {
  ENTWURF_SCHRITTE,
  bemaengelteFelder,
  ohneFelder,
  wiederholbar,
} from "@/app/fragebogen/[token]/entwurf";

const DATEI: Record<string, string> = {
  personal: "step1-personal.tsx",
  address: "step2-address.tsx",
  bank: "step3-bank.tsx",
  tax: "step5-tax.tsx",
  education: "step8-education.tsx",
};
const ORDNER = path.join(__dirname, "..", "..", "app", "fragebogen", "[token]", "steps");

describe("ENTWURF_SCHRITTE", () => {
  it.each([...ENTWURF_SCHRITTE])("%s: nur react-hook-form, kein eigener Zustand, meldet Entwuerfe", (schluessel) => {
    const datei = DATEI[schluessel];
    expect(datei).toBeDefined();
    const quelle = fs.readFileSync(path.join(ORDNER, datei), "utf8");
    expect(quelle).not.toMatch(/\buseState\b/);
    expect(quelle).not.toMatch(/\buseReducer\b/);
    expect(quelle).toMatch(/useEntwurf\(watch, onEntwurf/);
  });

  it("Schritte mit Loeschwirkung oder Nachweis bleiben draussen", () => {
    for (const k of ["social", "employment", "masern", "rente", "summary"]) {
      expect(ENTWURF_SCHRITTE.has(k as never)).toBe(false);
    }
  });
});

describe("Helfer", () => {
  it("bemaengelteFelder liest den Kopf der Pfade, sonst nichts", () => {
    expect(bemaengelteFelder({ details: [{ path: ["iban"] }, { path: ["children", 0, "firstName"] }, {}] })).toEqual(
      new Set(["iban", "children"]),
    );
    expect(bemaengelteFelder(null)).toEqual(new Set());
    expect(bemaengelteFelder({ error: "x" })).toEqual(new Set());
  });

  it("ohneFelder laesst nur die genannten weg", () => {
    expect(ohneFelder({ a: 1, b: "", c: null }, new Set(["b"]))).toEqual({ a: 1, c: null });
  });

  it("wiederholbar: Bremse, Netz und Server — nicht Pruefung oder totes Link", () => {
    expect([0, 429, 500, 502].map(wiederholbar)).toEqual([true, true, true, true]);
    expect([400, 404, 410].map(wiederholbar)).toEqual([false, false, false]);
  });
});
