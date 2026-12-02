/**
 * Waechter U5a: Keine oeffentliche Seite baut ihre Fehlerseite wieder selbst.
 *
 * Frueher stand „Link nicht gültig" (bzw. „gueltig") als eigene Karte in
 * vierzehn Seiten. Seit U5a kommen Titel und Satz aus `LINK_TEXTE`
 * (`src/lib/oeffentliche-links.ts`) und gezeichnet wird mit `LinkZustand`.
 * Erlaubt bleibt der abgestimmte Titel der Upload-Seite von Paket 4.
 */
import fs from "fs";
import path from "path";

const WURZEL = path.join(__dirname, "..", "..");
const ERLAUBT = new Set(["lib/oeffentliche-links.ts", "components/unterlagen/upload-seite.tsx"]);

function dateien(ordner: string): string[] {
  return fs.readdirSync(ordner, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(ordner, e.name);
    if (e.isDirectory()) return e.name === "__tests__" ? [] : dateien(p);
    return /\.(tsx?|jsx?)$/.test(e.name) ? [p] : [];
  });
}

describe("oeffentliche Fehlerseiten", () => {
  it("niemand schreibt „Link nicht gültig“ ausser dem Katalog", () => {
    const treffer = dateien(WURZEL)
      .map((p) => path.relative(WURZEL, p).replace(/\\/g, "/"))
      .filter((rel) => !ERLAUBT.has(rel))
      .filter((rel) => /Link nicht g(ü|ue)ltig/.test(fs.readFileSync(path.join(WURZEL, rel), "utf8")));
    expect(treffer).toEqual([]);
  });
});
