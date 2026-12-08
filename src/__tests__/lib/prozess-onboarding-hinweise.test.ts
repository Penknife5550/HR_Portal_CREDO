/**
 * Tests: Hinweise über allen Reitern der Onboarding-Detailseite
 * (src/lib/prozess/onboarding-hinweise.ts, Feinplan Onboarding 3.3).
 */
import { aufzaehlung, onboardingHinweise, type OnboardingHinweisStand } from "@/lib/prozess/onboarding-hinweise";

type Zeile = NonNullable<OnboardingHinweisStand["abteilungen"]>["zeilen"][number];

function zeile(name: string, teil: Partial<Zeile> = {}): Zeile {
  return { departmentName: name, anzeige: { hinweis: null }, nachtrag: null, ...teil };
}

const ROT = (hinweis: string) => ({ anzeige: { hinweis, hinweisTon: "rot" as const } });

function stand(status: string, zeilen: Zeile[], absage?: { moeglich: boolean; stellen: string[] }): OnboardingHinweisStand {
  return { status, abteilungen: { zeilen, ...(absage ? { absage } : {}) } };
}

describe("aufzaehlung", () => {
  it.each([
    [[], ""],
    [["IT"], "IT"],
    [["IT", "Verwaltung"], "IT und Verwaltung"],
    [["IT", "Facility", "Verwaltung"], "IT, Facility und Verwaltung"],
  ])("%j → %s", (namen, text) => expect(aufzaehlung(namen)).toBe(text));
});

describe("onboardingHinweise", () => {
  it("ohne Abteilungsübersicht keine Hinweise", () => {
    expect(onboardingHinweise({ status: "IN_PROGRESS" })).toEqual([]);
    expect(onboardingHinweise({ status: "IN_PROGRESS", abteilungen: null })).toEqual([]);
  });

  it("Wächter (roter Hinweis der Zeile) → kritisch, je Stelle ihr Satz", () => {
    const h = onboardingHinweise(
      stand("REVIEWED", [
        zeile("IT", ROT("Früheste Fälligkeit 10.01.2027 – Stelle noch nicht informiert")),
        zeile("Facility"),
      ]),
    );
    expect(h).toEqual([
      {
        schluessel: "abteilungen-frist",
        ton: "critical",
        titel: "Aufgaben bald fällig – eine Stelle weiß noch nicht Bescheid",
        text: "IT: Früheste Fälligkeit 10.01.2027 – Stelle noch nicht informiert.",
        reiter: "checkliste",
      },
    ]);
  });

  it("ein gelber Hinweis der Zeile ist kein Wächter", () => {
    const h = onboardingHinweise(stand("REVIEWED", [zeile("IT", { anzeige: { hinweis: "Adresse geändert", hinweisTon: "gelb" } })]));
    expect(h).toEqual([]);
  });

  it("mehrere Stellen im Wächter: Zahl im Titel", () => {
    const h = onboardingHinweise(stand("REVIEWED", [zeile("IT", ROT("a")), zeile("Facility", ROT("b"))]));
    expect(h[0].titel).toBe("Aufgaben bald fällig – 2 Stellen wissen noch nicht Bescheid");
    expect(h[0].text).toBe("IT: a. Facility: b.");
  });

  it("Wächter nur wegen offenem Nachtrag: der Titel sagt nicht „weiß nicht Bescheid“", () => {
    const NT = "Früheste Fälligkeit 24.01.2027 – Nachtrag noch nicht gesendet";
    const NI = "Früheste Fälligkeit 24.01.2027 – Stelle noch nicht informiert";
    const titel = (...texte: string[]) =>
      onboardingHinweise(stand("REVIEWED", texte.map((x, i) => zeile(`S${i}`, ROT(x)))))[0].titel;
    expect(titel(NT)).toBe("Aufgaben bald fällig – ein Nachtrag ist noch nicht gesendet");
    expect(titel(NT, NT)).toBe("Aufgaben bald fällig – 2 Nachträge sind noch nicht gesendet");
    expect(titel(NT, NI)).toBe("Aufgaben bald fällig – Stellen noch nicht informiert oder Nachtrag offen");
  });

  it("Wächter vor einem weiteren Hinweis der Zeile: Nachtrag bleibt Nachtrag, ein Schlusspunkt", () => {
    // abteilungsZeilenBauen: „<Wächter> · <Hinweis>“ — etwa nach gescheitertem Versand (Durchsicht Tag 10).
    const NT = "Früheste Fälligkeit 24.01.2027 – Nachtrag noch nicht gesendet · Letzte E-Mail nicht zugestellt (SMTP).";
    const h = onboardingHinweise(stand("REVIEWED", [zeile("IT", ROT(NT))]));
    expect(h[0].titel).toBe("Aufgaben bald fällig – ein Nachtrag ist noch nicht gesendet");
    expect(h[0].text).toBe(`IT: ${NT}`);
  });

  it("Nachtrag offen → info; eine Stelle im Wächter steht nur dort", () => {
    const nachtrag = { anzahl: 2, text: "Nach der Information geändert: …" };
    const h = onboardingHinweise(
      stand("REVIEWED", [
        zeile("IT", { ...ROT("Früheste Fälligkeit … – Nachtrag noch nicht gesendet"), nachtrag }),
        zeile("Facility", { nachtrag }),
        zeile("Verwaltung", { nachtrag }),
      ]),
    );
    expect(h.map((x) => x.schluessel)).toEqual(["abteilungen-frist", "nachtrag"]);
    expect(h[1]).toMatchObject({ ton: "info", text: "Nachtrag noch nicht gesendet an Facility und Verwaltung." });
  });

  it.each(["COMPLETED", "EXPIRED"])("bei %s weder Wächter noch Nachtrag", (status) => {
    const h = onboardingHinweise(stand(status, [zeile("IT", { ...ROT("x"), nachtrag: { anzahl: 1, text: "" } })]));
    expect(h.filter((x) => x.schluessel !== "absage")).toEqual([]);
  });

  it("abgesagt, Absage offen → wait mit den Stellen", () => {
    const h = onboardingHinweise(stand("EXPIRED", [], { moeglich: true, stellen: ["IT", "Verwaltung / Sekretariat"] }));
    expect(h).toEqual([
      {
        schluessel: "absage",
        ton: "wait",
        titel: "Vorgang abgesagt – informierte Stellen wissen es noch nicht",
        text: "Noch ohne Absage: IT und Verwaltung / Sekretariat.",
        reiter: "checkliste",
      },
    ]);
  });

  it("Absage nur bei EXPIRED, nur wenn möglich und mit Stellen", () => {
    expect(onboardingHinweise(stand("EXPIRED", [], { moeglich: false, stellen: ["IT"] }))).toEqual([]);
    expect(onboardingHinweise(stand("EXPIRED", [], { moeglich: true, stellen: [] }))).toEqual([]);
    expect(onboardingHinweise(stand("REVIEWED", [], { moeglich: true, stellen: ["IT"] }))).toEqual([]);
  });

  it("Nachforderung: gelb (zu prüfen) → info, rot (Frist verstrichen) → wait, sonst nichts", () => {
    const mit = (text: string, farbe: string, kurzstand: string | null = "1 von 3 angenommen · Frist 26.09.2026") =>
      onboardingHinweise({ status: "IN_PROGRESS", unterlagen: { pille: { text, farbe }, kurzstand } });
    expect(mit("1 zu prüfen", "gelb")).toEqual([
      {
        schluessel: "nachforderung",
        ton: "info",
        titel: "Nachforderung: 1 zu prüfen",
        text: "1 von 3 angenommen · Frist 26.09.2026",
        reiter: "dokumente",
      },
    ]);
    expect(mit("Frist verstrichen", "rot")[0]).toMatchObject({ ton: "wait", titel: "Nachforderung: Frist verstrichen" });
    expect(mit("1/3", "blau")).toEqual([]);
    // Ohne laufende Nachforderung (kein Kurzstand) nie.
    expect(mit("1 zu prüfen", "gelb", null)).toEqual([]);
  });
});
