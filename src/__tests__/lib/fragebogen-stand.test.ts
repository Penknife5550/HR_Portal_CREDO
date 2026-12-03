/**
 * Statusseite unter dem Fragebogen-Link (U5b, Feinplan 4.5): Was die Seite
 * sagt, muss das Portal sicher wissen — keine Station, die es im Einzelfall
 * gar nicht gibt, kein erster Arbeitstag vor der Pruefung.
 */
import {
  fragebogenEingereicht,
  fragebogenStandBauen,
  fragebogenStandTitel,
  fragebogenStationen,
  type StandQuelle,
} from "@/lib/fragebogen-stand";

const ABGABE = new Date("2026-09-18T09:00:00Z");

function quelle(teil: Partial<StandQuelle> = {}): StandQuelle {
  return {
    status: "SUBMITTED",
    submittedAt: ABGABE,
    reviewedAt: null,
    paketVersendetAm: null,
    vertragsbeginn: new Date("2027-01-01T00:00:00Z"),
    nachforderungFrist: null,
    heute: "2026-09-25",
    ...teil,
  };
}

describe("fragebogenEingereicht", () => {
  it("eigene Abgabe oder HR-Pruefung — nie der Status der Fuehrungskraft", () => {
    expect(fragebogenEingereicht(true, "SUPERVISOR_PENDING")).toBe(true);
    expect(fragebogenEingereicht(false, "SUPERVISOR_SUBMITTED")).toBe(false);
    expect(fragebogenEingereicht(false, "REVIEWED")).toBe(true);
    expect(fragebogenEingereicht(false, "COMPLETED")).toBe(true);
    expect(fragebogenEingereicht(false, "EXPIRED")).toBe(false);
  });
});

describe("fragebogenStandBauen", () => {
  it("vor der Pruefung nennt er keinen ersten Arbeitstag", () => {
    const stand = fragebogenStandBauen(quelle());
    expect(stand.geprueft).toBe(false);
    expect(stand.ersterArbeitstag).toBeNull();
  });

  it("nach der Pruefung: Kalendertag des Vertragsbeginns, Frist als Kalendertag", () => {
    const stand = fragebogenStandBauen(
      quelle({
        status: "REVIEWED",
        reviewedAt: new Date("2026-09-20T08:00:00Z"),
        nachforderungFrist: new Date("2026-10-01T00:00:00Z"),
      }),
    );
    expect(stand.ersterArbeitstag).toBe("2027-01-01");
    expect(stand.nachforderungFrist).toBe("2026-10-01");
    expect(stand.geprueftAm).toBe("2026-09-20T08:00:00.000Z");
  });

  it("Frist der Nachforderung: bis einschliesslich heute offen, danach vorbei", () => {
    const am = (frist: string) =>
      fragebogenStandBauen(quelle({ nachforderungFrist: new Date(`${frist}T00:00:00Z`) })).nachforderungFristVorbei;
    expect(am("2026-09-25")).toBe(false);
    expect(am("2026-09-24")).toBe(true);
    expect(fragebogenStandBauen(quelle()).nachforderungFristVorbei).toBe(false);
  });
});

describe("fragebogenStationen", () => {
  it("vor der Pruefung: eingegangen und „läuft“, sonst nichts", () => {
    const zeilen = fragebogenStationen(fragebogenStandBauen(quelle()));
    expect(zeilen).toEqual([
      { titel: "Fragebogen eingegangen", wert: "am 18.09.2026", zustand: "erledigt" },
      { titel: "Prüfung durch die Personalabteilung", wert: "läuft", zustand: "laeuft" },
    ]);
  });

  it("Unterlagen nur mit versendetem Paket, erster Arbeitstag als Angabe", () => {
    const zeilen = fragebogenStationen(
      fragebogenStandBauen(
        quelle({
          status: "REVIEWED",
          reviewedAt: new Date("2026-09-20T08:00:00Z"),
          paketVersendetAm: new Date("2026-09-21T23:30:00Z"),
        }),
      ),
    );
    expect(zeilen.map((z) => z.titel)).toEqual([
      "Fragebogen eingegangen",
      "Prüfung durch die Personalabteilung",
      "Unterlagen",
      "Erster Arbeitstag",
    ]);
    // 23:30 UTC ist in Berlin schon der naechste Tag.
    expect(zeilen[2].wert).toBe("per E-Mail verschickt am 22.09.2026");
    expect(zeilen[3]).toEqual({ titel: "Erster Arbeitstag", wert: "01.01.2027", zustand: "datum" });
  });

  it("Bestandsakte ohne Zeitstempel: keine Zeile „eingegangen“, eigene Ueberschrift", () => {
    const stand = fragebogenStandBauen(quelle({ status: "REVIEWED", submittedAt: null }));
    expect(fragebogenStationen(stand)[0].titel).toBe("Prüfung durch die Personalabteilung");
    expect(fragebogenStandTitel(stand)).toBe("Ihr Fragebogen liegt bei der Personalabteilung");
    // Ohne Zeitstempel der Pruefung (Bestand) nur „erledigt", ohne Datum.
    expect(fragebogenStationen(stand)[0].wert).toBe("erledigt");
  });
});
