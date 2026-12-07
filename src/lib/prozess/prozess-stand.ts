/**
 * Prozess-Stand: das Datenmodell der Prozessleiste (UX-Umbau, Pilot Vertragsende)
 *
 * Rein und client-sicher: kein Prisma, kein `next/*`, keine Uhr. Ein Adapter je
 * Modul (`src/lib/prozess/<modul>.ts`) macht aus einem Vorgang einen
 * `ProzessStand`; die Prozessleiste zeichnet ihn, ohne das Modul zu kennen.
 *
 * Der Adapter liefert SCHLUESSEL von Handlungen (`aktion`), keine Knoepfe und
 * keine Handler: So bleibt er rein, und dieselbe Zeile kann spaeter Listen und
 * die Startseite fuettern. Ob eine Handlung als Knopf erscheint, entscheidet
 * die Seite (nur mit Bearbeitungsrecht).
 *
 * Bewusst nur die Zustaende, die die Module bisher brauchen. Das Onboarding
 * hat „parallel" (`parallelZu`), den Stand einer Spur (`fortschritt`) und die
 * Person als dritte Partei gebracht (docs/module/ux-ui/onboarding-feinplan.md,
 * Abschnitt 3.1) — rein additiv, das Vertragsende bleibt unberuehrt.
 * „blockiert", „Schleife" und der Zeitachsen-Modus kommen mit dem Modul, das
 * sie braucht (docs/module/ux-ui/pilot-feinplan.md, Abschnitt 2).
 */

export type SchrittStatus = "erledigt" | "aktiv" | "kommend" | "uebersprungen";

export interface ProzessSchritt {
  key: string;
  /** Kurz, ein bis zwei Woerter: „Rückmeldung". */
  titel: string;
  status: SchrittStatus;
  /** Bei wem der Schritt liegt: „HR", „Führungskraft". */
  zustaendig?: string;
  /** Ergebnis oder Stand in einem Wort: „Übernahme", „abgelehnt", „MAV offen". */
  notiz?: string;
  /** ISO-Zeitpunkt; die Leiste formatiert ihn. */
  datum?: string;
  /** Verzweigung: der NICHT gewaehlte Weg, als Hinweis („sonst: Offboarding"). */
  sonst?: string;
  /** Ein Klick auf den Schritt oeffnet diesen Reiter. Ohne Angabe ist der Schritt kein Knopf. */
  reiter?: string;
  /**
   * Schluessel des Nachbarschritts, der gleichzeitig laufen kann (Onboarding:
   * Fragebogen und Modalitaeten). Immer GEGENSEITIG gesetzt. Ob die Leiste den
   * Satz „… laufen parallel" schreibt, entscheidet sie selbst: nur, wenn
   * BEIDE aktiv sind (`parallelAktiv`).
   */
  parallelZu?: string;
  /** Stand innerhalb des Schritts, kurz: „7/10". */
  fortschritt?: string;
}

export type JetztDranBei = "HR" | "FUEHRUNGSKRAFT" | "PERSON" | "PERSON_UND_FUEHRUNGSKRAFT";

/**
 * Anzeigename dessen, bei dem der naechste Schritt liegt. Die EINE Tabelle
 * dafuer: Die Prozessleiste liest sie heute, Listen und Startseite spaeter —
 * der Baustein selbst kennt keine Namen.
 */
export const BEI_NAME: Record<JetztDranBei, string> = {
  HR: "HR",
  FUEHRUNGSKRAFT: "Führungskraft",
  PERSON: "Person",
  PERSON_UND_FUEHRUNGSKRAFT: "Person und Führungskraft",
};

export interface JetztDran<Aktion extends string = string> {
  /** Was als Naechstes geschieht, als ein Satz ohne Punkt. */
  satz: string;
  bei: JetztDranBei;
  /** Zusammenhang in einer Zeile: was schon geschehen ist, was danach kommt. */
  unterzeile?: string;
  /** Frist in einer Zeile: „Vertragsende 30.09.2026 · in 4 Tagen". */
  frist?: string;
  /** Wie dringend die Frist ist; ohne Angabe keine Hervorhebung. */
  dringlichkeit?: "critical" | "wait";
  /** Die eine Handlung. */
  aktion?: Aktion;
  /** Hoechstens eine zweite, nachrangige. */
  nebenAktion?: Aktion;
}

export interface ProzessStand<Aktion extends string = string> {
  modus: "schritte";
  schritte: ProzessSchritt[];
  /** `null`: nichts mehr zu tun (abgeschlossen, abgebrochen) oder Stand unbekannt. */
  jetztDran: JetztDran<Aktion> | null;
  /**
   * Wie der Ablauf endete. „abgebrochen“ (Vertragsende: storniert) und
   * „abgesagt“ (Onboarding: EXPIRED, die Einstellung findet nicht statt — das
   * Wort der Statuspille, Feinplan Onboarding 3.4) zeichnet die Leiste gleich.
   */
  ende?: "abgeschlossen" | "abgebrochen" | "abgesagt";
}

/**
 * Das Ende eines Ablaufs als Wort — die EINE Tabelle dafuer: Der Kasten der
 * Prozessleiste liest sie, `schrittKurzform` ebenfalls.
 */
export const ENDE_NAME: Record<NonNullable<ProzessStand["ende"]>, string> = {
  abgeschlossen: "Abgeschlossen",
  abgebrochen: "Abgebrochen",
  abgesagt: "Abgesagt",
};

/**
 * Die beiden Schritte, die gerade GLEICHZEITIG laufen: zwei aktive Schritte,
 * die sich gegenseitig ueber `parallelZu` nennen, in der Reihenfolge der
 * Leiste. Sonst `null` — ein einseitiges `parallelZu` oder ein zweiter aktiver
 * Schritt ohne Bezug ist kein „parallel" (die Leiste schreibt den Satz nur
 * dann, CLAUDE.md „Onboarding: zwei Spuren").
 */
export function parallelAktiv(stand: ProzessStand): [number, number] | null {
  const schritte = stand.schritte;
  for (let i = 0; i < schritte.length; i++) {
    const a = schritte[i];
    if (a.status !== "aktiv" || !a.parallelZu) continue;
    const j = schritte.findIndex((b, k) => k > i && b.key === a.parallelZu);
    if (j < 0) continue;
    const b = schritte[j];
    if (b.status === "aktiv" && b.parallelZu === a.key) return [i, j];
  }
  return null;
}

/**
 * „Schritt 4 von 5 · Vertrag" — die Kurzform der Leiste fuer schmale
 * Bildschirme und spaeter fuer Listen. Laufen zwei Schritte parallel
 * (`parallelAktiv`), nennt sie beide: „Schritte 2 und 3 von 6 · Fragebogen,
 * Modalitäten". Ohne aktiven Schritt das Ende („Abgeschlossen",
 * „Abgebrochen") oder "".
 */
export function schrittKurzform(stand: ProzessStand): string {
  const gesamt = stand.schritte.length;
  const parallel = parallelAktiv(stand);
  if (parallel) {
    const [i, j] = parallel;
    return `Schritte ${i + 1} und ${j + 1} von ${gesamt} · ${stand.schritte[i].titel}, ${stand.schritte[j].titel}`;
  }
  const index = stand.schritte.findIndex((s) => s.status === "aktiv");
  if (index >= 0) {
    return `Schritt ${index + 1} von ${gesamt} · ${stand.schritte[index].titel}`;
  }
  return stand.ende ? ENDE_NAME[stand.ende] : "";
}
