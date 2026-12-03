/**
 * Statusseite unter dem Fragebogen-Link (UX-Umbau U5b, Feinplan 4.5)
 *
 * Rein und client-sicher. Nach der Abgabe zeigt der Link statt „bereits
 * eingereicht" eine Seite, die nur sagt, was das Portal SICHER weiss:
 *
 *   - wann der Fragebogen eingegangen ist,
 *   - ob die Personalabteilung ihn geprueft hat,
 *   - wann ihr ein Dokumentenpaket geschickt wurde (nur, wenn es eines gab),
 *   - den ersten Arbeitstag — erst nach der Pruefung und nur aus den
 *     eingereichten Modalitaeten der Fuehrungskraft,
 *   - ob die Personalabteilung Unterlagen nachgefordert hat, auf die sie noch
 *     WARTET (Positionen angefordert oder zurueckgewiesen), mit Frist — eine
 *     schon uebermittelte Nachforderung, die HR noch prueft, ist kein Auftrag
 *     an die Person.
 *
 * COMPLETED erreicht diese Seite nicht: `validateMagicToken` sperrt den Link
 * eines abgeschlossenen Vorgangs auch zum Lesen (410, Fehlerseite).
 *
 * Keine Dauer-Zusage, keine Station „kommt noch", die es im Einzelfall gar
 * nicht gibt (nicht jeder Vorgang bekommt ein Paket). Der Block `stand` der
 * GET-Antwort traegt nur Zeitstempel und Kalendertage — keine Namen, keine
 * Adressen, keine Namen von Unterlagen.
 *
 * Der Link der Nachforderung steht hier NICHT: Er liegt nur als Hash in der
 * Datenbank (Paket 4, Regel 2), die Person hat ihn per E-Mail bekommen.
 */
import { formatDatumDE } from "./format";

/** Was die Route ueber den Vorgang wissen muss (schmal, ohne Personaldaten). */
export interface StandQuelle {
  status: string;
  submittedAt: Date | null;
  reviewedAt: Date | null;
  /** Letzter Versand eines Dokumentenpakets an die Adresse des Vorgangs. */
  paketVersendetAm: Date | null;
  /** Nur aus EINGEREICHTEN Modalitaeten (`supervisorSubmittedAt` gesetzt). */
  vertragsbeginn: Date | null;
  /** Frist einer Nachforderung, die auf die Person wartet (Kalendertag), sonst null. */
  nachforderungFrist: Date | null;
  /** Heutiger Berliner Kalendertag JJJJ-MM-TT (`heuteInBerlin`). */
  heute: string;
}

/** Block `stand` der Antwort von `GET /api/fragebogen/[token]`. */
export interface FragebogenStand {
  /** ISO-Zeitpunkt; null bei Bestandsakten ohne Zeitstempel. */
  eingegangenAm: string | null;
  /** ISO-Zeitpunkt der Pruefung; null = Pruefung laeuft. */
  geprueftAm: string | null;
  geprueft: boolean;
  unterlagenVersendetAm: string | null;
  /** Kalendertag JJJJ-MM-TT, nur nach der Pruefung. */
  ersterArbeitstag: string | null;
  /** Kalendertag JJJJ-MM-TT einer Nachforderung, die auf die Person wartet. */
  nachforderungFrist: string | null;
  /** Die Frist liegt vor heute — dann kein „bis zum …" mehr. */
  nachforderungFristVorbei: boolean;
}

const GEPRUEFT = new Set(["REVIEWED", "COMPLETED"]);

/**
 * Wann der Link die Statusseite statt des Formulars zeigt: nur wenn die Person
 * SELBST abgesendet hat — oder HR den Vorgang schon geprueft oder
 * abgeschlossen hat (dann ist der Fragebogen fuer sie ohnehin zu). Nie am
 * Status SUPERVISOR_*: Sendete die Fuehrungskraft zuerst ab, saehe die Person
 * sonst „eingereicht", obwohl ihr Fragebogen noch offen ist.
 * Dieselbe Regel fuer Route (`stand`) und Seite.
 */
export function fragebogenEingereicht(mitarbeiterAbgesendet: boolean, status: string): boolean {
  return mitarbeiterAbgesendet || GEPRUEFT.has(status);
}

/** Kalendertag einer `@db.Date`-Spalte (UTC-Mitternacht) als JJJJ-MM-TT. */
function kalendertag(wert: Date | null): string | null {
  return wert ? wert.toISOString().slice(0, 10) : null;
}

export function fragebogenStandBauen(q: StandQuelle): FragebogenStand {
  const geprueft = GEPRUEFT.has(q.status);
  const frist = kalendertag(q.nachforderungFrist);
  return {
    eingegangenAm: q.submittedAt?.toISOString() ?? null,
    geprueft,
    geprueftAm: geprueft ? (q.reviewedAt?.toISOString() ?? null) : null,
    unterlagenVersendetAm: q.paketVersendetAm?.toISOString() ?? null,
    // Vor der Pruefung kann sich der Vertragsbeginn noch aendern (HR korrigiert
    // die Modalitaeten) — die Seite nennt ihn erst danach.
    ersterArbeitstag: geprueft ? kalendertag(q.vertragsbeginn) : null,
    nachforderungFrist: frist,
    // JJJJ-MM-TT vergleicht sich als Zeichenkette richtig.
    nachforderungFristVorbei: frist !== null && frist < q.heute,
  };
}

/** erledigt = Haken, laeuft = wartet auf die Personalabteilung, datum = reine Angabe. */
export type StationZustand = "erledigt" | "laeuft" | "datum";

export interface Station {
  titel: string;
  wert: string;
  zustand: StationZustand;
}

/** Die Zeilen der Statusseite, in dieser Reihenfolge. */
export function fragebogenStationen(stand: FragebogenStand): Station[] {
  const stationen: Station[] = [];
  if (stand.eingegangenAm) {
    stationen.push({
      titel: "Fragebogen eingegangen",
      wert: `am ${formatDatumDE(stand.eingegangenAm)}`,
      zustand: "erledigt",
    });
  }
  stationen.push(
    stand.geprueft
      ? {
          titel: "Prüfung durch die Personalabteilung",
          wert: stand.geprueftAm ? `erledigt am ${formatDatumDE(stand.geprueftAm)}` : "erledigt",
          zustand: "erledigt",
        }
      : { titel: "Prüfung durch die Personalabteilung", wert: "läuft", zustand: "laeuft" },
  );
  if (stand.unterlagenVersendetAm) {
    stationen.push({
      titel: "Unterlagen",
      wert: `per E-Mail verschickt am ${formatDatumDE(stand.unterlagenVersendetAm)}`,
      zustand: "erledigt",
    });
  }
  if (stand.ersterArbeitstag) {
    stationen.push({
      titel: "Erster Arbeitstag",
      wert: formatDatumDE(stand.ersterArbeitstag),
      zustand: "datum",
    });
  }
  return stationen;
}

/** Ueberschrift der Seite. */
export function fragebogenStandTitel(stand: FragebogenStand): string {
  return stand.eingegangenAm ? "Ihr Fragebogen ist eingegangen" : "Ihr Fragebogen liegt bei der Personalabteilung";
}
