/**
 * @jest-environment jsdom
 */

/**
 * Karte „Aufgaben für Abteilungen" (Paket 1b) und ihre Nachbarn im Portal.
 *
 * Die Zeilen entstehen hier mit der ECHTEN Regel des Servers
 * (`abteilungsZeilenBauen` aus src/lib/abteilungsaufgaben.ts) — die Karte
 * rechnet nichts selbst, und genau das soll der Test zeigen: Was der Server
 * als Pill, Hinweis und erlaubte Aktion liefert, steht so auf der Karte.
 *
 * Belegt wird:
 *  1. Der Hauptknopf: „Abteilungen informieren …" / „Weitere Abteilungen
 *     informieren (2)" / ausgeblendet; er oeffnet seit Paket 5 den Dialog,
 *     dazu die Onboarding-Zustaende (gesperrt, unbekannte Zustaendigkeit,
 *     abgelaufen).
 *  2. Lücken sind sichtbar: Führungskraft ohne Adresse (gelb, „Eintragen"),
 *     übersprungene Abteilung (gelb, mit Grund).
 *  3. Die Sperrzeit sperrt „Erinnern"/„Erneut senden" (`aria-disabled`), mit
 *     der Uhrzeit als Text darunter.
 * 3a. Onboarding, Ausstattung & Zugänge (Paket A3, S17): Knopf „Nachtrag
 *     senden" (auch nur mit „Entfällt“, in der Sperrzeit grau), Zeile „Nach
 *     der Information geändert …“ und der rote Wächter — auch in den
 *     Sonderzeilen; im Offboarding nichts davon.
 * 3b. Offboarding, Ausstattung & Zugänge Stufe 2 (Paket A4, S29): gelber
 *     Hinweis „n Aufgaben nach der Information hinzugekommen – bitte „Erneut
 *     senden““ (Rücknahme- und Sperraufgaben aus „Einstellung zuordnen …“),
 *     gezählt mit der echten Regel `nachInfoNeuZaehlen`.
 *  4. „Link kopieren" (im „…“-Menue der Stelle) nimmt die Adresse vom Server,
 *     nie window.location, und meldet sich per Toast.
 *  5. „Link erneuern …" fragt nach, und erst die Bestätigung löst aus.
 *  6. Nach einer Aktion: Erfolg bzw. Fehler als Toast mit der Meldung des
 *     Servers, der Hinweis („Nicht informiert: …“) bleibt in der Karte.
 *  7. Abgeschlossener Vorgang: nur lesen.
 * 7a. Onboarding, abgelaufen (Paket A3, S19, E-A20): Block „Absage an die
 *     Stellen“ mit Rückfrage; nur mit Stand vom Server, Knopf nur mit Recht.
 *  8. Aufgabenkarte der Checkliste: Urheber (Link/Portal), blaue Box mit dem
 *     Kommentar der Abteilung GETRENNT von der gelben internen Notiz.
 *  9. Tab Übersicht: Schritt 2 aus den Zeilen, Hinweis zur Führungskraft.
 * 10. „Neuer Austritt": Felder der Führungskraft im Body, 409 als Meldung.
 * 11. Onboarding, Tab Checkliste: Label statt Rohschluessel, „Fällig" aus
 *     `faelligAm`, Hinweis aus der Vorlage, Fehler statt stillem Nichtstun.
 * 12. Onboarding, Stepper-Schritt „Checkliste abarbeiten": Stand der
 *     Abteilungen, Aktion und Sperre.
 * 11a. Ausstattung & Zugänge im Tab Checkliste (Paket A3, S16): beide Karten
 *     VOR dem Leerzustand (Regel 20), Kopfzeile und Balken ohne entfallene
 *     Aufgaben (F2), gesperrter Haken und „Entfällt“ statt „erledigt von“,
 *     die Bemerkung (nur HR) unter der Aufgabe.
 *
 * 13. Offboarding, Ausstattung & Zugänge Stufe 2 (Paket A4, S32): Hinweis
 *     „Einstellung zuordnen, bevor Sie die Abteilungen informieren“ in
 *     Abteilungskarte und Stepper nur mit `zuordnungEmpfohlen` (ohne die
 *     Eigenschaft gleiche Ausgabe wie bisher); Rücknahme-, Sperr- und
 *     Folgeaufgaben im Tab Checkliste ohne Bearbeitungsrecht ohne Haken, an der
 *     Rücknahme der Zustand und der Verweis auf den Reiter Rückgaben; Stepper
 *     mit Kategorie-Namen statt Rohwert.
 *
 * Umgebung wie in dokumentenpaket-dialog.test.tsx: jsdom im Docblock, ohne
 * @testing-library/jest-dom.
 */
import { useState } from "react";
import { act, fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import {
  ABTEILUNGEN_KARTE_TITEL_ID,
  AbteilungenKarte,
  abteilungsAktionSenden,
  abteilungsMeldungMelden,
  type AbteilungenKarteDaten,
  type AktionsMeldung,
} from "@/components/abteilungsaufgaben/abteilungen-karte";
import { MELDUNGEN } from "@/lib/abteilungsaufgaben";
import {
  abteilungsZeilenBauen,
  nachInfoNeuZaehlen,
  type AbteilungsKonfig,
  type AbteilungsModul,
  type AufgabeFuerZeile,
  type FuehrungskraftDaten,
  type LinkFuerZeile,
  type NachtragListe,
  type VersandSperre,
} from "@/lib/abteilungsaufgaben";
import { TabChecklist } from "@/app/(portal)/dashboard/offboarding/[id]/tabs/tab-checklist";
import { TabOverview } from "@/app/(portal)/dashboard/offboarding/[id]/tabs/tab-overview";
import type {
  ChecklistItemData,
  OffboardingData,
} from "@/app/(portal)/dashboard/offboarding/[id]/types";
import { ReiterCheckliste as OnboardingTabChecklist } from "@/app/(portal)/vorgaenge/onboarding/[id]/reiter-checkliste";
import { type ChecklistItemData as OnboardingChecklistItem } from "@/app/(portal)/vorgaenge/onboarding/[id]/typen";
import { NeuerAustrittModal } from "@/components/neuer-austritt-modal";
import { ZUSATZ_TEXTE } from "@/components/ausstattung/aufgabe-zusatz";
import { ABSAGE_TEXTE } from "@/components/ausstattung/absage-block";
import { toast } from "@/components/ui/toast";
import { STATUS_TOENE } from "@/components/ui/statuspille";
import { ausstattungsUebersichtBauen, bemerkungLabel } from "@/lib/ausstattung";
import { GEDAECHTNISSTUETZE, LAGE_TEXTE } from "@/lib/ausgaben";
import type { RueckgabenUebersicht } from "@/lib/offboarding-ausgaben";

// React 19 verlangt diese Marke, bevor act() Zustandsaenderungen einsammeln darf.
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Ohne App-Router-Kontext: ein schlichter Anker genuegt (Modal „Vorgang öffnen").
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, className }: { href: string; children?: React.ReactNode; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

// =============================================
// Fixtures — Zeilen mit der echten Server-Regel
// =============================================

/** 20.07.2027, 12:00 Uhr deutscher Zeit. */
const JETZT = new Date("2027-07-20T10:00:00.000Z");
const BEZUG = "2027-07-31T00:00:00.000Z";
const ORG = "org-minden";
const URL_BASIS = "https://hr.fes-credo.de/offboarding-tasks/";

const KONFIGS: AbteilungsKonfig[] = [
  { departmentKey: "IT", departmentName: "IT-Abteilung", email: "it@credo-gruppe.de", organizationId: null, isActive: true },
  { departmentKey: "FACILITY", departmentName: "Facility Management", email: "facility@credo-gruppe.de", organizationId: null, isActive: true },
];

const AUFGABEN: AufgabeFuerZeile[] = [
  { assigneeDepartment: "IT", isCompleted: true, dueDate: "2027-07-29T00:00:00.000Z" },
  { assigneeDepartment: "IT", isCompleted: false, dueDate: "2027-07-31T00:00:00.000Z" },
  { assigneeDepartment: "FACILITY", isCompleted: false, dueDate: "2027-07-31T00:00:00.000Z" },
  { assigneeDepartment: "VERWALTUNG", isCompleted: false, dueDate: "2027-07-30T00:00:00.000Z" },
  { assigneeDepartment: "VORGESETZTER", isCompleted: false, dueDate: "2027-07-24T00:00:00.000Z" },
  { assigneeDepartment: "HR", isCompleted: false, dueDate: null },
];

function linkIt(teil: Partial<LinkFuerZeile> = {}): LinkFuerZeile {
  return {
    id: "link-it",
    departmentKey: "IT",
    departmentName: "IT-Abteilung",
    email: "it@credo-gruppe.de",
    token: "tok-it",
    sentAt: "2027-07-12T08:00:00.000Z",
    lastSentAt: "2027-07-12T08:00:00.000Z",
    firstOpenedAt: null,
    lastOpenedAt: null,
    openCount: 0,
    allTasksComplete: false,
    completedAt: null,
    expiresAt: "2027-10-30T00:00:00.000Z",
    lastReminderAt: null,
    reminderCount: 0,
    lastSendStatus: "SENT",
    lastSendDetail: null,
    zugestelltAn: "it@credo-gruppe.de",
    ...teil,
  };
}

function daten(opts: {
  links?: LinkFuerZeile[];
  fuehrungskraft?: FuehrungskraftDaten | null;
  aufgaben?: AufgabeFuerZeile[];
  abgeschlossen?: boolean;
  abgebrochen?: boolean;
  gesperrt?: VersandSperre | null;
  modul?: AbteilungsModul;
  bezugsdatum?: string | null;
} = {}): AbteilungenKarteDaten {
  const abgeschlossen = opts.abgeschlossen ?? false;
  const gesperrt = opts.gesperrt ?? null;
  const r = abteilungsZeilenBauen({
    aufgaben: opts.aufgaben ?? AUFGABEN,
    links: opts.links ?? [],
    konfigs: KONFIGS,
    organizationId: ORG,
    fuehrungskraft: opts.fuehrungskraft ?? null,
    vorgangAbgeschlossen: abgeschlossen,
    gesperrt: !!gesperrt,
    linkUrl: (t) => `${URL_BASIS}${t}`,
    jetzt: JETZT,
  });
  return {
    ...r,
    modul: opts.modul ?? "OFFBOARDING",
    vorgangAbgeschlossen: abgeschlossen,
    vorgangAbgebrochen: opts.abgebrochen ?? false,
    bezugsdatum: opts.bezugsdatum === undefined ? BEZUG : opts.bezugsdatum,
    gesperrt,
  };
}

function karte(d: AbteilungenKarteDaten, extra: Partial<React.ComponentProps<typeof AbteilungenKarte>> = {}) {
  const onAktion = jest.fn().mockResolvedValue(undefined);
  const onFuehrungskraftEintragen = jest.fn();
  render(
    <AbteilungenKarte
      abteilungen={d}
      onAktion={onAktion}
      onFuehrungskraftEintragen={onFuehrungskraftEintragen}
      jetzt={JETZT}
      {...extra}
    />,
  );
  return { onAktion, onFuehrungskraftEintragen };
}

const zeile = (key: string) => document.querySelector(`[data-zeile="${key}"]`) as HTMLElement;
const knopf = (name: string | RegExp) => screen.queryByRole("button", { name });
const seitentext = () => document.body.textContent ?? "";
/** Gesperrt heisst bei den Bausteinen `aria-disabled`, nicht `disabled` (der Knopf bleibt fokussierbar). */
const gesperrt = (el: Element | null) => el?.getAttribute("aria-disabled") === "true";

/**
 * Waehlt einen Punkt im „…“-Menue einer Stelle. Radix oeffnet per Taste; der
 * Punkt laeuft erst, nachdem das Menue zu ist (Baustein `Menue`).
 */
async function menueWaehlen(key: string, punkt: string) {
  const ausloeser = within(zeile(key)).getByRole("button", { name: /^Weitere Aktionen für / });
  ausloeser.focus();
  fireEvent.keyDown(ausloeser, { key: "Enter" });
  const eintrag = await screen.findByRole("menuitem", { name: punkt });
  await act(async () => {
    fireEvent.click(eintrag);
    await new Promise((fertig) => setTimeout(fertig, 0));
  });
}

/** Punkte im „…“-Menue einer Stelle (leer ohne Menue). */
async function menuePunkte(key: string): Promise<string[]> {
  const ausloeser = within(zeile(key)).queryByRole("button", { name: /^Weitere Aktionen für / });
  if (!ausloeser) return [];
  ausloeser.focus();
  fireEvent.keyDown(ausloeser, { key: "Enter" });
  await screen.findByRole("menu");
  const punkte = screen.getAllByRole("menuitem").map((m) => m.textContent ?? "");
  fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
  return punkte;
}

let toastOk: jest.SpyInstance;
let toastFehler: jest.SpyInstance;
beforeEach(() => {
  toastOk = jest.spyOn(toast, "ok").mockImplementation(() => null);
  toastFehler = jest.spyOn(toast, "fehler").mockImplementation(() => null);
});
afterEach(() => {
  toastOk.mockRestore();
  toastFehler.mockRestore();
});

/**
 * Der Hauptknopf oeffnet seit Paket 5 den Dialog; erst dessen „n E-Mails
 * senden" loest die Aktion aus. Beide Klicks in einem Schritt.
 */
async function informieren() {
  await act(async () => {
    fireEvent.click(knopf(/Abteilungen informieren/)!);
  });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /E-Mails? senden$/ }));
  });
}

// =============================================
// 1. Hauptknopf
// =============================================

describe("Hauptknopf", () => {
  it("heißt „Abteilungen informieren …“, solange niemand informiert ist", () => {
    const d = daten();
    expect(d.niemandInformiert).toBe(true);
    expect(d.informierbar).toBe(2); // IT und Facility; Verwaltung ohne Adresse, Führungskraft fehlt
    karte(d);
    expect(knopf("Abteilungen informieren …")).not.toBeNull();
  });

  it("zählt die noch offenen: „Weitere Abteilungen informieren (2) …“", () => {
    // IT informiert; Facility und die (jetzt hinterlegte) Führungskraft fehlen noch.
    karte(daten({ links: [linkIt()], fuehrungskraft: { email: "leitung@fes-minden.de", name: "Anna Leitung" } }));
    expect(knopf("Weitere Abteilungen informieren (2) …")).not.toBeNull();
    expect(knopf("Abteilungen informieren …")).toBeNull();
  });

  it("verschwindet, wenn niemand mehr zu informieren ist", () => {
    karte(
      daten({
        aufgaben: AUFGABEN.filter((a) => a.assigneeDepartment === "IT" || a.assigneeDepartment === "HR"),
        links: [linkIt()],
      }),
    );
    expect(knopf(/Abteilungen informieren/)).toBeNull();
  });

  it("meldet `onAktion` `false` (nichts gesendet, Seite gesperrt), bleibt der Dialog offen", async () => {
    const onAktion = jest.fn(async () => false);
    karte(daten(), { onAktion });
    await act(async () => {
      fireEvent.click(knopf("Abteilungen informieren …")!);
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "2 E-Mails senden" }));
    });
    expect(onAktion).toHaveBeenCalledWith("informieren", undefined);
    expect(screen.queryByRole("dialog")).not.toBeNull();
    // Ein zweiter Versuch geht.
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "2 E-Mails senden" }));
    });
    expect(onAktion).toHaveBeenCalledTimes(2);
  });

  it("öffnet den Dialog und schickt „informieren“ erst nach der Bestätigung", async () => {
    let fertig!: () => void;
    const onAktion = jest.fn(() => new Promise<void>((r) => (fertig = r)));
    karte(daten(), { onAktion });
    await act(async () => {
      fireEvent.click(knopf("Abteilungen informieren …")!);
    });
    // Der Klick allein versendet nichts.
    expect(onAktion).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).not.toBeNull();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "2 E-Mails senden" }));
    });
    expect(onAktion).toHaveBeenCalledWith("informieren", undefined);
    const laufend = screen.getAllByRole("button", { name: "Wird gesendet …" });
    expect(laufend.length).toBeGreaterThan(0);
    // Doppelklick waehrend des Versands: kein zweiter Aufruf.
    fireEvent.click(laufend[0]);
    expect(onAktion).toHaveBeenCalledTimes(1);
    // Waehrend des Versands schliessen weder Abbrechen noch Escape.
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Abbrechen" }));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeNull();
    await act(async () => fertig());
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(knopf("Abteilungen informieren …")).not.toBeNull();
  });

  it("nach dem letzten Informieren ist der Knopf weg — der Fokus geht auf den Kartentitel", async () => {
    let fertig!: () => void;
    const onAktion = jest.fn(() => new Promise<void>((res) => (fertig = res)));
    const props = { onAktion, onFuehrungskraftEintragen: jest.fn(), jetzt: JETZT };
    const vorher = daten({ aufgaben: AUFGABEN.filter((a) => a.assigneeDepartment === "IT" || a.assigneeDepartment === "HR") });
    const { rerender } = render(<AbteilungenKarte abteilungen={vorher} {...props} />);
    const ausloeser = knopf("Abteilungen informieren …")!;
    ausloeser.focus();
    await act(async () => {
      fireEvent.click(ausloeser);
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "1 E-Mail senden" }));
    });
    // Neuer Stand: IT informiert, niemand mehr offen — der Hauptknopf verschwindet.
    rerender(
      <AbteilungenKarte
        abteilungen={daten({ aufgaben: AUFGABEN.filter((a) => a.assigneeDepartment === "IT" || a.assigneeDepartment === "HR"), links: [linkIt()] })}
        {...props}
      />,
    );
    await act(async () => fertig());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(knopf(/Abteilungen informieren/)).toBeNull();
    await waitFor(() => expect(document.activeElement?.id).toBe(ABTEILUNGEN_KARTE_TITEL_ID));
  });

  it("gesperrt (Onboarding ohne Modalitäten): Knopf gesperrt, Grund als Text und am Knopf beschrieben", () => {
    const sperre: VersandSperre = { grund: "MODALITAETEN_FEHLEN", text: MELDUNGEN.MODALITAETEN_FEHLEN };
    const setDialogOffen = jest.fn();
    karte(daten({ modul: "ONBOARDING", gesperrt: sperre, bezugsdatum: null }), { setDialogOffen, dialogOffen: false });
    const k = knopf("Abteilungen informieren …") as HTMLButtonElement;
    expect(gesperrt(k)).toBe(true);
    const grund = document.querySelector('[data-hinweis="gesperrt"]') as HTMLElement;
    expect(grund.textContent).toBe(sperre.text);
    expect(k.getAttribute("aria-describedby")).toBe(grund.id);
    fireEvent.click(k);
    expect(setDialogOffen).not.toHaveBeenCalled();
    // Die Zeilen bleiben als Vorschau stehen, samt Aufgabenzahl.
    expect(zeile("IT").textContent).toContain("2 Aufgaben, 1 offen");
    // Ohne Bezugsdatum kein Klammerteil im Untertitel.
    expect(seitentext()).toContain("Fälligkeiten richten sich nach dem Vertragsbeginn.");
  });

  it("unbekannte Zuständigkeit: gelber Hinweis mit dem Freitext", () => {
    karte(
      daten({
        modul: "ONBOARDING",
        aufgaben: [...AUFGABEN, { assigneeDepartment: "Hausmeister", isCompleted: false, dueDate: null }],
      }),
    );
    expect(document.querySelector('[data-hinweis="unbekannte-zustaendigkeiten"]')?.textContent).toBe(
      "Aufgaben mit unbekannter Zuständigkeit („Hausmeister“) werden nicht per Link verschickt – bitte in den Checklisten-Vorlagen zuordnen.",
    );
  });

  it("abgelaufener Onboarding-Vorgang: nur lesend, mit dem Text „abgelaufen“", () => {
    karte(daten({ modul: "ONBOARDING", abgeschlossen: true, abgebrochen: true }));
    expect(seitentext()).toContain(
      "Der Vorgang ist abgelaufen. Abteilungen können nicht mehr informiert werden.",
    );
    expect(knopf(/Abteilungen informieren/)).toBeNull();
  });
});

// =============================================
// 2. Luecken sind sichtbar
// =============================================

describe("Zeilen ohne Versand", () => {
  it("Führungskraft ohne Adresse: gelbe Zeile mit „Eintragen“", () => {
    const { onFuehrungskraftEintragen } = karte(daten());
    const z = zeile("VORGESETZTER");
    expect(z.getAttribute("data-art")).toBe("fuehrungskraft-fehlt");
    expect(z.textContent).toContain("Keine Führungskraft hinterlegt – bitte im Tab Übersicht eintragen");
    fireEvent.click(within(z).getByRole("button", { name: "Eintragen" }));
    expect(onFuehrungskraftEintragen).toHaveBeenCalledTimes(1);
  });

  it("übersprungene Abteilung: gelb, mit Name und Grund", () => {
    karte(daten());
    const z = zeile("VERWALTUNG");
    expect(z.getAttribute("data-art")).toBe("uebersprungen");
    expect(z.textContent).toContain("Verwaltung / Sekretariat");
    const pille = z.querySelector("[data-status]") as HTMLElement;
    expect(pille.textContent).toBe("keine aktive Adresse hinterlegt (Einstellungen → Abteilungen)");
    expect(pille.className).toContain(STATUS_TOENE.wait);
  });

  it("noch nicht informierte Abteilung: graue Pill, Aufgabenzahl, keine Aktionen", () => {
    karte(daten());
    const z = zeile("IT");
    expect(z.textContent).toContain("it@credo-gruppe.de");
    // Zahl UND naechste Frist — „2 Aufgaben" allein sagt nichts ueber die Eile.
    expect(z.textContent).toContain("2 Aufgaben, 1 offen, nächste fällig 31.07.2027");
    expect(z.querySelector("[data-status]")?.textContent).toBe("Noch nicht informiert");
    expect((z.querySelector("[data-status]") as HTMLElement).className).toContain(STATUS_TOENE.neutral);
    expect(within(z).queryByRole("button", { name: "Erinnern" })).toBeNull();
    expect(within(z).queryByRole("button", { name: /^Weitere Aktionen/ })).toBeNull();
  });

  it("Führungskraft mit Adresse: „leitung@… (Name)“, Quelle aus der Zeugnis-Bewertung", () => {
    karte(daten({ fuehrungskraft: { email: "leitung@fes-minden.de", name: "Anna Leitung" } }), {
      fuehrungskraft: { email: "leitung@fes-minden.de", name: "Anna Leitung", quelle: "ZEUGNIS" },
    });
    const z = zeile("VORGESETZTER");
    expect(z.textContent).toContain("leitung@fes-minden.de (Anna Leitung)");
    expect(z.textContent).toContain("aus der Zeugnis-Bewertung");
  });

  it("ohne jede Abteilungsaufgabe: Hinweis auf die Checklisten-Vorlagen", () => {
    karte(daten({ aufgaben: [{ assigneeDepartment: "HR", isCompleted: false, dueDate: null }] }));
    expect(seitentext()).toContain(
      "In dieser Checkliste ist keine Aufgabe einer Abteilung zugeordnet. Zuständigkeiten stehen in den Checklisten-Vorlagen.",
    );
  });

  it("zeigt Gültigkeit und Erinnerungen als Zusatzzeile", () => {
    karte(daten({ links: [linkIt({ reminderCount: 1, lastReminderAt: "2027-07-15T08:00:00.000Z" })] }));
    expect(zeile("IT").textContent).toContain("Link gültig bis 30.10.2027 · 1 Erinnerung, zuletzt 15.07.2027");
  });

  it("fehlgeschlagener Versand: rote Pill und rote Hinweiszeile mit dem Grund", () => {
    karte(
      daten({
        links: [linkIt({ sentAt: null, lastSentAt: null, lastSendStatus: "FAILED", lastSendDetail: "SMTP-Server nicht erreichbar" })],
      }),
    );
    const z = zeile("IT");
    expect(z.querySelector("[data-status]")?.textContent).toBe("Versand fehlgeschlagen");
    expect((z.querySelector("[data-status]") as HTMLElement).className).toContain(STATUS_TOENE.critical);
    expect(z.querySelector('[data-hinweis="rot"]')?.textContent).toContain("SMTP-Server nicht erreichbar");
    // Erneut senden ja, Erinnern nein (nie zugestellt).
    expect(within(z).queryByRole("button", { name: "Erneut senden" })).not.toBeNull();
    expect(within(z).queryByRole("button", { name: "Erinnern" })).toBeNull();
  });
});

// =============================================
// 3. Sperrzeit
// =============================================

describe("Sperrzeit nach einem Versand", () => {
  it("sperrt Erinnern und Erneut senden, mit der Uhrzeit als Text darunter", () => {
    // Vor zwei Minuten erneut gesendet → gesperrt bis 10:08 UTC = 12:08 Uhr.
    const d = daten({ links: [linkIt({ lastSentAt: "2027-07-20T09:58:00.000Z" })] });
    expect(d.zeilen.find((z) => z.departmentKey === "IT")?.aktionen.erinnern).toBe(false);
    const { onAktion } = karte(d);
    const z = zeile("IT");
    const erinnern = within(z).getByRole("button", { name: "Erinnern" }) as HTMLButtonElement;
    const erneut = within(z).getByRole("button", { name: "Erneut senden" }) as HTMLButtonElement;
    expect(gesperrt(erinnern)).toBe(true);
    expect(gesperrt(erneut)).toBe(true);
    const sperre = z.querySelector('[data-zeile="sperre"]') as HTMLElement;
    expect(sperre.textContent).toBe("Bitte kurz warten – wieder möglich ab 12:08 Uhr.");
    expect(erinnern.getAttribute("aria-describedby")).toBe(sperre.id);
    fireEvent.click(erinnern);
    expect(onAktion).not.toHaveBeenCalled();
  });

  it("ohne Sperre löst „Erinnern“ die Aktion für genau diese Abteilung aus", async () => {
    const { onAktion } = karte(daten({ links: [linkIt()] }));
    await act(async () => {
      fireEvent.click(within(zeile("IT")).getByRole("button", { name: "Erinnern" }));
    });
    expect(onAktion).toHaveBeenCalledWith("erinnern", "IT");
  });
});

// =============================================
// 3a. Nachtrag und Waechter (Paket A3, S17 — nur Onboarding)
// =============================================

describe("Nachtrag senden und Wächter (Ausstattung & Zugänge)", () => {
  /** Onboarding-Zeilen mit den beiden Optionen — wie onboardingAbteilungsUebersichtLaden sie baut. */
  function onboardingDaten(opts: {
    links?: LinkFuerZeile[];
    aufgaben?: AufgabeFuerZeile[];
    nachtraege?: Record<string, NachtragListe>;
    abgeschlossen?: boolean;
  } = {}): AbteilungenKarteDaten {
    const abgeschlossen = opts.abgeschlossen ?? false;
    const r = abteilungsZeilenBauen({
      // IT faellig 24.07. — vier Tage nach JETZT (20.07.): Der Waechter greift.
      aufgaben: opts.aufgaben ?? [{ assigneeDepartment: "IT", isCompleted: false, dueDate: "2027-07-24T00:00:00.000Z" }],
      links: opts.links ?? [linkIt()],
      konfigs: KONFIGS,
      organizationId: ORG,
      fuehrungskraft: null,
      vorgangAbgeschlossen: abgeschlossen,
      linkUrl: (t) => `https://hr.fes-credo.de/onboarding-tasks/${t}`,
      jetzt: JETZT,
      waechter: true,
      nachtraege: opts.nachtraege ?? {},
    });
    return {
      ...r,
      modul: "ONBOARDING",
      vorgangAbgeschlossen: abgeschlossen,
      vorgangAbgebrochen: false,
      bezugsdatum: BEZUG,
      gesperrt: null,
    };
  }

  const LAPTOP: Record<string, NachtragListe> = {
    IT: { neu: ["Dienst-Laptop/PC bereitstellen"], geaendert: [], entfaellt: [] },
  };

  it("offener Nachtrag: Knopf „Nachtrag senden“, Zeile „Nach der Information geändert“, roter Wächter", async () => {
    const { onAktion } = karte(onboardingDaten({ nachtraege: LAPTOP }));
    const z = zeile("IT");

    expect(z.querySelector('[data-hinweis="nachtrag"]')?.textContent).toBe(
      "Nach der Information geändert: „Dienst-Laptop/PC bereitstellen“ hinzugefügt. Die Stelle erfährt davon erst mit „Nachtrag senden“.",
    );
    expect(z.querySelector('[data-hinweis="rot"]')?.textContent).toBe(
      "Früheste Fälligkeit 24.07.2027 – Nachtrag noch nicht gesendet",
    );
    // Die neue Zeile bringt keine Palettenfarbe mit (nur Tokens).
    expect(z.querySelector('[data-hinweis="nachtrag"]')?.className).not.toMatch(/amber|yellow|gray-/);

    const knopfNachtrag = within(z).getByRole("button", { name: "Nachtrag senden" }) as HTMLButtonElement;
    expect(gesperrt(knopfNachtrag)).toBe(false);
    await act(async () => {
      fireEvent.click(knopfNachtrag);
    });
    expect(onAktion).toHaveBeenCalledWith("nachtrag", "IT");
  });

  it("nach dem Nachtrag ist der Knopf weg — der Fokus geht auf den Kartentitel, nicht auf `body`", async () => {
    const props = { onFuehrungskraftEintragen: jest.fn(), jetzt: JETZT };
    let neu!: () => void;
    const onAktion = jest.fn(() => new Promise<void>((res) => (neu = res)));
    const { rerender } = render(<AbteilungenKarte abteilungen={onboardingDaten({ nachtraege: LAPTOP })} onAktion={onAktion} {...props} />);
    const k = within(zeile("IT")).getByRole("button", { name: "Nachtrag senden" });
    k.focus();
    await act(async () => {
      fireEvent.click(k);
    });
    // Neuer Stand ohne offenen Nachtrag: der Knopf verschwindet.
    rerender(<AbteilungenKarte abteilungen={onboardingDaten()} onAktion={onAktion} {...props} />);
    await act(async () => neu());
    expect(within(zeile("IT")).queryByRole("button", { name: "Nachtrag senden" })).toBeNull();
    // Die Karte faengt den Fokus im naechsten Takt auf.
    await waitFor(() => expect(document.activeElement?.id).toBe(ABTEILUNGEN_KARTE_TITEL_ID));
  });

  it("Sperrzeit: Knopf sichtbar, aber gesperrt — mit der Uhrzeit als Text", () => {
    const { onAktion } = karte(
      onboardingDaten({ links: [linkIt({ lastSentAt: "2027-07-20T09:58:00.000Z" })], nachtraege: LAPTOP }),
    );
    const knopfNachtrag = within(zeile("IT")).getByRole("button", { name: "Nachtrag senden" }) as HTMLButtonElement;
    expect(gesperrt(knopfNachtrag)).toBe(true);
    expect(zeile("IT").querySelector('[data-zeile="sperre"]')?.textContent).toBe(
      "Bitte kurz warten – wieder möglich ab 12:08 Uhr.",
    );
    fireEvent.click(knopfNachtrag);
    expect(onAktion).not.toHaveBeenCalled();
  });

  it("auch ohne offene Aufgabe (nur „Entfällt“) — „Erinnern“ und „Erneut senden“ gibt es dann nicht", () => {
    karte(
      onboardingDaten({
        aufgaben: [{ assigneeDepartment: "IT", isCompleted: true, dueDate: null, entfaellt: true }],
        links: [linkIt({ allTasksComplete: true, completedAt: "2027-07-19T08:00:00.000Z" })],
        nachtraege: { IT: { neu: [], geaendert: [], entfaellt: ["Spind bereitstellen"] } },
      }),
    );
    const z = zeile("IT");
    expect(within(z).queryByRole("button", { name: "Nachtrag senden" })).not.toBeNull();
    expect(within(z).queryByRole("button", { name: "Erinnern" })).toBeNull();
    expect(within(z).queryByRole("button", { name: "Erneut senden" })).toBeNull();
  });

  it("ohne Änderungen kein Knopf; im Offboarding (ohne die Felder) ebenso — und kein Wächter", () => {
    karte(onboardingDaten());
    expect(within(zeile("IT")).queryByRole("button", { name: "Nachtrag senden" })).toBeNull();
    expect(zeile("IT").querySelector('[data-hinweis="nachtrag"]')).toBeNull();
    document.body.innerHTML = "";

    karte(daten({ links: [linkIt()] }));
    expect(within(zeile("IT")).queryByRole("button", { name: "Nachtrag senden" })).toBeNull();
    expect(seitentext()).not.toContain("Früheste Fälligkeit");
  });

  it("nur lesen (Rolle ohne Bearbeitungsrecht): kein Knopf, die Zeile bleibt sichtbar", () => {
    karte(onboardingDaten({ nachtraege: LAPTOP }), { darfAktionen: false });
    expect(within(zeile("IT")).queryByRole("button", { name: "Nachtrag senden" })).toBeNull();
    expect(zeile("IT").querySelector('[data-hinweis="nachtrag"]')).not.toBeNull();
  });

  it("Wächter in den Sonderzeilen: übersprungene Stelle und fehlende Führungskraft werden rot ergänzt", () => {
    karte(
      onboardingDaten({
        links: [],
        aufgaben: [
          { assigneeDepartment: "VERWALTUNG", isCompleted: false, dueDate: "2027-07-22T00:00:00.000Z" },
          { assigneeDepartment: "VORGESETZTER", isCompleted: false, dueDate: "2027-07-21T00:00:00.000Z" },
        ],
      }),
    );
    expect(zeile("VERWALTUNG").getAttribute("data-art")).toBe("uebersprungen");
    expect(zeile("VERWALTUNG").querySelector('[data-hinweis="waechter"]')?.textContent).toBe(
      "Früheste Fälligkeit 22.07.2027 – Stelle noch nicht informiert",
    );
    expect(zeile("VORGESETZTER").getAttribute("data-art")).toBe("fuehrungskraft-fehlt");
    expect(zeile("VORGESETZTER").querySelector('[data-hinweis="waechter"]')?.textContent).toBe(
      "Früheste Fälligkeit 21.07.2027 – Stelle noch nicht informiert",
    );
  });
});

// =============================================
// 3b. Offboarding: nach der Information hinzugekommen (A4, S29, G14)
// =============================================

describe("Nach der Information hinzugekommen (Offboarding, Ausstattung & Zugänge Stufe 2)", () => {
  /** Offboarding-Zeilen mit `nachInfoNeu` aus der echten Zaehlung des Servers. */
  function offboardingDaten(aufgaben: AufgabeFuerZeile[], links: LinkFuerZeile[]): AbteilungenKarteDaten {
    const r = abteilungsZeilenBauen({
      aufgaben,
      links,
      konfigs: KONFIGS,
      organizationId: ORG,
      fuehrungskraft: null,
      vorgangAbgeschlossen: false,
      linkUrl: (t) => `${URL_BASIS}${t}`,
      jetzt: JETZT,
      nachInfoNeu: nachInfoNeuZaehlen(aufgaben, links),
    });
    return { ...r, modul: "OFFBOARDING", vorgangAbgeschlossen: false, vorgangAbgebrochen: false, bezugsdatum: BEZUG, gesperrt: null };
  }

  // Die IT ist am 12.07. informiert; am 18.07. kamen zwei Ruecknahme- bzw. Sperraufgaben dazu.
  const AUFGABEN_NEU = [
    { assigneeDepartment: "IT", isCompleted: false, dueDate: "2027-07-31T00:00:00.000Z", createdAt: "2027-07-01T08:00:00.000Z" },
    { assigneeDepartment: "IT", isCompleted: false, dueDate: "2027-07-31T00:00:00.000Z", createdAt: "2027-07-18T08:00:00.000Z", herkunft: "AUSGABE" },
    { assigneeDepartment: "IT", isCompleted: false, dueDate: "2027-07-31T00:00:00.000Z", createdAt: "2027-07-18T08:00:00.000Z", herkunft: "AUSGABE" },
  ];

  it("gelber Hinweis „2 Aufgaben nach der Information hinzugekommen – bitte „Erneut senden““ mit dem Knopf „Erneut senden“", () => {
    karte(offboardingDaten(AUFGABEN_NEU, [linkIt()]));
    const z = zeile("IT");
    expect(z.querySelector('[data-hinweis="gelb"]')?.textContent).toBe(
      "2 Aufgaben nach der Information hinzugekommen – bitte „Erneut senden“",
    );
    expect(within(z).queryByRole("button", { name: "Erneut senden" })).not.toBeNull();
  });

  it("nach „Erneut senden“ (lastSentAt danach) und ohne neue Aufgabe: kein Hinweis", () => {
    karte(offboardingDaten(AUFGABEN_NEU, [linkIt({ lastSentAt: "2027-07-19T08:00:00.000Z" })]));
    expect(zeile("IT").querySelector("[data-hinweis]")).toBeNull();
  });

  it("noch nicht informierte Stelle: kein Hinweis (sie bekommt alles mit der ersten Mail)", () => {
    karte(offboardingDaten(AUFGABEN_NEU, []));
    expect(zeile("IT").textContent).not.toContain("nach der Information hinzugekommen");
  });
});

// =============================================
// 4. Link kopieren
// =============================================

describe("Link kopieren", () => {
  it("kopiert die Adresse des Servers, nicht window.location", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    karte(daten({ links: [linkIt()] }));
    await menueWaehlen("IT", "Link kopieren");
    expect(writeText).toHaveBeenCalledWith("https://hr.fes-credo.de/offboarding-tasks/tok-it");
    expect(writeText.mock.calls[0][0]).not.toContain(window.location.origin);
    expect(toastOk).toHaveBeenCalledWith("Link der IT-Abteilung kopiert.");
  });

  it("ohne Zwischenablage: Fehler-Toast mit der Adresse zum Abschreiben", async () => {
    const writeText = jest.fn().mockRejectedValue(new Error("nicht erlaubt"));
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    karte(daten({ links: [linkIt()] }));
    await menueWaehlen("IT", "Link kopieren");
    expect(toastFehler).toHaveBeenCalledWith(
      "Kopieren war nicht möglich. Link: https://hr.fes-credo.de/offboarding-tasks/tok-it",
    );
  });
});

// =============================================
// 5. Link erneuern (Rueckfrage)
// =============================================

describe("Link erneuern …", () => {
  async function dialogOeffnen() {
    const aktionen = karte(daten({ links: [linkIt()] }));
    await menueWaehlen("IT", "Link erneuern …");
    return aktionen;
  }

  it("fragt mit den Texten des Vertrags nach", async () => {
    await dialogOeffnen();
    const dialog = screen.getByRole("alertdialog");
    expect(within(dialog).getByRole("heading").textContent).toBe("Link der IT-Abteilung erneuern?");
    expect(dialog.textContent).toContain(
      "Der bisherige Link wird sofort ungültig. IT-Abteilung erhält eine neue E-Mail mit neuem Link an it@credo-gruppe.de.",
    );
    expect(within(dialog).getByRole("button", { name: "Abbrechen" })).not.toBeNull();
    expect(within(dialog).getByRole("button", { name: "Link erneuern und senden" })).not.toBeNull();
  });

  it("„Abbrechen“ löst nichts aus", async () => {
    const { onAktion } = await dialogOeffnen();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Abbrechen" }));
    });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(onAktion).not.toHaveBeenCalled();
    // Der Fokus geht zurueck auf den „…“-Knopf der Zeile — erst einen Takt nach
    // dem Schliessen (Radix gibt ihn in einem Timer zurueck), deshalb warten.
    await waitFor(() =>
      expect(document.activeElement?.getAttribute("aria-label")).toBe("Weitere Aktionen für IT-Abteilung"),
    );
  });

  it("erst die Bestätigung löst „link-erneuern“ aus", async () => {
    const { onAktion } = await dialogOeffnen();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Link erneuern und senden" }));
    });
    expect(onAktion).toHaveBeenCalledWith("link-erneuern", "IT");
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("während des Versands: Ladezustand am „…“-Knopf der Zeile, danach wieder normal", async () => {
    let fertig!: () => void;
    const onAktion = jest.fn(() => new Promise<void>((res) => (fertig = res)));
    karte(daten({ links: [linkIt()] }), { onAktion });
    await menueWaehlen("IT", "Link erneuern …");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Link erneuern und senden" }));
    });
    const menueKnopf = within(zeile("IT")).getByRole("button", { name: "Weitere Aktionen für IT-Abteilung" });
    expect(menueKnopf.getAttribute("aria-busy")).toBe("true");
    expect(gesperrt(menueKnopf)).toBe(true);
    await act(async () => fertig());
    expect(menueKnopf.getAttribute("aria-busy")).toBeNull();
    expect(gesperrt(menueKnopf)).toBe(false);
  });

  it("während eine andere Aktion läuft, bleibt „Link kopieren“ frei; nur „Link erneuern …“ ist gesperrt", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    let fertig!: () => void;
    const onAktion = jest.fn(() => new Promise<void>((res) => (fertig = res)));
    karte(daten({ links: [linkIt()] }), { onAktion });
    await act(async () => {
      fireEvent.click(within(zeile("IT")).getByRole("button", { name: "Erinnern" }));
    });
    const menueKnopf = within(zeile("IT")).getByRole("button", { name: "Weitere Aktionen für IT-Abteilung" });
    expect(gesperrt(menueKnopf)).toBe(false);
    menueKnopf.focus();
    fireEvent.keyDown(menueKnopf, { key: "Enter" });
    expect((await screen.findByRole("menuitem", { name: "Link erneuern …" })).getAttribute("aria-disabled")).toBe("true");
    const kopieren = screen.getByRole("menuitem", { name: "Link kopieren" });
    expect(kopieren.getAttribute("aria-disabled")).toBeNull();
    await act(async () => {
      fireEvent.click(kopieren);
      await new Promise((res) => setTimeout(res, 0));
    });
    expect(writeText).toHaveBeenCalledWith("https://hr.fes-credo.de/offboarding-tasks/tok-it");
    await act(async () => fertig());
  });

  it("bei erledigter Abteilung nicht angeboten (der Server lehnt ab, die Mail listete nur Erledigtes)", async () => {
    const erledigt = AUFGABEN.map((a) => (a.assigneeDepartment === "IT" ? { ...a, isCompleted: true } : a));
    karte(daten({ aufgaben: erledigt, links: [linkIt({ allTasksComplete: true, completedAt: "2027-07-19T08:00:00.000Z" })] }));
    expect(within(zeile("IT")).queryByRole("button", { name: "Erneut senden" })).toBeNull();
    // Link kopieren bleibt, „Link erneuern …“ nicht.
    expect(await menuePunkte("IT")).toEqual(["Link kopieren"]);
  });
});

// =============================================
// 6. Meldungen nach einer Aktion
// =============================================

describe("Meldungen nach einer Aktion", () => {
  const ROUTE = "/api/offboarding/vorgang-1/department-links";
  let anfragen: { url: string; init: RequestInit }[] = [];

  function antwortet(status: number, body: unknown) {
    anfragen = [];
    global.fetch = jest.fn((url: string, init: RequestInit) => {
      anfragen.push({ url: String(url), init });
      return Promise.resolve({ ok: status >= 200 && status < 300, status, json: async () => body } as Response);
    }) as unknown as typeof fetch;
  }

  /** Wie die Detailseiten: Route rufen, Erfolg/Fehler als Toast, den Hinweis halten. */
  function Seite({ d }: { d: AbteilungenKarteDaten }) {
    const [meldung, setMeldung] = useState<AktionsMeldung | null>(null);
    return (
      <AbteilungenKarte
        abteilungen={d}
        jetzt={JETZT}
        meldung={meldung}
        onMeldungSchliessen={() => setMeldung(null)}
        onAktion={async (aktion, key) => {
          const m = await abteilungsAktionSenden(ROUTE, aktion, key);
          abteilungsMeldungMelden(m);
          setMeldung(m.hinweis ? m : null);
        }}
      />
    );
  }

  it("201: Erfolg als Toast, der Hinweis bleibt in der Karte; Body {}", async () => {
    antwortet(201, {
      data: { aktion: "informieren", versendet: [], uebersprungen: [] },
      meldung: "2 Abteilungen informiert: IT-Abteilung, Facility Management.",
      hinweis: "Nicht informiert: Führungskraft (keine Führungskraft hinterlegt – bitte im Tab Übersicht eintragen).",
    });
    render(<Seite d={daten()} />);
    await informieren();
    expect(anfragen[0].url).toBe(ROUTE);
    expect(JSON.parse(String(anfragen[0].init.body))).toEqual({});
    expect(toastOk).toHaveBeenCalledWith("2 Abteilungen informiert: IT-Abteilung, Facility Management.");
    expect(toastFehler).not.toHaveBeenCalled();
    const hinweis = document.querySelector('[data-art="hinweis"]') as HTMLElement;
    expect(hinweis.textContent).toContain("Nicht informiert: Führungskraft");
    // Angesagt ueber die Region, die immer da ist (nicht ueber die neue Zeile).
    const ansage = document.querySelector('[data-ansage="hinweis"]') as HTMLElement;
    expect(ansage.getAttribute("role")).toBe("status");
    expect(ansage.textContent).toContain("Nicht informiert: Führungskraft");
    const ausblenden = within(hinweis).getByRole("button", { name: "Ausblenden" });
    ausblenden.focus();
    fireEvent.click(ausblenden);
    expect(document.querySelector('[data-art="hinweis"]')).toBeNull();
    expect(ansage.textContent).toBe("");
    // Der Knopf ist mit seinem Hinweis weg — der Fokus liegt auf dem Kartentitel.
    expect(document.activeElement?.id).toBe(ABTEILUNGEN_KARTE_TITEL_ID);
  });

  it("die Ansage-Region steht auch ohne Hinweis da (leer)", () => {
    render(<Seite d={daten()} />);
    const ansage = document.querySelector('[data-ansage="hinweis"]') as HTMLElement;
    expect(ansage.getAttribute("role")).toBe("status");
    expect(ansage.textContent).toBe("");
  });

  it("ein neues Ergebnis löst den stehenden Fehler-Toast ab (nur das letzte gilt)", () => {
    toastFehler.mockImplementation(() => 7);
    const schliessen = jest.spyOn(toast, "schliessen").mockImplementation(() => undefined);
    try {
      abteilungsMeldungMelden({ art: "fehler", meldung: "Versand fehlgeschlagen.", hinweis: null });
      expect(schliessen).not.toHaveBeenCalledWith(7);
      abteilungsMeldungMelden({ art: "erfolg", meldung: "Erinnerung an IT-Abteilung gesendet.", hinweis: null });
      expect(schliessen).toHaveBeenCalledWith(7);
      expect(toastOk).toHaveBeenCalledWith("Erinnerung an IT-Abteilung gesendet.");
      // Ein Erfolg merkt sich nichts — der naechste Aufruf schliesst nichts mehr.
      schliessen.mockClear();
      abteilungsMeldungMelden({ art: "erfolg", meldung: "x", hinweis: null });
      expect(schliessen).not.toHaveBeenCalled();
    } finally {
      schliessen.mockRestore();
    }
  });

  it("409: Fehler-Toast mit dem Text des Servers, kein Hinweis in der Karte", async () => {
    antwortet(409, {
      error: "Es wurde niemand informiert. IT-Abteilung: keine aktive Adresse hinterlegt (Einstellungen → Abteilungen).",
      meldung: "Es wurde niemand informiert. IT-Abteilung: keine aktive Adresse hinterlegt (Einstellungen → Abteilungen).",
      hinweis: null,
    });
    render(<Seite d={daten()} />);
    await informieren();
    expect(toastFehler).toHaveBeenCalledWith(
      "Es wurde niemand informiert. IT-Abteilung: keine aktive Adresse hinterlegt (Einstellungen → Abteilungen).",
    );
    expect(toastOk).not.toHaveBeenCalled();
    expect(document.querySelector('[data-art="hinweis"]')).toBeNull();
  });

  it("Erinnern schickt { aktion, departmentKey }", async () => {
    antwortet(201, { meldung: "Erinnerung an IT-Abteilung gesendet.", hinweis: null });
    render(<Seite d={daten({ links: [linkIt()] })} />);
    await act(async () => {
      fireEvent.click(within(zeile("IT")).getByRole("button", { name: "Erinnern" }));
    });
    expect(JSON.parse(String(anfragen[0].init.body))).toEqual({ aktion: "erinnern", departmentKey: "IT" });
    expect(toastOk).toHaveBeenCalledWith("Erinnerung an IT-Abteilung gesendet.");
  });

  it("Netzfehler: Fehler statt stillem Erfolg", async () => {
    global.fetch = jest.fn(() => Promise.reject(new Error("offline"))) as unknown as typeof fetch;
    const m = await abteilungsAktionSenden(ROUTE, "informieren");
    expect(m).toEqual({ art: "fehler", meldung: "Verbindungsfehler beim Versenden.", hinweis: null });
  });

  it("403 ohne Bericht: zeigt den Fehlertext des Servers", async () => {
    antwortet(403, { error: "Keine Berechtigung" });
    const m = await abteilungsAktionSenden(ROUTE, "erneut-senden", "IT");
    expect(m).toEqual({ art: "fehler", meldung: "Keine Berechtigung", hinweis: null });
    expect(JSON.parse(String(anfragen[0].init.body))).toEqual({ aktion: "erneut-senden", departmentKey: "IT" });
  });
});

// =============================================
// 7. Abgeschlossen / ohne Recht
// =============================================

describe("nur lesen", () => {
  it("abgeschlossener Vorgang: Hinweis, kein Hauptknopf, nur „Link kopieren“", async () => {
    karte(daten({ links: [linkIt()], abgeschlossen: true }));
    expect(seitentext()).toContain(
      "Der Vorgang ist abgeschlossen. Abteilungen können nicht mehr informiert werden.",
    );
    expect(knopf(/Abteilungen informieren/)).toBeNull();
    const z = zeile("IT");
    expect(within(z).queryByRole("button", { name: "Erinnern" })).toBeNull();
    expect(within(z).queryByRole("button", { name: "Erneut senden" })).toBeNull();
    expect(await menuePunkte("IT")).toEqual(["Link kopieren"]);
    // Auch „Eintragen" fehlt — der Vorgang ist zu.
    expect(knopf("Eintragen")).toBeNull();
  });

  it("abgebrochener Vorgang nennt den Abbruch", () => {
    karte(daten({ abgeschlossen: true }), { abgebrochen: true });
    expect(seitentext()).toContain(
      "Der Vorgang wurde abgebrochen. Abteilungen können nicht mehr informiert werden.",
    );
  });

  it("Rolle ohne Bearbeitungsrecht: keine Versand-Aktionen", async () => {
    karte(daten({ links: [linkIt()] }), { darfAktionen: false });
    expect(knopf(/Abteilungen informieren/)).toBeNull();
    expect(within(zeile("IT")).queryByRole("button", { name: "Erinnern" })).toBeNull();
    expect(await menuePunkte("IT")).toEqual(["Link kopieren"]);
  });

  it("von aussen geoeffneter Dialog erscheint ohne Recht nicht (Durchsicht 09/2026)", () => {
    // Der Stepper der Uebersicht oeffnet den Dialog ueber `dialogOffen`. Ohne
    // Recht blendete die Karte nur IHREN Knopf aus — der Dialog kam trotzdem,
    // und „Senden" endete in 403.
    karte(daten(), { darfAktionen: false, dialogOffen: true, setDialogOffen: jest.fn() });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("… und auch bei abgeschlossenem Vorgang nicht", () => {
    karte(daten({ abgeschlossen: true }), { dialogOffen: true, setDialogOffen: jest.fn() });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("Gegenprobe: mit Recht oeffnet `dialogOffen` den Dialog wie bisher", () => {
    karte(daten(), { dialogOffen: true, setDialogOffen: jest.fn() });
    expect(screen.queryByRole("dialog")).not.toBeNull();
  });
});

// =============================================
// 7a. Absage an die Stellen (Onboarding, Paket A3, S19, E-A20)
// =============================================

describe("Absage an die Stellen (Onboarding, E-A20)", () => {
  /** Abgelaufener Onboarding-Vorgang mit dem Stand, den `absageStand` liefert. */
  function abgelaufen(absage: AbteilungenKarteDaten["absage"]): AbteilungenKarteDaten {
    return {
      ...daten({ modul: "ONBOARDING", links: [linkIt()], abgeschlossen: true, abgebrochen: true }),
      ...(absage ? { absage } : {}),
    };
  }
  const block = () => document.querySelector('[data-block="absage"]') as HTMLElement | null;
  const OFFEN = { moeglich: true, stellen: ["IT-Abteilung", "Facility Management"], gesendetAm: null };

  it("Knopf öffnet die Rückfrage mit den Empfängern; erst „… senden“ löst `absage` aus", async () => {
    let fertig!: () => void;
    const onAktion = jest.fn(() => new Promise<void>((r) => (fertig = r)));
    karte(abgelaufen(OFFEN), { onAktion });

    expect(block()!.textContent).toContain(ABSAGE_TEXTE.satz);
    expect(block()!.textContent).toContain("Noch ohne Absage: IT-Abteilung, Facility Management.");
    // Der Vorgang ist zu — die Karte bleibt nur lesend, die Absage ist die eine Aktion danach.
    expect(knopf(/Abteilungen informieren/)).toBeNull();

    await act(async () => {
      fireEvent.click(knopf(ABSAGE_TEXTE.knopf)!);
    });
    expect(onAktion).not.toHaveBeenCalled();
    const dlg = screen.getByRole("alertdialog");
    expect(dlg.textContent).toContain(ABSAGE_TEXTE.dialogTitel);
    expect([...dlg.querySelectorAll('[data-liste="absage-empfaenger"] li')].map((li) => li.textContent)).toEqual([
      "IT-Abteilung",
      "Facility Management",
    ]);

    await act(async () => {
      fireEvent.click(within(dlg).getByRole("button", { name: "2 Absagen senden" }));
    });
    expect(onAktion).toHaveBeenCalledWith("absage", undefined);
    expect(within(screen.getByRole("alertdialog")).getAllByRole("button", { name: ABSAGE_TEXTE.sendet }).length).toBeGreaterThan(0);
    await act(async () => fertig());
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("nach der letzten Absage ist der Knopf weg — der Fokus geht auf den Kartentitel, nicht auf `body`", async () => {
    let fertig!: () => void;
    const onAktion = jest.fn(() => new Promise<void>((r) => (fertig = r)));
    const props = { onAktion, onFuehrungskraftEintragen: jest.fn(), jetzt: JETZT };
    const { rerender } = render(<AbteilungenKarte abteilungen={abgelaufen(OFFEN)} {...props} />);

    const ausloeser = knopf(ABSAGE_TEXTE.knopf)!;
    ausloeser.focus();
    await act(async () => {
      fireEvent.click(ausloeser);
    });
    await act(async () => {
      fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "2 Absagen senden" }));
    });
    // Neu geladen: Alle haben die Absage — Knopf und Dialog verschwinden.
    rerender(
      <AbteilungenKarte abteilungen={abgelaufen({ moeglich: false, stellen: [], gesendetAm: JETZT.toISOString() })} {...props} />,
    );
    await act(async () => fertig());

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(knopf(ABSAGE_TEXTE.knopf)).toBeNull();
    expect(document.activeElement?.id).toBe(ABTEILUNGEN_KARTE_TITEL_ID);
    expect(document.getElementById(ABTEILUNGEN_KARTE_TITEL_ID)?.getAttribute("tabindex")).toBe("-1");
  });

  it("„Abbrechen“ schickt nichts", async () => {
    const { onAktion } = karte(abgelaufen({ moeglich: true, stellen: ["IT-Abteilung"], gesendetAm: null }));
    await act(async () => {
      fireEvent.click(knopf(ABSAGE_TEXTE.knopf)!);
    });
    expect(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Absage senden" })).toBeTruthy();
    await act(async () => {
      fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Abbrechen" }));
    });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(onAktion).not.toHaveBeenCalled();
  });

  it("teilweise gesendet: nennt die übrigen Stellen und den letzten Versand", () => {
    karte(abgelaufen({ moeglich: true, stellen: ["Facility Management"], gesendetAm: "2027-07-18T08:00:00.000Z" }));
    expect(block()!.textContent).toContain("Noch ohne Absage: Facility Management. Zuletzt gesendet am 18.07.2027.");
    expect(knopf(ABSAGE_TEXTE.knopf)).not.toBeNull();
  });

  it("alle haben die Absage: nur die Zeile „gesendet“, kein Knopf", () => {
    karte(abgelaufen({ moeglich: false, stellen: [], gesendetAm: "2027-07-18T08:00:00.000Z" }));
    expect(block()!.textContent).toContain("Absage an alle informierten Stellen gesendet (zuletzt am 18.07.2027).");
    expect(knopf(ABSAGE_TEXTE.knopf)).toBeNull();
  });

  it("ohne Bearbeitungsrecht: Stand sichtbar, kein Knopf", () => {
    karte(abgelaufen(OFFEN), { darfAktionen: false });
    expect(block()!.textContent).toContain("Noch ohne Absage: IT-Abteilung, Facility Management.");
    expect(knopf(ABSAGE_TEXTE.knopf)).toBeNull();
  });

  it("ohne Stand vom Server (laufend, Offboarding, niemand informiert): kein Block", () => {
    karte(abgelaufen(undefined));
    expect(block()).toBeNull();
    expect(knopf(ABSAGE_TEXTE.knopf)).toBeNull();
  });

  // A4, S27 (G10): Die Absage nennt die Ausgaben; die Ruecknahme vermerkt HR in der Karte.
  it.each([
    ["offen", OFFEN, true],
    ["alle gesendet", { moeglich: false, stellen: [], gesendetAm: "2027-07-18T08:00:00.000Z" }, true],
    ["ohne Bearbeitungsrecht", OFFEN, false],
  ] as const)("nennt, wo HR die Rücknahme vermerkt (%s)", (_name, stand, darfAktionen) => {
    expect(ABSAGE_TEXTE.rueckbau).toBe("Ausgegebenes vermerken Sie nach der Rücknahme in der Karte (‚zurückgenommen‘).");
    karte(abgelaufen({ ...stand, stellen: [...stand.stellen] }), { darfAktionen });
    expect(block()!.querySelector('[data-zeile="absage-rueckbau"]')?.textContent).toBe(ABSAGE_TEXTE.rueckbau);
  });

  it("Satz und Rückfrage sagen, dass die Mail auch die laut Portal ausgegebenen Stücke nennt", async () => {
    karte(abgelaufen(OFFEN));
    expect(block()!.textContent).toContain("und dem, was sie laut Portal ausgegeben haben.");
    await act(async () => {
      fireEvent.click(knopf(ABSAGE_TEXTE.knopf)!);
    });
    expect(screen.getByRole("alertdialog").textContent).toContain("und was sie laut Portal ausgegeben hat");
  });
});

// =============================================
// 8. Aufgabenkarte der Checkliste
// =============================================

describe("Aufgabenkarte (Tab Checkliste)", () => {
  function aufgabe(teil: Partial<ChecklistItemData>): ChecklistItemData {
    return {
      id: "a1",
      title: "IT-Zugänge und E-Mail-Konto sperren",
      category: "Phase 5: Letzter Tag",
      orderIndex: 1,
      description: null,
      assigneeDepartment: "IT",
      isCompleted: false,
      completedAt: null,
      completedById: null,
      dueDate: "2027-07-31T00:00:00.000Z",
      notes: null,
      abteilungKommentar: null,
      abteilungKommentarAm: null,
      erledigtVon: null,
      ...teil,
    };
  }

  function checkliste(items: ChecklistItemData[], d: AbteilungenKarteDaten = daten({ links: [linkIt()] })) {
    render(
      <TabChecklist
        checklistItems={items}
        togglingItems={new Set()}
        toggleChecklistItem={jest.fn()}
        editingChecklistNoteId={null}
        setEditingChecklistNoteId={jest.fn()}
        checklistNoteText=""
        setChecklistNoteText={jest.fn()}
        savingChecklistNote={false}
        saveChecklistNote={jest.fn()}
        abteilungen={d}
        onAbteilungsAktion={jest.fn()}
      />,
    );
  }

  const karteVon = (id: string) => document.querySelector(`[data-aufgabe="${id}"]`) as HTMLElement;

  it("Urheber: „erledigt von IT-Abteilung (Link)“ bzw. „erledigt im Portal von …“", () => {
    checkliste([
      aufgabe({
        id: "link",
        isCompleted: true,
        completedAt: "2027-07-29T08:14:00.000Z",
        erledigtVon: { art: "LINK", name: "IT-Abteilung" },
      }),
      aufgabe({
        id: "portal",
        isCompleted: true,
        completedAt: "2027-07-29T08:14:00.000Z",
        completedById: "u1",
        erledigtVon: { art: "PORTAL", name: "Erika Muster" },
      }),
      aufgabe({ id: "alt", isCompleted: true, completedAt: "2027-07-29T08:14:00.000Z", assigneeDepartment: "HR" }),
    ]);
    expect(karteVon("link").querySelector("[data-urheber]")?.textContent).toBe(
      "erledigt von IT-Abteilung (Link) am 29.07.2027, 10:14",
    );
    expect(karteVon("portal").querySelector("[data-urheber]")?.textContent).toBe(
      "erledigt im Portal von Erika Muster am 29.07.2027, 10:14",
    );
    expect(karteVon("alt").querySelector("[data-urheber]")?.textContent).toBe("am 29.07.2027");
  });

  it("blaue Box: Kommentar der Abteilung; gelbe Box: interne Notiz — getrennt", () => {
    checkliste([
      aufgabe({
        abteilungKommentar: "Konto gesperrt, Postfach an die Schulleitung weitergeleitet.",
        abteilungKommentarAm: "2027-07-29T08:14:00.000Z",
        notes: "Rücksprache mit der Schulleitung wegen Postfach",
      }),
    ]);
    const k = karteVon("a1");
    const blau = k.querySelector('[data-box="abteilungskommentar"]') as HTMLElement;
    const gelb = k.querySelector('[data-box="interne-notiz"]') as HTMLElement;
    expect(blau.textContent).toBe(
      "Kommentar IT-Abteilung, 29.07.2027: Konto gesperrt, Postfach an die Schulleitung weitergeleitet.",
    );
    expect(gelb.textContent).toContain("Interne Notiz (nur im Portal)");
    expect(gelb.textContent).toContain("Rücksprache mit der Schulleitung wegen Postfach");
    expect(blau.textContent).not.toContain("Rücksprache");
    expect(gelb.textContent).not.toContain("Konto gesperrt");
  });

  it("maskiert den Kommentar der Abteilung (React, kein HTML)", () => {
    checkliste([aufgabe({ abteilungKommentar: "<img src=x onerror=alert(1)>", abteilungKommentarAm: null })]);
    const blau = karteVon("a1").querySelector('[data-box="abteilungskommentar"]') as HTMLElement;
    expect(blau.querySelector("img")).toBeNull();
    expect(blau.textContent).toContain("<img src=x onerror=alert(1)>");
  });

  it("Badge mit dem Anzeigenamen aus der Karte (eigener Schlüssel), sonst dem Label", () => {
    const d = daten({
      aufgaben: [{ assigneeDepartment: "EMPFANG", isCompleted: false, dueDate: null }],
      links: [linkIt({ id: "l-e", departmentKey: "EMPFANG", departmentName: "Empfang FES Minden", token: "tok-e" })],
    });
    checkliste(
      [
        aufgabe({ id: "e", assigneeDepartment: "EMPFANG" }),
        aufgabe({ id: "v", assigneeDepartment: "VORGESETZTER" }),
      ],
      d,
    );
    expect(karteVon("e").textContent).toContain("Empfang FES Minden");
    expect(karteVon("e").textContent).not.toContain("EMPFANG");
    expect(karteVon("v").textContent).toContain("Führungskraft");
    expect(karteVon("v").textContent).toContain("Fällig: 31.07.2027");
  });
});

// =============================================
// 9. Tab Übersicht
// =============================================

describe("Tab Übersicht", () => {
  function vorgang(teil: Partial<OffboardingData> = {}): OffboardingData {
    return {
      id: "vorgang-1",
      displayId: "OFF-2027-GYM-014",
      employeeEmail: "max.mustermann@fes-minden.de",
      employeeFirstName: "Max",
      employeeLastName: "Mustermann",
      employeePersonalNr: null,
      employeePrivateEmail: null,
      exitType: "KUENDIGUNG_ARBEITNEHMER",
      exitReason: null,
      noticeDate: null,
      lastWorkingDay: BEZUG,
      contractEndDate: null,
      noticePeriodEnd: null,
      status: "NOTICE_PERIOD",
      initiatedAt: "2027-06-01T00:00:00.000Z",
      completedAt: null,
      dataRetentionDate: null,
      organization: { id: ORG, name: "FES Minden", mandantNumber: "10" },
      exitData: null,
      returnItems: [],
      documents: [],
      checklistItems: [],
      notes: [],
      departmentLinks: [],
      supervisorEmail: null,
      supervisorName: null,
      fuehrungskraft: { email: null, name: null, quelle: null },
      abteilungen: daten(),
      ...teil,
    };
  }

  function uebersicht(d: OffboardingData) {
    render(
      <TabOverview
        data={d}
        editingField={null}
        editingValue=""
        savingField={false}
        setEditingField={jest.fn()}
        setEditingValue={jest.fn()}
        handleFieldSave={jest.fn()}
        onNavigateTab={jest.fn()}
      />,
    );
  }

  it("Schritt 2: Einträge aus den Zeilen mit Kurz-Status und Hinweis ohne Versand", () => {
    uebersicht(vorgang());
    const text = seitentext();
    expect(text).toContain("Aufgaben per Link an Abteilungen und Führungskraft verteilen");
    expect(text).toContain("Noch keine Abteilung informiert – im Tab Checkliste „Abteilungen informieren“ wählen.");
    expect(text).toContain("IT-Abteilung");
    expect(text).toContain("Verwaltung / Sekretariat");
    expect(text).toContain("Ausstehend");
    expect(text).toContain("Übersprungen");
    // Fortschritt: keine Zeile ist fertig.
    expect(text).toContain("0/4");
    // Nie der Rohschluessel.
    expect(text).not.toContain("VERWALTUNG");
  });

  it("offene Abteilungen UND offene Rückgaben: beide Schritte sind sichtbar", () => {
    // Bis Paket 2 rendere der Stepper nur den ERSTEN aktiven Schritt — Schritt 3
    // („Rueckgaben einsammeln") verschwand spurlos, obwohl `calcStatus` ihn
    // seit jeher parallel zu Schritt 2 aktiv setzt. Die Logik ist unveraendert,
    // nur die Anzeige holt ihn jetzt ans Licht.
    uebersicht(
      vorgang({
        returnItems: [
          {
            id: "r1",
            category: "Hardware",
            itemName: "Dienstlaptop",
            serialNumber: null,
            isReturned: false,
            returnedAt: null,
            condition: null,
            notes: null,
          },
        ],
      }),
    );
    const text = seitentext();
    expect(text).toContain("Aufgaben per Link an Abteilungen und Führungskraft verteilen");
    expect(text).toContain("Hardware, Schlüssel, Fahrzeuge und Dokumente zurückfordern");
    expect(text).toContain("Dienstlaptop");
    expect(
      document.querySelector('[data-hinweis="parallele-schritte"]')?.textContent ?? "",
    ).toContain("Schritte 2 und 3 laufen parallel, in beliebiger Reihenfolge");
    expect(screen.queryAllByText("Läuft parallel")).toHaveLength(2);
  });

  it("Führungskraft aus der Zeugnis-Bewertung: grauer Hinweis, solange nichts eingetragen ist", () => {
    uebersicht(
      vorgang({ fuehrungskraft: { email: "chef@fes-minden.de", name: "Karl Chef", quelle: "ZEUGNIS" } }),
    );
    expect(document.querySelector('[data-hinweis="fuehrungskraft-quelle"]')?.textContent).toBe(
      "Verwendet wird chef@fes-minden.de aus der Zeugnis-Bewertung, solange hier nichts eingetragen ist.",
    );
    expect(seitentext()).toContain("E-Mail der Führungskraft");
    expect(seitentext()).toContain("Name der Führungskraft");
  });

  it("eingetragene Führungskraft: kein Quellen-Hinweis", () => {
    uebersicht(
      vorgang({
        supervisorEmail: "leitung@fes-minden.de",
        fuehrungskraft: { email: "leitung@fes-minden.de", name: null, quelle: "VORGANG" },
      }),
    );
    expect(document.querySelector('[data-hinweis="fuehrungskraft-quelle"]')).toBeNull();
    expect(seitentext()).toContain("leitung@fes-minden.de");
  });
});

// =============================================
// 10. „Neuer Austritt": Felder der Fuehrungskraft
// =============================================

describe("Neuer Austritt: Führungskraft", () => {
  let anlage: RequestInit | null = null;
  let anlageAntwort: { ok: boolean; status: number; body: unknown } = { ok: true, status: 201, body: {} };

  beforeEach(() => {
    anlage = null;
    anlageAntwort = { ok: true, status: 201, body: { id: "v1", displayId: "OFF-2027-GYM-015" } };
    global.fetch = jest.fn((url: string, init?: RequestInit) => {
      if (String(url) === "/api/organizations") {
        return Promise.resolve({
          ok: true,
          json: async () => ({ data: [{ id: ORG, mandantNumber: "10", name: "FES Minden", shortName: null, type: "GYMNASIUM" }] }),
        } as Response);
      }
      anlage = init ?? null;
      return Promise.resolve({
        ok: anlageAntwort.ok,
        status: anlageAntwort.status,
        json: async () => anlageAntwort.body,
      } as Response);
    }) as unknown as typeof fetch;
  });

  async function ausfuellen(fuehrungskraft: { email: string; name: string }) {
    await act(async () => {
      render(<NeuerAustrittModal open onClose={jest.fn()} onCreated={jest.fn()} />);
    });
    const tippe = (label: RegExp, wert: string) =>
      fireEvent.change(screen.getByLabelText(label), { target: { value: wert } });
    tippe(/^Vorname/, "Max");
    tippe(/^Nachname/, "Mustermann");
    tippe(/^Dienst-E-Mail/, "max.mustermann@fes-minden.de");
    tippe(/^Einrichtung/, ORG);
    tippe(/^Austrittsart/, "KUENDIGUNG_ARBEITNEHMER");
    tippe(/^Letzter Arbeitstag/, "2027-07-31");
    tippe(/^E-Mail der Führungskraft/, fuehrungskraft.email);
    tippe(/^Name der Führungskraft/, fuehrungskraft.name);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Austritt anlegen" }));
    });
  }

  it("schickt Adresse und Namen getrimmt mit", async () => {
    await ausfuellen({ email: "  leitung@fes-minden.de ", name: " Anna Leitung " });
    const body = JSON.parse(String(anlage?.body));
    expect(body.supervisorEmail).toBe("leitung@fes-minden.de");
    expect(body.supervisorName).toBe("Anna Leitung");
  });

  it("lässt leere Felder weg", async () => {
    await ausfuellen({ email: "   ", name: "" });
    const body = JSON.parse(String(anlage?.body));
    expect("supervisorEmail" in body).toBe(false);
    expect("supervisorName" in body).toBe(false);
  });

  it("zeigt die 409 der Freigabeliste im Formular", async () => {
    const text =
      "Die Adresse der Führungskraft liegt in keiner freigegebenen Domain (Einstellungen → SMTP → Erlaubte Empfänger-Domains). Bitte eine dienstliche Adresse eintragen.";
    anlageAntwort = { ok: false, status: 409, body: { error: text } };
    await ausfuellen({ email: "chef@gmail.com", name: "" });
    expect(seitentext()).toContain(text);
    expect(screen.getByLabelText(/^E-Mail der Führungskraft/)).not.toBeNull();
  });

  it("Hilfetext und Platzhalter wie im Vertrag", async () => {
    await act(async () => {
      render(<NeuerAustrittModal open onClose={jest.fn()} onCreated={jest.fn()} />);
    });
    const feld = screen.getByLabelText(/^E-Mail der Führungskraft/) as HTMLInputElement;
    expect(feld.placeholder).toBe("leitung@einrichtung.de");
    expect((screen.getByLabelText(/^Name der Führungskraft/) as HTMLInputElement).placeholder).toBe(
      "z.B. Anna Leitung",
    );
    expect(seitentext()).toContain(
      "Bekommt die Aufgaben mit der Zuständigkeit „Führungskraft“ per Link. Später im Tab Übersicht änderbar.",
    );
  });
});

// =============================================
// 11. Onboarding: Tab Checkliste (Paket 5)
//
// Dieselbe Karte, dieselben Aufgabenkarten — nur mit den Daten der
// Onboarding-Route. Belegt wird vor allem, was dort neu ist: Label statt
// Rohschluessel, „Fällig" aus `faelligAm` (auch ohne gespeicherte
// `dueDate`), Hinweis aus der Vorlage und der Dialog von aussen gesteuert.
// =============================================

describe("Onboarding: Tab Checkliste", () => {
  function onbAufgabe(teil: Partial<OnboardingChecklistItem> = {}): OnboardingChecklistItem {
    return {
      id: "o1",
      title: "Benutzerkonto anlegen",
      category: "Vor dem ersten Tag",
      orderIndex: 0,
      isCompleted: false,
      completedAt: null,
      completedBy: null,
      dueDate: null,
      assignee: "IT",
      notes: null,
      description: null,
      relativeDueDays: -7,
      abteilungKommentar: null,
      abteilungKommentarAm: null,
      erledigtVon: null,
      faelligAm: "2027-07-24T00:00:00.000Z",
      ...teil,
    };
  }

  function onboarding(
    items: OnboardingChecklistItem[],
    extra: Partial<React.ComponentProps<typeof OnboardingTabChecklist>> = {},
  ) {
    const setDialog = jest.fn();
    render(
      <OnboardingTabChecklist
        checklistItems={items}
        darfAbhaken
        togglingItems={new Set()}
        toggleChecklistItem={jest.fn()}
        editingNoteId={null}
        setEditingNoteId={jest.fn()}
        checklistNoteText=""
        setChecklistNoteText={jest.fn()}
        savingChecklistNote={false}
        saveChecklistNote={jest.fn()}
        checklistFehler={null}
        abteilungen={daten({ modul: "ONBOARDING" })}
        onAbteilungsAktion={jest.fn()}
        abteilungenDialogOffen={false}
        setAbteilungenDialogOffen={setDialog}
        {...extra}
      />,
    );
    return { setDialog };
  }

  const onbKarte = (id: string) => document.querySelector(`[data-aufgabe="${id}"]`) as HTMLElement;

  it("Badge mit dem Namen, nie mit dem Schlüssel", () => {
    onboarding([
      onbAufgabe({ id: "it", assignee: "IT" }),
      onbAufgabe({ id: "vo", assignee: "VORGESETZTER" }),
      onbAufgabe({ id: "frei", assignee: "Hausmeister" }),
    ]);
    expect(onbKarte("it").textContent).toContain("IT-Abteilung");
    expect(onbKarte("vo").textContent).toContain("Führungskraft");
    expect(onbKarte("vo").textContent).not.toContain("VORGESETZTER");
    // Freitext bleibt, wie er ist — sonst verschwaende die Zuordnung still.
    expect(onbKarte("frei").textContent).toContain("Hausmeister");
  });

  it("„Fällig“ kommt aus faelligAm, auch ohne gespeicherte dueDate", () => {
    onboarding([onbAufgabe({ dueDate: null, faelligAm: "2027-07-24T00:00:00.000Z" })]);
    expect(onbKarte("o1").textContent).toContain("fällig 24.07.2027");
  });

  it("Hinweis aus der Vorlage steht unter dem Titel", () => {
    onboarding([onbAufgabe({ description: "Konto in der Schulverwaltung und in Microsoft 365 anlegen" })]);
    expect(onbKarte("o1").textContent).toContain(
      "Konto in der Schulverwaltung und in Microsoft 365 anlegen",
    );
  });

  it("Urheber und Kommentar der Abteilung, getrennt von der internen Notiz", () => {
    onboarding([
      onbAufgabe({
        isCompleted: true,
        completedAt: "2027-07-29T08:14:00.000Z",
        erledigtVon: { art: "LINK", name: "IT-Abteilung" },
        abteilungKommentar: "Konto angelegt, Notebook bestellt.",
        abteilungKommentarAm: "2027-07-29T08:14:00.000Z",
        notes: "Rücksprache mit der Schulleitung",
      }),
    ]);
    const k = onbKarte("o1");
    expect(k.querySelector("[data-urheber]")?.textContent).toBe(
      "erledigt von IT-Abteilung (Link) am 29.07.2027, 10:14",
    );
    const blau = k.querySelector('[data-box="abteilungskommentar"]') as HTMLElement;
    const gelb = k.querySelector('[data-box="interne-notiz"]') as HTMLElement;
    expect(blau.textContent).toBe(
      "Kommentar IT-Abteilung, 29.07.2027: Konto angelegt, Notebook bestellt.",
    );
    expect(gelb.textContent).toContain("Interne Notiz (nur im Portal)");
    expect(blau.textContent).not.toContain("Rücksprache");
  });

  it("zeigt die Ablehnung des Servers statt stillem Nichtstun", () => {
    onboarding([onbAufgabe()], {
      checklistFehler: "Der Vorgang ist abgelaufen. Die Checkliste kann nicht mehr geändert werden.",
    });
    expect(screen.getByRole("alert").textContent).toBe(
      "Der Vorgang ist abgelaufen. Die Checkliste kann nicht mehr geändert werden.",
    );
  });

  it("der Hauptknopf der Karte meldet „Dialog öffnen“ nach oben (Stepper nutzt denselben)", () => {
    const { setDialog } = onboarding([onbAufgabe()]);
    fireEvent.click(knopf("Abteilungen informieren …")!);
    expect(setDialog).toHaveBeenCalledWith(true);
    // Solange die Seite den Zustand nicht umlegt, bleibt der Dialog zu.
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("mit offenem Dialog: Empfänger und Sendeknopf", () => {
    onboarding([onbAufgabe()], { abteilungenDialogOffen: true });
    expect(screen.getByRole("dialog")).not.toBeNull();
    expect(screen.getByRole("button", { name: "2 E-Mails senden" })).not.toBeNull();
  });

  // ---- 11a. Ausstattung & Zugänge (Paket A3, Feinplan S16) ----

  /** Eine kleine Übersicht von HR: das Dienst-iPad mit Bemerkung der Führungskraft, Aufgabe `ipad`. */
  function ausstattung() {
    return ausstattungsUebersichtBauen({
      vorgang: {
        status: "SUPERVISOR_SUBMITTED",
        supervisorSubmittedAt: "2027-07-01T09:00:00.000Z",
        supervisorData: { isComplete: true, mitAusstattung: true },
      },
      darfBearbeiten: true,
      zeilen: [
        {
          id: "z-ipad",
          positionId: "pos-ipad",
          departmentKey: "IT",
          art: "JA_NEIN",
          angabeSchluessel: null,
          bezeichnung: "Dienst-iPad (Lernmittel)",
          sichtbarFuer: [],
          reihenfolge: 0,
          auswahl: [],
          angabe: null,
          bemerkung: "Mit Stift und Hülle",
          bemerkungQuelle: "FUEHRUNGSKRAFT",
          quelle: "FUEHRUNGSKRAFT",
        },
      ],
      hinweise: [],
      arbeitsortId: ORG,
      konfigs: KONFIGS,
      katalog: null,
      aufgaben: [{ id: "ipad", title: "Dienst-iPad (Lernmittel) bereitstellen", isCompleted: false }],
      verknuepfungen: [{ ausstattungId: "z-ipad", option: "", checklistItemId: "ipad" }],
      jetzt: JETZT,
    });
  }

  it("ohne Checklistenpunkte: Ausstattungs- und Abteilungskarte stehen VOR dem Leerzustand (Regel 20)", () => {
    onboarding([], { ausstattung: ausstattung(), darfAusstattungBearbeiten: true, onAusstattungAktion: jest.fn() });
    const ausstattungsKarte = document.querySelector('[data-karte="ausstattung-checkliste"]') as HTMLElement;
    const abteilungsKarte = document.querySelector('section[aria-labelledby="abteilungen-karte-titel"]') as HTMLElement;
    const leer = document.querySelector('[data-leer="checkliste"]') as HTMLElement;
    expect(ausstattungsKarte).not.toBeNull();
    expect(abteilungsKarte).not.toBeNull();
    expect(leer.textContent).toContain("Keine Checkliste");
    const vor = (a: Node, b: Node) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    expect(vor(ausstattungsKarte, abteilungsKarte)).toBe(true);
    expect(vor(abteilungsKarte, leer)).toBe(true);
    // Der Leerzustand ersetzt nur Fortschritt und Liste.
    expect(document.querySelector('[data-fortschritt="checkliste"]')).toBeNull();
  });

  it("ohne Checklistenpunkte und ohne Übersicht (keine HR-Rolle): Abteilungskarte und Leerzustand", () => {
    onboarding([]);
    expect(document.querySelector('[data-karte="ausstattung-checkliste"]')).toBeNull();
    expect(document.querySelector('section[aria-labelledby="abteilungen-karte-titel"]')).not.toBeNull();
    expect(document.querySelector('[data-leer="checkliste"]')).not.toBeNull();
  });

  it("zwei von fünf Punkten entfallen: Kopfzeile und Balken zählen x/3, Haken gesperrt, „Entfällt“ statt „erledigt von“", () => {
    const toggle = jest.fn();
    onboarding(
      [
        onbAufgabe({ id: "a", isCompleted: true, completedAt: "2027-07-21T08:00:00.000Z", erledigtVon: { art: "LINK", name: "IT-Abteilung" } }),
        onbAufgabe({ id: "b" }),
        onbAufgabe({ id: "c" }),
        onbAufgabe({
          id: "weg1",
          isCompleted: true,
          completedAt: "2027-07-20T08:00:00.000Z",
          erledigtVon: { art: "PORTAL", name: "Erika Muster" },
          entfaelltAm: "2027-07-20T08:00:00.000Z",
          herkunft: "AUSSTATTUNG",
        }),
        onbAufgabe({ id: "weg2", isCompleted: true, entfaelltAm: "2027-07-20T08:00:00.000Z", herkunft: "AUSSTATTUNG" }),
      ],
      { toggleChecklistItem: toggle },
    );
    const fortschritt = document.querySelector('[data-fortschritt="checkliste"]') as HTMLElement;
    expect(fortschritt.textContent).toContain("1 von 3 Aufgaben erledigt");
    expect(fortschritt.textContent).toContain("33 %");
    expect((fortschritt.querySelector("[style]") as HTMLElement).style.width).toBe("33%");

    const weg = onbKarte("weg1");
    const haken = within(weg).getByRole("button", { name: ZUSATZ_TEXTE.haken }) as HTMLButtonElement;
    expect(haken.disabled).toBe(true);
    fireEvent.click(haken);
    expect(toggle).not.toHaveBeenCalled();
    expect(weg.querySelector('[data-kennzeichen="entfaellt"]')).not.toBeNull();
    expect(weg.querySelector("[data-urheber]")).toBeNull();
    expect(weg.textContent).not.toContain("erledigt im Portal von");
    expect(weg.textContent).not.toContain("Fällig:");
    // Die erledigte, nicht entfallene Aufgabe behält ihren Urheber und ihren Haken.
    expect(onbKarte("a").querySelector("[data-urheber]")?.textContent).toBe("erledigt von IT-Abteilung (Link) am 21.07.2027, 10:00");
    expect(within(onbKarte("a")).getByRole("button", { name: "Als offen markieren" })).not.toBeNull();
  });

  it("nur entfallene Punkte: Fortschritt 0 von 0 — nicht „fertig“", () => {
    onboarding([onbAufgabe({ id: "weg", isCompleted: true, entfaelltAm: "2027-07-20T08:00:00.000Z" })]);
    const fortschritt = document.querySelector('[data-fortschritt="checkliste"]') as HTMLElement;
    expect(fortschritt.textContent).toContain("0 von 0 Aufgaben erledigt");
    expect(fortschritt.textContent).toContain("0 %");
  });

  it("„Eilt“ und die Bemerkung zur Position (nur HR, aus der Übersicht) unter der Aufgabe", () => {
    onboarding([onbAufgabe({ id: "ipad", title: "Dienst-iPad (Lernmittel) bereitstellen", herkunft: "AUSSTATTUNG", eilt: true })], {
      ausstattung: ausstattung(),
      darfAusstattungBearbeiten: true,
      onAusstattungAktion: jest.fn(),
    });
    const k = onbKarte("ipad");
    expect(k.querySelector('[data-kennzeichen="eilt"]')).not.toBeNull();
    expect(k.querySelector("[data-bemerkung]")?.textContent).toBe(`${bemerkungLabel("FUEHRUNGSKRAFT")}Mit Stift und Hülle`);
  });

  it("ohne Übersicht (keine HR-Rolle) keine Bemerkung an der Aufgabe", () => {
    onboarding([onbAufgabe({ id: "ipad", herkunft: "AUSSTATTUNG" })]);
    expect(onbKarte("ipad").querySelector("[data-bemerkung]")).toBeNull();
  });
});

// =============================================
// 12. Onboarding: der fruehere Stepper-Schritt „Checkliste abarbeiten“ ist mit
//     der neuen Detailseite entfallen. „Abteilungen informieren …“ bietet jetzt
//     der Adapter an (Menue bzw. „Jetzt dran“) — getestet in
//     prozess-onboarding.test.ts, samt Rechten, Sperre und Abschluss.
// =============================================

// =============================================
// 13. Offboarding, Ausstattung & Zugänge Stufe 2 (A4, S32): Einstellung
//     zuordnen, Rücknahmeaufgaben im Reiter Checkliste, Stepper
// =============================================

describe("Einstellung zuordnen und Rücknahmeaufgaben (Offboarding, Stufe 2)", () => {
  const LEER_VORSCHLAG = { rueckgaben: [], sperraufgaben: [], hinweisZentral: [], hinweisAndereEinrichtung: [], schonImAustritt: [] };

  /** Feld `rueckgaben` wie der Server es fuer HR liefert (hier nur, was Uebersicht und Checkliste lesen). */
  function rueckgabenStand(teil: Partial<RueckgabenUebersicht> = {}): RueckgabenUebersicht {
    const text = LAGE_TEXTE.KEINE_EINSTELLUNG({ nr: "", gegenstaende: 0, zugaenge: 0, ohneVermerk: 0 });
    return {
      einstellung: null,
      weitereBeschaeftigung: null,
      arbeitsort: null,
      einrichtungen: {},
      lage: "KEINE_EINSTELLUNG",
      text,
      zusatz: null,
      gedaechtnisstuetze: GEDAECHTNISSTUETZE,
      zuordnungEmpfohlen: true,
      aktionen: { zuordnen: true, loesen: false, aktualisieren: false, ohneVermerk: false },
      zeilen: [],
      sperraufgaben: [],
      vorschlag: LEER_VORSCHLAG,
      ohneVermerk: [],
      loesen: null,
      offen: [],
      schritt: { erledigt: true, text },
      fortschritt: { erledigt: 0, gesamt: 0 },
      merkerWechsel: null,
      protokoll: { art: "RUECKGABE", noetig: false, hochgeladenAm: null, text: null },
      ...teil,
    };
  }

  function austritt(teil: Partial<OffboardingData> = {}): OffboardingData {
    return {
      id: "vorgang-1",
      displayId: "OFF-2027-GYM-014",
      employeeEmail: "max.mustermann@fes-minden.de",
      employeeFirstName: "Max",
      employeeLastName: "Mustermann",
      employeePersonalNr: null,
      employeePrivateEmail: null,
      exitType: "KUENDIGUNG_ARBEITNEHMER",
      exitReason: null,
      noticeDate: null,
      lastWorkingDay: BEZUG,
      contractEndDate: null,
      noticePeriodEnd: null,
      status: "NOTICE_PERIOD",
      initiatedAt: "2027-06-01T00:00:00.000Z",
      completedAt: null,
      dataRetentionDate: null,
      organization: { id: ORG, name: "FES Minden", mandantNumber: "10" },
      exitData: null,
      returnItems: [],
      documents: [],
      checklistItems: [],
      notes: [],
      departmentLinks: [],
      supervisorEmail: null,
      supervisorName: null,
      fuehrungskraft: { email: null, name: null, quelle: null },
      abteilungen: daten(),
      ...teil,
    };
  }

  function uebersichtZeigen(d: OffboardingData, onZuordnen?: () => void) {
    render(
      <TabOverview
        data={d}
        editingField={null}
        editingValue=""
        savingField={false}
        setEditingField={jest.fn()}
        setEditingValue={jest.fn()}
        handleFieldSave={jest.fn()}
        onNavigateTab={jest.fn()}
        onZuordnen={onZuordnen}
      />,
    );
  }

  function aufgabeOff(teil: Partial<ChecklistItemData>): ChecklistItemData {
    return {
      id: "a1",
      title: "IT-Zugänge und E-Mail-Konto sperren",
      category: "Phase 5: Letzter Tag",
      orderIndex: 1,
      description: null,
      assigneeDepartment: "IT",
      isCompleted: false,
      completedAt: null,
      completedById: null,
      dueDate: "2027-07-31T00:00:00.000Z",
      notes: null,
      ...teil,
    };
  }

  function checkliste(extra: Partial<React.ComponentProps<typeof TabChecklist>> = {}) {
    render(
      <TabChecklist
        checklistItems={[aufgabeOff({})]}
        togglingItems={new Set()}
        toggleChecklistItem={jest.fn()}
        editingChecklistNoteId={null}
        setEditingChecklistNoteId={jest.fn()}
        checklistNoteText=""
        setChecklistNoteText={jest.fn()}
        savingChecklistNote={false}
        saveChecklistNote={jest.fn()}
        abteilungen={daten()}
        onAbteilungsAktion={jest.fn()}
        {...extra}
      />,
    );
  }

  const hinweis = () => document.querySelector('[data-hinweis="zuordnung-empfohlen"]') as HTMLElement | null;

  it("Abteilungskarte: Hinweis „Einstellung zuordnen, bevor Sie die Abteilungen informieren“ mit Knopf – nur mit `empfohlen`", () => {
    const onZuordnen = jest.fn();
    karte(daten(), { zuordnung: { empfohlen: true, onZuordnen } });
    expect(hinweis()!.textContent).toContain("Einstellung zuordnen, bevor Sie die Abteilungen informieren");
    fireEvent.click(within(hinweis()!).getByRole("button", { name: "Einstellung zuordnen …" }));
    expect(onZuordnen).toHaveBeenCalledTimes(1);
  });

  it("Abteilungskarte ohne die Eigenschaft: gleiche Ausgabe wie bisher (auch mit `empfohlen: false`)", () => {
    const { container: ohne } = render(<AbteilungenKarte abteilungen={daten()} onAktion={jest.fn()} jetzt={JETZT} />);
    const html = ohne.innerHTML;
    const { container: mit } = render(
      <AbteilungenKarte abteilungen={daten()} onAktion={jest.fn()} jetzt={JETZT} zuordnung={{ empfohlen: false, onZuordnen: jest.fn() }} />,
    );
    expect(mit.innerHTML).toBe(html);
    expect(html).not.toContain("zuordnung-empfohlen");
  });

  it("Abteilungskarte nur lesend (abgeschlossen bzw. ohne Recht): kein Hinweis", () => {
    karte(daten({ abgeschlossen: true }), { zuordnung: { empfohlen: true, onZuordnen: jest.fn() } });
    expect(hinweis()).toBeNull();
  });

  it("Tab Checkliste reicht den Hinweis an die Abteilungskarte durch", () => {
    const onZuordnen = jest.fn();
    checkliste({ zuordnungEmpfohlen: true, onZuordnen });
    fireEvent.click(within(hinweis()!).getByRole("button", { name: "Einstellung zuordnen …" }));
    expect(onZuordnen).toHaveBeenCalledTimes(1);
  });

  it("Tab Checkliste: Rücknahme-, Sperr- und Folgeaufgaben ohne Bearbeitungsrecht ohne Haken; Vorlagenaufgaben unverändert", () => {
    checkliste({
      darfAbteilungsAktionen: false,
      checklistItems: [
        aufgabeOff({ id: "vorlage" }),
        aufgabeOff({ id: "ruecknahme", title: "Dienst-iPad (Lernmittel) zurücknehmen", herkunft: "AUSGABE", ausgabeId: "ag-ipad" }),
        aufgabeOff({ id: "folge", title: "Schließung prüfen: Schlüssel", herkunft: "AUSGABE_FEHLT", ausgabeId: "ag-gs", isCompleted: true, completedAt: "2027-07-29T08:00:00.000Z" }),
      ],
    });
    const karteVon = (id: string) => document.querySelector(`[data-aufgabe="${id}"]`) as HTMLElement;
    expect(within(karteVon("vorlage")).getByRole("button", { name: "Als erledigt markieren" })).not.toBeNull();
    expect(within(karteVon("ruecknahme")).queryByRole("button", { name: /markieren$/ })).toBeNull();
    expect(karteVon("ruecknahme").querySelector("[data-ohne-haken]")?.textContent).toBe("offen");
    expect(within(karteVon("folge")).queryByRole("button", { name: /markieren$/ })).toBeNull();
    expect(karteVon("folge").querySelector("[data-ohne-haken]")?.textContent).toBe("erledigt");
  });

  it("Tab Checkliste: an der Rücknahmeaufgabe der Zustand als Text und der Verweis auf den Reiter Rückgaben", () => {
    const zumReiter = jest.fn();
    checkliste({
      checklistItems: [
        aufgabeOff({ id: "ruecknahme", title: "Schlüssel: Haupteingang zurücknehmen", herkunft: "AUSGABE", ausgabeId: "ag-gs", isCompleted: true }),
        aufgabeOff({ id: "sperre", title: "Zugänge sperren", herkunft: "AUSGABE", ausgabeId: "ag-zugang" }),
      ],
      returnItems: [
        {
          id: "r-gs",
          category: "SCHLUESSEL",
          itemName: "Schlüssel: Haupteingang",
          serialNumber: "GS-114",
          isReturned: false,
          returnedAt: null,
          condition: null,
          notes: null,
          zustand: "FEHLT",
          ausgabeId: "ag-gs",
        },
      ],
      onZumReiterRueckgaben: zumReiter,
    });
    const r = document.querySelector('[data-aufgabe="ruecknahme"]') as HTMLElement;
    expect(r.querySelector("[data-ruecknahme-zustand]")?.textContent).toContain("Rückgabe: fehlt");
    // Mit Recht bleibt der Haken (er heisst „zurück“, G15).
    expect(within(r).getByRole("button", { name: "Als offen markieren" })).not.toBeNull();
    fireEvent.click(within(r).getByRole("button", { name: "Zustand im Reiter „Rückgaben“ wählen" }));
    expect(zumReiter).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[data-aufgabe="sperre"] [data-ruecknahme-zustand]')).toBeNull();
  });

  it("Stepper „Rückgaben einsammeln“: Hinweis und Knopf „Einstellung zuordnen …“ nur mit `zuordnungEmpfohlen`", () => {
    const onZuordnen = jest.fn();
    uebersichtZeigen(austritt({ rueckgaben: rueckgabenStand() }), onZuordnen);
    expect(seitentext()).toContain("Einstellung zuordnen, bevor Sie die Abteilungen informieren");
    fireEvent.click(screen.getByRole("button", { name: "Einstellung zuordnen …" }));
    expect(onZuordnen).toHaveBeenCalledTimes(1);
  });

  it("Stepper mit `rueckgaben` ohne Empfehlung: Text und Stand vom Server; ohne `rueckgaben` wie bisher, Kategorie mit Namen", () => {
    const offen = rueckgabenStand({
      zuordnungEmpfohlen: false,
      aktionen: { zuordnen: true, loesen: false, aktualisieren: false, ohneVermerk: false },
      offen: [{ titel: "Dienst-iPad (Lernmittel)", stelle: "IT-Abteilung" }],
      schritt: { erledigt: false, text: "Laut Portal ausgegeben (Einstellung 2027-GYM-007, von HR zugeordnet): 1 Gegenstand, 0 Zugänge." },
    });
    uebersichtZeigen(austritt({ rueckgaben: offen }), jest.fn());
    expect(seitentext()).not.toContain("bevor Sie die Abteilungen informieren");
    expect(seitentext()).toContain("Laut Portal ausgegeben (Einstellung 2027-GYM-007, von HR zugeordnet)");
    expect(seitentext()).toContain("Dienst-iPad (Lernmittel)");
    expect(screen.queryByRole("button", { name: "Einstellung zuordnen …" })).toBeNull();
  });

  it("Stepper mit `rueckgaben`: Fortschritt aus derselben Quelle wie Liste und Stand – nie „4/4“ neben einer offenen Sperraufgabe (Review A4c)", () => {
    const zeile = (id: string) => ({
      id,
      category: "IT_HARDWARE",
      itemName: `Gerät ${id}`,
      serialNumber: null,
      isReturned: true,
      returnedAt: "2027-07-29T08:00:00.000Z",
      condition: null,
      notes: null,
      zustand: "ZURUECK",
      ausgabeId: `ag-${id}`,
    });
    const stand = rueckgabenStand({
      zuordnungEmpfohlen: false,
      offen: [{ titel: "Zugänge (Portal, E-Mail) sperren", stelle: "IT-Abteilung" }],
      schritt: { erledigt: false, text: "Laut Portal ausgegeben." },
      fortschritt: { erledigt: 4, gesamt: 5 },
    });
    uebersichtZeigen(austritt({ rueckgaben: stand, returnItems: ["r1", "r2", "r3", "r4"].map(zeile) }), jest.fn());
    expect(seitentext()).toContain("4/5");
    expect(seitentext()).not.toContain("4/4");
    expect(seitentext()).toContain("Zugänge (Portal, E-Mail) sperren");
  });

  it("Stepper ohne `rueckgaben` (andere Rollen): Kategorie als Name statt Rohwert, „erledigt“ zählt jeden Zustand", () => {
    uebersichtZeigen(
      austritt({
        returnItems: [
          { id: "r1", category: "IT_HARDWARE", itemName: "Dienstlaptop", serialNumber: null, isReturned: false, returnedAt: null, condition: null, notes: null },
          { id: "r2", category: "SCHLUESSEL", itemName: "Schlüssel", serialNumber: null, isReturned: false, returnedAt: null, condition: null, notes: null, zustand: "FEHLT" },
        ],
      }),
    );
    expect(seitentext()).toContain("IT-Hardware");
    expect(seitentext()).not.toContain("IT_HARDWARE");
    expect(seitentext()).toContain("1/2");
    expect(seitentext()).not.toContain("bevor Sie die Abteilungen informieren");
  });
});
