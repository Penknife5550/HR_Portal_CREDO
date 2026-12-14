"use client";

/**
 * Oeffentliche Aufgabenseite einer Abteilung (Magic Link, ohne Anmeldung)
 *
 * Eine Komponente fuer beide Module: Offboarding nutzt sie ab Paket 1b
 * (/offboarding-tasks/[token]), das Onboarding in Paket 5. Alles, was nach
 * Modul klingt, kommt deshalb als Prop: Titel, Bezeichnung der Person, des
 * Bezugsdatums und die Countdown-Texte.
 *
 * Was die Abteilung sieht (Datensparsamkeit, GET liefert nichts anderes):
 * Name, Einrichtung, Bezugsdatum, ihre EIGENEN Aufgaben mit Faelligkeit und
 * ihrem eigenen Kommentar. Keine interne HR-Notiz, keinen Fortschritt anderer
 * Abteilungen, keinen Vorgangsstatus ausser „nur lesen".
 *
 * Der Kommentar der Abteilung ist ein eigenes Feld (hoechstens 1000 Zeichen):
 *   - „Kommentar speichern" schickt `{ comment }` (ohne Statuswechsel),
 *   - Abhaken schickt `{ isCompleted: true }` und den Entwurf NUR, wenn
 *     jemand getippt hat,
 *   - Wiederoeffnen schickt `{ isCompleted: false }` — nie `comment: null`,
 *     der gespeicherte Kommentar bleibt stehen.
 *
 * Die Fusszeile nennt die Einrichtung des Vorgangs und die Gueltigkeit des
 * Links — frueher stand dort fest „Christlicher Schulverein Minden e.V.",
 * fuer alle 16 Mandanten.
 *
 * Ausstattung & Zugaenge (Onboarding, Feinplan S14, Mockup 6.5): Der Server
 * liefert dazu den Arbeitsort (Kopf, neben der Einrichtung — nur wenn er
 * abweicht), Angaben und Hinweis an die eigene Stelle (Block „Nur für …“) und
 * je Aufgabe Bemerkung, „Eilt“ und „entfällt“. Eine entfallene Aufgabe steht
 * unter „Entfallene Aufgaben“, laesst sich nicht abhaken (Server 409), nimmt
 * aber weiter einen Kommentar. Gezaehlt wird mit `checklistFortschritt` —
 * entfallene Aufgaben zaehlen weder im Zaehler noch im Nenner (F2). Die
 * Bausteine dafuer stehen in src/components/ausstattung/link-seite-teile.tsx.
 * Im Offboarding fehlen alle diese Felder; die Seite sieht dort aus wie zuvor
 * (auch „100 %“ ohne Aufgabe — `checklistFortschritt` gaebe 0 %, `data.modul`
 * unterscheidet).
 *
 * Stufe 2 (Feinplan A4, G6, 1.8): An Ausstattungsaufgaben, deren Position
 * beim Austritt zurueckkommt bzw. gesperrt wird, liefert der Server `ausgabe`.
 * Darunter steht dann der Block „Übergabe vermerken“
 * (src/components/ausgaben/ausgabe-vermerk.tsx) — getrennt vom Abhaken, mit
 * eigenem Aufruf (`ausgabeSenden`: POST bzw. DELETE unter
 * `${apiBasis}/${token}/${id}/ausgaben`). Nicht bei „nur lesen“ und nicht an
 * einer entfallenen Aufgabe. Ohne `ausgabe` (Offboarding, A4 nicht
 * eingeschaltet) bleibt die Seite unveraendert.
 *
 * Offboarding, Stufe 2 (Feinplan A4, S32, 1.6, 1.8, G15, G17): An den
 * Ruecknahme- und Sperraufgaben der ausgebenden Stelle und an der Folgeaufgabe
 * „Schließung prüfen“ der Gebaeudewirtschaft liefert der Server `ausgabe`
 * (Kennung, Zustand). Darunter steht dann der Block
 * src/components/ausgaben/ruecknahme-auswahl.tsx: An einem Gegenstand ersetzen
 * die drei Knoepfe „Zurückerhalten“, „Beschädigt zurückerhalten“, „Fehlt“ den
 * Haken der offenen Aufgabe – sie schicken `{ isCompleted: true, zustand }`
 * an denselben PATCH (an einer erledigten wechseln sie nur den Zustand);
 * „Wieder öffnen“ bleibt der Haken. Ein Zugang behaelt den Haken („Als
 * gesperrt markieren“), die Folgeaufgabe zeigt die Kennung nur lesend. Legt
 * „Fehlt“ eine Folgeaufgabe fuer DIESE Stelle an (die Gebaeudewirtschaft gab
 * den Schluessel selbst aus), zaehlt der Server eine Aufgabe mehr – dann laedt
 * die Seite einmal neu, damit die neue Aufgabe erscheint.
 *
 * Oberflaeche (UX-Umbau U5c, Feinplan U5, 4.7): Die Arbeitsansicht steht im
 * `FormularRahmen` (Kopf mit Zaehler „3 / 5 erledigt“), darunter Gruppen aus
 * den Bausteinen — „Vorgang“, „Nur für …“, je Kategorie eine Gruppe mit einer
 * Zeile je Aufgabe. Toene: Faelligkeit `info` (die Stelle ist dran),
 * ueberfaellig und „Eilt“ `critical`, „Entfällt“ `neutral`, erledigt `ok`.
 * Ein Fehler steht als `Hinweis` `critical` (angesagt) und bleibt bis zur
 * naechsten Aktion stehen (F5) — frueher verschwand er nach fuenf Sekunden.
 * Aufrufe, Texte und `data-*`-Kennungen sind unveraendert.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ListChecks, Loader2, MessageSquare, Minus } from "lucide-react";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { Button } from "@/components/ui/button";
import { Gruppe, Zeile } from "@/components/ui/gruppe";
import { Hinweis } from "@/components/ui/hinweis";
import { Leerzustand } from "@/components/ui/leerzustand";
import { Statuspille } from "@/components/ui/statuspille";
import { FELD_KLASSE } from "@/components/ui/textfeld";
import {
  KOMMENTAR_MAX,
  MELDUNGEN,
  ZUSATZFELD_LABELS,
  type AbteilungsModul,
  type ZusatzFeld,
} from "@/lib/abteilungsaufgaben";
import { checklistFortschritt } from "@/lib/ausstattung";
import { formatDatumDE } from "@/lib/format";
import { linkGrund, type LinkGrund } from "@/lib/oeffentliche-links";
import { datumUhrzeitDE } from "@/components/abteilungsaufgaben/abteilungen-karte";
import {
  AngabenEintraege,
  BemerkungKasten,
  ENTFAELLT_TEXT,
  EiltKennzeichen,
  EntfaelltKennzeichen,
} from "@/components/ausstattung/link-seite-teile";
import { AusgabeVermerk, type VermerkEingabe } from "@/components/ausgaben/ausgabe-vermerk";
import {
  RUECKNAHME_TEXTE,
  RuecknahmeAuswahl,
  knoepfeStattHaken,
  offboardingAusgabe,
  zugangMitHaken,
  type AufgabenAusgabe,
} from "@/components/ausgaben/ruecknahme-auswahl";
import type { LinkAusgabe, RueckgabeZustandStelle } from "@/lib/ausgaben";
import { cn } from "@/lib/utils";

// =============================================
// Typen (Form wie GET /api/offboarding-tasks/[token])
// =============================================

export interface OeffentlicheAufgabe {
  id: string;
  title: string;
  category: string;
  orderIndex: number;
  isCompleted: boolean;
  completedAt: string | null;
  dueDate: string | null;
  abteilungKommentar: string | null;
  abteilungKommentarAm: string | null;
  /** Hinweis aus der Checklisten-Vorlage (Paket 5, beide Module). */
  description?: string | null;
  /**
   * Nur Onboarding (Ausstattung & Zugaenge): Bemerkung zur Position mit ihrer
   * Beschriftung nach Herkunft (Regel 8) — eigener Kasten, getrennt von
   * `description` (dem festen Hinweis aus dem Katalog).
   */
  bemerkung?: { text: string; label: string } | null;
  /** Nur Onboarding: Frist auf den Tag der Benachrichtigung angehoben (Regel 14). */
  eilt?: boolean;
  /** Nur Onboarding: von der Personalabteilung gestrichen (R9, E-A21) — kein Abhaken mehr. */
  entfaellt?: boolean;
  /**
   * Stufe 2 (A4). Onboarding (G6): „Übergabe vermerken“ an einer
   * Ausstattungsaufgabe, deren Position beim Austritt zurueckkommt bzw.
   * gesperrt wird (`LinkAusgabe`). Offboarding (S30/S32, G15, G17): Kennung
   * und Rueckgabezustand an Ruecknahme-, Sperr- und Folgeaufgaben. Fehlt an
   * allen uebrigen Aufgaben ganz.
   */
  ausgabe?: AufgabenAusgabe;
}

export interface AufgabenSeitenDaten {
  /**
   * Modul des Links (der Server liefert es in beiden Modulen). Nur fuer den
   * Fortschritt ohne zaehlende Aufgabe: Onboarding 0 % (F2), Offboarding wie
   * eh und je 100 %; fehlt es, gilt das Offboarding.
   */
  modul?: AbteilungsModul;
  abteilung: { key: string; name: string };
  vorgang: {
    vorgangsnummer: string;
    mitarbeiterName: string;
    einrichtung: string;
    /**
     * Bezugsdatum (ISO): letzter Arbeitstag bzw. Vertragsbeginn. `null` ist
     * moeglich (Altbestand ohne Modalitaeten) — Zeile und Countdown entfallen
     * dann, statt „Invalid Date" zu zeigen.
     */
    bezugsdatum: string | null;
  };
  /**
   * Zusaetzliche Angaben, die genau DIESE Stelle sehen darf (Paket 5,
   * Onboarding). Der Server schneidet zu; die Seite zeigt nur, was ankommt.
   */
  zusatz?: Partial<Record<ZusatzFeld, string>>;
  /**
   * Nur Onboarding (E-A10, F15): Arbeitsort, wenn er von der Einrichtung
   * abweicht, sonst `null`. Steht im Kopf neben der Einrichtung.
   */
  arbeitsort?: string | null;
  /** Nur Onboarding (Regel 7): Angaben aus „Ausstattung & Zugänge“, die diese Stelle sehen darf. */
  angaben?: { label: string; wert: string }[];
  /** Nur Onboarding (Regel 7, E-A14): Hinweis der Führungskraft an genau diese Stelle. */
  hinweis?: string | null;
  /** Vorgang abgeschlossen: nur lesen. */
  readOnly: boolean;
  gueltigBis: string;
  aufgaben: OeffentlicheAufgabe[];
  fortschritt: { gesamt: number; erledigt: number; prozent: number };
  allTasksComplete: boolean;
}

export interface AufgabenSeiteProps {
  /** z. B. "/api/offboarding-tasks" — GET `${apiBasis}/${token}`, PATCH `${apiBasis}/${token}/${id}`. */
  apiBasis: string;
  token: string;
  /** „Offboarding" → Kopf und Überschrift „Offboarding-Aufgaben: …". */
  modulTitel: string;
  /** Beschriftung der Person, z. B. „Mitarbeiterin / Mitarbeiter". */
  personLabel: string;
  /** Beschriftung des Bezugsdatums, z. B. „Letzter Arbeitstag". */
  bezugsdatumLabel: string;
  /** Countdown zum Bezugsdatum; `tage` > 0 Zukunft, 0 heute, < 0 vorbei. */
  countdownText: (tage: number) => string;
  /**
   * Überschrift ueber dem Countdown, z. B. „Bis zum Dienstbeginn". Ohne Wert
   * bleibt die Zeile wie im Offboarding ohne Überschrift.
   */
  countdownLabel?: string;
  /** Anzeige einer Kategorie (Zwischenüberschrift); ohne: der Rohwert. */
  kategorieLabel?: (kategorie: string) => string;
  /** Nur fuer Tests: Bezugszeit fuer Countdown, Überfälligkeit und Jahr. */
  jetzt?: Date;
}

// =============================================
// Helfer
// =============================================

const MS_PRO_TAG = 86_400_000;

const BERLIN_TEILE = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Berlin",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Kalendertag in deutscher Zeit als fortlaufende Tageszahl. */
function kalendertag(d: Date): number {
  const teile = Object.fromEntries(BERLIN_TEILE.formatToParts(d).map((t) => [t.type, t.value]));
  return Date.UTC(Number(teile.year), Number(teile.month) - 1, Number(teile.day)) / MS_PRO_TAG;
}

/**
 * Ganze Kalendertage von `jetzt` bis `ziel` (deutsche Zeit): 0 = heute,
 * 1 = morgen, -3 = vor drei Tagen. Die Tagesdaten liegen als UTC-Mitternacht
 * in der Datenbank und fallen in Berlin auf denselben Kalendertag.
 */
export function tageBis(ziel: string | Date, jetzt: Date): number {
  const d = ziel instanceof Date ? ziel : new Date(ziel);
  if (Number.isNaN(d.getTime())) return 0;
  return kalendertag(d) - kalendertag(jetzt);
}

/**
 * Beschriftung der Zusatzfelder auf der Link-Seite.
 *
 * Bis auf eines dieselben Worte wie im Dialog „Abteilungen informieren"
 * (`ZUSATZFELD_LABELS`): Dort heisst das Feld „Adresse der Führungskraft",
 * weil HR dort liest, WAS hinausgeht. Hier liest die Abteilung, WEN sie
 * fragen kann — deshalb „Ansprechpartner (Führungskraft)".
 */
const ZUSATZ_LABELS_SEITE: Record<ZusatzFeld, string> = {
  ...ZUSATZFELD_LABELS,
  ansprechpartner_email: "Ansprechpartner (Führungskraft)",
};

/**
 * Farben des Hakens (U5c). Rand und Symbol sind Bedienelemente: 3:1 gegen
 * Karte bzw. Flaeche des Hakens (gerechnet in ui-kontrast.test.ts).
 * Ausgeschrieben, damit Tailwind sie findet.
 */
export const HAKEN_FARBEN = {
  offen: "border-ink-2 bg-card hover:bg-neutral-soft",
  erledigt: "border-action bg-action text-action-foreground",
  entfaellt: "border-transparent bg-neutral-soft text-ink-2",
} as const;

/** Titel der Seite im Kopf (Ganzseiten-Zustaende seit U5a, Arbeitsansicht seit U5c). */
const TITEL = "Aufgaben für Ihre Abteilung";
const FEHLER_VERBINDUNG = "Verbindungsfehler. Bitte versuchen Sie es später erneut.";
const FEHLER_SPEICHERN = "Fehler beim Speichern.";

class SpeicherFehler extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

// =============================================
// Komponente
// =============================================

export function AufgabenSeite({
  apiBasis,
  token,
  modulTitel,
  personLabel,
  bezugsdatumLabel,
  countdownText,
  countdownLabel,
  kategorieLabel,
  jetzt,
}: AufgabenSeiteProps) {
  const [laedt, setLaedt] = useState(true);
  /** Warum der Link nichts (mehr) zeigt — dann steht die ganze Seite als `LinkZustand`. */
  const [fehler, setFehler] = useState<LinkGrund | null>(null);
  const [daten, setDaten] = useState<AufgabenSeitenDaten | null>(null);
  const [aufgaben, setAufgaben] = useState<OeffentlicheAufgabe[]>([]);
  const [readOnly, setReadOnly] = useState(false);
  /** Getippte Kommentare je Aufgabe — `undefined` heisst „nichts getippt". */
  const [entwuerfe, setEntwuerfe] = useState<Record<string, string>>({});
  const [editorOffen, setEditorOffen] = useState<Set<string>>(new Set());
  const [speichert, setSpeichert] = useState<Set<string>>(new Set());
  const [meldung, setMeldung] = useState<string | null>(null);
  const [geradeErledigt, setGeradeErledigt] = useState<Set<string>>(new Set());
  // Jeder GET zaehlt als „geöffnet" (openCount). Im Entwicklungsmodus ruft
  // React Effekte doppelt auf — der Merker verhindert die zweite Zaehlung.
  const geladenFuer = useRef<string | null>(null);

  const laden = useCallback(async () => {
    try {
      const res = await fetch(`${apiBasis}/${encodeURIComponent(token)}`, { cache: "no-store" });
      const body = (await res.json().catch(() => null)) as
        | { data?: AufgabenSeitenDaten; error?: string }
        | null;
      if (!res.ok || !body?.data) {
        setFehler(res.ok ? "NETZ" : linkGrund(res.status, body?.error));
        return;
      }
      setDaten(body.data);
      setAufgaben(body.data.aufgaben);
      setReadOnly(body.data.readOnly);
    } catch {
      setFehler("NETZ");
    } finally {
      setLaedt(false);
    }
  }, [apiBasis, token]);

  useEffect(() => {
    if (geladenFuer.current === token) return;
    geladenFuer.current = token;
    void laden();
  }, [laden, token]);

  // Eine Fehlermeldung bleibt stehen, bis die naechste Aktion beginnt (F5) —
  // jede Aktion raeumt sie zuerst ab.

  // Entfallene Aufgaben sind auf dem Server `isCompleted` (F2) — hier stehen
  // sie in einem eigenen Abschnitt, nie unter „Erledigt“.
  const offeneAufgaben = useMemo(() => aufgaben.filter((a) => !a.isCompleted && !a.entfaellt), [aufgaben]);
  const erledigteAufgaben = useMemo(() => aufgaben.filter((a) => a.isCompleted && !a.entfaellt), [aufgaben]);
  const entfalleneAufgaben = useMemo(() => aufgaben.filter((a) => a.entfaellt === true), [aufgaben]);

  // Offene Aufgaben je Kategorie, in der Reihenfolge des Servers (Position; Kategorien nach ihrem ersten Punkt).
  const offenNachKategorie = useMemo(() => {
    const gruppen = new Map<string, OeffentlicheAufgabe[]>();
    for (const a of offeneAufgaben) {
      const k = a.category || "Sonstige";
      gruppen.set(k, [...(gruppen.get(k) ?? []), a]);
    }
    return [...gruppen.entries()];
  }, [offeneAufgaben]);

  const setzeSpeichert = (id: string, an: boolean) =>
    setSpeichert((prev) => {
      const next = new Set(prev);
      if (an) next.add(id);
      else next.delete(id);
      return next;
    });

  const editorSchliessen = (id: string) => {
    setEditorOffen((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setEntwuerfe((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  /** PATCH einer Aufgabe; uebernimmt die Antwort des Servers und gibt sie zurueck. */
  const aendern = async (
    id: string,
    body: { isCompleted?: boolean; comment?: string; zustand?: RueckgabeZustandStelle },
  ): Promise<{ fortschritt?: { gesamt?: number } } | null> => {
    let res: Response;
    try {
      res = await fetch(`${apiBasis}/${encodeURIComponent(token)}/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch {
      throw new SpeicherFehler(FEHLER_VERBINDUNG, 0);
    }
    const antwort = (await res.json().catch(() => null)) as {
      data?: { aufgabe?: OeffentlicheAufgabe; fortschritt?: { gesamt?: number } };
      error?: string;
    } | null;
    if (!res.ok) throw new SpeicherFehler(antwort?.error || FEHLER_SPEICHERN, res.status);
    const aufgabe = antwort?.data?.aufgabe;
    if (aufgabe) setAufgaben((prev) => prev.map((a) => (a.id === aufgabe.id ? aufgabe : a)));
    return antwort?.data ?? null;
  };

  /**
   * „Übergabe vermerken“ (Stufe 2, A4): POST bzw. DELETE unter
   * `${apiBasis}/${token}/${id}/ausgaben` — ein eigener Aufruf neben dem PATCH
   * der Aufgabe (ein Vermerk hakt nichts ab). Uebernimmt den frischen Stand
   * `ausgabe` des Servers. Ein Fehler wirft mit dem Text des Servers (der
   * Block zeigt ihn); was er fuer die ganze Seite heisst (Link ungueltig, nur
   * lesen, inzwischen entfallen), zieht `ausgabeFehlerFolgen` nach.
   */
  const ausgabeSenden = async (
    aufgabeId: string,
    anfrage: { method: "POST" | "DELETE"; pfad?: string; body?: unknown },
  ) => {
    setMeldung(null);
    let res: Response;
    try {
      res = await fetch(
        `${apiBasis}/${encodeURIComponent(token)}/${encodeURIComponent(aufgabeId)}/ausgaben${anfrage.pfad ?? ""}`,
        anfrage.body === undefined
          ? { method: anfrage.method }
          : {
              method: anfrage.method,
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(anfrage.body),
            },
      );
    } catch {
      throw new SpeicherFehler(FEHLER_VERBINDUNG, 0);
    }
    const antwort = (await res.json().catch(() => null)) as {
      data?: { ausgabe?: LinkAusgabe | null };
      error?: string;
      grund?: string;
    } | null;
    if (!res.ok) {
      const fehler = new SpeicherFehler(antwort?.error || FEHLER_SPEICHERN, res.status);
      ausgabeFehlerFolgen(fehler, aufgabeId, antwort?.grund);
      throw fehler;
    }
    const ausgabe = antwort?.data?.ausgabe ?? undefined;
    setAufgaben((prev) => prev.map((a) => (a.id === aufgabeId ? { ...a, ausgabe } : a)));
  };

  /**
   * Folgen eines Fehlers beim Vermerken fuer die ganze Seite: abgebrochen/
   * abgelaufen bzw. ungueltig → Fehlerseite; abgeschlossen → nur lesen;
   * inzwischen gestrichen (409 `AUFGABE_ENTFAELLT`) → die Aufgabe als
   * entfallen zeigen. In den beiden letzten Faellen verschwindet der Block —
   * die Meldung steht dann oben auf der Seite.
   */
  const ausgabeFehlerFolgen = (err: SpeicherFehler, aufgabeId: string, grund: string | undefined) => {
    if (err.status === 410 || (err.status === 404 && err.message === MELDUNGEN.LINK_UNGUELTIG)) {
      setFehler(linkGrund(err.status, err.message));
      return;
    }
    if (err.status === 409 && err.message === MELDUNGEN.VORGANG_ABGESCHLOSSEN_NUR_LESEN) {
      setReadOnly(true);
      setMeldung(err.message);
    }
    if (err.status === 409 && grund === "AUFGABE_ENTFAELLT") {
      setAufgaben((prev) =>
        prev.map((a) => (a.id === aufgabeId ? { ...a, isCompleted: true, entfaellt: true } : a)),
      );
      setMeldung(err.message);
    }
  };

  /**
   * Fehler des Servers: abgeschlossen → nur lesen, abgebrochen/abgelaufen →
   * Fehlerseite, inzwischen gestrichen (409 „entfällt“) → die Aufgabe als
   * entfallen zeigen, ohne die Seite neu zu laden (jeder GET zaehlt als
   * „geöffnet“).
   */
  const fehlerZeigen = (err: unknown, aufgabeId?: string) => {
    const text = err instanceof Error ? err.message : FEHLER_SPEICHERN;
    const status = err instanceof SpeicherFehler ? err.status : 0;
    if (status === 410 || (status === 404 && text === MELDUNGEN.LINK_UNGUELTIG)) {
      setFehler(linkGrund(status, text));
      return;
    }
    if (status === 409 && text === MELDUNGEN.VORGANG_ABGESCHLOSSEN_NUR_LESEN) setReadOnly(true);
    if (status === 409 && text === MELDUNGEN.AUFGABE_ENTFAELLT && aufgabeId) {
      setAufgaben((prev) =>
        prev.map((a) => (a.id === aufgabeId ? { ...a, isCompleted: true, entfaellt: true } : a)),
      );
    }
    setMeldung(text);
  };

  const umschalten = async (aufgabe: OeffentlicheAufgabe) => {
    if (readOnly || aufgabe.entfaellt || speichert.has(aufgabe.id)) return;
    const neu = !aufgabe.isCompleted;
    const body: { isCompleted: boolean; comment?: string } = { isCompleted: neu };
    // Den Entwurf nur mitschicken, wenn jemand getippt hat, das Feld noch offen
    // ist — und nur beim Abhaken. Wiederoeffnen laesst den Kommentar in Ruhe.
    const entwurf = entwuerfe[aufgabe.id];
    if (neu && entwurf !== undefined && editorOffen.has(aufgabe.id)) body.comment = entwurf.trim();

    setAufgaben((prev) =>
      prev.map((a) =>
        a.id === aufgabe.id
          ? { ...a, isCompleted: neu, completedAt: neu ? new Date().toISOString() : null }
          : a,
      ),
    );
    if (neu) {
      setGeradeErledigt((prev) => new Set(prev).add(aufgabe.id));
      setTimeout(
        () =>
          setGeradeErledigt((prev) => {
            const next = new Set(prev);
            next.delete(aufgabe.id);
            return next;
          }),
        1200,
      );
    }
    setzeSpeichert(aufgabe.id, true);
    setMeldung(null);
    try {
      await aendern(aufgabe.id, body);
      if (neu) editorSchliessen(aufgabe.id);
    } catch (err) {
      // Zurueck auf den Stand vor dem Klick.
      setAufgaben((prev) => prev.map((a) => (a.id === aufgabe.id ? aufgabe : a)));
      fehlerZeigen(err, aufgabe.id);
    } finally {
      setzeSpeichert(aufgabe.id, false);
    }
  };

  /**
   * Ruecknahme eines Gegenstands (Offboarding, Stufe 2): „Zurückerhalten“,
   * „Beschädigt zurückerhalten“ oder „Fehlt“ – derselbe PATCH wie der Haken,
   * mit `zustand`. Einen getippten Kommentar nimmt er mit wie das Abhaken.
   * Kommt dadurch fuer diese Stelle eine Aufgabe hinzu (Folgeaufgabe
   * „Schließung prüfen“), laedt die Seite einmal neu.
   */
  const zustandWaehlen = async (aufgabe: OeffentlicheAufgabe, zustand: RueckgabeZustandStelle) => {
    if (readOnly || aufgabe.entfaellt || speichert.has(aufgabe.id)) return;
    const warOffen = !aufgabe.isCompleted;
    const body: { isCompleted: true; zustand: RueckgabeZustandStelle; comment?: string } = { isCompleted: true, zustand };
    const entwurf = entwuerfe[aufgabe.id];
    if (entwurf !== undefined && editorOffen.has(aufgabe.id)) body.comment = entwurf.trim();
    setzeSpeichert(aufgabe.id, true);
    setMeldung(null);
    try {
      const antwort = await aendern(aufgabe.id, body);
      if (body.comment !== undefined) editorSchliessen(aufgabe.id);
      if (warOffen) {
        setGeradeErledigt((prev) => new Set(prev).add(aufgabe.id));
        setTimeout(
          () =>
            setGeradeErledigt((prev) => {
              const next = new Set(prev);
              next.delete(aufgabe.id);
              return next;
            }),
          1200,
        );
      }
      const gesamt = antwort?.fortschritt?.gesamt;
      if (daten?.modul !== "ONBOARDING" && typeof gesamt === "number" && gesamt !== aufgaben.length) void laden();
    } catch (err) {
      fehlerZeigen(err, aufgabe.id);
    } finally {
      setzeSpeichert(aufgabe.id, false);
    }
  };

  const kommentarSpeichern = async (aufgabe: OeffentlicheAufgabe) => {
    const entwurf = entwuerfe[aufgabe.id];
    if (readOnly || entwurf === undefined || speichert.has(aufgabe.id)) return;
    setzeSpeichert(aufgabe.id, true);
    setMeldung(null);
    try {
      await aendern(aufgabe.id, { comment: entwurf.trim() });
      editorSchliessen(aufgabe.id);
    } catch (err) {
      fehlerZeigen(err);
    } finally {
      setzeSpeichert(aufgabe.id, false);
    }
  };

  // Zuklappen heisst Verwerfen: Der Entwurf geht mit. Sonst schickte ein
  // spaeteres Abhaken den zugeklappten Text doch noch als Kommentar an HR.
  const editorUmschalten = (id: string) => {
    if (editorOffen.has(id)) {
      editorSchliessen(id);
      return;
    }
    setEditorOffen((prev) => new Set(prev).add(id));
  };

  const erneut = () => {
    setFehler(null);
    setLaedt(true);
    void laden();
  };

  // ---- Laden ----
  if (laedt) return <LinkZustand titel={TITEL} art="laedt" />;

  // ---- Link geht nicht (ungueltig, abgelaufen, abgebrochen, zu viele Anfragen, Netz) ----
  if (fehler || !daten) {
    return <LinkZustand titel={TITEL} art="grund" grund={fehler ?? "NETZ"} onErneut={erneut} />;
  }

  // ---- Aufgaben ----
  const nun = jetzt ?? new Date();
  // EINE Rechnung (F2): entfallene Aufgaben zaehlen weder im Zaehler noch im
  // Nenner — ohne zaehlende Aufgabe steht der Balken im Onboarding auf 0 %.
  // Das Offboarding kennt kein „entfällt“ und bleibt Byte fuer Byte wie zuvor:
  // ohne Aufgabe 100 % (wie `fortschritt` des Servers).
  const zaehlung = checklistFortschritt(aufgaben);
  const { gesamt, erledigt, alleErledigt } = zaehlung;
  const prozent = gesamt === 0 && daten.modul !== "ONBOARDING" ? 100 : zaehlung.prozent;
  // Ohne Bezugsdatum (Altbestand ohne Modalitaeten) entfallen Zeile UND
  // Countdown — `formatDatumDE(null)` waere leer, `tageBis(null)` aber 0 und
  // damit „Heute ist der erste Arbeitstag".
  const bezug = daten.vorgang.bezugsdatum;
  const einrichtung = daten.vorgang.einrichtung.trim();
  const kategorie = (k: string) => (kategorieLabel ? kategorieLabel(k) : k);
  const zusatzFelder = (Object.entries(daten.zusatz ?? {}) as [ZusatzFeld, string][]).filter(
    ([feld, wert]) => !!wert && feld in ZUSATZ_LABELS_SEITE,
  );
  // Ausstattung & Zugaenge (nur Onboarding): Arbeitsort, Angaben, Hinweis.
  const arbeitsort = daten.arbeitsort?.trim() || null;
  const angaben = (daten.angaben ?? []).filter((a) => a.wert.trim() !== "");
  const stellenHinweis = daten.hinweis?.trim() || null;
  const nurFuerSichtbar = zusatzFelder.length > 0 || angaben.length > 0 || !!stellenHinweis;

  const renderAufgabe = (aufgabe: OeffentlicheAufgabe, ebene: 3 | 4) => {
    const laeuft = speichert.has(aufgabe.id);
    const animiert = geradeErledigt.has(aufgabe.id);
    const offenEditor = editorOffen.has(aufgabe.id);
    const entfaellt = aufgabe.entfaellt === true;
    const faelligIn = aufgabe.dueDate ? tageBis(aufgabe.dueDate, nun) : null;
    const ueberfaellig = !aufgabe.isCompleted && faelligIn !== null && faelligIn < 0;
    const entwurf = entwuerfe[aufgabe.id];
    const textfeldWert = entwurf ?? aufgabe.abteilungKommentar ?? "";
    const gespeichert = (aufgabe.abteilungKommentar ?? "").trim();
    const kommentarGeaendert = entwurf !== undefined && entwurf.trim() !== gespeichert;
    const feldId = `kommentar-${aufgabe.id}`;
    const hinweisId = `kommentar-hinweis-${aufgabe.id}`;
    // Offboarding, Stufe 2: Ruecknahme (Knoepfe statt Haken, solange offen), Zugang, Folgeaufgabe.
    const ruecknahme = offboardingAusgabe(aufgabe.ausgabe);
    const ohneHaken = knoepfeStattHaken(aufgabe.ausgabe) && !aufgabe.isCompleted;
    const onboardingAusgabe: LinkAusgabe | null =
      aufgabe.ausgabe && "stuecke" in aufgabe.ausgabe ? aufgabe.ausgabe : null;
    const Titel = `h${ebene}` as "h3" | "h4";

    // Eine erledigte Aufgabe wird nur am Titel gedaempft (grau, durchgestrichen)
    // und am Haken erkannt – nie per `opacity` an der ganzen Zeile: Die
    // Durchsichtigkeit erbten sonst alle Kinder, und Beschriftungen, Fehlertexte
    // und Knoepfe darunter (etwa „Übergabe vermerken“, das gerade nach dem
    // Abhaken gebraucht wird) fielen unter 4,5:1 (WCAG AA).
    return (
      <Zeile key={aufgabe.id} className="flex items-start gap-3 py-4 sm:gap-4" data-aufgabe={aufgabe.id}>
        {ohneHaken ? (
          // Statt des Hakens die drei Knoepfe darunter; der Platz bleibt, damit die Titel fluchten.
          <span className="mt-0.5 h-7 w-7 shrink-0 sm:h-6 sm:w-6" aria-hidden="true" data-ohne-haken />
        ) : (
          <button
            type="button"
            onClick={() => umschalten(aufgabe)}
            disabled={laeuft || readOnly || entfaellt}
            aria-label={
              entfaellt
                ? "Entfällt – kann nicht abgehakt werden"
                : aufgabe.isCompleted
                  ? "Als offen markieren"
                  : zugangMitHaken(aufgabe.ausgabe)
                    ? RUECKNAHME_TEXTE.gesperrtHaken
                    : "Als erledigt markieren"
            }
            aria-pressed={entfaellt ? undefined : aufgabe.isCompleted}
            className={cn(
              "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 sm:h-6 sm:w-6 sm:rounded-md",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action",
              "disabled:cursor-not-allowed motion-safe:transition-transform motion-safe:duration-300",
              entfaellt ? HAKEN_FARBEN.entfaellt : aufgabe.isCompleted ? HAKEN_FARBEN.erledigt : HAKEN_FARBEN.offen,
              (laeuft || readOnly) && !entfaellt && "disabled:opacity-60",
              animiert && "motion-safe:scale-110 motion-safe:ring-2 motion-safe:ring-ok motion-safe:ring-offset-2",
            )}
          >
            {entfaellt ? (
              <Minus className="h-4 w-4 sm:h-3.5 sm:w-3.5" strokeWidth={3} aria-hidden="true" />
            ) : (
              aufgabe.isCompleted && <Check className="h-4 w-4 sm:h-3.5 sm:w-3.5" strokeWidth={3} aria-hidden="true" />
            )}
          </button>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <Titel
              className={cn(
                "min-w-0 text-sm font-semibold wrap-break-word sm:text-base",
                aufgabe.isCompleted ? "text-ink-2 line-through" : "text-ink",
              )}
            >
              {aufgabe.title}
            </Titel>
            {entfaellt && <EntfaelltKennzeichen />}
            {aufgabe.dueDate && !aufgabe.isCompleted && (
              <span className="flex shrink-0 flex-wrap items-center gap-1.5">
                {aufgabe.eilt && <EiltKennzeichen />}
                <Statuspille ton={ueberfaellig ? "critical" : "info"} className="shrink-0">
                  {ueberfaellig
                    ? `Überfällig seit ${formatDatumDE(aufgabe.dueDate)}`
                    : `Fällig ${formatDatumDE(aufgabe.dueDate)}`}
                </Statuspille>
              </span>
            )}
          </div>

          {/* Hinweis aus der Checklisten-Vorlage — was genau gemeint ist. */}
          {aufgabe.description && (
            <p className="mt-1 whitespace-pre-wrap text-xs text-ink-2 wrap-break-word" data-hinweis="beschreibung">
              {aufgabe.description}
            </p>
          )}

          {/* Bemerkung zur Position (Onboarding) — eigener Kasten, getrennt vom Katalog-Hinweis. */}
          <BemerkungKasten bemerkung={aufgabe.bemerkung} />

          {/* Übergabe vermerken (Onboarding, Stufe 2) — getrennt vom Abhaken. */}
          {onboardingAusgabe && !readOnly && !entfaellt && (
            <AusgabeVermerk
              aufgabeId={aufgabe.id}
              ausgabe={onboardingAusgabe}
              erledigt={aufgabe.isCompleted}
              gesperrt={laeuft}
              onVermerken={(stuecke: VermerkEingabe[]) =>
                ausgabeSenden(aufgabe.id, { method: "POST", body: { stuecke } })
              }
              onEntfernen={(ausgabeId) =>
                ausgabeSenden(aufgabe.id, { method: "DELETE", pfad: `/${encodeURIComponent(ausgabeId)}` })
              }
            />
          )}

          {/* Rücknahme, Sperre bzw. „Schließung prüfen“ (Offboarding, Stufe 2) — Kennung und Zustand. */}
          {ruecknahme && (
            <RuecknahmeAuswahl
              ausgabe={ruecknahme}
              erledigt={aufgabe.isCompleted}
              readOnly={readOnly}
              gesperrt={laeuft}
              onWahl={(zustand) => void zustandWaehlen(aufgabe, zustand)}
            />
          )}

          {entfaellt && (
            <p className="mt-1.5 text-xs text-ink-2" data-entfaellt-text>
              {ENTFAELLT_TEXT}
            </p>
          )}

          {aufgabe.isCompleted && !entfaellt && aufgabe.completedAt && (
            <p className="mt-1.5 flex items-center gap-1 text-xs text-ink-2">
              <Check className="h-3.5 w-3.5 shrink-0 text-ok" aria-hidden="true" />
              Erledigt am {datumUhrzeitDE(aufgabe.completedAt)}
            </p>
          )}

          {gespeichert && !offenEditor && (
            <p className="mt-1.5 whitespace-pre-wrap text-xs text-ink-2 wrap-break-word">
              <span className="font-medium text-ink">Ihr Kommentar:</span> {aufgabe.abteilungKommentar}
            </p>
          )}

          <Button
            variante="ghost"
            groesse="sm"
            onClick={() => editorUmschalten(aufgabe.id)}
            disabled={readOnly}
            aria-expanded={offenEditor}
            aria-controls={offenEditor ? feldId : undefined}
            className="mt-1 -ml-3"
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            {gespeichert ? "Kommentar ändern" : "Kommentar hinzufügen"}
          </Button>

          {offenEditor && !readOnly && (
            <div className="mt-2 space-y-2">
              <label htmlFor={feldId} className="sr-only">
                Kommentar für die Personalabteilung
              </label>
              <textarea
                id={feldId}
                value={textfeldWert}
                onChange={(e) => setEntwuerfe((prev) => ({ ...prev, [aufgabe.id]: e.target.value }))}
                maxLength={KOMMENTAR_MAX}
                rows={3}
                autoFocus
                placeholder={`Kommentar für die Personalabteilung (optional, höchstens ${KOMMENTAR_MAX} Zeichen)`}
                aria-describedby={hinweisId}
                className={cn(FELD_KLASSE, "text-base sm:text-sm")}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-ink-2" aria-live="polite">
                  {textfeldWert.length} / {KOMMENTAR_MAX}
                </span>
                <Button
                  variante="primary"
                  groesse="sm"
                  onClick={() => kommentarSpeichern(aufgabe)}
                  disabled={laeuft || !kommentarGeaendert}
                >
                  Kommentar speichern
                </Button>
              </div>
              <p id={hinweisId} className="text-xs text-ink-2">
                Der Kommentar wird auch beim Abhaken gespeichert und ist für die Personalabteilung sichtbar.
              </p>
            </div>
          )}
        </div>

        {laeuft && <Loader2 className="mt-1 h-4 w-4 shrink-0 animate-spin text-ink-2" aria-hidden="true" />}
      </Zeile>
    );
  };

  const unterzeile = `${daten.vorgang.mitarbeiterName}${einrichtung ? ` · ${einrichtung}` : ""}`;
  const abschnittTitel = "text-sm font-semibold text-ink";

  return (
    <FormularRahmen
      titel={TITEL}
      unterzeile={unterzeile}
      kopfZusatz={
        <span className="text-xs font-medium text-ink-2">
          {erledigt} / {gesamt} erledigt
        </span>
      }
    >
      <div className="space-y-6">
        <h1 className="text-xl font-semibold text-ink wrap-break-word">
          {modulTitel}-Aufgaben: {daten.abteilung.name}
        </h1>

        {readOnly && (
          <Hinweis ton="info" titel="Nur noch zum Nachlesen">
            Dieser Vorgang ist abgeschlossen. Die Aufgaben können nicht mehr geändert werden.
          </Hinweis>
        )}

        <Gruppe titel="Vorgang">
          <Zeile label={personLabel}>{daten.vorgang.mitarbeiterName}</Zeile>
          <Zeile label="Einrichtung">
            {einrichtung || "—"}
            {/* Arbeitsort (Onboarding, E-A10) — nur, wenn er von der Einrichtung abweicht. */}
            {arbeitsort && (
              <span className="block text-xs font-normal text-ink-2" data-arbeitsort>
                Arbeitsort: <span className="font-medium text-ink">{arbeitsort}</span>
              </span>
            )}
          </Zeile>
          {bezug && <Zeile label={bezugsdatumLabel}>{formatDatumDE(bezug)}</Zeile>}
          {bezug &&
            (countdownLabel ? (
              <Zeile label={countdownLabel}>
                <span data-countdown>{countdownText(tageBis(bezug, nun))}</span>
              </Zeile>
            ) : (
              <Zeile>
                <p className="font-medium" data-countdown>
                  {countdownText(tageBis(bezug, nun))}
                </p>
              </Zeile>
            ))}
        </Gruppe>

        {/* Nur, was genau diese Stelle sehen darf — dazu im Onboarding Angaben
            und Hinweis aus „Ausstattung & Zugänge“. */}
        {nurFuerSichtbar && (
          <Gruppe titel={`Nur für ${daten.abteilung.name}`} data-zusatz>
            {zusatzFelder.map(([feld, wert]) => (
              <Zeile key={feld} label={ZUSATZ_LABELS_SEITE[feld]}>
                {wert}
              </Zeile>
            ))}
            <AngabenEintraege angaben={angaben} hinweis={stellenHinweis} />
          </Gruppe>
        )}

        <div className="px-1">
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-xs">
            <span id="fortschritt-titel" className="text-ink-2">
              Fortschritt Ihrer Aufgaben
            </span>
            <span className="font-semibold text-ink">{prozent} %</span>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-soft"
            role="progressbar"
            aria-labelledby="fortschritt-titel"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={prozent}
          >
            <div
              className="h-full rounded-full bg-action motion-safe:transition-[width] motion-safe:duration-700"
              style={{ width: `${prozent}%` }}
            />
          </div>
        </div>

        {meldung && (
          <Hinweis ton="critical" titel="Das hat nicht geklappt" ansagen>
            {meldung}
          </Hinweis>
        )}

        {/* Offene Aufgaben, je Kategorie eine Gruppe */}
        {offeneAufgaben.length > 0 && (
          <section className="space-y-4" aria-labelledby="offene-aufgaben">
            <h2 id="offene-aufgaben" className={abschnittTitel}>
              Offene Aufgaben ({offeneAufgaben.length})
            </h2>
            {offenNachKategorie.map(([k, liste]) => (
              <Gruppe key={k} titel={kategorie(k)} ebene={3}>
                {liste.map((a) => renderAufgabe(a, 4))}
              </Gruppe>
            ))}
          </section>
        )}

        {/* Alles erledigt (entfallene zaehlen nicht mit) */}
        {alleErledigt && (
          <div className="rounded-xl bg-card px-6 py-8 text-center ring-1 ring-hairline" role="status">
            <span
              aria-hidden="true"
              className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ok-soft text-ok"
            >
              <Check className="h-6 w-6" />
            </span>
            <p className="mt-4 text-lg font-semibold text-ink">Alle Aufgaben erledigt</p>
            <p className="mt-1 text-sm text-ink-2">
              Vielen Dank. Die Personalabteilung sieht Ihre Rückmeldung im Portal.
            </p>
          </div>
        )}

        {/* Erledigte Aufgaben */}
        {erledigteAufgaben.length > 0 && (
          <section className="space-y-2" aria-labelledby="erledigte-aufgaben">
            <h2 id="erledigte-aufgaben" className={abschnittTitel}>
              Erledigte Aufgaben ({erledigteAufgaben.length})
            </h2>
            <Gruppe>{erledigteAufgaben.map((a) => renderAufgabe(a, 3))}</Gruppe>
          </section>
        )}

        {/* Entfallene Aufgaben (Onboarding): von der Personalabteilung gestrichen */}
        {entfalleneAufgaben.length > 0 && (
          <section className="space-y-2" aria-labelledby="entfallene-aufgaben">
            <h2 id="entfallene-aufgaben" className={abschnittTitel}>
              Entfallene Aufgaben ({entfalleneAufgaben.length})
            </h2>
            {gesamt === 0 && (
              <p className="text-sm text-ink-2" role="status">
                Für Sie ist nichts mehr zu tun – alle Aufgaben sind entfallen.
              </p>
            )}
            <Gruppe>{entfalleneAufgaben.map((a) => renderAufgabe(a, 3))}</Gruppe>
          </section>
        )}

        {aufgaben.length === 0 && (
          <Leerzustand symbol={ListChecks} titel="Keine Aufgaben für diese Abteilung vorhanden." mitFlaeche />
        )}

        {/* Fusszeile: Einrichtung des Vorgangs und Gueltigkeit des Links */}
        <footer className="border-t border-hairline pt-6 text-center">
          <p className="text-sm text-ink-2">Bei Fragen wenden Sie sich an die Personalabteilung.</p>
          <p className="mx-auto mt-2 max-w-2xl text-xs text-ink-2">
            Dieser Link ist für Ihre Abteilung bestimmt und gültig bis {formatDatumDE(daten.gueltigBis)}. Bitte
            nicht außerhalb Ihrer Abteilung weitergeben.
          </p>
          <p className="mt-1 text-xs text-ink-2" data-fusszeile="einrichtung">
            © {nun.getFullYear()}
            {einrichtung ? ` ${einrichtung}` : ""}
          </p>
        </footer>
      </div>
    </FormularRahmen>
  );
}
