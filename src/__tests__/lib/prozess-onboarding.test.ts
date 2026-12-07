/**
 * Adapter Onboarding → Prozess-Stand (Feinplan Onboarding, Tag 1).
 *
 * Jede Lage aus Abschnitt 3.2 als Fall, dazu die Regeln des Adapters und die
 * GEGENPROBE: Jede Handlung, die der Adapter einer Rolle anbietet, nimmt die
 * Route auch an — gelesen aus denselben reinen Regeln, die die Routen lesen
 * (`onboarding-status-wechsel.ts`, `onboarding-spuren.ts`,
 * `abteilungsaufgaben.ts`).
 */

import type { DetailData } from "@/app/(portal)/vorgaenge/onboarding/[id]/typen";
import { TABS } from "@/app/(portal)/vorgaenge/onboarding/[id]/typen";
import { ONBOARDING_ENDSTATUS, type AbteilungsZeile } from "@/lib/abteilungsaufgaben";
import { darfMitarbeiterSchreiben, istHrStatus, vorgesetzteAbgesendet } from "@/lib/onboarding-spuren";
import {
  NUR_LEITUNG_STATUS,
  istHrStatusWechsel,
  statusWechselGesperrt,
} from "@/lib/onboarding-status-wechsel";
import {
  AKTION_RECHT,
  DIENSTBEGINN_WARN_TAGE,
  NUR_LEITUNG_SATZ,
  ONBOARDING_PILLE,
  ONBOARDING_SCHRITT_REITER,
  dienstbeginnTageText,
  fragebogenLinkAbgelaufen,
  modalitaetenLinkAbgelaufen,
  onboardingLage,
  onboardingMenue,
  onboardingPille,
  onboardingProzessStand,
  type OnboardingAktion,
  type OnboardingLage,
  type OnboardingRechte,
  type OnboardingStand,
} from "@/lib/prozess/onboarding";
import { BEI_NAME, parallelAktiv, schrittKurzform, type ProzessStand } from "@/lib/prozess/prozess-stand";

const JETZT = new Date("2026-12-07T10:00:00Z");
const GESTERN = "2026-12-06T10:00:00.000Z";
const MORGEN = "2026-12-08T10:00:00.000Z";
const IN_ZEHN_TAGEN = "2026-12-17T10:00:00.000Z";

const LEITUNG: OnboardingRechte = { bearbeiten: true, pruefenUndAbschliessen: true, exportieren: true };
const SACHBEARBEITUNG: OnboardingRechte = { bearbeiten: true, pruefenUndAbschliessen: false, exportieren: true };
const EINRICHTUNGSLEITUNG: OnboardingRechte = { bearbeiten: false, pruefenUndAbschliessen: false, exportieren: true };
const NUR_LESEN: OnboardingRechte = { bearbeiten: false, pruefenUndAbschliessen: false, exportieren: false };
const ROLLEN = { LEITUNG, SACHBEARBEITUNG, EINRICHTUNGSLEITUNG, NUR_LESEN };

type Zeile = NonNullable<OnboardingStand["abteilungen"]>["zeilen"][number];

function zeile(opts: { informiert?: boolean; waechter?: boolean } = {}): Zeile {
  return {
    link: opts.informiert ? { sentAt: GESTERN } : null,
    anzeige: {
      status: opts.informiert ? "VERSENDET" : "NICHT_INFORMIERT",
      text: "",
      farbe: "grau",
      zusatz: null,
      hinweis: opts.waechter ? "Früheste Fälligkeit 09.12.2026 – Stelle noch nicht informiert" : null,
      ...(opts.waechter ? { hinweisTon: "rot" as const } : {}),
    } as AbteilungsZeile["anzeige"],
  };
}

function stand(over: Partial<OnboardingStand> = {}): OnboardingStand {
  return {
    status: "INVITED",
    invitedAt: "2026-11-25T09:00:00.000Z",
    tokenExpiresAt: "2026-12-25T09:00:00.000Z",
    submittedAt: null,
    supervisorSubmittedAt: null,
    supervisorToken: null,
    supervisorEmail: null,
    supervisorTokenExpiresAt: null,
    supervisorLinkSentAt: null,
    reviewedAt: null,
    completedAt: null,
    lastEmployeeReminderAt: null,
    fragebogenFortschritt: { position: 0, total: 10 },
    personalData: { isComplete: false, currentStep: 0 },
    supervisorData: null,
    checklistItems: [],
    abteilungen: null,
    ...over,
  };
}

// ---- Bausteine der Lagen ----
const LINK = {
  supervisorToken: "tok-fk",
  supervisorEmail: "fk@beispiel.invalid",
  supervisorTokenExpiresAt: IN_ZEHN_TAGEN,
  supervisorLinkSentAt: "2026-12-01T08:00:00.000Z",
};
const LINK_ABGELAUFEN = { ...LINK, supervisorTokenExpiresAt: GESTERN };
const FB_AB = {
  submittedAt: "2026-12-03T12:00:00.000Z",
  personalData: { isComplete: true, currentStep: 9 },
  fragebogenFortschritt: { position: 10, total: 10 },
};
const MOD_AB = {
  supervisorSubmittedAt: "2026-12-04T12:00:00.000Z",
  supervisorData: { isComplete: true, currentStep: 4, vertragsbeginn: "2027-01-15" },
};
const OFFEN = { isCompleted: false };
const ERLEDIGT = { isCompleted: true };

/** Ein Vorgang je Lage, dazu Varianten, die sonst nur Altbestand oder Handeingriffe erzeugen. */
const LAGEN_PROBEN: Array<{ name: string; s: OnboardingStand; lage: OnboardingLage }> = [
  { name: "neu, kein Link", s: stand(), lage: "link-fehlt" },
  { name: "Fragebogen-Link abgelaufen, kein Modalitäten-Link", s: stand({ tokenExpiresAt: GESTERN }), lage: "fragebogen-link-abgelaufen" },
  { name: "Fragebogen-Link abgelaufen, Modalitäten eingereicht", s: stand({ status: "IN_PROGRESS", tokenExpiresAt: GESTERN, ...LINK, ...MOD_AB }), lage: "fragebogen-link-abgelaufen" },
  { name: "Fragebogen-Link abgelaufen, Modalitäten-Link gültig", s: stand({ status: "IN_PROGRESS", tokenExpiresAt: GESTERN, ...LINK }), lage: "fragebogen-link-abgelaufen" },
  { name: "Modalitäten-Link ohne Ablaufdatum", s: stand({ status: "IN_PROGRESS", ...LINK, supervisorTokenExpiresAt: null }), lage: "link-abgelaufen" },
  { name: "Fragebogen begonnen, kein Link", s: stand({ status: "IN_PROGRESS", fragebogenFortschritt: { position: 4, total: 10 } }), lage: "link-fehlt" },
  { name: "Link abgelaufen, beide offen", s: stand({ status: "INVITED", ...LINK_ABGELAUFEN }), lage: "link-abgelaufen" },
  { name: "Link abgelaufen, Fragebogen eingereicht", s: stand({ status: "SUPERVISOR_PENDING", ...LINK_ABGELAUFEN, ...FB_AB }), lage: "link-abgelaufen" },
  { name: "beide offen", s: stand({ status: "IN_PROGRESS", ...LINK, fragebogenFortschritt: { position: 7, total: 10 }, supervisorData: { isComplete: false, currentStep: 1 } }), lage: "beide-offen" },
  { name: "nur Fragebogen offen", s: stand({ status: "IN_PROGRESS", ...LINK, ...MOD_AB }), lage: "fragebogen-offen" },
  { name: "nur Fragebogen offen, Link abgelaufen", s: stand({ status: "IN_PROGRESS", ...LINK_ABGELAUFEN, ...MOD_AB }), lage: "fragebogen-offen" },
  { name: "nur Modalitäten offen", s: stand({ status: "SUPERVISOR_PENDING", ...LINK, ...FB_AB }), lage: "modalitaeten-offen" },
  { name: "nur Modalitäten offen, Fragebogen-Link längst abgelaufen", s: stand({ status: "SUPERVISOR_PENDING", ...LINK, ...FB_AB, tokenExpiresAt: GESTERN }), lage: "modalitaeten-offen" },
  { name: "bereit zur Prüfung", s: stand({ status: "SUPERVISOR_SUBMITTED", ...LINK, ...FB_AB, ...MOD_AB, checklistItems: [OFFEN] }), lage: "pruefen" },
  { name: "bereit zur Prüfung ohne Link (Ehrenamt)", s: stand({ status: "SUBMITTED", ...FB_AB }), lage: "pruefen" },
  { name: "Altfall: nur isComplete", s: stand({ status: "SUPERVISOR_SUBMITTED", ...LINK, personalData: { isComplete: true, currentStep: 9 }, supervisorData: { isComplete: true, currentStep: 4 } }), lage: "pruefen" },
  {
    name: "geprüft, Checkliste offen",
    s: stand({
      status: "REVIEWED",
      ...LINK,
      ...FB_AB,
      ...MOD_AB,
      reviewedAt: "2026-12-05T08:00:00.000Z",
      checklistItems: [ERLEDIGT, OFFEN, OFFEN],
      abteilungen: { zeilen: [zeile(), zeile({ informiert: true })], informierbar: 1, gesperrt: null },
    }),
    lage: "checkliste",
  },
  {
    name: "geprüft, Checkliste offen, alle informiert",
    s: stand({
      status: "REVIEWED",
      ...LINK,
      ...FB_AB,
      ...MOD_AB,
      reviewedAt: "2026-12-05T08:00:00.000Z",
      checklistItems: [OFFEN],
      abteilungen: { zeilen: [zeile({ informiert: true })], informierbar: 0, gesperrt: null },
    }),
    lage: "checkliste",
  },
  {
    name: "geprüft, Checkliste erledigt",
    s: stand({ status: "REVIEWED", ...LINK, ...FB_AB, ...MOD_AB, reviewedAt: "2026-12-05T08:00:00.000Z", checklistItems: [ERLEDIGT, { isCompleted: true, entfaelltAm: GESTERN }] }),
    lage: "abschluss",
  },
  { name: "geprüft, leere Checkliste", s: stand({ status: "REVIEWED", ...FB_AB, reviewedAt: "2026-12-05T08:00:00.000Z" }), lage: "abschluss" },
  {
    name: "geprüft, nur entfallene Aufgaben",
    s: stand({ status: "REVIEWED", ...FB_AB, reviewedAt: "2026-12-05T08:00:00.000Z", checklistItems: [{ isCompleted: true, entfaelltAm: GESTERN }] }),
    lage: "abschluss",
  },
  {
    name: "abgeschlossen",
    s: stand({ status: "COMPLETED", ...LINK, ...FB_AB, ...MOD_AB, reviewedAt: "2026-12-05T08:00:00.000Z", completedAt: GESTERN, checklistItems: [ERLEDIGT] }),
    lage: "abgeschlossen",
  },
  {
    name: "abgeschlossen mit offener Checkliste",
    s: stand({ status: "COMPLETED", ...FB_AB, reviewedAt: "2026-12-05T08:00:00.000Z", completedAt: GESTERN, checklistItems: [ERLEDIGT, OFFEN] }),
    lage: "abgeschlossen",
  },
];

/** EXPIRED aus jeder Lage — HR kann jederzeit absagen. */
const ABGESAGT_PROBEN = LAGEN_PROBEN.filter((p) => p.lage !== "abgeschlossen").map((p) => ({
  name: `abgesagt aus „${p.name}“`,
  s: { ...p.s, status: "EXPIRED" },
  lage: "abgesagt" as const,
}));

const PROBEN = [...LAGEN_PROBEN, ...ABGESAGT_PROBEN];

function prozess(s: OnboardingStand, rechte: OnboardingRechte = LEITUNG): ProzessStand<OnboardingAktion> {
  return onboardingProzessStand(s, rechte, JETZT);
}

function angeboten(s: OnboardingStand, rechte: OnboardingRechte): OnboardingAktion[] {
  const j = prozess(s, rechte).jetztDran;
  return [j?.aktion, j?.nebenAktion, ...onboardingMenue(s, rechte, JETZT)].filter(
    (a): a is OnboardingAktion => Boolean(a),
  );
}

const status = (p: ProzessStand) => Object.fromEntries(p.schritte.map((x) => [x.key, x.status]));

// =============================================
// Lagen
// =============================================

describe("Lagen (Feinplan 3.2)", () => {
  it.each(PROBEN.map((p) => [p.name, p] as const))("%s", (_name, p) => {
    expect(onboardingLage(p.s, JETZT)).toBe(p.lage);
  });

  it("jede Lage kommt in den Proben vor", () => {
    const vorhanden = new Set(PROBEN.map((p) => p.lage));
    for (const lage of Object.keys(ONBOARDING_PILLE)) expect(vorhanden).toContain(lage);
  });

  it("die sechs Schritte in fester Reihenfolge", () => {
    expect(prozess(stand()).schritte.map((x) => x.titel)).toEqual([
      "Einladung",
      "Fragebogen",
      "Modalitäten",
      "Prüfen",
      "Checkliste",
      "Abschluss",
    ]);
  });
});

describe("Kein Modalitäten-Link", () => {
  const p = prozess(stand({ status: "IN_PROGRESS", fragebogenFortschritt: { position: 4, total: 10 } }));

  it("HR sendet den Link; beide Spuren laufen", () => {
    expect(p.jetztDran).toMatchObject({
      satz: "Modalitäten-Link an die Führungskraft senden",
      bei: "HR",
      unterzeile: "Fragebogen 4/10",
      aktion: "modalitaeten-link-senden",
    });
    expect(status(p)).toMatchObject({ fragebogen: "aktiv", modalitaeten: "aktiv", pruefen: "kommend" });
  });

  it("Schritt Modalitäten: „kein Link“, bei HR", () => {
    const mod = p.schritte.find((x) => x.key === "modalitaeten")!;
    expect(mod).toMatchObject({ notiz: "kein Link", zustaendig: "HR" });
    expect(p.schritte.find((x) => x.key === "fragebogen")!.fortschritt).toBe("4/10");
  });

  it("ohne begonnenen Fragebogen sagt die Unterzeile das", () => {
    expect(prozess(stand()).jetztDran?.unterzeile).toBe("Fragebogen noch nicht begonnen");
  });
});

describe("Link abgelaufen", () => {
  it("HR sendet einen neuen; Unterzeile nennt Adresse und Ablauf", () => {
    const p = prozess(stand({ status: "SUPERVISOR_PENDING", ...LINK_ABGELAUFEN, ...FB_AB }));
    expect(p.jetztDran).toMatchObject({
      satz: "Modalitäten-Link ist abgelaufen – neuen senden",
      bei: "HR",
      aktion: "modalitaeten-link-neu-senden",
    });
    expect(p.jetztDran?.unterzeile).toBe(
      "Link an fk@beispiel.invalid abgelaufen am 06.12.2026 · Fragebogen eingereicht am 03.12.2026",
    );
    expect(p.schritte.find((x) => x.key === "modalitaeten")!.notiz).toBe("Link abgelaufen");
    expect(status(p)).toMatchObject({ fragebogen: "erledigt", modalitaeten: "aktiv" });
  });

  it("ein Link ohne Ablaufdatum gilt als abgelaufen — wie `validateSupervisorToken`", () => {
    const s = stand({ status: "IN_PROGRESS", ...LINK, supervisorTokenExpiresAt: null });
    expect(onboardingLage(s, JETZT)).toBe("link-abgelaufen");
    expect(prozess(s).jetztDran?.aktion).toBe("modalitaeten-link-neu-senden");
    expect(onboardingMenue(s, LEITUNG, JETZT)).not.toContain("modalitaeten-link-kopieren");
  });

  it("Ablauf genau jetzt gilt noch (wie die Gates: `ablauf < jetzt`)", () => {
    expect(onboardingLage(stand({ status: "IN_PROGRESS", ...LINK, supervisorTokenExpiresAt: JETZT.toISOString() }), JETZT)).toBe("beide-offen");
    expect(fragebogenLinkAbgelaufen({ tokenExpiresAt: JETZT.toISOString() }, JETZT)).toBe(false);
    expect(modalitaetenLinkAbgelaufen({ supervisorToken: "t", supervisorTokenExpiresAt: GESTERN }, JETZT)).toBe(true);
    expect(modalitaetenLinkAbgelaufen({ supervisorToken: null, supervisorTokenExpiresAt: null }, JETZT)).toBe(false);
  });
});

describe("Spuren", () => {
  it("beide offen: wartet auf Person und Führungskraft, mit Stand beider Spuren", () => {
    const p = prozess(stand({ status: "IN_PROGRESS", ...LINK, fragebogenFortschritt: { position: 7, total: 10 }, supervisorData: { isComplete: false, currentStep: 1 } }));
    expect(p.jetztDran).toEqual({
      satz: "Wartet auf Fragebogen und Modalitäten",
      bei: "PERSON_UND_FUEHRUNGSKRAFT",
      unterzeile: "Fragebogen 7/10 · Modalitäten Schritt 2 von 5",
    });
    expect(p.schritte.find((x) => x.key === "modalitaeten")!.fortschritt).toBe("2/5");
  });

  it("nur Fragebogen offen: bei der Person, mit Einladung und letzter Erinnerung", () => {
    const p = prozess(stand({ status: "IN_PROGRESS", ...LINK, ...MOD_AB, lastEmployeeReminderAt: "2026-12-03T06:00:00.000Z" }));
    expect(p.jetztDran).toMatchObject({ satz: "Wartet auf den Fragebogen", bei: "PERSON" });
    expect(p.jetztDran?.unterzeile).toBe(
      "Fragebogen noch nicht begonnen · seit 12 Tagen eingeladen · zuletzt erinnert am 03.12.2026",
    );
    expect(p.jetztDran?.aktion).toBeUndefined();
    expect(status(p)).toMatchObject({ fragebogen: "aktiv", modalitaeten: "erledigt" });
  });

  it("nur Modalitäten offen: bei der Führungskraft, mit Adresse und Versanddatum", () => {
    const p = prozess(stand({ status: "SUPERVISOR_PENDING", ...LINK, ...FB_AB }));
    expect(p.jetztDran).toMatchObject({
      satz: "Wartet auf die Modalitäten",
      bei: "FUEHRUNGSKRAFT",
      unterzeile: "Link an fk@beispiel.invalid seit 01.12.2026 · Modalitäten noch nicht begonnen",
    });
    expect(status(p)).toMatchObject({ fragebogen: "erledigt", modalitaeten: "aktiv" });
  });

  it("Modalitäten hängen nicht am Fragebogen: mit offenem Fragebogen kann der Link gesendet werden", () => {
    expect(angeboten(stand(), LEITUNG)).toContain("modalitaeten-link-senden");
  });

  it("Altfall „isComplete ohne Zeitstempel“ zählt als eingereicht", () => {
    const s = stand({ status: "SUPERVISOR_SUBMITTED", ...LINK, personalData: { isComplete: true, currentStep: 9 }, supervisorData: { isComplete: true, currentStep: 4 } });
    expect(status(prozess(s))).toMatchObject({ fragebogen: "erledigt", modalitaeten: "erledigt", pruefen: "aktiv" });
  });

  it("ein Link-Status allein entscheidet nichts: SUPERVISOR_SUBMITTED ohne Zeitstempel ist keine Prüfung", () => {
    const s = stand({ status: "SUPERVISOR_SUBMITTED", ...LINK });
    expect(onboardingLage(s, JETZT)).toBe("beide-offen");
  });
});

describe("Parallel heißt beide Spuren, sonst nichts", () => {
  it("Fragebogen und Modalitäten nennen sich gegenseitig", () => {
    const p = prozess(stand());
    expect(p.schritte.find((x) => x.key === "fragebogen")!.parallelZu).toBe("modalitaeten");
    expect(p.schritte.find((x) => x.key === "modalitaeten")!.parallelZu).toBe("fragebogen");
    expect(p.schritte.filter((x) => x.parallelZu).map((x) => x.key)).toEqual(["fragebogen", "modalitaeten"]);
  });

  it("parallel genau dann, wenn beide Spuren offen sind und der Vorgang in den Spuren steht", () => {
    for (const { name, s, lage } of PROBEN) {
      const p = prozess(s);
      // Beide Spuren aktiv — das gibt es nur in den Lagen der Spuren.
      const beideOffen = p.schritte[1].status === "aktiv" && p.schritte[2].status === "aktiv";
      if (beideOffen) {
        expect({ name, lage }).toEqual({
          name,
          lage: expect.stringMatching(/^(fragebogen-link-abgelaufen|link-fehlt|link-abgelaufen|beide-offen)$/),
        });
      }
      expect({ name, parallel: parallelAktiv(p) !== null }).toEqual({ name, parallel: beideOffen });
      if (parallelAktiv(p)) expect(parallelAktiv(p)).toEqual([1, 2]);
    }
  });

  it("Prüfen und Checkliste sind nie gleichzeitig aktiv; höchstens zwei aktive Schritte", () => {
    for (const { name, s } of PROBEN) {
      const p = prozess(s);
      const aktiv = p.schritte.filter((x) => x.status === "aktiv").map((x) => x.key);
      expect({ name, beide: aktiv.includes("pruefen") && aktiv.includes("checkliste") }).toEqual({ name, beide: false });
      expect({ name, ok: aktiv.length <= 2 }).toEqual({ name, ok: true });
      if (aktiv.length === 2) expect({ name, aktiv }).toEqual({ name, aktiv: ["fragebogen", "modalitaeten"] });
    }
  });

  it("die Kurzform nennt beide parallelen Schritte", () => {
    expect(schrittKurzform(prozess(stand()))).toBe("Schritte 2 und 3 von 6 · Fragebogen, Modalitäten");
    expect(schrittKurzform(prozess(stand({ status: "SUPERVISOR_PENDING", ...LINK, ...FB_AB })))).toBe(
      "Schritt 3 von 6 · Modalitäten",
    );
  });
});

describe("Prüfen", () => {
  const bereit = stand({ status: "SUPERVISOR_SUBMITTED", ...LINK, ...FB_AB, ...MOD_AB, offeneNachweise: 2 });

  it("Leitung: Knopf „pruefen“, offene Nachweise als Zahl", () => {
    expect(prozess(bereit).jetztDran).toMatchObject({
      satz: "Angaben und Dokumente prüfen",
      bei: "HR",
      unterzeile: "2 offene Nachweise",
      aktion: "pruefen",
    });
    expect(prozess({ ...bereit, offeneNachweise: 1 }).jetztDran?.unterzeile).toBe("1 offener Nachweis");
    expect(prozess({ ...bereit, offeneNachweise: 0 }).jetztDran?.unterzeile).toBeUndefined();
  });

  it("Sachbearbeitung: derselbe Satz ohne Knopf, mit „Personalleitung“ (F2)", () => {
    const j = prozess(bereit, SACHBEARBEITUNG).jetztDran!;
    expect(j.aktion).toBeUndefined();
    expect(j.unterzeile).toBe(`2 offene Nachweise · ${NUR_LEITUNG_SATZ}`);
    expect(prozess({ ...bereit, offeneNachweise: 0 }, SACHBEARBEITUNG).jetztDran?.unterzeile).toBe(NUR_LEITUNG_SATZ);
  });

  it("ohne Link: Modalitäten übersprungen, der Link lässt sich im Menü noch senden", () => {
    const s = stand({ status: "SUBMITTED", ...FB_AB });
    expect(status(prozess(s))).toMatchObject({ modalitaeten: "uebersprungen", pruefen: "aktiv" });
    expect(prozess(s).schritte[2].notiz).toBe("kein Link");
    expect(onboardingMenue(s, LEITUNG, JETZT)).toContain("modalitaeten-link-senden");
  });
});

describe("Checkliste und Abschluss", () => {
  const geprueft = (over: Partial<OnboardingStand>) =>
    stand({ status: "REVIEWED", ...LINK, ...FB_AB, ...MOD_AB, reviewedAt: "2026-12-05T08:00:00.000Z", ...over });

  it("Checkliste offen: aktiv mit Stand, Knopf „Abteilungen informieren“, wenn jemand informierbar ist", () => {
    const p = prozess(
      geprueft({
        checklistItems: [ERLEDIGT, OFFEN, OFFEN],
        abteilungen: { zeilen: [zeile(), zeile(), zeile({ informiert: true })], informierbar: 2, gesperrt: null },
      }),
    );
    expect(status(p)).toMatchObject({ pruefen: "erledigt", checkliste: "aktiv", abschluss: "kommend" });
    expect(p.schritte.find((x) => x.key === "checkliste")!.fortschritt).toBe("1/3");
    expect(p.jetztDran).toMatchObject({
      satz: "Checkliste abarbeiten",
      unterzeile: "2 Stellen noch nicht informiert",
      aktion: "abteilungen-informieren",
    });
  });

  it("alle informiert oder Versand gesperrt: „Zur Checkliste“", () => {
    const alle = prozess(geprueft({ checklistItems: [OFFEN], abteilungen: { zeilen: [zeile({ informiert: true })], informierbar: 0, gesperrt: null } }));
    expect(alle.jetztDran).toMatchObject({ unterzeile: "Alle Stellen informiert", aktion: "zur-checkliste" });

    const gesperrt = prozess(
      geprueft({
        checklistItems: [OFFEN],
        abteilungen: { zeilen: [zeile()], informierbar: 1, gesperrt: { grund: "VERTRAGSBEGINN_FEHLT", text: "Vertragsbeginn fehlt." } },
      }),
    );
    expect(gesperrt.jetztDran).toMatchObject({
      unterzeile: "1 Stelle noch nicht informiert · Vertragsbeginn fehlt.",
      aktion: "zur-checkliste",
    });
  });

  it("ohne Bearbeitungsrecht nie „Abteilungen informieren“", () => {
    const s = geprueft({ checklistItems: [OFFEN], abteilungen: { zeilen: [zeile()], informierbar: 1, gesperrt: null } });
    expect(prozess(s, EINRICHTUNGSLEITUNG).jetztDran?.aktion).toBe("zur-checkliste");
    expect(onboardingMenue(s, EINRICHTUNGSLEITUNG, JETZT)).not.toContain("abteilungen-informieren");
  });

  it("Abschluss erst nach der Prüfung (Befund 5): Checkliste erledigt vor REVIEWED macht ihn nicht aktiv", () => {
    const s = stand({ status: "SUPERVISOR_SUBMITTED", ...LINK, ...FB_AB, ...MOD_AB, checklistItems: [ERLEDIGT] });
    expect(status(prozess(s))).toMatchObject({ pruefen: "aktiv", checkliste: "kommend", abschluss: "kommend" });
  });

  it("leere Checkliste: der Abschluss wird nach der Prüfung aktiv (früher nie)", () => {
    const p = prozess(geprueft({ checklistItems: [] }));
    expect(status(p)).toMatchObject({ checkliste: "erledigt", abschluss: "aktiv" });
    expect(p.jetztDran).toMatchObject({ satz: "Vorgang abschließen", aktion: "abschliessen" });
  });

  it("Abschluss: laufende Nachforderung als Satz; Sachbearbeitung ohne Knopf", () => {
    const s = geprueft({ checklistItems: [ERLEDIGT], unterlagen: { laufend: { id: "n1" } } });
    expect(prozess(s).jetztDran?.unterzeile).toBe("Eine laufende Nachforderung verhindert den Abschluss nicht.");
    const sb = prozess(s, SACHBEARBEITUNG).jetztDran!;
    expect(sb.aktion).toBeUndefined();
    expect(sb.unterzeile).toBe(`Eine laufende Nachforderung verhindert den Abschluss nicht. · ${NUR_LEITUNG_SATZ}`);
  });

  it("mit offener Checkliste steht „Abschließen“ im Menü (die Route verlangt nur REVIEWED)", () => {
    const s = geprueft({ checklistItems: [OFFEN] });
    expect(onboardingMenue(s, LEITUNG, JETZT)).toContain("abschliessen");
    expect(onboardingMenue(s, SACHBEARBEITUNG, JETZT)).not.toContain("abschliessen");
  });

  it("abgeschlossen: alles erledigt, kein „Jetzt dran“; offene Checkliste heißt „übersprungen“ mit Zahl", () => {
    const p = prozess(stand({ status: "COMPLETED", ...LINK, ...FB_AB, ...MOD_AB, reviewedAt: GESTERN, completedAt: GESTERN, checklistItems: [ERLEDIGT] }));
    expect(p.ende).toBe("abgeschlossen");
    expect(p.jetztDran).toBeNull();
    expect(p.schritte.every((x) => x.status === "erledigt")).toBe(true);
    expect(p.schritte[5].datum).toBe(GESTERN);

    const offen = prozess(stand({ status: "COMPLETED", ...FB_AB, reviewedAt: GESTERN, completedAt: GESTERN, checklistItems: [ERLEDIGT, OFFEN] }));
    expect(offen.schritte.find((x) => x.key === "checkliste")).toMatchObject({ status: "uebersprungen", notiz: "1 offen" });
  });
});

describe("Abgesagt (EXPIRED) aus jeder Lage", () => {
  it.each(ABGESAGT_PROBEN.map((p) => [p.name, p] as const))("%s", (_name, { s }) => {
    const p = prozess(s);
    expect(p.ende).toBe("abgebrochen");
    expect(p.jetztDran).toBeNull();
    expect(p.schritte.some((x) => x.status === "aktiv")).toBe(false);
    expect(p.schritte.some((x) => x.status === "uebersprungen")).toBe(false);
    const menue = onboardingMenue(s, LEITUNG, JETZT);
    expect(menue).not.toContain("absagen");
    expect(menue).not.toContain("modalitaeten-link-senden");
    expect(menue).not.toContain("modalitaeten-link-neu-senden");
    expect(menue).not.toContain("fragebogen-link-kopieren");
    expect(menue).not.toContain("abteilungen-informieren");
    expect(onboardingPille(s, JETZT)).toEqual({ text: "Abgesagt", ton: "neutral" });
  });

  it("aus REVIEWED abgesagt: Prüfen bleibt erledigt", () => {
    const s = stand({ status: "EXPIRED", ...FB_AB, reviewedAt: GESTERN, checklistItems: [ERLEDIGT] });
    expect(status(prozess(s))).toMatchObject({ fragebogen: "erledigt", pruefen: "erledigt", checkliste: "erledigt", abschluss: "kommend" });
  });
});

// =============================================
// Katalog
// =============================================

describe("Katalog: Pille", () => {
  it("jede Lage hat Text und Ton", () => {
    for (const [lage, pille] of Object.entries(ONBOARDING_PILLE)) {
      expect({ lage, ok: pille.text.length > 0 }).toEqual({ lage, ok: true });
    }
  });

  it("Texte nach Feinplan 3.4", () => {
    expect(onboardingPille(stand(), JETZT)).toEqual({ text: "Modalitäten-Link offen", ton: "info" });
    expect(onboardingPille(stand({ status: "SUPERVISOR_PENDING", ...LINK, ...FB_AB }), JETZT)).toEqual({
      text: "Wartet auf Führungskraft",
      ton: "wait",
    });
    expect(onboardingPille(stand({ status: "COMPLETED", ...FB_AB }), JETZT)).toEqual({ text: "Abgeschlossen", ton: "ok" });
  });

  it("wer dran ist, sagen Pille, aktive Schritte und „Jetzt dran“ übereinstimmend", () => {
    const ZUSTAENDIG: Record<string, string[]> = {
      HR: ["HR"],
      PERSON: ["Person"],
      FUEHRUNGSKRAFT: ["Führungskraft"],
      PERSON_UND_FUEHRUNGSKRAFT: ["Person", "Führungskraft"],
    };
    for (const { name, s } of PROBEN) {
      const p = prozess(s);
      const pille = onboardingPille(s, JETZT);
      const aktiv = p.schritte.filter((x) => x.status === "aktiv");
      // Ohne „Jetzt dran“ ist kein Schritt aktiv — und umgekehrt.
      expect({ name, aktiv: aktiv.length > 0 }).toEqual({ name, aktiv: p.jetztDran !== null });
      if (p.jetztDran) {
        // Wer dran ist, hat einen aktiven Schritt.
        for (const wer of ZUSTAENDIG[p.jetztDran.bei]) {
          expect({ name, wer, da: aktiv.some((x) => x.zustaendig === wer) }).toEqual({ name, wer, da: true });
        }
        expect(BEI_NAME[p.jetztDran.bei]).toBeTruthy();
      }
      // „wait“ heißt: Es wartet auf jemand anderen als HR.
      expect({ name, wartet: pille.ton === "wait" }).toEqual({
        name,
        wartet: p.jetztDran !== null && p.jetztDran.bei !== "HR",
      });
    }
  });
});

// =============================================
// Gegenprobe: was angeboten wird, nimmt die Route an
// =============================================

/**
 * Nimmt die Route die Handlung an? Je Handlung die Bedingung der Route, aus
 * denselben reinen Regeln, die die Route liest.
 */
function routeNimmtAn(aktion: OnboardingAktion, s: OnboardingStand, rechte: OnboardingRechte): boolean {
  switch (aktion) {
    // PATCH /api/onboarding/[id]
    case "pruefen":
    case "abschliessen":
    case "absagen": {
      const ziel = aktion === "pruefen" ? "REVIEWED" : aktion === "abschliessen" ? "COMPLETED" : "EXPIRED";
      const rolle = NUR_LEITUNG_STATUS.includes(ziel) ? rechte.pruefenUndAbschliessen : rechte.bearbeiten;
      return rolle && istHrStatusWechsel(ziel) && statusWechselGesperrt(s, ziel, JETZT) === null;
    }
    // POST /api/onboarding/[id]/supervisor-link: 409 bei HR-Status und nach Abgabe der Modalitaeten.
    case "modalitaeten-link-senden":
    case "modalitaeten-link-neu-senden":
      return rechte.bearbeiten && !istHrStatus(s.status) && !vorgesetzteAbgesendet(s);
    // POST /api/onboarding/[id]/fragebogen-link: 409, sobald die Person nicht mehr schreiben darf.
    case "fragebogen-link-neu-senden":
      return rechte.bearbeiten && darfMitarbeiterSchreiben(s);
    // POST /api/onboarding/[id]/abteilungen: kein Endstatus, keine Versandsperre, jemand informierbar.
    case "abteilungen-informieren":
      return (
        rechte.bearbeiten &&
        !(ONBOARDING_ENDSTATUS as readonly string[]).includes(s.status) &&
        !s.abteilungen?.gesperrt &&
        (s.abteilungen?.informierbar ?? 0) > 0
      );
    // GET /api/onboarding/[id]/export: EXPORT_ROLES.
    case "csv-export":
      return rechte.exportieren;
    // Ohne Aufruf (Kopieren, Reiterwechsel).
    case "fragebogen-link-kopieren":
    case "modalitaeten-link-kopieren":
    case "zur-checkliste":
      return true;
  }
}

describe("Gegenprobe gegen die Routen", () => {
  it("jede angebotene Handlung nimmt die Route an — in jeder Lage, für jede Rolle", () => {
    for (const { name, s } of PROBEN) {
      for (const [rolle, rechte] of Object.entries(ROLLEN)) {
        for (const aktion of angeboten(s, rechte)) {
          expect({ name, rolle, aktion, an: routeNimmtAn(aktion, s, rechte) }).toEqual({ name, rolle, aktion, an: true });
        }
      }
    }
  });

  it("was die Route der Leitung erlaubt, wird auch angeboten (Prüfen, Abschließen, Absagen, Link)", () => {
    for (const { name, s } of PROBEN) {
      const da = new Set(angeboten(s, LEITUNG));
      for (const aktion of ["pruefen", "abschliessen", "absagen"] as const) {
        if (aktion === "absagen" && s.status === "COMPLETED") continue; // bewusst nicht angeboten (Dienst angetreten)
        expect({ name, aktion, da: da.has(aktion) }).toEqual({ name, aktion, da: routeNimmtAn(aktion, s, LEITUNG) });
      }
      // Ein Link, der etwas Neues bewirkt: Die Route nimmt an UND es gibt keinen gueltigen.
      const ohneGueltigen = !s.supervisorToken || modalitaetenLinkAbgelaufen(s, JETZT);
      const link = routeNimmtAn("modalitaeten-link-senden", s, LEITUNG) && ohneGueltigen;
      expect({ name, link: da.has("modalitaeten-link-senden") || da.has("modalitaeten-link-neu-senden") }).toEqual({ name, link });
      // Neuer Fragebogen-Link (F11): angeboten genau dann, wenn die Route ihn annimmt.
      const fb = routeNimmtAn("fragebogen-link-neu-senden", s, LEITUNG);
      expect({ name, fb: da.has("fragebogen-link-neu-senden") }).toEqual({ name, fb });
    }
  });

  it("„senden“ nur ohne Link, „neu senden“ nur mit abgelaufenem Link (dann erzeugt die Route einen neuen)", () => {
    for (const { name, s } of PROBEN) {
      const da = angeboten(s, LEITUNG);
      if (da.includes("modalitaeten-link-senden")) expect({ name, token: s.supervisorToken }).toEqual({ name, token: null });
      if (da.includes("modalitaeten-link-neu-senden")) {
        expect({ name, tot: Boolean(s.supervisorToken) && modalitaetenLinkAbgelaufen(s, JETZT) }).toEqual({ name, tot: true });
      }
    }
  });

  it("jede Handlung hat genau einen Ort", () => {
    for (const { name, s } of PROBEN) {
      for (const rechte of Object.values(ROLLEN)) {
        const alle = angeboten(s, rechte);
        expect({ name, doppelt: alle.length - new Set(alle).size }).toEqual({ name, doppelt: 0 });
      }
    }
  });

  it("ohne Recht keine Handlung, die es verlangt", () => {
    for (const { name, s } of PROBEN) {
      for (const [rolle, rechte] of Object.entries(ROLLEN)) {
        for (const aktion of angeboten(s, rechte)) {
          const recht = AKTION_RECHT[aktion];
          expect({ name, rolle, aktion, ok: recht === null || rechte[recht] }).toEqual({ name, rolle, aktion, ok: true });
        }
      }
    }
  });

  it("die Route nimmt die Regel aus `onboarding-status-wechsel.ts`", () => {
    expect(statusWechselGesperrt(stand({ status: "INVITED" }), "COMPLETED", JETZT)).toMatch(/erst abgeschlossen werden/);
    expect(statusWechselGesperrt(stand({ status: "REVIEWED" }), "COMPLETED", JETZT)).toBeNull();
    expect(statusWechselGesperrt(stand({ status: "EXPIRED" }), "EXPIRED", JETZT)).toMatch(/bereits/);
    expect(statusWechselGesperrt(stand({ status: "COMPLETED" }), "EXPIRED", JETZT)).toBeNull();
    expect(statusWechselGesperrt(stand({ status: "SUPERVISOR_PENDING", ...LINK, ...FB_AB }), "REVIEWED", JETZT)).toMatch(
      /Einstellungsmodalitäten sind noch nicht eingereicht/,
    );
    expect(istHrStatusWechsel("SUBMITTED")).toBe(false);
    expect(NUR_LEITUNG_STATUS).toEqual(["REVIEWED", "COMPLETED"]);
  });
});

// =============================================
// Menü, Frist, Reiter
// =============================================

describe("Menü", () => {
  it("beide offen, gültiger Link: kopieren, CSV, absagen — in dieser Reihenfolge, kein „neu senden“", () => {
    // Mit gueltigem Link und derselben Adresse verwendet `/supervisor-link` ihn
    // wieder (keine Mail); den Adresswechsel bietet der Reiter Übersicht an.
    const s = stand({ status: "IN_PROGRESS", ...LINK });
    expect(onboardingMenue(s, LEITUNG, JETZT)).toEqual([
      "fragebogen-link-kopieren",
      "fragebogen-link-neu-senden",
      "modalitaeten-link-kopieren",
      "csv-export",
      "absagen",
    ]);
  });

  it("ein abgelaufener Fragebogen-Link wird nicht zum Kopieren angeboten", () => {
    expect(onboardingMenue(stand({ tokenExpiresAt: GESTERN }), LEITUNG, JETZT)).not.toContain("fragebogen-link-kopieren");
  });

  it("ein abgelaufener Link wird nicht zum Kopieren angeboten", () => {
    expect(onboardingMenue(stand({ status: "IN_PROGRESS", ...LINK_ABGELAUFEN }), LEITUNG, JETZT)).not.toContain(
      "modalitaeten-link-kopieren",
    );
  });

  it("vor der Prüfung: „Abteilungen informieren“ im Menü, sobald informierbar", () => {
    const s = stand({
      status: "SUPERVISOR_SUBMITTED",
      ...LINK,
      ...FB_AB,
      ...MOD_AB,
      abteilungen: { zeilen: [zeile()], informierbar: 1, gesperrt: null },
    });
    expect(prozess(s).jetztDran?.aktion).toBe("pruefen");
    expect(onboardingMenue(s, LEITUNG, JETZT)).toContain("abteilungen-informieren");
  });

  it("CSV immer (wie die heutige Seite), aber nur mit Export-Recht", () => {
    expect(onboardingMenue(stand(), LEITUNG, JETZT)).toContain("csv-export");
    const s = stand({ status: "SUBMITTED", ...FB_AB });
    expect(onboardingMenue(s, EINRICHTUNGSLEITUNG, JETZT)).toContain("csv-export");
    expect(onboardingMenue(s, NUR_LESEN, JETZT)).not.toContain("csv-export");
  });

  it("„Absagen“ steht am Ende und nie nach dem Abschluss", () => {
    for (const { name, s, lage } of LAGEN_PROBEN) {
      const menue = onboardingMenue(s, LEITUNG, JETZT);
      if (lage === "abgeschlossen") expect({ name, da: menue.includes("absagen") }).toEqual({ name, da: false });
      else expect({ name, letzter: menue[menue.length - 1] }).toEqual({ name, letzter: "absagen" });
    }
  });
});

describe("Frist und Dringlichkeit (nur aus vorhandenen Regeln)", () => {
  const modOffenMitBeginn = (beginn: string) =>
    stand({ status: "SUPERVISOR_PENDING", ...LINK, ...FB_AB, supervisorData: { isComplete: false, currentStep: 2, vertragsbeginn: beginn } });

  it("Dienstbeginn in weniger als sieben Tagen bei offener Spur: wait", () => {
    expect(DIENSTBEGINN_WARN_TAGE).toBe(7);
    expect(prozess(modOffenMitBeginn("2026-12-10")).jetztDran).toMatchObject({
      frist: "Dienstbeginn 10.12.2026 · in 3 Tagen",
      dringlichkeit: "wait",
    });
    expect(prozess(modOffenMitBeginn("2026-12-14")).jetztDran?.dringlichkeit).toBeUndefined();
    expect(prozess(modOffenMitBeginn("2026-12-13")).jetztDran?.dringlichkeit).toBe("wait");
  });

  it("nach der Prüfung keine Dringlichkeit aus dem Dienstbeginn", () => {
    const s = stand({ status: "REVIEWED", ...FB_AB, ...MOD_AB, supervisorData: { isComplete: true, currentStep: 4, vertragsbeginn: "2026-12-09" }, checklistItems: [OFFEN] });
    expect(prozess(s).jetztDran).toMatchObject({ frist: "Dienstbeginn 09.12.2026 · in 2 Tagen" });
    expect(prozess(s).jetztDran?.dringlichkeit).toBeUndefined();
  });

  it("Wächter einer Abteilung: critical", () => {
    const s = stand({
      status: "REVIEWED",
      ...FB_AB,
      ...MOD_AB,
      checklistItems: [OFFEN],
      abteilungen: { zeilen: [zeile({ waechter: true })], informierbar: 1, gesperrt: null },
    });
    expect(prozess(s).jetztDran?.dringlichkeit).toBe("critical");
  });

  it("ohne Dienstbeginn keine Frist", () => {
    expect(prozess(stand()).jetztDran?.frist).toBeUndefined();
  });

  it("Texte zum Abstand", () => {
    expect([0, 1, 5, -1, -4].map(dienstbeginnTageText)).toEqual(["heute", "morgen", "in 5 Tagen", "vor 1 Tag", "vor 4 Tagen"]);
  });
});

describe("Befunde der Durchsicht (Tag 1)", () => {
  it("Fragebogen-Link abgelaufen: HR ist dran und sendet einen neuen (F11); Pille sagt es", () => {
    const s = stand({ status: "IN_PROGRESS", tokenExpiresAt: GESTERN, ...LINK, ...MOD_AB, fragebogenFortschritt: { position: 3, total: 10 } });
    const p = prozess(s);
    expect(p.jetztDran).toEqual({
      frist: "Dienstbeginn 15.01.2027 · in 39 Tagen",
      satz: "Fragebogen-Link ist abgelaufen – neuen senden",
      bei: "HR",
      unterzeile: "Fragebogen 3/10 · abgelaufen am 06.12.2026",
      aktion: "fragebogen-link-neu-senden",
    });
    expect(p.schritte.find((x) => x.key === "fragebogen")).toMatchObject({ status: "aktiv", zustaendig: "HR", notiz: "Link abgelaufen" });
    expect(onboardingPille(s, JETZT)).toEqual({ text: "Fragebogen-Link abgelaufen", ton: "info" });
    expect(onboardingMenue(s, LEITUNG, JETZT)).toEqual(["csv-export", "absagen"]);
  });

  it("neuer Fragebogen-Link (F11): ohne Bearbeitungsrecht nur der Satz; nach der Abgabe und bei HR-Status nirgends", () => {
    const abgelaufen = stand({ status: "IN_PROGRESS", tokenExpiresAt: GESTERN });
    const ohne = prozess(abgelaufen, EINRICHTUNGSLEITUNG).jetztDran;
    // Ohne Knopf kein Auftrag im Satz (Code-Review 07.12.2026).
    expect(ohne?.satz).toBe("Fragebogen-Link ist abgelaufen");
    expect(ohne?.aktion).toBeUndefined();
    expect(onboardingMenue(abgelaufen, EINRICHTUNGSLEITUNG, JETZT)).not.toContain("fragebogen-link-neu-senden");
    for (const s of [
      stand({ status: "SUBMITTED", ...FB_AB }),
      stand({ status: "EXPIRED" }),
      stand({ status: "IN_PROGRESS", personalData: { isComplete: true, currentStep: 9 } }),
    ]) {
      expect(prozess(s).jetztDran?.aktion).not.toBe("fragebogen-link-neu-senden");
      expect(onboardingMenue(s, LEITUNG, JETZT)).not.toContain("fragebogen-link-neu-senden");
    }
  });

  it("Fragebogen-Link abgelaufen ohne Modalitäten-Link: der Link der Führungskraft bleibt im Menü", () => {
    const s = stand({ tokenExpiresAt: GESTERN });
    expect(onboardingMenue(s, LEITUNG, JETZT)).toContain("modalitaeten-link-senden");
    expect(prozess(s).schritte.find((x) => x.key === "modalitaeten")).toMatchObject({ zustaendig: "HR", notiz: "kein Link" });
  });

  it("ein eingereichter Fragebogen kümmert sich nicht um den Ablauf seines Links", () => {
    const s = stand({ status: "SUPERVISOR_SUBMITTED", ...LINK, ...FB_AB, ...MOD_AB, tokenExpiresAt: GESTERN });
    expect(onboardingLage(s, JETZT)).toBe("pruefen");
  });

  it("abgesagt nach dem Abschluss: Abschluss bleibt erledigt, mit Datum", () => {
    const s = stand({ status: "EXPIRED", ...FB_AB, reviewedAt: GESTERN, completedAt: GESTERN, checklistItems: [ERLEDIGT] });
    const p = prozess(s);
    expect(status(p)).toMatchObject({ pruefen: "erledigt", checkliste: "erledigt", abschluss: "erledigt" });
    expect(p.schritte[5].datum).toBe(GESTERN);
    expect(p.ende).toBe("abgebrochen");
  });

  it("Fragebogen begonnen, Schritt nicht mehr in der Vorlage (Position 0): „in Bearbeitung“ mit Titel", () => {
    const s = stand({
      status: "IN_PROGRESS",
      fragebogenFortschritt: { position: 0, total: 9, titel: "Bankverbindung" },
      personalData: { isComplete: false, currentStep: 6 },
    });
    expect(prozess(s).jetztDran?.unterzeile).toBe("Fragebogen in Bearbeitung · Bankverbindung");
    const ohneTitel = { ...s, fragebogenFortschritt: { position: 0, total: 9 } };
    expect(prozess(ohneTitel).jetztDran?.unterzeile).toBe("Fragebogen in Bearbeitung");
  });
});

describe("Reiter und Eingabe", () => {
  it("die Schritte öffnen Reiter, die es auf der Seite gibt", () => {
    const ids = TABS.map((t) => t.id as string);
    for (const reiter of Object.values(ONBOARDING_SCHRITT_REITER)) expect(ids).toContain(reiter);
  });

  it("die Antwort der Detailroute (`DetailData`) erfüllt die Eingabe", () => {
    // Nur zur Typpruefung (tsc): scheitert der Zuweisungsversuch, scheitert `npm run pruefen`.
    const alsStand = (d: DetailData): OnboardingStand => d;
    expect(typeof alsStand).toBe("function");
  });

  it("Mitternacht in Berlin: Einladung „heute“ zählt in Berliner Kalendertagen", () => {
    const s = stand({ status: "IN_PROGRESS", ...LINK, ...MOD_AB, invitedAt: "2026-12-06T23:30:00.000Z" });
    // 23:30 UTC am 06.12. ist in Berlin schon der 07.12.
    expect(prozess(s).jetztDran?.unterzeile).toBe("Fragebogen noch nicht begonnen · heute eingeladen");
  });
});

describe("prozess-stand: parallelAktiv", () => {
  const schritt = (key: string, st: "aktiv" | "kommend", parallelZu?: string) => ({ key, titel: key, status: st, parallelZu });

  it("einseitiges parallelZu ist kein „parallel“", () => {
    const p: ProzessStand = { modus: "schritte", jetztDran: null, schritte: [schritt("a", "aktiv", "b"), schritt("b", "aktiv")] };
    expect(parallelAktiv(p)).toBeNull();
    expect(schrittKurzform(p)).toBe("Schritt 1 von 2 · a");
  });

  it("nur einer aktiv: kein „parallel“", () => {
    const p: ProzessStand = { modus: "schritte", jetztDran: null, schritte: [schritt("a", "aktiv", "b"), schritt("b", "kommend", "a")] };
    expect(parallelAktiv(p)).toBeNull();
  });

  it("gegenseitig und beide aktiv", () => {
    const p: ProzessStand = {
      modus: "schritte",
      jetztDran: null,
      schritte: [schritt("x", "kommend"), schritt("a", "aktiv", "b"), schritt("b", "aktiv", "a")],
    };
    expect(parallelAktiv(p)).toEqual([1, 2]);
    expect(schrittKurzform(p)).toBe("Schritte 2 und 3 von 3 · a, b");
  });
});
