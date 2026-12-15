/**
 * Kontrast der Oberflaechen-Tokens (UX-Umbau, U0).
 *
 * „Barrierefreiheit wird gemessen, nicht behauptet" (UX-Plan, Abschnitt 7).
 * axe kann Farbkontraste im Jest-Lauf nicht pruefen (jsdom hat kein Layout);
 * deshalb rechnet dieser Test die Tokens aus `src/app/globals.css`.
 *
 * EINE QUELLE: Welche Paare es gibt, steht nicht hier, sondern in den
 * Bausteinen — `STATUS_TOENE` (statuspille.tsx) und `BUTTON_FARBEN`
 * (button.tsx), dazu die Symbolfarben aus `TOAST_TOENE` (toast.tsx), `HINWEIS_TOENE`
 * (hinweis.tsx) und `TEXTFELD_FARBEN` (textfeld.tsx). Der Test liest deren Klassen und rechnet jedes Paar, auch die
 * beim Ueberfahren. Ein neuer Ton oder eine neue Variante ist damit von selbst
 * dabei; eine Hand-Liste liefe auseinander (so geschehen: das Hover-Paar des
 * Primaerknopfs fehlte, ein nie benutztes Paar stand darin).
 *
 * `PROZESS_FARBEN` und `REITER_FARBEN` rechnen die Tests ihrer Bausteine
 * (ui-prozessleiste.test.tsx, ui-reiter.test.tsx) mit denselben Tokens
 * (`hilfen/farb-tokens.ts`). Der Waechter am Ende haelt fest, dass JEDE
 * Farbtabelle eines Bausteins in einem Kontrasttest vorkommt.
 *
 * WAS DER TEST NICHT SIEHT
 *   - Abblenden ueber `opacity` (ein ohne `laedt` gesperrter Knopf): gilt als
 *     inaktiv und ist von WCAG ausgenommen. `laedt` blendet deshalb NICHT ab.
 *   - Untergruende ausser Karte und Seitengrund. Die „-soft"-Toene sind
 *     halbtransparent; auf einem getoenten Zeilen-Hover hielte eine Pille die
 *     4,5:1 nicht mehr (neutral: 4,1–4,4:1). Regel: Zeilen mit Pillen
 *     bekommen keinen getoenten Hover.
 *   - `text-ink-3`: haelt die Sperrklinke (Stand 0), nicht dieser Test.
 */
import { readdirSync, readFileSync } from "fs";
import { join } from "path";
import { AA_BEDIENELEMENT, AA_TEXT, aufUntergrund, farbeLesen, kontrast, leuchtdichte } from "@/lib/ui/kontrast";
import { FLAECHEN, token } from "../hilfen/farb-tokens";
import { BUTTON_FARBEN, type ButtonVariante } from "@/components/ui/button";
import { SEGMENT_FARBEN } from "@/components/ui/segment";
import { MENUE_FARBEN } from "@/components/ui/seitenkopf";
import { KOPF_FARBEN } from "@/components/rahmen/portal-kopf";
import { STATUS_TOENE, type StatusTon } from "@/components/ui/statuspille";
import { TOAST_TOENE, type ToastTon } from "@/components/ui/toast";
import { HINWEIS_TOENE, type HinweisTon } from "@/components/ui/hinweis";
import { TEXTFELD_FARBEN } from "@/components/ui/textfeld";
import { ZEILEN_HINWEIS_TOENE, type ZeilenHinweisTon } from "@/components/ui/zeilen-hinweis";
import { HAKEN_FARBEN } from "@/components/abteilungsaufgaben/aufgaben-seite";
import { SKALA_FARBEN } from "@/components/oeffentlich/bewertungsskala";

/** Tokenname aus der ersten Klasse mit diesem Praefix (`bg-ok-soft` → `ok-soft`). */
function farbeAus(
  klassen: string,
  praefix: "bg" | "text" | "hover:bg" | "data-[highlighted]:bg" | "border" | "placeholder:text" | "disabled:bg" | "disabled:text",
): string | null {
  const klasse = klassen.split(/\s+/).find((k) => k.startsWith(`${praefix}-`));
  return klasse ? klasse.slice(praefix.length + 1) : null;
}

/** Kontrast von Text auf einem (evtl. halbtransparenten oder fehlenden) Grund ueber einer Flaeche. */
function kontrastAuf(text: string, grund: string | null, flaeche: (typeof FLAECHEN)[number]): number {
  return grund === null
    ? kontrast(token(text), token(flaeche))
    : kontrast(token(text), token(grund), token(flaeche));
}

describe("Rechnung", () => {
  it("liest Hex, Kurz-Hex, rgb und rgba", () => {
    expect(farbeLesen("#FFFFFF")).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(farbeLesen("#0f0")).toEqual({ r: 0, g: 255, b: 0, a: 1 });
    expect(farbeLesen("rgb(1, 2, 3)")).toEqual({ r: 1, g: 2, b: 3, a: 1 });
    expect(farbeLesen("rgba(0, 0, 0, 0.08)")).toEqual({ r: 0, g: 0, b: 0, a: 0.08 });
    expect(farbeLesen("rgba(0,0,0,.5)")).toEqual({ r: 0, g: 0, b: 0, a: 0.5 });
  });

  it("weist Unlesbares ab statt zu raten", () => {
    for (const wert of ["", "rot", "#12", "#gggggg", "rgb(300,0,0)", "rgba(0,0,0,2)", "var(--x)"]) {
      expect(farbeLesen(wert)).toBeNull();
    }
  });

  it("Schwarz auf Weiss ist 21:1, gleiche Farben 1:1", () => {
    const schwarz = farbeLesen("#000")!;
    const weiss = farbeLesen("#fff")!;
    expect(kontrast(schwarz, weiss)).toBeCloseTo(21, 5);
    expect(kontrast(weiss, schwarz)).toBeCloseTo(21, 5);
    expect(kontrast(weiss, weiss)).toBeCloseTo(1, 5);
    expect(leuchtdichte(weiss)).toBeCloseTo(1, 5);
  });

  it("legt einen halbtransparenten Ton auf seinen Untergrund", () => {
    const halb = farbeLesen("rgba(0,0,0,0.5)")!;
    const weiss = farbeLesen("#fff")!;
    expect(aufUntergrund(halb, weiss)).toEqual({ r: 127.5, g: 127.5, b: 127.5, a: 1 });
    // Auf Weiss ist der Ton ein Grau, kein Schwarz.
    expect(kontrast(weiss, halb, weiss)).toBeLessThan(kontrast(weiss, { ...halb, a: 1 }));
  });

  it("ein halbtransparenter VORDERGRUND wird auf die Flaeche gelegt", () => {
    const halbSchwarz = farbeLesen("rgba(0,0,0,0.5)")!;
    const weiss = farbeLesen("#fff")!;
    const grau = farbeLesen("rgb(128,128,128)")!;
    expect(kontrast(halbSchwarz, weiss)).toBeCloseTo(kontrast(grau, weiss), 1);
  });

  it("verlangt deckende Untergruende, statt halbtransparente als deckend zu rechnen", () => {
    const halb = farbeLesen("rgba(0,0,0,0.06)")!;
    const weiss = farbeLesen("#fff")!;
    expect(() => kontrast(weiss, halb)).toThrow("braucht einen deckenden Untergrund");
    expect(() => kontrast(weiss, halb, halb)).toThrow("braucht einen deckenden Untergrund");
    expect(() => kontrast(weiss, halb, weiss)).not.toThrow();
    expect(() => aufUntergrund(halb, halb)).toThrow("der Untergrund muss deckend sein");
  });
});

describe("Tokens aus globals.css", () => {
  it("jedes Token steht genau einmal da", () => {
    for (const name of ["surface", "card", "ink", "ink-2", "action", "ok", "critical-hover", "scrim"]) {
      expect(() => token(name)).not.toThrow();
    }
    expect(() => token("gibt-es-nicht")).toThrow("0 Deklarationen");
  });

  it.each(["ink", "ink-2", "action", "ok", "wait", "critical", "info"])(
    "%s ist als Text auf Karte und Seitengrund lesbar",
    (name) => {
      for (const flaeche of FLAECHEN) {
        expect(kontrast(token(name), token(flaeche))).toBeGreaterThanOrEqual(AA_TEXT);
      }
    },
  );
});

describe("Statuspille: jeder Ton aus STATUS_TOENE", () => {
  const TOENE = Object.keys(STATUS_TOENE) as StatusTon[];

  it("die Tabelle ist nicht leer und jeder Ton nennt Grund und Text", () => {
    expect(TOENE.length).toBeGreaterThanOrEqual(5);
    for (const ton of TOENE) {
      expect(farbeAus(STATUS_TOENE[ton], "bg")).not.toBeNull();
      expect(farbeAus(STATUS_TOENE[ton], "text")).not.toBeNull();
    }
  });

  it.each(TOENE)("%s: Text auf Grund erreicht AA – auf Karte und auf Seitengrund", (ton) => {
    const text = farbeAus(STATUS_TOENE[ton], "text")!;
    const grund = farbeAus(STATUS_TOENE[ton], "bg")!;
    for (const flaeche of FLAECHEN) {
      expect(kontrastAuf(text, grund, flaeche)).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });

  it("kein Ton nutzt ink-3 als Text", () => {
    for (const ton of TOENE) expect(STATUS_TOENE[ton]).not.toMatch(/\btext-ink-3\b/);
  });
});

describe("Button: jede Variante aus BUTTON_FARBEN, in Ruhe und beim Ueberfahren", () => {
  const VARIANTEN = Object.keys(BUTTON_FARBEN) as ButtonVariante[];

  it.each(VARIANTEN)("%s erreicht AA in Ruhe", (variante) => {
    const { ruhe } = BUTTON_FARBEN[variante];
    const text = farbeAus(ruhe, "text")!;
    expect(text).not.toBeNull();
    for (const flaeche of FLAECHEN) {
      expect(kontrastAuf(text, farbeAus(ruhe, "bg"), flaeche)).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });

  it.each(VARIANTEN)("%s erreicht AA beim Ueberfahren – und der Kontrast faellt dabei nicht unter AA", (variante) => {
    const { ruhe, hover } = BUTTON_FARBEN[variante];
    const text = farbeAus(ruhe, "text")!;
    const grundHover = farbeAus(hover, "hover:bg");
    expect(grundHover).not.toBeNull();
    for (const flaeche of FLAECHEN) {
      expect(kontrastAuf(text, grundHover, flaeche)).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });

  it("critical wird beim Ueberfahren dunkler: der Kontrast zum weissen Text steigt", () => {
    const weiss = token("critical-foreground");
    expect(kontrast(weiss, token("critical-hover"))).toBeGreaterThan(kontrast(weiss, token("critical")));
  });

  it("kein Filter und keine Deckkraft in den Farbklassen (beides aendert den Kontrast am Test vorbei)", () => {
    for (const variante of VARIANTEN) {
      const { ruhe, hover } = BUTTON_FARBEN[variante];
      expect(`${ruhe} ${hover}`).not.toMatch(/brightness|opacity|\/\d/);
    }
  });

  it("der Fokusring (action) hebt sich von jeder Knopfflaeche und beiden Seitenflaechen ab", () => {
    // Der Ring sitzt mit 2 px Abstand um den Knopf, steht also auf der
    // Flaeche dahinter.
    for (const flaeche of FLAECHEN) {
      expect(kontrast(token("action"), token(flaeche))).toBeGreaterThanOrEqual(AA_BEDIENELEMENT);
    }
  });
});

describe("Toast und Dialog", () => {
  const TOENE = Object.keys(TOAST_TOENE) as ToastTon[];

  it.each(TOENE)("Toast %s: das Symbol hebt sich von der Karte ab (der Text daneben ist ink)", (ton) => {
    const farbe = farbeAus(TOAST_TOENE[ton].farbe, "text");
    expect(farbe).not.toBeNull();
    expect(kontrast(token(farbe!), token("card"))).toBeGreaterThanOrEqual(AA_BEDIENELEMENT);
  });

  it("nur der Fehler bleibt stehen", () => {
    expect(TOENE.filter((ton) => TOAST_TOENE[ton].dauer === null)).toEqual(["fehler"]);
  });

  it("der Schleier hinter dem Dialog laesst die Karte klar hervortreten", () => {
    // Die Dialogflaeche (card) gegen den abgedunkelten Seitengrund.
    for (const flaeche of FLAECHEN) {
      const dahinter = aufUntergrund(token("scrim"), token(flaeche));
      expect(kontrast(token("card"), dahinter)).toBeGreaterThanOrEqual(1.5);
    }
  });
});

describe("Hinweis: jeder Ton aus HINWEIS_TOENE", () => {
  const TOENE = Object.keys(HINWEIS_TOENE) as HinweisTon[];

  it("drei Toene, keiner davon ok (Erledigtes braucht keinen Kasten)", () => {
    expect(TOENE.sort()).toEqual(["critical", "info", "wait"]);
  });

  it.each(TOENE)("%s: Text auf der getoenten Flaeche erreicht AA – auf Karte und auf Seitengrund", (ton) => {
    const text = farbeAus(HINWEIS_TOENE[ton].text, "text")!;
    const grund = farbeAus(HINWEIS_TOENE[ton].flaeche, "bg")!;
    expect(text).not.toBeNull();
    expect(grund).not.toBeNull();
    for (const flaeche of FLAECHEN) {
      expect(kontrastAuf(text, grund, flaeche)).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });

  it.each(TOENE)("%s: das Symbol hebt sich von der getoenten Flaeche ab", (ton) => {
    const symbol = farbeAus(HINWEIS_TOENE[ton].symbol, "text")!;
    const grund = farbeAus(HINWEIS_TOENE[ton].flaeche, "bg")!;
    for (const flaeche of FLAECHEN) {
      expect(kontrastAuf(symbol, grund, flaeche)).toBeGreaterThanOrEqual(AA_BEDIENELEMENT);
    }
  });

  it("ink-2 waere als Text zu schwach (deshalb ink) – die Rechnung haelt die Begruendung im Kommentar fest", () => {
    const schwaechster = Math.min(
      ...TOENE.flatMap((ton) =>
        FLAECHEN.map((flaeche) => kontrastAuf("ink-2", farbeAus(HINWEIS_TOENE[ton].flaeche, "bg"), flaeche)),
      ),
    );
    expect(schwaechster).toBeLessThan(AA_TEXT);
  });
});

describe("Zeilenhinweis: jeder Ton aus ZEILEN_HINWEIS_TOENE", () => {
  const TOENE = Object.keys(ZEILEN_HINWEIS_TOENE) as ZeilenHinweisTon[];

  it("drei Toene, keiner davon ok", () => {
    expect(TOENE.sort()).toEqual(["critical", "info", "wait"]);
  });

  it.each(TOENE)("%s: Text auf Karte und Seitengrund erreicht AA", (ton) => {
    const text = farbeAus(ZEILEN_HINWEIS_TOENE[ton].text, "text")!;
    expect(text).not.toBeNull();
    for (const flaeche of FLAECHEN) expect(kontrast(token(text), token(flaeche))).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(TOENE)("%s: das Symbol hebt sich von Karte und Seitengrund ab", (ton) => {
    const symbol = farbeAus(ZEILEN_HINWEIS_TOENE[ton].farbe, "text")!;
    expect(symbol).not.toBeNull();
    for (const flaeche of FLAECHEN) expect(kontrast(token(symbol), token(flaeche))).toBeGreaterThanOrEqual(AA_BEDIENELEMENT);
  });
});

describe("Textfeld: jede Klasse aus TEXTFELD_FARBEN", () => {
  const F = TEXTFELD_FARBEN;

  it.each(["beschriftung", "hilfe", "fehler"] as const)("%s ist als Text auf Karte und Seitengrund lesbar", (teil) => {
    const text = farbeAus(F[teil], "text")!;
    expect(text).not.toBeNull();
    for (const flaeche of FLAECHEN) expect(kontrast(token(text), token(flaeche))).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it("Eingabe und Platzhalter auf dem Feld erreichen AA", () => {
    const grund = farbeAus(F.feld, "bg")!;
    expect(kontrast(token(farbeAus(F.feld, "text")!), token(grund))).toBeGreaterThanOrEqual(AA_TEXT);
    expect(kontrast(token(farbeAus(F.feld, "placeholder:text")!), token(grund))).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it("der Rand – in Ruhe und mit Fehler – hebt sich vom Feld und von beiden Flaechen ab (3:1)", () => {
    for (const rand of [farbeAus(F.feld, "border")!, farbeAus(F.fehlerRand, "border")!]) {
      for (const flaeche of [farbeAus(F.feld, "bg")!, ...FLAECHEN]) {
        expect(kontrast(token(rand), token(flaeche))).toBeGreaterThanOrEqual(AA_BEDIENELEMENT);
      }
    }
  });

  it("ein gesperrtes Feld bleibt lesbar", () => {
    const grund = farbeAus(F.gesperrt, "disabled:bg")!;
    const text = farbeAus(F.gesperrt, "disabled:text")!;
    expect(kontrast(token(text), token(grund))).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it("kein ink-3, kein Filter, keine Deckkraft", () => {
    const alle = Object.values(F).join(" ");
    expect(alle).not.toMatch(/\bink-3\b|brightness|opacity|\/\d/);
  });
});

describe("Segment-Schalter und Menue des Seitenkopfs", () => {
  it("Segment: nicht gewaehlte Sicht auf dem Grund des Schalters, gewaehlte auf ihrer Flaeche", () => {
    const grund = farbeAus(SEGMENT_FARBEN.grund, "bg")!;
    const ruhe = farbeAus(SEGMENT_FARBEN.ruhe, "text")!;
    const aktivText = farbeAus(SEGMENT_FARBEN.aktiv, "text")!;
    const aktivGrund = farbeAus(SEGMENT_FARBEN.aktiv, "bg")!;
    for (const flaeche of FLAECHEN) {
      expect(kontrastAuf(ruhe, grund, flaeche)).toBeGreaterThanOrEqual(AA_TEXT);
      // Die gewaehlte Flaeche ist deckend; sie liegt auf dem Grund des Schalters.
      expect(kontrast(token(aktivText), token(aktivGrund))).toBeGreaterThanOrEqual(AA_TEXT);
    }
  });

  it.each(["normal", "kritisch"] as const)("Menue %s: Text in Ruhe und hervorgehoben (auf der Karte)", (art) => {
    const { ruhe, hervor } = MENUE_FARBEN[art];
    const text = farbeAus(ruhe, "text")!;
    const grund = farbeAus(hervor, "data-[highlighted]:bg");
    expect(grund).not.toBeNull();
    expect(kontrast(token(text), token("card"))).toBeGreaterThanOrEqual(AA_TEXT);
    expect(kontrastAuf(text, grund, "card")).toBeGreaterThanOrEqual(AA_TEXT);
  });
});

describe("Kopf des Portals", () => {
  // Der Kopf steht auf `card`.
  it("Punkt in Ruhe, beim Ueberfahren und aktiv", () => {
    const ruhe = farbeAus(KOPF_FARBEN.ruhe, "text")!;
    const hoverGrund = farbeAus(KOPF_FARBEN.hover, "hover:bg")!;
    const aktivText = farbeAus(KOPF_FARBEN.aktiv, "text")!;
    const aktivGrund = farbeAus(KOPF_FARBEN.aktiv, "bg")!;
    expect(kontrast(token(ruhe), token("card"))).toBeGreaterThanOrEqual(AA_TEXT);
    // Beim Ueberfahren wird der Text `ink` (steht in KOPF_FARBEN.hover).
    expect(KOPF_FARBEN.hover).toContain("hover:text-ink");
    expect(kontrastAuf("ink", hoverGrund, "card")).toBeGreaterThanOrEqual(AA_TEXT);
    expect(kontrastAuf(aktivText, aktivGrund, "card")).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it("der BEM-Zaehler: Zahl auf seiner Flaeche", () => {
    const text = farbeAus(KOPF_FARBEN.zaehler, "text")!;
    const grund = farbeAus(KOPF_FARBEN.zaehler, "bg")!;
    expect(kontrast(token(text), token(grund))).toBeGreaterThanOrEqual(AA_TEXT);
  });
});

describe("Haken der Aufgabenseite (U5c): HAKEN_FARBEN", () => {
  // Der Haken ist ein Bedienelement: Rand bzw. Flaeche und Symbol brauchen 3:1.
  // Er steht in einer Zeile auf der Karte; die Karte liegt auf dem Seitengrund.
  it("offen: der Rand hebt sich von Karte und Seitengrund ab", () => {
    const rand = farbeAus(HAKEN_FARBEN.offen, "border")!;
    for (const flaeche of FLAECHEN) expect(kontrast(token(rand), token(flaeche))).toBeGreaterThanOrEqual(AA_BEDIENELEMENT);
  });

  it("erledigt: die Flaeche hebt sich von der Karte ab, der Haken von der Flaeche", () => {
    const grund = farbeAus(HAKEN_FARBEN.erledigt, "bg")!;
    const symbol = farbeAus(HAKEN_FARBEN.erledigt, "text")!;
    for (const flaeche of FLAECHEN) expect(kontrast(token(grund), token(flaeche))).toBeGreaterThanOrEqual(AA_BEDIENELEMENT);
    expect(kontrast(token(symbol), token(grund))).toBeGreaterThanOrEqual(AA_BEDIENELEMENT);
  });

  it("entfällt: das Minus hebt sich von der getoenten Flaeche ab", () => {
    const grund = farbeAus(HAKEN_FARBEN.entfaellt, "bg")!;
    const symbol = farbeAus(HAKEN_FARBEN.entfaellt, "text")!;
    for (const flaeche of FLAECHEN) expect(kontrastAuf(symbol, grund, flaeche)).toBeGreaterThanOrEqual(AA_BEDIENELEMENT);
  });

  it("kein ink-3, kein Filter, keine Deckkraft", () => {
    expect(Object.values(HAKEN_FARBEN).join(" ")).not.toMatch(/\bink-3\b|brightness|opacity|\/\d/);
  });
});

describe("Bewertungsskala (U5d.1): SKALA_FARBEN", () => {
  // Die Skala steht auf einer Karte; gerechnet wird auch auf dem Seitengrund.
  it("Zahl in Ruhe: Text lesbar, Rand als Grenze des Bedienelements", () => {
    const text = farbeAus(SKALA_FARBEN.ruhe, "text")!;
    const grund = farbeAus(SKALA_FARBEN.ruhe, "bg")!;
    const rand = farbeAus(SKALA_FARBEN.ruhe, "border")!;
    expect(kontrast(token(text), token(grund))).toBeGreaterThanOrEqual(AA_TEXT);
    for (const flaeche of FLAECHEN) expect(kontrast(token(rand), token(flaeche))).toBeGreaterThanOrEqual(AA_BEDIENELEMENT);
  });

  it("Zahl beim Ueberfahren: Text auf der getoenten Flaeche lesbar", () => {
    const text = farbeAus(SKALA_FARBEN.ruhe, "text")!;
    const grund = farbeAus(SKALA_FARBEN.ueberfahren, "hover:bg")!;
    for (const flaeche of FLAECHEN) expect(kontrastAuf(text, grund, flaeche)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it("Zahl gewaehlt: Text auf der Flaeche lesbar, die Flaeche hebt sich ab", () => {
    const text = farbeAus(SKALA_FARBEN.gewaehlt, "text")!;
    const grund = farbeAus(SKALA_FARBEN.gewaehlt, "bg")!;
    expect(kontrast(token(text), token(grund))).toBeGreaterThanOrEqual(AA_TEXT);
    for (const flaeche of FLAECHEN) expect(kontrast(token(grund), token(flaeche))).toBeGreaterThanOrEqual(AA_BEDIENELEMENT);
  });

  it("Sterne: leer und voll heben sich als Grafik ab", () => {
    for (const klassen of [SKALA_FARBEN.sternLeer, SKALA_FARBEN.sternVoll]) {
      const farbe = farbeAus(klassen, "text")!;
      for (const flaeche of FLAECHEN) expect(kontrast(token(farbe), token(flaeche))).toBeGreaterThanOrEqual(AA_BEDIENELEMENT);
    }
  });

  it("kein ink-3, kein Filter, keine Deckkraft", () => {
    expect(Object.values(SKALA_FARBEN).join(" ")).not.toMatch(/\bink-3\b|brightness|opacity|\/\d/);
  });
});

describe("Waechter: keine Farbtabelle ohne Rechnung", () => {
  it("jede exportierte Farbtabelle eines Bausteins wird in einem Kontrasttest gelesen", () => {
    // Eine Tabelle, die niemand rechnet, ist nur eine Behauptung. Gesucht wird
    // jedes `export const …_FARBEN`/`…_TOENE` unter src/components/ui/, unter
    // src/components/oeffentlich/ (Bausteine der Link-Seiten, seit U5d) und im
    // Kopf des Portals; sein Name muss in einer der Testdateien stehen, die mit
    // den Tokens aus `hilfen/farb-tokens.ts` rechnen.
    const wurzel = join(__dirname, "..", "..");
    const bausteine = [
      ...readdirSync(join(wurzel, "components", "ui")).map((d) => join(wurzel, "components", "ui", d)),
      ...readdirSync(join(wurzel, "components", "oeffentlich")).map((d) => join(wurzel, "components", "oeffentlich", d)),
      join(wurzel, "components", "rahmen", "portal-kopf.tsx"),
    ].filter((d) => d.endsWith(".tsx"));
    const tabellen = bausteine.flatMap((datei) =>
      [...readFileSync(datei, "utf8").matchAll(/export const ([A-Z_]+_(?:FARBEN|TOENE))\b/g)].map((t) => t[1]),
    );
    expect(tabellen.length).toBeGreaterThanOrEqual(8);

    const tests = [
      __filename,
      join(wurzel, "__tests__", "components", "ui-prozessleiste.test.tsx"),
      join(wurzel, "__tests__", "components", "ui-reiter.test.tsx"),
    ];
    for (const datei of tests) expect(readFileSync(datei, "utf8")).toContain("hilfen/farb-tokens");
    const gerechnet = tests.map((datei) => readFileSync(datei, "utf8")).join("\n");
    expect(tabellen.filter((name) => !gerechnet.includes(name))).toEqual([]);
  });
});
