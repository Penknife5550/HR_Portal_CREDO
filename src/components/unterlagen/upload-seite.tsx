"use client";

/**
 * Oeffentliche Upload-Seite „Unterlagen nachreichen" (Paket 4, Magic Link ohne Anmeldung)
 *
 * Die Person laedt zu jeder angeforderten Unterlage eine oder mehrere Dateien
 * hoch und gibt sie mit „Unterlagen übermitteln" an die Personalabteilung.
 * Hochladen legt nur einen Entwurf an, den HR nie sieht; bis zum Übermitteln
 * laesst er sich wieder entfernen. Teilweises Übermitteln ist moeglich (P:1371).
 *
 * Die Seite spricht nur mit der oeffentlichen API (src/lib/unterlagen-upload.ts)
 * und zeigt, was dort ankommt — Texte, Stand je Unterlage und Fristsatz kommen
 * fertig vom Server bzw. aus src/lib/unterlagen.ts (`MELDUNGEN`). Die Regeln
 * (Feinplanung docs/module/onboarding/paket4-feinplanung.md, 5.3–5.5, 10.1):
 *
 *   1. **Eine Datei je Anfrage, nacheinander** (genau ein Feld `datei`). Vor dem
 *      Senden prueft die Seite Groesse (9,5 MB), Typ und die Zahl je Unterlage —
 *      eine Datei, die ohnehin abgewiesen wuerde, geht gar nicht erst hinaus.
 *      Verkleinert wird im Browser nichts (Stufe 1). Entscheidend bleibt der
 *      Server: Er erkennt den Typ aus den Bytes.
 *   2. **429:** Die Seite wartet `Retry-After` ab und versucht es selbst erneut
 *      (hoechstens dreimal). Bis dahin steht der Hinweis im Balken unten.
 *   3. **Fehler bleiben stehen** — je Datei an ihrer Unterlage, mit
 *      `role="alert"`, bis zur naechsten Aktion dort. Nie nach ein paar
 *      Sekunden ausblenden: Am Handy steckt die Person dann oft noch im
 *      Dateiwaehler und saehe die Meldung nie. Ein abgelehntes „Gültig bis"
 *      steht getrennt davon unter seinem Feld (`aria-invalid`) und geht erst,
 *      wenn sich das Feld aendert oder die Speicherung klappt — ein Hochladen
 *      an derselben Unterlage raeumt es nicht ab. Angesagt wird eine Meldung,
 *      wenn sie erscheint: Dieselbe Meldung beim naechsten Versuch wird deshalb
 *      erst geleert UND gezeichnet (`flushSync`), dann neu gesetzt.
 *   4. **„Gültig bis"** speichert beim Verlassen des Feldes und geht beim
 *      Übermitteln noch einmal mit (der Server speichert es in derselben
 *      Transaktion) — sonst ginge ein Datum verloren, das beim Tippen auf
 *      „Übermitteln" noch unterwegs war. Übermitteln wartet eine laufende
 *      Speicherung ab und sendet nicht, solange ein Datum abgelehnt ist: Der
 *      Server wiese sonst die GANZE Übermittlung ab.
 *   5. **Nur ein GET beim Oeffnen**, auch im StrictMode. Ein GET schreibt
 *      nichts; der Merker verhindert nur die doppelte Anfrage.
 *   6. **Das Linkende steht erst nach der Frist da** — vorher gibt es genau ein
 *      Datum, die Frist (5.3). Deshalb nennt die Fusszeile, anders als die
 *      Aufgabenseite der Abteilungen, keine Gueltigkeit des Links.
 *   7. **Freitexte der Personalabteilung** (Nachricht, Hinweis, Begruendung)
 *      nur als Text — die CSP erlaubt `unsafe-inline`.
 *   8. **Übermitteln ist fuer diese Unterlagen endgueltig** — danach nimmt
 *      keine von ihnen noch Dateien an, bis HR zurueckweist. Deshalb nennen
 *      Erklaerung und Balken das VOR dem Tippen, der Balken samt Namen.
 *   9. **Schriftform:** Der Hinweis auf das unterschriebene Original steht
 *      immer da, ausser die Unterlage entfaellt (P:1457) — auch nach dem
 *      Übermitteln und nach der Annahme. Das Portal verfolgt das Original
 *      nicht; ein angenommener Scan ersetzt es nicht.
 *  10. **409 „alles geprüft"** auf einem Schreibweg laedt den Stand neu: HR hat
 *      inzwischen entschieden, Entwuerfe einer entfallenen Unterlage gibt es
 *      nicht mehr. Scheitert das Laden, bleibt die Seite wenigstens auf „nur
 *      lesen".
 *
 * Oberflaeche (UX-Umbau U5c, Feinplan U5, 4.7): Laden und Fehlerseite stehen
 * seit U5a als `LinkZustand` im Rahmen, die Arbeitsansicht seit U5c im
 * `FormularRahmen` (Kopf mit der Vorgangsnummer). Je Unterlage eine Zeile der
 * Gruppe „Angeforderte Unterlagen“ mit dem Stand als `Statuspille`
 * (`UNTERLAGE_STAND_TON`: die Person ist dran `info`, die Personalabteilung
 * `wait`, zurueckgewiesen `critical`, angenommen `ok`, entfaellt `neutral`);
 * Frist als `Hinweis`, Original, Begruendung und „voll“ als `ZeilenHinweis`.
 * Der Balken mit „Unterlagen übermitteln“ klebt am unteren Rand der Spalte
 * (`sticky`), statt fest ueber der ganzen Breite zu liegen. Aufrufe, Texte,
 * Fokusfuehrung und `data-*`-Kennungen sind unveraendert.
 */

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Check, Plus, X } from "lucide-react";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { BUTTON_FARBEN, Button } from "@/components/ui/button";
import { Gruppe } from "@/components/ui/gruppe";
import { Hinweis } from "@/components/ui/hinweis";
import { Leerzustand } from "@/components/ui/leerzustand";
import { Statuspille, type StatusTon } from "@/components/ui/statuspille";
import { FELD_KLASSE, TEXTFELD_FARBEN } from "@/components/ui/textfeld";
import { Textverweis } from "@/components/ui/textverweis";
import { ZEILEN_HINWEIS_TOENE, ZeilenHinweis } from "@/components/ui/zeilen-hinweis";
import { cn } from "@/lib/utils";
import type { LinkGrund } from "@/lib/oeffentliche-links";
import { formatBytes } from "@/lib/format";
import { formatKalendertagLang, heuteInBerlin, istKalendertag, tageZwischen } from "@/lib/kalendertag";
import {
  MELDUNGEN,
  type OeffentlicheDatei,
  type OeffentlichePosition,
  type OeffentlichePositionsAntwort,
  type OeffentlicheUnterlagen,
  type PersonenStand,
  type UebermittelnAntwort,
  type UnterlagenFehlerAntwort,
} from "@/lib/unterlagen";

// =============================================
// Texte, die MELDUNGEN (unterlagen.ts) nicht kennt
// =============================================

export const UPLOAD_SEITE_TEXTE = {
  FEHLER_LADEN: "Die Unterlagen konnten nicht geladen werden. Bitte versuchen Sie es später erneut.",
  FEHLER_VERBINDUNG: "Verbindungsfehler. Bitte versuchen Sie es später erneut.",
  FEHLER_SERVER: "Das hat leider nicht geklappt. Bitte versuchen Sie es in einem Moment erneut.",
  GUELTIG_BIS_LABEL: "Gültig bis (Ablaufdatum)",
  GUELTIG_BIS_HINWEIS: "Leer lassen, wenn Ihr Nachweis unbefristet ist (z. B. Niederlassungserlaubnis).",
  ORIGINAL: "Bitte geben Sie zusätzlich das unterschriebene Original ab.",
  ZURUECKGEWIESEN: "Die Personalabteilung konnte Ihre Unterlage nicht annehmen:",
  /** Ergaenzt MELDUNGEN.ZU_VIELE_DATEIEN_POSITION an einer vollen Unterlage (statt des Dateifelds). */
  VOLL_ENTFERNEN: "Entfernen Sie eine Datei, um eine andere hinzuzufügen.",
  /** Erklaerung ueber den Kacheln: Übermitteln ist fuer diese Unterlagen endgueltig. */
  NACH_DEM_UEBERMITTELN:
    "Danach können Sie zu diesen Unterlagen keine Dateien mehr hinzufügen oder entfernen – laden Sie deshalb zuerst alle Seiten einer Unterlage hoch.",
  UEBERMITTELN: "Unterlagen übermitteln",
  PRUEFUNG: "Die Personalabteilung prüft Ihre Unterlagen. Falls etwas fehlt oder nicht lesbar ist, erhalten Sie eine E-Mail.",
  ALLES_UEBERMITTELT:
    "Sie haben alle angeforderten Unterlagen übermittelt. Die Personalabteilung prüft sie. Falls etwas fehlt oder nicht lesbar ist, erhalten Sie eine E-Mail.",
  LINK_PERSOENLICH: "Der Link ist persönlich, bitte nicht weiterleiten.",
  KEINE_EMAIL: "Bitte senden Sie Unterlagen nicht per E-Mail.",
} as const;

// =============================================
// Datenschutzhinweise (Art. 13 DSGVO)
// =============================================

/** Ein Abschnitt der Datenschutzhinweise: Überschrift, Satz, optional eine Aufzählung. */
export interface DatenschutzAbschnitt {
  titel: string;
  text: string;
  liste?: readonly string[];
}

/**
 * Kontakt in den Datenschutzhinweisen — Wortlaut vom Datenschutzbeauftragten,
 * übernommen am 29.09.2026. Gilt für alle Mandanten.
 *
 * Den **Verantwortlichen** nennt die Seite NICHT von hier, sondern wie der
 * Personalfragebogen aus den Datenschutz-Einstellungen des Mandanten
 * (`verantwortlicheStelle` der öffentlichen Antwort, `formatVerantwortlicheStelle`).
 * Ohne eigenen Eintrag ist das der Christliche Schulverein Minden e.V.,
 * Kingsleyallee 6, 32425 Minden (`DEFAULT_VERANTWORTLICHE_STELLE` in
 * src/lib/dsgvo.ts) — genau der Verantwortliche aus dem Text des DSB. Ein
 * Mandant, der ein eigener Rechtsträger ist, kann dort seinen eintragen.
 */
export const DATENSCHUTZ_KONTAKT = {
  UEBERSCHRIFT: "Datenschutzhinweise",
  EMAIL: "datenschutz@fes-minden.de",
  DSB_NAME: "Hans Peter Dölle",
  DSB_TELEFON: "02132 91 11 02",
  /** Anruf-Link für das Handy — dieselbe Nummer wie `DSB_TELEFON`. */
  DSB_TELEFON_LINK: "tel:+492132911102",
} as const;

/** Die übrigen Abschnitte der Datenschutzhinweise, Wortlaut vom Datenschutzbeauftragten (29.09.2026). */
export const DATENSCHUTZ_ABSCHNITTE: readonly DatenschutzAbschnitt[] = [
  {
    titel: "Zweck der Datenverarbeitung",
    text: "Im Mitarbeiterportal können Beschäftigte Dokumente und personenbezogene Daten zur Durchführung des Beschäftigungsverhältnisses bereitstellen. Die hochgeladenen Informationen werden ausschließlich für Personalverwaltungszwecke, gesetzliche Nachweispflichten sowie zur Durchführung arbeitsrechtlicher Prozesse verwendet.",
  },
  {
    titel: "Verarbeitete Daten",
    text: "Je nach Nutzung des Portals können insbesondere folgende Daten verarbeitet werden:",
    liste: [
      "Stammdaten (Name, Personalnummer, Kontaktdaten)",
      "Beschäftigungsdaten",
      "Dokumente und Nachweise",
      "Gesundheitsdaten, soweit diese im Rahmen gesetzlicher oder arbeitsrechtlicher Anforderungen übermittelt werden (z. B. Arbeitsunfähigkeitsbescheinigungen oder Nachweise einer Schwerbehinderung)",
    ],
  },
  {
    titel: "Rechtsgrundlage",
    text: "Die Verarbeitung erfolgt auf Grundlage:",
    liste: [
      "Art. 6 Abs. 1 lit. b DSGVO (Durchführung des Beschäftigungsverhältnisses)",
      "Art. 6 Abs. 1 lit. c DSGVO (Erfüllung gesetzlicher Pflichten)",
      "Art. 9 Abs. 2 DSGVO bei der Verarbeitung besonderer Kategorien personenbezogener Daten, insbesondere Gesundheitsdaten",
    ],
  },
  {
    titel: "Empfänger der Daten",
    text: "Zugriff auf die Daten erhalten ausschließlich berechtigte Personen, beispielsweise Mitarbeitende der Personalabteilung, Vorgesetzte mit entsprechender Berechtigung sowie IT-Dienstleister, soweit dies für den Betrieb des Portals erforderlich ist.",
  },
  {
    titel: "Speicherdauer",
    text: "Die Daten werden nur so lange gespeichert, wie dies für die genannten Zwecke oder aufgrund gesetzlicher Aufbewahrungspflichten erforderlich ist. Anschließend werden sie gelöscht oder anonymisiert.",
  },
  {
    titel: "Rechte der betroffenen Personen",
    text: "Mitarbeitende haben das Recht auf:",
    liste: [
      "Auskunft",
      "Berichtigung",
      "Löschung",
      "Einschränkung der Verarbeitung",
      "Datenübertragbarkeit",
      "Beschwerde bei einer Datenschutzaufsichtsbehörde",
    ],
  },
  {
    titel: "Datensicherheit",
    text: "Die Übertragung der Daten erfolgt verschlüsselt. Der Zugriff auf die Daten ist durch Rollen- und Berechtigungskonzepte geschützt. Es werden technische und organisatorische Maßnahmen zum Schutz der personenbezogenen Daten eingesetzt.",
  },
];

/**
 * Die Datenschutzhinweise in der Fußzeile, aufklappbar: Der Hinweis zum
 * persönlichen Link bleibt oben sichtbar, und der lange Text schiebt sich auf
 * dem Handy nicht vor die Unterlagen. `<details>` braucht kein JavaScript und
 * ist per Tastatur bedienbar.
 */
function DatenschutzHinweise({ verantwortlicheStelle }: { verantwortlicheStelle: string }) {
  const ueberschrift = "font-semibold text-ink";
  return (
    <details data-fusszeile="datenschutz" className="rounded-lg bg-card px-3 py-2 ring-1 ring-hairline">
      <summary className="cursor-pointer rounded-sm font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action">
        {DATENSCHUTZ_KONTAKT.UEBERSCHRIFT}
      </summary>
      <div className="mt-3 space-y-3">
        <section data-datenschutz="verantwortlicher">
          <h2 className={ueberschrift}>Verantwortlicher</h2>
          <p>{verantwortlicheStelle}</p>
          <p>
            E-Mail: <Textverweis href={`mailto:${DATENSCHUTZ_KONTAKT.EMAIL}`}>{DATENSCHUTZ_KONTAKT.EMAIL}</Textverweis>
          </p>
        </section>
        <section data-datenschutz="dsb">
          <h2 className={ueberschrift}>Datenschutzbeauftragter</h2>
          <p>
            {DATENSCHUTZ_KONTAKT.DSB_NAME}, Tel.{" "}
            <Textverweis href={DATENSCHUTZ_KONTAKT.DSB_TELEFON_LINK}>{DATENSCHUTZ_KONTAKT.DSB_TELEFON}</Textverweis>
          </p>
        </section>
        {DATENSCHUTZ_ABSCHNITTE.map((abschnitt) => (
          <section key={abschnitt.titel}>
            <h2 className={ueberschrift}>{abschnitt.titel}</h2>
            <p>{abschnitt.text}</p>
            {abschnitt.liste && (
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {abschnitt.liste.map((eintrag) => (
                  <li key={eintrag}>{eintrag}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </details>
  );
}

/** „Datei hinzufügen: Aufenthaltstitel" — sichtbares Label des Dateifelds (5.4). */
export function dateiFeldLabel(bezeichnung: string): string {
  return `Datei hinzufügen: ${bezeichnung}`;
}

/** Stand im Balken unten: „1 Unterlage bereit zum Übermitteln". */
export function bereitText(anzahl: number): string {
  if (anzahl === 0) return "Noch keine Unterlage bereit zum Übermitteln";
  return `${anzahl} ${anzahl === 1 ? "Unterlage" : "Unterlagen"} bereit zum Übermitteln`;
}

/**
 * Zweite Zeile im Balken, am Knopf per `aria-describedby`: welche Unterlagen
 * hinausgehen und dass danach keine Dateien mehr dazukommen.
 */
export function bereitNamenText(namen: readonly string[]): string {
  return `Übermittelt werden: ${namen.join(", ")}. Danach können Sie dazu keine Dateien mehr hinzufügen.`;
}

/** Bestaetigung: Schriftform-Unterlagen, deren Scan gerade uebermittelt wurde. */
export function originalBestaetigungText(namen: readonly string[]): string {
  return `Bitte geben Sie zusätzlich das unterschriebene Original ab: ${namen.join(", ")}.`;
}

/** Übermitteln gesperrt, solange ein „Gültig bis" abgelehnt ist. */
export function ablaufdatumPruefenText(namen: readonly string[]): string {
  return `Bitte prüfen Sie zuerst das Ablaufdatum: ${namen.join(", ")}.`;
}

/** Countdown unter dem Fristsatz, in Berliner Kalendertagen; nach der Frist keiner. */
export function fristCountdown(tage: number): string | null {
  if (tage >= 2) return `Noch ${tage} Tage bis zur Frist.`;
  if (tage === 1) return "Die Frist endet morgen.";
  if (tage === 0) return "Die Frist endet heute.";
  return null;
}

function sekundenText(s: number): string {
  return s === 1 ? "1 Sekunde" : `${s} Sekunden`;
}

// =============================================
// Anfragen
// =============================================

const API_BASIS = "/api/unterlagen";
/** 429: so oft wartet die Seite `Retry-After` ab und versucht es erneut. */
const MAX_WIEDERHOLUNGEN = 3;
const RETRY_AFTER_STANDARD_S = 5;
/** Obergrenze fuer ein unplausibles `Retry-After` (die laengste Bremse hat 10 Minuten). */
const RETRY_AFTER_MAX_S = 900;
/** Fuer Dateiwaehler, die keinen Typ melden: dieselben Arten wie `accept`. */
const ERLAUBTE_ENDUNGEN = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];

interface Antwort {
  /** 0 = keine Verbindung. */
  status: number;
  body: unknown;
  /** Nur bei 429: Wartezeit in Sekunden. */
  retryAfterS: number;
}

function retryAfterSekunden(wert: string | null | undefined): number {
  const s = Number(wert);
  if (!Number.isFinite(s) || s <= 0) return RETRY_AFTER_STANDARD_S;
  return Math.min(Math.ceil(s), RETRY_AFTER_MAX_S);
}

async function einmalSenden(url: string, init: RequestInit): Promise<Antwort> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, cache: "no-store" });
  } catch {
    return { status: 0, body: null, retryAfterS: 0 };
  }
  const body: unknown = await res.json().catch(() => null);
  return {
    status: res.status,
    body,
    retryAfterS: res.status === 429 ? retryAfterSekunden(res.headers?.get("Retry-After")) : 0,
  };
}

const warte = (ms: number) => new Promise<void>((fertig) => setTimeout(fertig, ms));

function fehlerAus(body: unknown): { text: string | null; grund: string | null } {
  const b = body as Partial<UnterlagenFehlerAntwort> | null;
  return {
    text: typeof b?.error === "string" && b.error ? b.error : null,
    grund: typeof b?.grund === "string" ? b.grund : null,
  };
}

/** Text zu einer gescheiterten Anfrage: der des Servers, sonst ein eigener. */
function fehlerText(status: number, text: string | null): string {
  if (status === 0) return UPLOAD_SEITE_TEXTE.FEHLER_VERBINDUNG;
  if (status === 429) return MELDUNGEN.ZU_VIELE_ANFRAGEN;
  if (status >= 500) return UPLOAD_SEITE_TEXTE.FEHLER_SERVER;
  return text ?? UPLOAD_SEITE_TEXTE.FEHLER_SERVER;
}

/** 410 immer, 404 nur fuer den Link selbst — eine unbekannte Unterlage ist kein toter Link. */
function istLinkSperre(status: number, grund: string | null): boolean {
  return status === 410 || (status === 404 && grund === "LINK_UNGUELTIG");
}

/** 404 (Unterlage/Datei weg) und 409 ausser den Kontingenten: Der Stand auf der Seite ist alt. */
function standVeraltet(status: number, grund: string | null): boolean {
  return status === 404 || (status === 409 && grund !== "ZU_VIELE_DATEIEN_POSITION" && grund !== "GESAMTGRENZE_ERREICHT");
}

function standAus(body: unknown): OeffentlicheUnterlagen | null {
  const s = body as Partial<OeffentlicheUnterlagen> | null;
  return s && Array.isArray(s.positionen) && typeof s.fristSatz === "string" && s.grenzen
    ? (s as OeffentlicheUnterlagen)
    : null;
}

function positionAus(body: unknown): OeffentlichePosition | null {
  const p = (body as Partial<OeffentlichePositionsAntwort> | null)?.position;
  return p && typeof p.id === "string" && Array.isArray(p.entwuerfe) ? p : null;
}

function uebermittelnAus(body: unknown): UebermittelnAntwort | null {
  const b = body as Partial<UebermittelnAntwort> | null;
  const stand = standAus(b?.stand);
  return stand && typeof b?.uebermittelt === "number" ? { stand, uebermittelt: b.uebermittelt } : null;
}

// =============================================
// Fehlerseite (404/410, Laden gescheitert)
// =============================================

/** Titel der Seite im Kopf (U5a); die `h1` gehoert dem Inhalt. */
const TITEL = "Unterlagen nachreichen";

/**
 * Die Ganzseite heisst `LinkZustand` (U5a). Titel und Satz bleiben die
 * abgestimmten Texte von Paket 4 (Titel hier, Satz vom Server aus
 * `MELDUNGEN`); der `grund` waehlt nur Symbol, Antwortadresse und
 * „Erneut versuchen".
 */
interface Sperre {
  titel: string;
  text: string;
  grund: LinkGrund;
}

const SPERRE_TITEL: Readonly<Record<string, Pick<Sperre, "titel" | "grund">>> = {
  LINK_UNGUELTIG: { titel: "Link nicht gültig", grund: "UNBEKANNT" },
  LINK_ERSETZT: { titel: "Link ersetzt", grund: "ERSETZT" },
  LINK_ABGELAUFEN: { titel: "Link abgelaufen", grund: "ABGELAUFEN" },
  ANFORDERUNG_ZURUECKGEZOGEN: { titel: "Anforderung zurückgezogen", grund: "ZURUECKGEZOGEN" },
  VORGANG_EINGESTELLT: { titel: "Vorgang nicht mehr aktiv", grund: "VORGANG_BEENDET" },
};

function sperreAus(status: number, body: unknown): Sperre {
  const f = fehlerAus(body);
  if (istLinkSperre(status, f.grund) || status === 404) {
    const bekannt = (f.grund && SPERRE_TITEL[f.grund]) || SPERRE_TITEL.LINK_UNGUELTIG;
    return { ...bekannt, text: f.text ?? MELDUNGEN.LINK_UNGUELTIG };
  }
  const text = status === 200 ? UPLOAD_SEITE_TEXTE.FEHLER_LADEN : fehlerText(status, f.text);
  // Beide Gruende bieten „Erneut versuchen" an — ein neuer Versuch kann helfen.
  return { titel: "Seite nicht erreichbar", grund: status === 429 ? "ZU_VIELE" : "NETZ", text };
}

// =============================================
// Kachel je Unterlage
// =============================================

/** Stand, in dem die Person an einer Unterlage noch etwas tun kann (2.2). */
function istOffen(p: OeffentlichePosition): boolean {
  return p.stand === "OFFEN" || p.stand === "ZURUECKGEWIESEN" || p.stand === "BEREIT";
}

/**
 * Ton der Statuspille je Stand (U5c): `info` = die Person ist dran, `wait` =
 * die Personalabteilung prueft, `critical` = zurueckgewiesen, `ok` =
 * angenommen, `neutral` = entfaellt. Den Text sagt der Server (`standText`).
 */
export const UNTERLAGE_STAND_TON: Readonly<Record<PersonenStand, StatusTon>> = {
  OFFEN: "info",
  BEREIT: "info",
  ZURUECKGEWIESEN: "critical",
  UEBERMITTELT: "wait",
  ANGENOMMEN: "ok",
  ENTFAELLT: "neutral",
};

/** Abstand ueber dem Balken, den `scroll-padding-bottom` zusaetzlich freihaelt. */
const BALKEN_LUFT = 8;

/**
 * Das Dateifeld ist unsichtbar, sein Label ist der Knopf — gezeichnet wie ein
 * `Button` `secondary` (dieselben Farben aus `BUTTON_FARBEN`), dazu 44 px
 * Tippflaeche und der Fokusring des Feldes.
 */
const DATEI_KNOPF = cn(
  "inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-transparent px-4 py-2 text-center text-sm font-semibold transition-colors sm:w-auto",
  BUTTON_FARBEN.secondary.ruhe,
  BUTTON_FARBEN.secondary.hover,
  "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-action",
  "peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
);

/** Ids der Kachel — die Fokusfuehrung nach „Entfernen" und Übermitteln greift darauf zu. */
const kachelIds = (positionId: string) => ({
  titel: `unterlage-${positionId}`,
  dateiFeld: `datei-${positionId}`,
  fristFeld: `gueltig-bis-${positionId}`,
  fristHinweis: `gueltig-bis-hinweis-${positionId}`,
  fristFehler: `gueltig-bis-fehler-${positionId}`,
});
const entfernenKnopfId = (dateiId: string) => `entfernen-${dateiId}`;

interface KachelProps {
  position: OeffentlichePosition;
  nurLesen: boolean;
  beschaeftigt: boolean;
  grenzen: OeffentlicheUnterlagen["grenzen"];
  gueltigBis: string;
  fehler: readonly string[];
  /** Abgelehntes „Gültig bis" — steht unter dem Feld, getrennt von den Datei-Fehlern. */
  datumFehler: string | null;
  onDateien: (dateien: File[]) => void;
  onEntfernen: (datei: OeffentlicheDatei) => void;
  onGueltigBis: (wert: string) => void;
  onGueltigBisVerlassen: (wert: string) => void;
}

function PositionKachel({
  position,
  nurLesen,
  beschaeftigt,
  grenzen,
  gueltigBis,
  fehler,
  datumFehler,
  onDateien,
  onEntfernen,
  onGueltigBis,
  onGueltigBisVerlassen,
}: KachelProps) {
  const ids = kachelIds(position.id);
  const offen = istOffen(position) && !nurLesen;
  const platzFrei = position.entwuerfe.length < grenzen.maxDateienJePosition;
  const FehlerSymbol = ZEILEN_HINWEIS_TOENE.critical.symbol;

  return (
    <section aria-labelledby={ids.titel} className="px-4 py-4" data-position={position.id}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* tabIndex -1: letzter Halt der Fokusfuehrung nach „Entfernen". */}
        <h3
          id={ids.titel}
          tabIndex={-1}
          className="min-w-0 rounded-sm text-base font-semibold text-ink wrap-break-word focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action"
        >
          {position.bezeichnung}
        </h3>
        <Statuspille ton={UNTERLAGE_STAND_TON[position.stand] ?? "info"} className="shrink-0" data-stand={position.stand}>
          {position.standText}
        </Statuspille>
      </div>

      {position.hinweis && (
        <p className="mt-2 whitespace-pre-line text-sm text-ink-2 wrap-break-word" data-hinweis>
          {position.hinweis}
        </p>
      )}

      {/* Immer, ausser die Unterlage entfaellt (P:1457): Auch nach dem Übermitteln
          und nach der Annahme fehlt das Original noch — das Portal verfolgt es nicht. */}
      {position.originalErforderlich && position.stand !== "ENTFAELLT" && (
        <ZeilenHinweis ton="info" className="mt-3 text-sm" data-original>
          {UPLOAD_SEITE_TEXTE.ORIGINAL}
        </ZeilenHinweis>
      )}

      {/* Die Begruendung steht auch dann noch da, wenn schon neue Dateien bereitliegen. */}
      {position.begruendung && offen && (
        <ZeilenHinweis ton="critical" className="mt-3 text-sm" data-begruendung>
          {UPLOAD_SEITE_TEXTE.ZURUECKGEWIESEN}
          <span className="mt-1 block whitespace-pre-line italic wrap-break-word">{position.begruendung}</span>
        </ZeilenHinweis>
      )}

      {position.entwuerfe.length > 0 && (
        <ul
          className="mt-3 divide-y divide-hairline rounded-lg ring-1 ring-hairline"
          aria-label={`Bereit zum Übermitteln: ${position.bezeichnung}`}
        >
          {position.entwuerfe.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-3 py-1 pl-3 pr-1" data-datei={d.id}>
              <span className="min-w-0 break-all text-sm text-ink">
                {d.name} <span className="whitespace-nowrap text-xs text-ink-2">· {formatBytes(d.groesse)}</span>
              </span>
              {offen && (
                <Button
                  id={entfernenKnopfId(d.id)}
                  variante="ghost"
                  onClick={() => onEntfernen(d)}
                  disabled={beschaeftigt}
                  aria-label={`${d.name} entfernen`}
                  className="min-h-11 shrink-0"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Entfernen
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {position.fristpflichtig && offen && (
        <div className="mt-3">
          <label htmlFor={ids.fristFeld} className="mb-1 block text-sm font-semibold text-ink">
            {UPLOAD_SEITE_TEXTE.GUELTIG_BIS_LABEL}
          </label>
          <input
            id={ids.fristFeld}
            type="date"
            value={gueltigBis}
            onChange={(e) => onGueltigBis(e.target.value)}
            onBlur={(e) => onGueltigBisVerlassen(e.currentTarget.value)}
            aria-invalid={datumFehler ? true : undefined}
            aria-describedby={datumFehler ? `${ids.fristFehler} ${ids.fristHinweis}` : ids.fristHinweis}
            className={cn(
              FELD_KLASSE,
              "min-h-11 text-base sm:w-auto sm:text-sm",
              datumFehler && TEXTFELD_FARBEN.fehlerRand,
            )}
          />
          {datumFehler && (
            <p
              id={ids.fristFehler}
              role="alert"
              className={cn("mt-1 flex items-start gap-1.5 text-sm font-medium wrap-break-word", TEXTFELD_FARBEN.fehler)}
              data-datum-fehler
            >
              <FehlerSymbol aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              {datumFehler}
            </p>
          )}
          <p id={ids.fristHinweis} className="mt-1 text-xs text-ink-2">
            {UPLOAD_SEITE_TEXTE.GUELTIG_BIS_HINWEIS}
          </p>
        </div>
      )}

      {/* Voll: Statt des Dateifelds steht da, warum keins mehr da ist — auch
          nach einem Neuladen, nicht nur nach einer abgewiesenen elften Datei. */}
      {offen && !platzFrei && (
        <ZeilenHinweis ton="info" className="mt-3 text-sm" data-voll>
          {MELDUNGEN.ZU_VIELE_DATEIEN_POSITION} {UPLOAD_SEITE_TEXTE.VOLL_ENTFERNEN}
        </ZeilenHinweis>
      )}

      {/* Das Feld selbst ist unsichtbar, das Label ist der Knopf. Kein `capture`:
          So bietet das Handy Kamera UND Dateiauswahl an (5.4). */}
      {/* `relative` + `bottom-0`: Das unsichtbare Feld sitzt an der Unterkante
          seines Knopfs — rollt der Browser es in den Fokus, landet der ganze
          Knopf ueber dem klebenden Balken (scroll-padding-bottom der Seite). */}
      {offen && platzFrei && (
        <div className="relative mt-3">
          <input
            id={ids.dateiFeld}
            type="file"
            multiple
            accept={grenzen.accept}
            disabled={beschaeftigt}
            onChange={(e) => {
              const dateien = Array.from(e.target.files ?? []);
              e.target.value = "";
              onDateien(dateien);
            }}
            className="peer sr-only bottom-0 left-0"
          />
          <label htmlFor={ids.dateiFeld} className={DATEI_KNOPF}>
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="wrap-break-word">{dateiFeldLabel(position.bezeichnung)}</span>
          </label>
        </div>
      )}

      {fehler.length > 0 && (
        <div role="alert" className={cn("mt-3 flex items-start gap-2 text-sm", ZEILEN_HINWEIS_TOENE.critical.text)} data-fehler>
          <FehlerSymbol aria-hidden="true" className={cn("mt-0.5 h-4 w-4 shrink-0", ZEILEN_HINWEIS_TOENE.critical.farbe)} />
          <ul className="min-w-0 flex-1 space-y-1">
            {fehler.map((f, i) => (
              <li key={i} className="wrap-break-word">
                {f}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

// =============================================
// Hilfen der Seite
// =============================================

interface Bestaetigung {
  uebermittelt: string[];
  /** Davon Schriftform: Der Scan allein genuegt nicht, das Original fehlt noch. */
  original: string[];
  offen: string[];
  /** Doppelklick oder zweiter Tab: Es war schon alles uebermittelt. */
  nichtsNeues: boolean;
}

function bestaetigungBauen(vorher: OeffentlichePosition[], stand: OeffentlicheUnterlagen, anzahl: number): Bestaetigung {
  const jetztUebermittelt = new Set(stand.positionen.filter((p) => p.stand === "UEBERMITTELT").map((p) => p.id));
  const eben = vorher.filter((p) => p.stand === "BEREIT" && jetztUebermittelt.has(p.id));
  return {
    uebermittelt: eben.map((p) => p.bezeichnung),
    original: eben.filter((p) => p.originalErforderlich).map((p) => p.bezeichnung),
    offen: stand.positionen.filter(istOffen).map((p) => p.bezeichnung),
    nichtsNeues: anzahl === 0,
  };
}

/** Grund, warum eine Datei gar nicht erst gesendet wird — oder `null`. */
function dateiVorpruefen(datei: File, grenzen: OeffentlicheUnterlagen["grenzen"]): string | null {
  const typ = (datei.type || "").toLowerCase();
  const typOk = !!typ && grenzen.accept.split(",").some((t) => t.trim() === typ);
  const endungOk = ERLAUBTE_ENDUNGEN.some((e) => datei.name.toLowerCase().endsWith(e));
  if (!typOk && !endungOk) return MELDUNGEN.DATEITYP_NICHT_ERLAUBT;
  if (datei.size > grenzen.maxDateiBytes) return MELDUNGEN.DATEI_ZU_GROSS;
  if (datei.size === 0) return MELDUNGEN.DATEI_UNVOLLSTAENDIG;
  return null;
}

/** Hebt ein Datum im fertigen Satz des Servers hervor, ohne den Satz selbst zu bauen. */
function mitHervorhebung(satz: string, teil: string): ReactNode {
  const i = teil ? satz.indexOf(teil) : -1;
  if (i < 0) return satz;
  return (
    <>
      {satz.slice(0, i)}
      <strong className="font-bold">{teil}</strong>
      {satz.slice(i + teil.length)}
    </>
  );
}

const JSON_KOPF = { "Content-Type": "application/json" };

// =============================================
// Komponente
// =============================================

export interface UploadSeiteProps {
  token: string;
}

export function UploadSeite({ token }: UploadSeiteProps) {
  const [laedt, setLaedt] = useState(true);
  const [sperre, setSperre] = useState<Sperre | null>(null);
  const [daten, setDaten] = useState<OeffentlicheUnterlagen | null>(null);
  /** Getipptes „Gültig bis" je Unterlage, solange es nicht gespeichert ist. */
  const [eingaben, setEingaben] = useState<Record<string, string>>({});
  /** Fehler je Unterlage — bleiben bis zur naechsten Aktion dort stehen. */
  const [fehlerJePosition, setFehlerJePosition] = useState<Record<string, string[]>>({});
  /**
   * Abgelehntes „Gültig bis" je Unterlage. Der Ref spiegelt den Zustand, weil
   * Übermitteln ihn NACH dem Abwarten einer laufenden Speicherung liest — der
   * Zustand in seiner Closure waere dann veraltet.
   */
  const [datumFehler, setDatumFehlerZustand] = useState<Record<string, string>>({});
  const datumFehlerRef = useRef<Record<string, string>>({});
  /** Fehler beim Übermitteln (betrifft keine einzelne Unterlage). */
  const [seitenMeldung, setSeitenMeldung] = useState<string | null>(null);
  /** Was gerade laeuft („… wird hochgeladen (Datei 2 von 3)") — steht im Balken. */
  const [fortschritt, setFortschritt] = useState<string | null>(null);
  /** 429: Hinweis, solange die Seite `Retry-After` abwartet. */
  const [warteHinweis, setWarteHinweis] = useState<string | null>(null);
  const [beschaeftigt, setBeschaeftigt] = useState(false);
  const [bestaetigung, setBestaetigung] = useState<Bestaetigung | null>(null);

  // Nur ein GET beim Oeffnen: Im StrictMode ruft React Effekte doppelt auf.
  const geladenFuer = useRef<string | null>(null);
  // Doppelklick-Schutz fuer Hochladen, Entfernen und Übermitteln.
  const laeuftRef = useRef(false);
  // Laufende Speicherungen von „Gültig bis": Übermitteln wartet sie ab. Wer
  // das Feld verlaesst, indem er auf „Unterlagen übermitteln" tippt, loest
  // beides zugleich aus — kaeme der PATCH nach der Übermittlung an, meldete er
  // an einer uebermittelten Unterlage „nicht mehr offen".
  const speicherungenRef = useRef(new Set<Promise<void>>());
  const aktivRef = useRef(true);
  const bestaetigungRef = useRef<HTMLElement>(null);
  // Wohin der Fokus nach der laufenden Aktion geht (Ids, das erste vorhandene
  // gewinnt). Erst NACH der Aktion: Solange sie laeuft, sind Knoepfe und
  // Dateifeld gesperrt und nehmen keinen Fokus an.
  const fokusDanachRef = useRef<string[] | null>(null);

  // Solange der Balken steht, haelt `scroll-padding-bottom` an der Wurzel seine
  // Hoehe frei (WCAG 2.4.11): Sonst rollte der Browser ein fokussiertes Feld
  // nur bis an die Unterkante des Fensters — unter den klebenden Balken.
  // Callback-Ref, weil der Balken erst mit den Daten erscheint.
  const balkenFreihalten = useCallback((balken: HTMLDivElement | null) => {
    if (!balken) return;
    const wurzel = document.documentElement;
    const vorher = wurzel.style.scrollPaddingBottom;
    const setzen = () => {
      wurzel.style.scrollPaddingBottom = `${balken.offsetHeight + BALKEN_LUFT}px`;
    };
    setzen();
    const groesse = typeof ResizeObserver !== "undefined" ? new ResizeObserver(setzen) : null;
    groesse?.observe(balken);
    return () => {
      groesse?.disconnect();
      wurzel.style.scrollPaddingBottom = vorher;
    };
  }, []);

  useEffect(() => {
    aktivRef.current = true;
    return () => {
      aktivRef.current = false;
    };
  }, []);

  useEffect(() => {
    const ziele = fokusDanachRef.current;
    if (beschaeftigt || !ziele) return;
    fokusDanachRef.current = null;
    for (const id of ziele) {
      const element = document.getElementById(id);
      if (element) {
        element.focus();
        return;
      }
    }
  }, [beschaeftigt]);

  const datumFehlerAendern = (aendern: (alt: Record<string, string>) => Record<string, string>) => {
    datumFehlerRef.current = aendern(datumFehlerRef.current);
    setDatumFehlerZustand(datumFehlerRef.current);
  };

  const datumFehlerSetzen = (positionId: string, text: string | null) =>
    datumFehlerAendern((alt) => {
      if (text === null && !(positionId in alt)) return alt;
      const neu = { ...alt };
      if (text === null) delete neu[positionId];
      else neu[positionId] = text;
      return neu;
    });

  /** Eine Anfrage an die oeffentliche API; bei 429 wartet sie `Retry-After` ab und wiederholt. */
  const senden = useCallback(
    async (pfad: string, init: RequestInit): Promise<Antwort> => {
      const url = `${API_BASIS}/${encodeURIComponent(token)}${pfad}`;
      for (let versuch = 0; ; versuch++) {
        const antwort = await einmalSenden(url, init);
        if (antwort.status !== 429 || versuch >= MAX_WIEDERHOLUNGEN || !aktivRef.current) return antwort;
        setWarteHinweis(`${MELDUNGEN.ZU_VIELE_ANFRAGEN} Neuer Versuch in ${sekundenText(antwort.retryAfterS)}.`);
        await warte(antwort.retryAfterS * 1000);
        setWarteHinweis(null);
        if (!aktivRef.current) return antwort;
      }
    },
    [token],
  );

  /** Laedt den Stand. Beim Oeffnen fuehrt jeder Fehler zur Fehlerseite, spaeter nur ein toter Link. */
  const laden = useCallback(
    async (beimOeffnen: boolean) => {
      const antwort = await senden("", { method: "GET" });
      if (!aktivRef.current) return;
      const stand = antwort.status === 200 ? standAus(antwort.body) : null;
      if (stand) {
        setDaten(stand);
        setSperre(null);
      } else if (beimOeffnen || istLinkSperre(antwort.status, fehlerAus(antwort.body).grund)) {
        setSperre(sperreAus(antwort.status, antwort.body));
      }
      if (beimOeffnen) setLaedt(false);
    },
    [senden],
  );

  useEffect(() => {
    if (geladenFuer.current === token) return;
    geladenFuer.current = token;
    void laden(true);
  }, [laden, token]);

  // Nach dem Übermitteln springt der Fokus auf die Bestaetigung (5.4).
  useEffect(() => {
    if (bestaetigung) bestaetigungRef.current?.focus();
  }, [bestaetigung]);

  const fehlerSetzen = (positionId: string, fehler: string[]) =>
    setFehlerJePosition((alt) => ({ ...alt, [positionId]: fehler }));

  /** Antwort auf eine Position uebernehmen — das eigene „Gültig bis" bleibt (es aendert nur der PATCH). */
  const positionUebernehmen = (neu: OeffentlichePosition) =>
    setDaten((d) =>
      d && {
        ...d,
        positionen: d.positionen.map((p) => (p.id === neu.id ? { ...neu, gueltigBisAngabe: p.gueltigBisAngabe } : p)),
      },
    );

  /**
   * Stellt die Seite um, wenn die Antwort das verlangt. `null` = nichts
   * umgestellt, sonst hoert der Aufrufer auf:
   *   - toter Link → Fehlerseite (`"fertig"`);
   *   - alles geprueft → sofort nur lesen und danach neu laden (`"neu-laden"`).
   *     HR hat inzwischen entschieden: Eine Unterlage mit Entwuerfen kann
   *     entfallen sein (die Entwuerfe sind dann geloescht, EP-2), eine
   *     uebermittelte angenommen. Ohne GET zeigten die Kacheln einen Stand, den
   *     es nicht mehr gibt. Scheitert das GET, bleibt wenigstens „nur lesen".
   */
  const seiteUmgestellt = (antwort: Antwort): "fertig" | "neu-laden" | null => {
    const f = fehlerAus(antwort.body);
    if (istLinkSperre(antwort.status, f.grund)) {
      setSperre(sperreAus(antwort.status, antwort.body));
      return "fertig";
    }
    if (antwort.status === 409 && f.grund === "ALLES_GEPRUEFT") {
      setDaten((d) => d && { ...d, readOnly: true, meldung: f.text ?? MELDUNGEN.ALLES_GEPRUEFT });
      // Fehler an Dateien und Daten sind ab jetzt gegenstandslos.
      setFehlerJePosition({});
      datumFehlerAendern(() => ({}));
      return "neu-laden";
    }
    return null;
  };

  /**
   * Hochladen, Entfernen und Übermitteln laufen nie gleichzeitig: Jede Antwort
   * bringt den ganzen Stand einer Unterlage mit, und eine spaet eintreffende
   * aeltere Antwort ueberschriebe sonst eine neuere. Liefert `fn` true, ist der
   * Stand veraltet und wird neu geladen.
   */
  const exklusiv = async (text: string, fn: () => Promise<boolean>) => {
    if (laeuftRef.current) return;
    laeuftRef.current = true;
    setBeschaeftigt(true);
    setSeitenMeldung(null);
    setBestaetigung(null);
    setFortschritt(text);
    let neuLaden = false;
    try {
      neuLaden = await fn();
    } finally {
      laeuftRef.current = false;
      setBeschaeftigt(false);
      setFortschritt(null);
    }
    if (neuLaden && aktivRef.current) await laden(false);
  };

  const dateienHochladen = (position: OeffentlichePosition, dateien: File[]) => {
    if (!daten || daten.readOnly || dateien.length === 0) return;
    const grenzen = daten.grenzen;
    void exklusiv("Dateien werden geprüft …", async () => {
      // Erst leeren UND zeichnen: Dieselbe Datei aus demselben Grund noch einmal
      // abgewiesen, waere sonst keine Aenderung — die Meldung bliebe stehen, und
      // niemand hoerte den zweiten Versuch.
      flushSync(() => fehlerSetzen(position.id, []));
      const fehler: string[] = [];
      const zeigen = () => fehlerSetzen(position.id, [...fehler]);

      // Vorpruefung ohne Anfrage: Typ, Groesse, Zahl je Unterlage.
      const zuSenden: File[] = [];
      for (const datei of dateien) {
        const grund =
          dateiVorpruefen(datei, grenzen) ??
          (position.entwuerfe.length + zuSenden.length >= grenzen.maxDateienJePosition
            ? MELDUNGEN.ZU_VIELE_DATEIEN_POSITION
            : null);
        if (grund) fehler.push(`${datei.name}: ${grund}`);
        else zuSenden.push(datei);
      }
      zeigen();

      // Eine Datei je Anfrage, nacheinander.
      for (let i = 0; i < zuSenden.length; i++) {
        const datei = zuSenden[i];
        setFortschritt(`${datei.name} wird hochgeladen (Datei ${i + 1} von ${zuSenden.length}) …`);
        const formular = new FormData();
        formular.append("datei", datei);
        const antwort = await senden(`/positionen/${encodeURIComponent(position.id)}/dateien`, {
          method: "POST",
          body: formular,
        });
        if (!aktivRef.current) return false;
        const neu = antwort.status === 201 ? positionAus(antwort.body) : null;
        if (neu) {
          positionUebernehmen(neu);
          continue;
        }
        const umgestellt = seiteUmgestellt(antwort);
        if (umgestellt) return umgestellt === "neu-laden";
        const f = fehlerAus(antwort.body);
        fehler.push(`${datei.name}: ${fehlerText(antwort.status, f.text)}`);
        // Leer, zu gross, falscher Typ betreffen nur diese Datei — weiter mit der naechsten.
        if (antwort.status === 400 || antwort.status === 413 || antwort.status === 415) {
          zeigen();
          continue;
        }
        const rest = zuSenden.slice(i + 1).map((d) => d.name);
        if (rest.length > 0) fehler.push(`Nicht hochgeladen: ${rest.join(", ")}.`);
        zeigen();
        return standVeraltet(antwort.status, f.grund);
      }
      return false;
    });
  };

  const dateiEntfernen = (position: OeffentlichePosition, datei: OeffentlicheDatei) => {
    if (!daten || daten.readOnly) return;
    void exklusiv(`${datei.name} wird entfernt …`, async () => {
      fehlerSetzen(position.id, []);
      const antwort = await senden(`/dateien/${encodeURIComponent(datei.id)}`, { method: "DELETE" });
      if (!aktivRef.current) return false;
      const neu = antwort.status === 200 ? positionAus(antwort.body) : null;
      if (neu) {
        positionUebernehmen(neu);
        // Der Knopf verschwindet mit seiner Zeile — ohne Fuehrung fiele der
        // Fokus auf <body>, und wer mit Tastatur oder Screenreader arbeitet,
        // muesste die Seite von oben neu durchgehen. Ziel: die naechste Datei
        // derselben Unterlage, sonst die vorige, sonst ihr Dateifeld.
        const stelle = position.entwuerfe.findIndex((d) => d.id === datei.id);
        const nachbar = stelle >= 0 ? (neu.entwuerfe[stelle] ?? neu.entwuerfe[stelle - 1]) : undefined;
        const ids = kachelIds(position.id);
        fokusDanachRef.current = [...(nachbar ? [entfernenKnopfId(nachbar.id)] : []), ids.dateiFeld, ids.titel];
        return false;
      }
      const umgestellt = seiteUmgestellt(antwort);
      if (umgestellt) return umgestellt === "neu-laden";
      const f = fehlerAus(antwort.body);
      fehlerSetzen(position.id, [`${datei.name}: ${fehlerText(antwort.status, f.text)}`]);
      return standVeraltet(antwort.status, f.grund);
    });
  };

  /** „Gültig bis" beim Verlassen des Feldes zwischenspeichern — nur, wenn es sich geaendert hat. */
  const gueltigBisSpeichern = async (position: OeffentlichePosition, wert: string) => {
    if (!daten || daten.readOnly || wert === (position.gueltigBisAngabe ?? "")) return;
    datumFehlerSetzen(position.id, null);
    const antwort = await senden(`/positionen/${encodeURIComponent(position.id)}`, {
      method: "PATCH",
      headers: JSON_KOPF,
      body: JSON.stringify({ gueltigBis: wert || null }),
    });
    if (!aktivRef.current) return;
    const neu = antwort.status === 200 ? positionAus(antwort.body) : null;
    if (neu) {
      setDaten((d) =>
        d && {
          ...d,
          positionen: d.positionen.map((p) => (p.id === neu.id ? { ...p, gueltigBisAngabe: neu.gueltigBisAngabe } : p)),
        },
      );
      // Die Eingabe bleibt nur stehen, wenn inzwischen weitergetippt wurde.
      setEingaben((alt) => {
        if (alt[neu.id] !== wert) return alt;
        const rest = { ...alt };
        delete rest[neu.id];
        return rest;
      });
      return;
    }
    const umgestellt = seiteUmgestellt(antwort);
    if (umgestellt) {
      if (umgestellt === "neu-laden") await laden(false);
      return;
    }
    const f = fehlerAus(antwort.body);
    const text = fehlerText(antwort.status, f.text);
    // 400 = das Datum selbst: unter das Feld. Alles andere (nicht mehr offen,
    // entfaellt, Verbindung) betrifft die Unterlage.
    if (antwort.status === 400) datumFehlerSetzen(position.id, text);
    else {
      // Derselbe Text wie beim letzten Versuch waere keine Aenderung — erst leeren
      // UND zeichnen, sonst wird er nicht erneut angesagt.
      flushSync(() => fehlerSetzen(position.id, []));
      fehlerSetzen(position.id, [text]);
    }
    if (standVeraltet(antwort.status, f.grund)) await laden(false);
  };

  const gueltigBisVerlassen = (position: OeffentlichePosition, wert: string) => {
    const lauf: Promise<void> = gueltigBisSpeichern(position, wert).finally(() => {
      speicherungenRef.current.delete(lauf);
    });
    speicherungenRef.current.add(lauf);
  };

  const uebermitteln = () => {
    if (!daten || daten.readOnly) return;
    const vorher = daten.positionen;
    // „Gültig bis" jeder bereiten Unterlage mit Ablaufdatum geht mit — leer heisst unbefristet.
    const gueltigBis: Record<string, string | null> = {};
    for (const p of vorher) {
      if (p.stand === "BEREIT" && p.fristpflichtig) gueltigBis[p.id] = (eingaben[p.id] ?? p.gueltigBisAngabe ?? "") || null;
    }
    // Nur ein noch nicht gespeichertes Datum kann ein 400 des Servers meinen —
    // die Antwort nennt keine Unterlage.
    const ungespeichert = vorher.filter(
      (p) => p.id in gueltigBis && (gueltigBis[p.id] ?? "") !== (p.gueltigBisAngabe ?? ""),
    );
    void exklusiv("Unterlagen werden übermittelt …", async () => {
      await Promise.all([...speicherungenRef.current]);
      if (!aktivRef.current) return false;
      // Ein abgelehntes Datum ginge sonst noch einmal mit, und der Server wiese
      // die GANZE Übermittlung ab. Statt zu senden: zum Feld.
      const abgelehnt = vorher.filter((p) => p.id in gueltigBis && datumFehlerRef.current[p.id]);
      if (abgelehnt.length > 0) {
        setSeitenMeldung(ablaufdatumPruefenText(abgelehnt.map((p) => p.bezeichnung)));
        fokusDanachRef.current = [kachelIds(abgelehnt[0].id).fristFeld];
        return false;
      }
      const antwort = await senden("/uebermitteln", {
        method: "POST",
        headers: JSON_KOPF,
        body: JSON.stringify(Object.keys(gueltigBis).length > 0 ? { gueltigBis } : {}),
      });
      if (!aktivRef.current) return false;
      const ergebnis = antwort.status === 200 ? uebermittelnAus(antwort.body) : null;
      if (ergebnis) {
        setDaten(ergebnis.stand);
        setEingaben((alt) => {
          const rest = { ...alt };
          for (const id of Object.keys(gueltigBis)) delete rest[id];
          return rest;
        });
        setFehlerJePosition({});
        datumFehlerAendern(() => ({}));
        setBestaetigung(bestaetigungBauen(vorher, ergebnis.stand, ergebnis.uebermittelt));
        return false;
      }
      const umgestellt = seiteUmgestellt(antwort);
      if (umgestellt) return umgestellt === "neu-laden";
      const f = fehlerAus(antwort.body);
      const text = fehlerText(antwort.status, f.text);
      setSeitenMeldung(text);
      // Abgewiesenes Datum: der Text auch an den Feldern, die es betreffen kann.
      if (antwort.status === 400 && ungespeichert.length > 0) {
        datumFehlerAendern((alt) => {
          const neu = { ...alt };
          for (const p of ungespeichert) neu[p.id] = text;
          return neu;
        });
        fokusDanachRef.current = [kachelIds(ungespeichert[0].id).fristFeld];
      }
      return standVeraltet(antwort.status, f.grund);
    });
  };

  // ---- Laden ----
  if (laedt) {
    if (!warteHinweis) return <LinkZustand titel={TITEL} art="laedt" />;
    // 429 beim Oeffnen: die Seite wartet `Retry-After` ab und sagt, wie lange.
    return (
      <FormularRahmen titel={TITEL} breite="schmal">
        <p role="status" className="rounded-xl bg-card px-6 py-10 text-center text-sm text-ink-2 ring-1 ring-hairline">
          {warteHinweis}
        </p>
      </FormularRahmen>
    );
  }

  // ---- Fehlerseite (ungueltig, ersetzt, abgelaufen, zurueckgezogen, eingestellt, Laden gescheitert) ----
  if (sperre || !daten) {
    const s = sperre ?? sperreAus(200, null);
    return (
      <LinkZustand
        titel={TITEL}
        art="grund"
        grund={s.grund}
        ueberschrift={s.titel}
        onErneut={() => {
          setSperre(null);
          setLaedt(true);
          void laden(true);
        }}
      >
        {s.text}
      </LinkZustand>
    );
  }

  // ---- Unterlagen ----
  const heute = heuteInBerlin();
  const nurLesen = daten.readOnly;
  const kopfzeile = [daten.name, daten.einrichtung.trim()].filter(Boolean).join(" · ");
  const bereiteNamen = daten.positionen.filter((p) => p.stand === "BEREIT").map((p) => p.bezeichnung);
  const anzahlBereit = bereiteNamen.length;
  const zeigeBalken = !nurLesen && daten.positionen.some(istOffen);
  // Countdown nur vor der Frist (der Server nennt das Linkende erst danach).
  const countdown =
    !daten.linkGueltigBis && istKalendertag(daten.frist) ? fristCountdown(tageZwischen(heute, daten.frist)) : null;
  const hervorgehoben = daten.linkGueltigBis ? formatKalendertagLang(daten.linkGueltigBis) : daten.fristLang;
  const einrichtung = daten.einrichtung.trim();
  const FehlerSymbol = ZEILEN_HINWEIS_TOENE.critical.symbol;

  return (
    <FormularRahmen
      titel={TITEL}
      unterzeile={kopfzeile ? <span data-kopfzeile>{kopfzeile}</span> : undefined}
      kopfZusatz={
        daten.vorgangsnummer ? (
          <span className="text-xs font-medium text-ink-2" data-vorgangsnummer>
            Vorgang <span className="font-mono">{daten.vorgangsnummer}</span>
          </span>
        ) : undefined
      }
    >
      <div className="space-y-6">
        <h1 className="text-xl font-semibold text-ink wrap-break-word">Unterlagen nachreichen</h1>

        {nurLesen && (
          <div role="status" className="flex items-start gap-3 rounded-xl bg-card px-4 py-4 ring-1 ring-hairline">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ok-soft text-ok"
            >
              <Check className="h-4 w-4" />
            </span>
            <p className="self-center text-sm font-medium text-ink">{daten.meldung ?? MELDUNGEN.ALLES_GEPRUEFT}</p>
          </div>
        )}

        {/* Ist nichts mehr offen, gibt es auch keine Frist mehr zu nennen — nur den Stand. */}
        {!nurLesen && !zeigeBalken && !bestaetigung && (
          <Hinweis ton="wait" titel="Alles übermittelt">
            <p data-alles-uebermittelt>{UPLOAD_SEITE_TEXTE.ALLES_UEBERMITTELT}</p>
          </Hinweis>
        )}

        {zeigeBalken && (
          <Hinweis ton="info" titel="Frist" data-fristkasten>
            <p>{mitHervorhebung(daten.fristSatz, hervorgehoben)}</p>
            {countdown && (
              <p className="mt-0.5 text-xs" data-countdown>
                {countdown}
              </p>
            )}
          </Hinweis>
        )}

        {bestaetigung && (
          <section
            ref={bestaetigungRef}
            tabIndex={-1}
            aria-labelledby="bestaetigung-titel"
            className="flex items-start gap-3 rounded-xl bg-card px-4 py-4 text-sm text-ink ring-1 ring-hairline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action"
            data-bestaetigung
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ok-soft text-ok"
            >
              <Check className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="bestaetigung-titel" className="text-base font-semibold text-ink">
                {bestaetigung.nichtsNeues
                  ? "Ihre Unterlagen sind bereits übermittelt."
                  : "Vielen Dank – Ihre Unterlagen sind übermittelt."}
              </h2>
              {bestaetigung.uebermittelt.length > 0 && (
                <p className="mt-1 wrap-break-word">Übermittelt: {bestaetigung.uebermittelt.join(", ")}.</p>
              )}
              {/* Wer den Scan uebermittelt hat, haelt sich sonst genau hier fuer fertig. */}
              {bestaetigung.original.length > 0 && (
                <p className="mt-1 font-semibold wrap-break-word" data-original-bestaetigung>
                  {originalBestaetigungText(bestaetigung.original)}
                </p>
              )}
              {bestaetigung.offen.length > 0 ? (
                <p className="mt-1 text-ink-2 wrap-break-word" data-noch-offen>
                  Noch offen: {bestaetigung.offen.join(", ")}. Diese Unterlagen können Sie später über denselben Link
                  hochladen und übermitteln.
                </p>
              ) : (
                <p className="mt-1 text-ink-2">{UPLOAD_SEITE_TEXTE.PRUEFUNG}</p>
              )}
            </div>
          </section>
        )}

        {daten.nachricht && (
          <Gruppe titel="Nachricht der Personalabteilung">
            <p className="whitespace-pre-line px-4 py-3 text-sm text-ink wrap-break-word" data-nachricht>
              {daten.nachricht}
            </p>
          </Gruppe>
        )}

        {zeigeBalken && (
          <p className="text-sm text-ink-2" data-erklaerung>
            Sie können zu jeder Unterlage mehrere Dateien hochladen, zum Beispiel Vorder- und Rückseite – als PDF,
            JPG, PNG oder WebP, höchstens {formatBytes(daten.grenzen.maxDateiBytes)} je Datei. Die
            Personalabteilung sieht Ihre Dateien erst, wenn Sie „{UPLOAD_SEITE_TEXTE.UEBERMITTELN}“ wählen. Bis
            dahin können Sie sie wieder entfernen. {UPLOAD_SEITE_TEXTE.NACH_DEM_UEBERMITTELN}
          </p>
        )}

        {/* Ohne Balken (nach einem Neuladen ist nichts mehr offen) steht die Meldung hier. */}
        {seitenMeldung && !zeigeBalken && (
          <Hinweis ton="critical" titel="Das hat nicht geklappt" ansagen>
            {seitenMeldung}
          </Hinweis>
        )}

        <Gruppe titel="Angeforderte Unterlagen">
          {daten.positionen.map((p) => (
            <PositionKachel
              key={p.id}
              position={p}
              nurLesen={nurLesen}
              beschaeftigt={beschaeftigt}
              grenzen={daten.grenzen}
              gueltigBis={eingaben[p.id] ?? p.gueltigBisAngabe ?? ""}
              fehler={fehlerJePosition[p.id] ?? []}
              datumFehler={datumFehler[p.id] ?? null}
              onDateien={(dateien) => dateienHochladen(p, dateien)}
              onEntfernen={(datei) => dateiEntfernen(p, datei)}
              onGueltigBis={(wert) => {
                setEingaben((alt) => ({ ...alt, [p.id]: wert }));
                // Ein geaendertes Datum ist ein neuer Versuch — der alte Fehler gilt nicht mehr.
                datumFehlerSetzen(p.id, null);
              }}
              onGueltigBisVerlassen={(wert) => gueltigBisVerlassen(p, wert)}
            />
          ))}
          {daten.positionen.length === 0 && <Leerzustand symbol={Check} titel="Es sind keine Unterlagen angefordert." />}
        </Gruppe>

        {/* Balken: Stand und „Unterlagen übermitteln“ — klebt am unteren Rand der
            Spalte, bis die Fusszeile kommt (kein Schatten: der gehoert nur
            Dialog, Toast und Menue). */}
        {zeigeBalken && (
          <div
            ref={balkenFreihalten}
            className="sticky bottom-0 z-10 -mx-4 border-t border-hairline bg-card px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:mx-0 sm:rounded-xl sm:border-t-0 sm:ring-1 sm:ring-hairline"
            data-balken
          >
            {seitenMeldung && (
              <p
                role="alert"
                className={cn("mb-2 flex items-start gap-2 text-sm font-medium wrap-break-word", ZEILEN_HINWEIS_TOENE.critical.text)}
              >
                <FehlerSymbol aria-hidden="true" className={cn("mt-0.5 h-4 w-4 shrink-0", ZEILEN_HINWEIS_TOENE.critical.farbe)} />
                {seitenMeldung}
              </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p aria-live="polite" className="text-sm font-medium text-ink" data-balken-stand>
                  {warteHinweis ?? fortschritt ?? bereitText(anzahlBereit)}
                </p>
                {/* Übermitteln ist fuer diese Unterlagen endgueltig — deshalb die Namen VOR dem Tippen. */}
                {anzahlBereit > 0 && (
                  <p id="balken-bereit" className="mt-0.5 text-xs text-ink-2 wrap-break-word" data-balken-bereit>
                    {bereitNamenText(bereiteNamen)}
                  </p>
                )}
              </div>
              <Button
                variante="primary"
                onClick={uebermitteln}
                aria-describedby={anzahlBereit > 0 ? "balken-bereit" : undefined}
                disabled={beschaeftigt || anzahlBereit === 0}
                className="min-h-11 sm:shrink-0"
              >
                {UPLOAD_SEITE_TEXTE.UEBERMITTELN}
              </Button>
            </div>
          </div>
        )}

        {/* Fusszeile: verantwortliche Stelle, Datenschutz, Hinweise zum Link */}
        <footer className="space-y-2 border-t border-hairline pt-6 text-xs text-ink-2">
          <p className="font-medium text-ink" data-fusszeile="hinweise">
            {UPLOAD_SEITE_TEXTE.LINK_PERSOENLICH} {UPLOAD_SEITE_TEXTE.KEINE_EMAIL}
          </p>
          <p data-fusszeile="verantwortliche-stelle">Verantwortliche Stelle: {daten.verantwortlicheStelle}.</p>
          <DatenschutzHinweise verantwortlicheStelle={daten.verantwortlicheStelle} />
          <p data-fusszeile="einrichtung">
            © {heute.slice(0, 4)}
            {einrichtung ? ` ${einrichtung}` : ""}
          </p>
        </footer>
      </div>
    </FormularRahmen>
  );
}
