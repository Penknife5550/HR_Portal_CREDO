"use client";

/**
 * Karte „Aufgaben für Abteilungen" (Paket 1b, modulneutral)
 *
 * Zeigt je Abteilung (und fuer die Fuehrungskraft) den Stand der Aufgaben,
 * die per Link verschickt werden: auch noch nicht informierte, uebersprungene
 * und fehlgeschlagene Abteilungen. Dazu die Aktionen „Abteilungen
 * informieren", „Erinnern", „Erneut senden", „Link kopieren" und „Link
 * erneuern…" (mit Rueckfrage).
 *
 * Die Karte rechnet NICHTS selbst: Zeilen, Pill-Texte, Farben, Hinweise und
 * erlaubte Aktionen kommen fertig vom Server (`abteilungsZeilenBauen` in
 * src/lib/abteilungsaufgaben.ts). So zeigen Karte, Versandbericht und Mail
 * dieselben Begriffe. Die kopierbare Adresse (`link.url`) baut ebenfalls der
 * Server aus APP_URL — nie `window.location`, sonst kopiert HR hinter einem
 * Proxy oder im Dev-Server eine Adresse, die die Abteilung nicht erreicht.
 *
 * Paket 5 (Onboarding) nutzt dieselbe Karte; deshalb steht hier nichts von
 * „Offboarding" — das Bezugsdatum heisst ueber `bezugsdatumLabel`.
 *
 * Paket A3 (Ausstattung & Zugaenge, nur Onboarding — im Offboarding fehlen die
 * Felder, die Karte bleibt wie sie war): Knopf „Nachtrag senden“
 * (`aktionen.nachtrag`/`nachtragGesperrt`, Regel 10), die Zeile „Nach der
 * Information geändert: …“ (`zeile.nachtrag`) und der rote Waechter
 * (`anzeige.hinweisTon`, Regel 15). Markup dafuer in
 * src/components/ausstattung/nachtrag-hinweis.tsx. Seit S19 der Block
 * „Absage an die Stellen“ nach EXPIRED (`abteilungen.absage`, E-A20; Markup
 * und Rueckfrage in src/components/ausstattung/absage-block.tsx).
 *
 * Nebenbei exportiert: `abteilungsAktionSenden` (ruft die Versandroute und
 * macht aus der Antwort eine Meldung) und `abteilungsMeldungMelden` (Erfolg
 * bzw. Fehler als Toast). Die Detailseite haelt den Hinweis der Meldung
 * („Nicht informiert: …“), die Karte zeigt ihn an.
 *
 * Seit dem UX-Umbau (Feinplan Onboarding, Tag 7; gilt fuer Onboarding UND
 * Offboarding) mit den Bausteinen gezeichnet: `Gruppe` mit einer `Zeile` je
 * Stelle, Zustand als `Statuspille` (Ton aus `ABTEILUNG_PILLE_TON`), Knoepfe
 * `Button`, „Link kopieren“ und „Link erneuern …“ im `Menue` der Zeile,
 * Rueckfragen als `Dialog`/`BestaetigungsDialog`, Rueckmeldungen als Toast.
 * Gesperrte Knoepfe bleiben fokussierbar (`aria-disabled`), der Grund steht
 * als Text darunter, nicht im Tooltip. `PILL_FARBEN` und `AktionsMeldungen`
 * bleiben fuer die Karte „Unterlagen nachfordern“ (U10), `PILL_FARBEN`
 * zusaetzlich fuer den Offboarding-Stepper (`tabs/tab-overview.tsx`); die
 * Karte selbst nutzt sie nicht mehr.
 *
 * Fokus: Verschwindet der Ausloeser mit dem neuen Stand (der Hauptknopf nach
 * dem letzten Informieren, „Nachtrag senden“ nach dem Nachtrag, „Ausblenden“
 * mit seinem Hinweis), geht der Fokus auf den Kartentitel
 * (`ABTEILUNGEN_KARTE_TITEL_ID`), nie auf `body`.
 */

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Send } from "lucide-react";
import {
  MELDUNGEN,
  MODUL_TEXTE,
  type AbteilungsAktion,
  type AbteilungsUebersichtDaten,
  type AbteilungsZeile,
  type AnzeigeFarbe,
  type ErledigtVon,
  type Fuehrungskraft,
} from "@/lib/abteilungsaufgaben";
import { MELDUNGEN_AUSGABEN } from "@/lib/ausgaben";
import { AbteilungenDialog } from "@/components/abteilungsaufgaben/abteilungen-dialog";
import { NachtragHinweis, WaechterHinweis } from "@/components/ausstattung/nachtrag-hinweis";
import { ZeilenHinweis } from "@/components/ui/zeilen-hinweis";
import { ZUORDNEN_TEXTE } from "@/components/ausgaben/einstellung-zuordnen-dialog";
import { AbsageBlock } from "@/components/ausstattung/absage-block";
import { Button } from "@/components/ui/button";
import { BestaetigungsDialog } from "@/components/ui/dialog";
import { Gruppe, Zeile } from "@/components/ui/gruppe";
import { Leerzustand } from "@/components/ui/leerzustand";
import { Menue, type MenuePunkt } from "@/components/ui/menue";
import { Statuspille, type StatusTon } from "@/components/ui/statuspille";
import { Textverweis } from "@/components/ui/textverweis";
import { toast } from "@/components/ui/toast";
import { formatDatumDE } from "@/lib/format";

// =============================================
// Typen
// =============================================

/**
 * Stand der Karte, wie ihn beide Module liefern (`abteilungen` in
 * GET /api/offboarding/[id] und GET /api/onboarding/[id]).
 *
 * Seit Paket 5 ist das EIN Typ aus dem Fundament: Das Onboarding kennt
 * `gesperrt` (Modalitaeten fehlen) und ein `bezugsdatum`, das noch `null` sein
 * darf. Ein eigener Kartentyp daneben hiesse, beide Formen von Hand
 * gleichzuhalten — genau dabei faellt spaeter ein Feld unter den Tisch.
 */
export type AbteilungenKarteDaten = AbteilungsUebersichtDaten;

/** Ergebnis einer Aktion fuer die Leisten ueber der Karte. */
export interface AktionsMeldung {
  /** erfolg = gruene Leiste (201), fehler = rote Leiste (409/502/…). */
  art: "erfolg" | "fehler";
  meldung: string;
  /** Gelbe Leiste, z. B. „Nicht informiert: Führungskraft (…)." */
  hinweis: string | null;
}

export interface AbteilungenKarteProps {
  abteilungen: AbteilungenKarteDaten;
  /** Wirksame Fuehrungskraft — fuer den Zusatz „aus der Zeugnis-Bewertung". */
  fuehrungskraft?: Fuehrungskraft | null;
  /**
   * Steht im Untertitel: „Fälligkeiten richten sich nach dem {…} (TT.MM.JJJJ)."
   * Ohne Wert der Text des Moduls (`MODUL_TEXTE[…].bezugImSatz`).
   */
  bezugsdatumLabel?: string;
  /** Darf die angemeldete Rolle informieren/erinnern? Sonst nur lesen und kopieren. */
  darfAktionen?: boolean;
  /** Vorgang abgebrochen (statt abgeschlossen) — waehlt den Hinweistext. */
  abgebrochen?: boolean;
  /** Zeigt im Leerfall den Link zu den Checklisten-Vorlagen (nur fuer Admins). */
  zeigeVorlagenLink?: boolean;
  /** Fuehrt eine Aktion aus. Die Karte zeigt „Wird gesendet…", bis das Promise fertig ist. */
  onAktion: (aktion: AbteilungsAktion, departmentKey?: string) => Promise<unknown> | void;
  /** Link „Eintragen" in der Zeile der Fuehrungskraft. */
  onFuehrungskraftEintragen?: () => void;
  /** Meldung der letzten Aktion (Zustand haelt die Seite). */
  meldung?: AktionsMeldung | null;
  onMeldungSchliessen?: () => void;
  /**
   * Dialog „Abteilungen informieren" von aussen steuern — der Stepper-Schritt
   * „Checkliste abarbeiten" oeffnet denselben Dialog. Ohne diese beiden Props
   * haelt die Karte den Zustand selbst.
   */
  dialogOffen?: boolean;
  setDialogOffen?: (offen: boolean) => void;
  /** Nur fuer Tests: Bezugszeit fuer die Sperre „Bitte kurz warten". */
  jetzt?: Date;
  /**
   * Offboarding, Ausstattung & Zugaenge Stufe 2 (A4, S32, G12): Hinweis
   * „Einstellung zuordnen, bevor Sie die Abteilungen informieren“ samt Knopf –
   * nur mit `empfohlen` (`rueckgaben.zuordnungEmpfohlen` der Detailroute, die
   * nur HR_EDIT_ROLES bekommen) und nur, wenn die Karte handeln darf. Ohne die
   * Eigenschaft bleibt die Karte unveraendert.
   */
  zuordnung?: { empfohlen: boolean; onZuordnen?: () => void } | null;
}

/**
 * Id des Kartentitels (`tabIndex={-1}`) — Ersatzziel des Fokus, wenn der
 * Ausloeser eines Dialogs nach der Aktion verschwunden ist (Absage: nach der
 * letzten Stelle gibt es den Knopf nicht mehr).
 */
export const ABTEILUNGEN_KARTE_TITEL_ID = "abteilungen-karte-titel";

// =============================================
// Kleine Helfer (auch von der Checkliste und der oeffentlichen Seite genutzt)
// =============================================

const BERLIN_DATUM_ZEIT = new Intl.DateTimeFormat("de-DE", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Berlin",
});

const BERLIN_ZEIT = new Intl.DateTimeFormat("de-DE", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Berlin",
});

function gueltigesDatum(wert: string | Date | null | undefined): Date | null {
  if (!wert) return null;
  const d = wert instanceof Date ? wert : new Date(wert);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** „29.07.2027, 10:14" in deutscher Zeit; leer bei fehlendem Wert. */
export function datumUhrzeitDE(wert: string | Date | null | undefined): string {
  const d = gueltigesDatum(wert);
  return d ? BERLIN_DATUM_ZEIT.format(d) : "";
}

/**
 * Wer hat abgehakt — aus `erledigtVon` (beide Module, Server-Ergebnis von
 * `erledigtVonBestimmen`):
 *   LINK   „erledigt von IT-Abteilung (Link) am 29.07.2027, 10:14"
 *   PORTAL „erledigt im Portal von Erika Muster am 29.07.2027, 10:14"
 *   null   „am 29.07.2027" (Altbestand, Urheber unbekannt)
 */
export function erledigtText(item: {
  completedAt: string | null;
  erledigtVon?: ErledigtVon;
}): string {
  const am = item.completedAt ? ` am ${datumUhrzeitDE(item.completedAt)}` : "";
  const von = item.erledigtVon;
  if (von?.art === "LINK") return `erledigt von ${von.name} (Link)${am}`;
  if (von?.art === "PORTAL") return `erledigt im Portal von ${von.name}${am}`;
  return item.completedAt ? `am ${formatDatumDE(item.completedAt)}` : "";
}

/** „2 Aufgaben, 1 offen" / „1 Aufgabe" / „3 Aufgaben". */
export function aufgabenText(aufgaben: { gesamt: number; offen: number }): string {
  if (aufgaben.offen > 0 && aufgaben.offen < aufgaben.gesamt) {
    return `${aufgaben.gesamt} Aufgaben, ${aufgaben.offen} offen`;
  }
  return aufgaben.gesamt === 1 ? "1 Aufgabe" : `${aufgaben.gesamt} Aufgaben`;
}

/**
 * Pill-Farben zu `anzeige.farbe` — Altbestand fuer die Karte „Unterlagen
 * nachfordern“ (U10) und den Offboarding-Stepper (`tabs/tab-overview.tsx`);
 * die Abteilungskarte nimmt `ABTEILUNG_PILLE_TON`.
 */
export const PILL_FARBEN: Record<AnzeigeFarbe, string> = {
  gruen: "bg-credo-gruen/10 text-credo-gruen",
  blau: "bg-credo-blau/10 text-credo-blau",
  gelb: "bg-credo-gelb/15 text-amber-800",
  rot: "bg-credo-rot/10 text-credo-rot",
  grau: "bg-gray-100 text-gray-600",
};

/** Hinweise dieser Zustaende sind ein Fehler (rot), alle anderen gelb. */
const ROTE_HINWEISE = new Set(["FEHLGESCHLAGEN", "NICHT_VERSENDET", "ABGELAUFEN"]);

const QUELLEN_TEXT: Record<string, string> = {
  ZEUGNIS: "aus der Zeugnis-Bewertung",
  VERTRAGSENDE: "aus dem Vertragsende",
};

// =============================================
// Aufruf der Versandroute
// =============================================

/**
 * Ruft die Versandroute (POST …/department-links) und macht aus der Antwort
 * eine Meldung fuer die Leisten. „Informieren" schickt `{}`, die anderen
 * Aktionen `{ aktion, departmentKey }`.
 *
 * Der Server liefert `meldung` und `hinweis` fertig (berichtMeldung); bei
 * 409/502 steht der Text zusaetzlich in `error`. Bei 403/404 gibt es nur
 * `error` — der wird angezeigt, nie ein erfundener Ersatztext.
 */
export async function abteilungsAktionSenden(
  url: string,
  aktion: AbteilungsAktion,
  departmentKey?: string,
): Promise<AktionsMeldung> {
  const body = aktion === "informieren" ? {} : { aktion, departmentKey };
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return { art: "fehler", meldung: "Verbindungsfehler beim Versenden.", hinweis: null };
  }
  const daten = (await res.json().catch(() => null)) as {
    meldung?: unknown;
    hinweis?: unknown;
    error?: unknown;
  } | null;
  const text = (wert: unknown) => (typeof wert === "string" && wert.trim() ? wert : null);
  const hinweis = text(daten?.hinweis);
  if (res.ok) {
    return { art: "erfolg", meldung: text(daten?.meldung) ?? "E-Mail gesendet.", hinweis };
  }
  return {
    art: "fehler",
    meldung: text(daten?.error) ?? text(daten?.meldung) ?? "Die E-Mail konnte nicht gesendet werden.",
    hinweis,
  };
}

// =============================================
// Leisten: Erfolg / Fehler / Hinweis
// =============================================

/** Altbestand fuer die Karte „Unterlagen nachfordern“ (U10); die Abteilungskarte meldet per Toast. */
export function AktionsMeldungen({
  meldung,
  onSchliessen,
}: {
  meldung: AktionsMeldung | null | undefined;
  onSchliessen?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // Die Karte kann lang sein: Die Meldung soll nicht ausserhalb des Blicks landen.
  useEffect(() => {
    if (meldung) ref.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [meldung]);

  if (!meldung) return null;
  const erfolg = meldung.art === "erfolg";
  return (
    <div ref={ref} className="space-y-2" data-testid="aktions-meldungen">
      <div
        role={erfolg ? "status" : "alert"}
        className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${
          erfolg
            ? "border-credo-gruen/30 bg-credo-gruen/10 text-credo-gruen"
            : "border-credo-rot/30 bg-credo-rot/10 text-credo-rot"
        }`}
        data-art={meldung.art}
      >
        <span className="min-w-0 flex-1 break-words">{meldung.meldung}</span>
        {onSchliessen && (
          <button
            type="button"
            onClick={onSchliessen}
            aria-label="Meldung schließen"
            className="shrink-0 rounded p-0.5 opacity-70 hover:opacity-100"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
      {meldung.hinweis && (
        <div
          role="status"
          className="rounded-lg border border-credo-gelb/40 bg-credo-gelb/10 px-3 py-2 text-sm text-amber-900"
          data-art="hinweis"
        >
          {meldung.hinweis}
        </div>
      )}
    </div>
  );
}

// =============================================
// Karte
// =============================================

/** Ton der Statuspille zu `anzeige.farbe` (der Server waehlt die Farbe, die Karte nur das Token). */
export const ABTEILUNG_PILLE_TON: Record<AnzeigeFarbe, StatusTon> = {
  gruen: "ok",
  blau: "info",
  gelb: "wait",
  rot: "critical",
  grau: "neutral",
};

/**
 * Meldet das Ergebnis einer Abteilungsaktion als Toast (Feinplan Onboarding,
 * 2, Punkt 8: die Mailaktionen bleiben ohne Rueckfrage, bekommen aber einen
 * Toast). Erfolg verschwindet von selbst, ein Fehler bleibt stehen. Den
 * `hinweis` („Nicht informiert: …“) zeigt die Karte selbst, bis er geschlossen
 * oder durch die naechste Aktion ersetzt wird — er nennt Stellen, um die sich
 * HR noch kuemmern muss, und soll nicht nach fuenf Sekunden verschwinden.
 */
/** Kennung des letzten Fehler-Toasts — ein Fehler bleibt stehen, bis ihn die naechste Meldung abloest. */
let letzterFehlerToast: number | null = null;

export function abteilungsMeldungMelden(meldung: AktionsMeldung): void {
  // Wie frueher die Leiste: Es gilt nur das letzte Ergebnis. Sonst stuende
  // nach einem gelungenen zweiten Versuch der ueberholte Fehler weiter da.
  if (letzterFehlerToast !== null) toast.schliessen(letzterFehlerToast);
  letzterFehlerToast = null;
  if (meldung.art === "erfolg") toast.ok(meldung.meldung);
  else letzterFehlerToast = toast.fehler(meldung.meldung);
}

/** Fokus auf den Kartentitel, wenn er sonst auf `body` laege (Ausloeser verschwunden). */
function fokusAufKarteFallsVerloren(): void {
  const aktiv = document.activeElement;
  if (aktiv && aktiv !== document.body && aktiv.isConnected) return;
  document.getElementById(ABTEILUNGEN_KARTE_TITEL_ID)?.focus();
}

export function AbteilungenKarte({
  abteilungen,
  fuehrungskraft = null,
  bezugsdatumLabel,
  darfAktionen = true,
  abgebrochen = false,
  zeigeVorlagenLink = false,
  onAktion,
  onFuehrungskraftEintragen,
  meldung = null,
  onMeldungSchliessen,
  dialogOffen,
  setDialogOffen,
  jetzt,
  zuordnung = null,
}: AbteilungenKarteProps) {
  const [laeuft, setLaeuft] = useState<string | null>(null);
  // Ref zusaetzlich zum Zustand: Zwei Klicks vor dem naechsten Rendern
  // saehen beide noch `laeuft === null`.
  const laeuftRef = useRef(false);
  const [erneuernFuer, setErneuernFuer] = useState<AbteilungsZeile | null>(null);
  // Der Dialog laesst sich von aussen steuern („Jetzt dran“ bzw. der Stepper
  // oeffnen denselben); ohne die Props haelt die Karte ihn selbst.
  const [dialogIntern, setDialogIntern] = useState(false);
  const dialogAn = dialogOffen ?? dialogIntern;
  const dialogSetzen = setDialogOffen ?? setDialogIntern;
  const gesperrtGrundId = useId();

  const { zeilen, informierbar, niemandInformiert, vorgangAbgeschlossen, gesperrt } = abteilungen;
  const nurLesen = vorgangAbgeschlossen || !darfAktionen;
  const bezugImSatz = bezugsdatumLabel ?? MODUL_TEXTE[abteilungen.modul].bezugImSatz;
  // Onboarding EXPIRED und Offboarding CANCELLED heissen beide „abgebrochen",
  // lesen sich aber verschieden („abgelaufen" bzw. „wurde abgebrochen").
  const abgebrochenEff = abgebrochen || abteilungen.vorgangAbgebrochen;

  // `false` von `onAktion` heisst: nichts gesendet (die Seite war gesperrt und
  // hat den Grund selbst gemeldet) — ein offener Dialog bleibt dann offen.
  const ausfuehren = async (aktion: AbteilungsAktion, departmentKey?: string): Promise<boolean> => {
    if (laeuftRef.current) return false;
    laeuftRef.current = true;
    setLaeuft(departmentKey ? `${aktion}:${departmentKey}` : aktion);
    try {
      return (await onAktion(aktion, departmentKey)) !== false;
    } finally {
      laeuftRef.current = false;
      setLaeuft(null);
      // Nach dem Neuzeichnen: War der Ausloeser („Nachtrag senden“ …) mit dem
      // neuen Stand verschwunden, laege der Fokus auf `body`. Dialoge geben
      // ihn selbst zurueck (fokusZiel) — daher erst im naechsten Takt.
      setTimeout(fokusAufKarteFallsVerloren, 0);
    }
  };

  // Gesperrt (Onboarding ohne eingereichte Modalitaeten): Der Knopf bleibt
  // sichtbar, aber gesperrt — sonst suchte HR ihn, statt den Grund zu lesen.
  // `informierbar` ist dann 0 (abteilungsZeilenBauen), deshalb der eigene Zweig.
  const zeigeGesperrtenKnopf = !nurLesen && !!gesperrt && zeilen.length > 0;
  const hauptknopfText =
    nurLesen || (informierbar <= 0 && !zeigeGesperrtenKnopf)
      ? null
      : niemandInformiert || zeigeGesperrtenKnopf
        ? "Abteilungen informieren …"
        : `Weitere Abteilungen informieren (${informierbar}) …`;

  const bezug = formatDatumDE(abteilungen.bezugsdatum);
  const beschreibung =
    "Aufgaben mit zuständiger Abteilung erhält die Abteilung per Link, ohne Anmeldung. " +
    `Fälligkeiten richten sich nach dem ${bezugImSatz}${bezug ? ` (${bezug})` : ""}.`;

  // Hinweise ueber den Stellen, in der Reihenfolge, in der sie zu lesen sind.
  const zeigeZuordnung = !!zuordnung?.empfohlen && !nurLesen;
  const zeigeGesperrt = !!gesperrt && !vorgangAbgeschlossen;

  return (
    <Gruppe
      titel="Aufgaben für Abteilungen"
      titelId={ABTEILUNGEN_KARTE_TITEL_ID}
      beschreibung={beschreibung}
      ebene={3}
      data-karte="abteilungen"
      aktion={
        hauptknopfText && (
          <Button
            groesse="sm"
            variante="primary"
            aria-disabled={laeuft !== null || !!gesperrt || undefined}
            aria-describedby={gesperrt ? gesperrtGrundId : undefined}
            laedt={laeuft === "informieren"}
            onClick={() => dialogSetzen(true)}
          >
            {laeuft === "informieren" ? "Wird gesendet …" : hauptknopfText}
          </Button>
        )
      }
    >
      {/* Ansage des Hinweises: Die Region steht immer da (eine Live-Region, die
          mit ihrem Text entsteht, sagen Screenreader oft nicht an). Erste
          Stelle, damit `divide-y` keine sichtbare Linie zieht. */}
      <div role="status" className="sr-only" data-ansage="hinweis">
        {meldung?.hinweis ?? ""}
      </div>
      {/* Offboarding, Stufe 2 (G12): erst die Einstellung zuordnen, dann informieren. */}
      {zeigeZuordnung && (
        <Zeile>
          <ZeilenHinweis
            ton="wait"
            data-hinweis="zuordnung-empfohlen"
            aktion={
              zuordnung?.onZuordnen && (
                <Button
                  groesse="sm"
                  variante="secondary"
                  className="mt-1.5 flex"
                  aria-disabled={laeuft !== null || undefined}
                  onClick={zuordnung.onZuordnen}
                >
                  {ZUORDNEN_TEXTE.knopf}
                </Button>
              )
            }
          >
            {MELDUNGEN_AUSGABEN.ZUORDNUNG_EMPFOHLEN}
          </ZeilenHinweis>
        </Zeile>
      )}

      {/* Voraussetzung fehlt (Onboarding): Grund im Klartext, nicht nur ein
          gesperrter Knopf. Die Zeilen darunter bleiben als Vorschau stehen. */}
      {zeigeGesperrt && (
        <Zeile>
          <ZeilenHinweis ton="info" id={gesperrtGrundId} data-hinweis="gesperrt">
            {gesperrt.text}
          </ZeilenHinweis>
        </Zeile>
      )}

      {/* Hinweis der letzten Aktion („Nicht informiert: …“); Erfolg und Fehler
          selbst meldet die Seite als Toast (`abteilungsMeldungMelden`). */}
      {meldung?.hinweis && (
        <Zeile>
          <ZeilenHinweis
            ton="wait"
            data-art="hinweis"
            aktion={
              onMeldungSchliessen && (
                <Button
                  variante="ghost"
                  groesse="sm"
                  className="-my-1.5"
                  onClick={() => {
                    // Der Knopf verschwindet mit seinem Hinweis.
                    document.getElementById(ABTEILUNGEN_KARTE_TITEL_ID)?.focus();
                    onMeldungSchliessen();
                  }}
                >
                  Ausblenden
                </Button>
              )
            }
          >
            {meldung.hinweis}
          </ZeilenHinweis>
        </Zeile>
      )}

      {vorgangAbgeschlossen && (
        <Zeile>
          <ZeilenHinweis ton="info" data-hinweis="abgeschlossen">
            {!abgebrochenEff
              ? MELDUNGEN.HR_VORGANG_ABGESCHLOSSEN
              : abteilungen.modul === "ONBOARDING"
                ? MELDUNGEN.HR_VORGANG_ABGELAUFEN
                : MELDUNGEN.HR_VORGANG_ABGEBROCHEN}
          </ZeilenHinweis>
        </Zeile>
      )}

      {/* Absage nach EXPIRED (Onboarding, E-A20): nur mit Stand vom Server.
          Bewusst NICHT an `nurLesen` gebunden — der Vorgang ist abgeschlossen,
          die Absage ist die eine Aktion, die danach noch geht. */}
      {abteilungen.absage && (
        <Zeile>
          <AbsageBlock
            absage={abteilungen.absage}
            darfAktionen={darfAktionen}
            sendet={laeuft === "absage"}
            gesperrt={laeuft !== null}
            onSenden={() => ausfuehren("absage")}
            fokusZiel={ABTEILUNGEN_KARTE_TITEL_ID}
          />
        </Zeile>
      )}

      {zeilen.length === 0 ? (
        <Leerzustand symbol={Send} titel="Keine Aufgaben für Abteilungen" data-leer="abteilungen">
          {MELDUNGEN.KEINE_ABTEILUNGSAUFGABEN} Zuständigkeiten stehen in den{" "}
          {zeigeVorlagenLink ? <Textverweis href="/checklisten">Checklisten-Vorlagen</Textverweis> : "Checklisten-Vorlagen"}.
        </Leerzustand>
      ) : (
        zeilen.map((zeile) => (
          <AbteilungsZeileAnzeige
            key={zeile.departmentKey}
            zeile={zeile}
            fuehrungskraft={fuehrungskraft}
            nurLesen={nurLesen}
            laeuft={laeuft}
            onAktion={ausfuehren}
            onLinkErneuern={() => setErneuernFuer(zeile)}
            onFuehrungskraftEintragen={nurLesen ? undefined : onFuehrungskraftEintragen}
            jetzt={jetzt}
          />
        ))
      )}

      {/* Freitext-Zustaendigkeiten: Sie gehen nie per Link hinaus. Ohne diesen
          Hinweis waere die Aufgabe einfach nicht da — die schlimmste Form von
          „nicht verschickt". */}
      {abteilungen.unbekannteZustaendigkeiten.length > 0 && (
        <Zeile>
          <ZeilenHinweis ton="wait" data-hinweis="unbekannte-zustaendigkeiten">
            Aufgaben mit unbekannter Zuständigkeit (
            {abteilungen.unbekannteZustaendigkeiten.map((t) => `„${t}“`).join(", ")}) werden nicht per
            Link verschickt – bitte in den Checklisten-Vorlagen zuordnen.
          </ZeilenHinweis>
        </Zeile>
      )}

      {/* `!nurLesen` auch hier, nicht nur am eigenen Knopf: Der Dialog laesst
          sich von aussen oeffnen. Ohne Recht oder bei abgeschlossenem Vorgang
          endete „Senden" nur in 403 bzw. 409. */}
      <AbteilungenDialog
        offen={dialogAn && !nurLesen}
        abteilungen={abteilungen}
        sendet={laeuft === "informieren"}
        fokusZiel={ABTEILUNGEN_KARTE_TITEL_ID}
        onAbbrechen={() => dialogSetzen(false)}
        onSenden={() => {
          void ausfuehren("informieren").then((gesendet) => {
            if (gesendet) dialogSetzen(false);
          });
        }}
      />

      <BestaetigungsDialog
        offen={erneuernFuer !== null}
        name="link-erneuern"
        titel={erneuernFuer ? `Link der ${erneuernFuer.departmentName} erneuern?` : ""}
        bestaetigenText="Link erneuern und senden"
        variante="critical"
        fokusZiel={ABTEILUNGEN_KARTE_TITEL_ID}
        onAbbrechen={() => setErneuernFuer(null)}
        onBestaetigen={() => {
          if (!erneuernFuer) return;
          const key = erneuernFuer.departmentKey;
          setErneuernFuer(null);
          void ausfuehren("link-erneuern", key);
        }}
      >
        {/* Der neue Link geht an die AKTUELL aufgeloeste Adresse (nach einer
            Adressaenderung nicht mehr an die des alten Links). */}
        {erneuernFuer &&
          `Der bisherige Link wird sofort ungültig. ${erneuernFuer.departmentName} erhält eine neue E-Mail mit neuem Link an ${
            erneuernFuer.empfaenger.email ?? erneuernFuer.email ?? ""
          }.`}
      </BestaetigungsDialog>
    </Gruppe>
  );
}

// =============================================
// Eine Stelle
// =============================================

function AbteilungsZeileAnzeige({
  zeile,
  fuehrungskraft,
  nurLesen,
  laeuft,
  onAktion,
  onLinkErneuern,
  onFuehrungskraftEintragen,
  jetzt,
}: {
  zeile: AbteilungsZeile;
  fuehrungskraft: Fuehrungskraft | null;
  nurLesen: boolean;
  laeuft: string | null;
  onAktion: (aktion: AbteilungsAktion, departmentKey?: string) => void;
  onLinkErneuern: () => void;
  onFuehrungskraftEintragen?: () => void;
  jetzt?: Date;
}) {
  const [, setTick] = useState(0);

  const { link, anzeige } = zeile;
  const key = zeile.departmentKey;

  // Sperre („Bitte kurz warten") gegen die aktuelle Uhr pruefen und zum Ende
  // der Sperre neu zeichnen — sonst bliebe der Knopf gesperrt, bis jemand neu laedt.
  const sperreBis = gueltigesDatum(zeile.sperreBis);
  const nun = jetzt ?? new Date();
  const gesperrt = !!sperreBis && sperreBis.getTime() > nun.getTime();
  const sperreBisMs = sperreBis?.getTime() ?? null;
  useEffect(() => {
    if (!gesperrt || sperreBisMs === null || jetzt) return;
    const rest = sperreBisMs - Date.now();
    const timer = setTimeout(() => setTick((t) => t + 1), Math.max(rest, 0) + 500);
    return () => clearTimeout(timer);
  }, [gesperrt, sperreBisMs, jetzt]);

  // Der Server sperrt „Erinnern"/„Erneut senden" waehrend der Sperrzeit
  // (aktionen.* = false, aktionen.*Gesperrt = true). Sichtbar bleiben sie
  // trotzdem — gesperrt, mit dem Grund als Text darunter —, damit HR sieht,
  // dass und wann es weitergeht. Die Regel selbst steht nur in abteilungsZeilenBauen.
  const zeigeErinnern = !nurLesen && (zeile.aktionen.erinnern || zeile.aktionen.erinnernGesperrt);
  const zeigeErneut = !nurLesen && (zeile.aktionen.erneutSenden || zeile.aktionen.erneutSendenGesperrt);
  // Nur Onboarding (Regel 10): Die Felder fehlen im Offboarding, dann kein Knopf.
  const zeigeNachtrag = !nurLesen && (zeile.aktionen.nachtrag === true || zeile.aktionen.nachtragGesperrt === true);
  const zeigeErneuern = !nurLesen && zeile.aktionen.linkErneuern;
  const zeigeKopieren = zeile.aktionen.linkKopieren && !!link?.url;
  const sperrText =
    gesperrt && sperreBis && (zeigeErinnern || zeigeErneut || zeigeNachtrag)
      ? `Bitte kurz warten – wieder möglich ab ${BERLIN_ZEIT.format(sperreBis)} Uhr.`
      : null;
  const sperrTextId = `abteilung-sperre-${key}`;

  const kopieren = async () => {
    if (!link?.url) return;
    try {
      await navigator.clipboard.writeText(link.url);
      toast.ok(`Link der ${zeile.departmentName} kopiert.`);
    } catch {
      // Ohne Zwischenablage (unsicherer Kontext): die Adresse zum Abschreiben.
      toast.fehler(`Kopieren war nicht möglich. Link: ${link.url}`);
    }
  };

  // Rot nach Status wie bisher — oder weil der Server es sagt (Waechter, Regel 15).
  const hinweisRot = ROTE_HINWEISE.has(anzeige.status) || anzeige.hinweisTon === "rot";
  const quelleText =
    zeile.istFuehrungskraft && fuehrungskraft?.quelle ? QUELLEN_TEXT[fuehrungskraft.quelle] : undefined;
  const eintragenKnopf = onFuehrungskraftEintragen && (
    <Button variante="ghost" groesse="sm" className="-my-1.5 underline underline-offset-2" onClick={onFuehrungskraftEintragen}>
      Eintragen
    </Button>
  );

  // --- Sonderfall: Fuehrungskraft ohne Adresse und ohne Link ---
  if (
    zeile.istFuehrungskraft &&
    !link &&
    zeile.empfaenger.grund === "KEINE_FUEHRUNGSKRAFT" &&
    zeile.aufgaben.offen > 0
  ) {
    return (
      <Zeile data-zeile={key} data-art="fuehrungskraft-fehlt" className="space-y-1.5">
        <ZeilenKopf name={zeile.departmentName} pille={<Statuspille ton="wait">Keine Führungskraft</Statuspille>}>
          {aufgabenText(zeile.aufgaben)}
        </ZeilenKopf>
        <ZeilenHinweis ton="wait" aktion={eintragenKnopf}>
          Keine Führungskraft hinterlegt – bitte im Tab Übersicht eintragen
        </ZeilenHinweis>
        <WaechterHinweis anzeige={anzeige} />
      </Zeile>
    );
  }

  // --- Sonderfall: uebersprungen (kein Link, Grund) ---
  if (!link && anzeige.status === "UEBERSPRUNGEN") {
    return (
      <Zeile data-zeile={key} data-art="uebersprungen" className="space-y-1.5">
        <ZeilenKopf
          name={zeile.departmentName}
          pille={
            <Statuspille ton="wait" data-status={anzeige.status}>
              {anzeige.text}
            </Statuspille>
          }
        >
          {aufgabenText(zeile.aufgaben)}
        </ZeilenKopf>
        <WaechterHinweis anzeige={anzeige} />
      </Zeile>
    );
  }

  const mitKnoepfen = zeigeErinnern || zeigeErneut || zeigeNachtrag || zeigeKopieren || zeigeErneuern;
  const sperre = gesperrt || laeuft !== null;
  const mailKnopf = (aktion: AbteilungsAktion, text: string) => (
    <Button
      groesse="sm"
      variante="secondary"
      aria-disabled={sperre || undefined}
      aria-describedby={gesperrt && sperrText ? sperrTextId : undefined}
      laedt={laeuft === `${aktion}:${key}`}
      onClick={() => onAktion(aktion, key)}
    >
      {laeuft === `${aktion}:${key}` ? "Wird gesendet …" : text}
    </Button>
  );
  const menue: MenuePunkt[] = [
    ...(zeigeKopieren ? [{ text: "Link kopieren", onWaehlen: () => void kopieren() }] : []),
    ...(zeigeErneuern ? [{ text: "Link erneuern …", onWaehlen: onLinkErneuern, gesperrt: laeuft !== null }] : []),
  ];

  return (
    <Zeile data-zeile={key} className="space-y-1.5">
      <ZeilenKopf
        name={zeile.departmentName}
        pille={
          <Statuspille ton={ABTEILUNG_PILLE_TON[anzeige.farbe]} data-status={anzeige.status}>
            {anzeige.text}
          </Statuspille>
        }
      >
        {zeile.email && (
          <>
            <span className="wrap-anywhere">
              {zeile.email}
              {zeile.istFuehrungskraft && zeile.fuehrungskraftName ? ` (${zeile.fuehrungskraftName})` : ""}
            </span>
            {" · "}
          </>
        )}
        {aufgabenText(zeile.aufgaben)}
        {/* Die naechste Frist gehoert neben die Zahl: Ohne sie steht „3
            Aufgaben" da, und wie eilig es ist, weiss nur die Abteilung. */}
        {zeile.aufgaben.naechsteFaelligkeit
          ? `, nächste fällig ${formatDatumDE(zeile.aufgaben.naechsteFaelligkeit)}`
          : ""}
      </ZeilenKopf>

      {(anzeige.zusatz || quelleText) && (
        <p className="text-xs text-ink-2" data-zeile="zusatz">
          {[quelleText, anzeige.zusatz].filter(Boolean).join(" · ")}
        </p>
      )}

      {anzeige.hinweis && (
        <ZeilenHinweis
          ton={hinweisRot ? "critical" : "wait"}
          data-hinweis={hinweisRot ? "rot" : "gelb"}
          aktion={
            zeile.istFuehrungskraft && zeile.empfaenger.grund === "KEINE_FUEHRUNGSKRAFT" ? eintragenKnopf : undefined
          }
        >
          {anzeige.hinweis}
        </ZeilenHinweis>
      )}

      <NachtragHinweis nachtrag={zeile.nachtrag} />

      {mitKnoepfen && (
        <div className="flex flex-wrap items-center gap-2 pt-1" data-zeile="aktionen">
          {zeigeErinnern && mailKnopf("erinnern", "Erinnern")}
          {zeigeErneut && mailKnopf("erneut-senden", "Erneut senden")}
          {zeigeNachtrag && mailKnopf("nachtrag", "Nachtrag senden")}
          <Menue
            punkte={menue}
            groesse="sm"
            ausrichtung="start"
            label={`Weitere Aktionen für ${zeile.departmentName}`}
            laedt={laeuft === `link-erneuern:${key}`}
          />
        </div>
      )}
      {sperrText && (
        <p id={sperrTextId} className="text-xs text-ink-2" data-zeile="sperre">
          {sperrText}
        </p>
      )}
    </Zeile>
  );
}

/** Name links, Zustand rechts, darunter eine Zeile in `ink-2` (Adresse, Aufgaben). */
function ZeilenKopf({ name, pille, children }: { name: string; pille: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
      <div className="min-w-0 flex-1">
        <p className="font-medium text-ink wrap-break-word">{name}</p>
        {children && <p className="text-xs text-ink-2">{children}</p>}
      </div>
      {pille}
    </div>
  );
}
