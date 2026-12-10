/**
 * src/lib/listen-filter.ts — Einrichtung und Zeitraum der Vorgangslisten
 * (Review vom 10.12.2026, Übergabe UX-Umbau Punkt 6).
 */
import { mandantBedingung, zeitraumBedingung, ZEITRAUM_UNGUELTIG } from "@/lib/listen-filter";

describe("mandantBedingung", () => {
  const ERLAUBT = { organizationId: { in: ["org-a", "org-b"] } };

  it("ohne gewählte Einrichtung bleibt der Mandantenfilter, wie er ist", () => {
    expect(mandantBedingung(ERLAUBT, null)).toEqual(ERLAUBT);
    expect(mandantBedingung(ERLAUBT, "")).toEqual(ERLAUBT);
    expect(mandantBedingung({}, undefined)).toEqual({});
  });

  it("eine erlaubte Einrichtung engt ein", () => {
    expect(mandantBedingung(ERLAUBT, "org-b")).toEqual({ organizationId: "org-b" });
  });

  it("eine fremde Einrichtung ergibt eine leere Liste — vorher überschrieb sie den Mandantenfilter", () => {
    expect(mandantBedingung(ERLAUBT, "org-fremd")).toEqual({ organizationId: { in: [] } });
    expect(mandantBedingung({ organizationId: { in: [] } }, "org-a")).toEqual({ organizationId: { in: [] } });
  });

  it("ohne Einschränkung (globale Rollen) gilt die gewählte Einrichtung", () => {
    expect(mandantBedingung({}, "org-x")).toEqual({ organizationId: "org-x" });
  });
});

describe("zeitraumBedingung", () => {
  it("leer oder fehlend: keine Grenze", () => {
    expect(zeitraumBedingung(null, null)).toEqual({ ok: true, bedingung: null });
    expect(zeitraumBedingung("", "  ")).toEqual({ ok: true, bedingung: null });
  });

  it("Winterzeit: der Tag beginnt um 23:00 UTC des Vortags, „bis“ schließt den ganzen Tag ein", () => {
    expect(zeitraumBedingung("2026-12-01", "2026-12-10")).toEqual({
      ok: true,
      bedingung: { gte: new Date("2026-11-30T23:00:00.000Z"), lt: new Date("2026-12-10T23:00:00.000Z") },
    });
  });

  it("Sommerzeit: 22:00 UTC — früher endete „bis“ um 23:59 UTC und nahm 0–2 Uhr des Folgetags mit", () => {
    const e = zeitraumBedingung(null, "2026-07-15");
    expect(e).toEqual({ ok: true, bedingung: { lt: new Date("2026-07-15T22:00:00.000Z") } });
    // Ein Vorgang am 16.07. um 00:30 deutscher Zeit (15.07. 22:30 UTC) gehört nicht mehr dazu.
    const lt = e.ok && e.bedingung?.lt;
    expect(new Date("2026-07-15T22:30:00.000Z") < (lt as Date)).toBe(false);
  });

  it("über die Zeitumstellung: der 25.10.2026 hat 25 Stunden", () => {
    expect(zeitraumBedingung("2026-10-25", "2026-10-25")).toEqual({
      ok: true,
      bedingung: { gte: new Date("2026-10-24T22:00:00.000Z"), lt: new Date("2026-10-25T23:00:00.000Z") },
    });
  });

  it("unlesbar = Fehler (die Route antwortet 400 statt 500)", () => {
    for (const [von, bis] of [["abc", null], [null, "2026-13-45"], ["2026-02-31", null], ["10.12.2026", null]] as const) {
      expect(zeitraumBedingung(von, bis)).toEqual({ ok: false, fehler: ZEITRAUM_UNGUELTIG });
    }
  });
});
