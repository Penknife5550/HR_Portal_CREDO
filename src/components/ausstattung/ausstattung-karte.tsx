"use client";

/**
 * Reiter Checkliste der Onboarding-Detailseite: die Karte „Ausstattung &
 * Zugänge“ (Paket A3, Feinplan S16, Mockup 6.3).
 *
 * Zeigt HR je Stelle, was die Fuehrungskraft angefordert und die
 * Personalabteilung ergaenzt hat — jede Position mit ihrer Aufgabe, eine
 * Auswahl je Option eine Zeile mit eigenem Stand (offen · fällig, erledigt,
 * entfällt), „Eilt“, die Vorlauf-Warnung (Regel 14), „ergänzt von HR (…)“,
 * „nicht mehr im Katalog“, Angaben und die „Weiteren Hinweise an …“ samt Stand
 * ihrer Aufgabe. Im Zustand BEARBEITBAR — unabhaengig vom Merker
 * `mitAusstattung` (Feinplan 1.6) — dazu die Aktionen: „Position
 * hinzufügen…“, „Hinweis an eine Stelle…“, je Zeile „Bearbeiten…“ und
 * „Streichen…“, je Hinweis „Als Position übernehmen…“, „Bearbeiten…“ und
 * „Zur Kenntnis genommen“. ENTWURF und NUR_LESEN zeigen nur, mit dem Satz der
 * Zustandsregel.
 *
 * Die Karte rechnet NICHTS selbst: Zustand, Saetze, Gruppen, Aufgabenstand,
 * erlaubte Aktionen samt Sperrgrund, Optionen und Stellen kommen fertig aus
 * `ausstattungsUebersichtBauen` (src/lib/ausstattung.ts) — ueber
 * GET /api/onboarding/[id] (Feld `ausstattung`, nur HR_EDIT_ROLES, sonst
 * `null`: dann keine Karte). Die Dialoge (ausstattung-dialoge.tsx) pruefen vor
 * dem Senden mit denselben Regeln wie der Server; was dieser trotzdem
 * abweist (gleichzeitige Aenderung, 409), steht als Fehler im offenen Dialog.
 *
 * Bemerkungen, Angaben und Hinweistexte zeigt die Karte nur mit
 * Bearbeitungsrecht (Regel 16) — doppelt gesichert: Die Rolle und
 * `uebersicht.darfBearbeiten` muessen beide stimmen.
 *
 * Die Aktion selbst fuehrt die Seite aus (`onAktion`: senden, dann den
 * Vorgang neu laden — die Checkliste aendert sich mit). `ausstattungAktionSenden`
 * ist der Aufruf der Route dafuer.
 *
 * Seit A4 (Feinplan S26, G7) je Option bzw. ganzer Position die Ausgaben
 * (src/components/ausgaben/ausgaben-zeile.tsx) und je Vorgang die Zeile zum
 * unterschriebenen Uebergabeprotokoll (G19). Ihre Aktionen — vermerken,
 * korrigieren, tauschen, zurueckgenommen, entfernen (ausgaben-dialoge.tsx) —
 * gehen ueber eine EIGENE Route (`ausgabenAktionSenden`, POST …/ausgaben) und
 * eine eigene Aktion der Seite (`onAusgabenAktion`). Sie stehen auch im Zustand
 * NUR_LESEN (abgeschlossen, abgesagt), solange `ausgabenBearbeitbar` gilt: HR
 * traegt nach und tauscht nach dem Abschluss. Ohne „Beim Austritt“ im Katalog
 * (A4 aus, G27) tragen die Aufgaben keine Ausgabe-Felder — die Karte bleibt
 * dann wie vorher.
 *
 * Zeichnung (UX-Umbau, Feinplan Onboarding Tag 8): `Gruppe` mit einer `Zeile`
 * je Stelle, Stand der Aufgabe als `Statuspille` (Ton aus
 * `AUSSTATTUNG_STAND_TON`), Hinweise als `ZeilenHinweis`, Knoepfe als
 * `Button`, Rueckfragen und Formulare ueber den Baustein `Dialog`. Das Ergebnis
 * einer Aktion meldet ein Toast (`ausstattungMeldungMelden`: es gilt nur das
 * letzte Ergebnis, ein Fehler bleibt stehen); ein Fehler, zu dem im Dialog
 * etwas zu korrigieren ist, steht im Dialog. Waehrend eine Aktion laeuft, sind
 * die Knoepfe gesperrt, aber fokussierbar (`aria-disabled`). Verschwindet ein
 * Ausloeser mit dem neuen Stand, bekommt der Kartentitel den Fokus.
 */

import { useId, useRef, useState } from "react";
import { PackageOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Gruppe, Zeile as GruppenZeile } from "@/components/ui/gruppe";
import { Leerzustand } from "@/components/ui/leerzustand";
import { Menue } from "@/components/ui/menue";
import { Statuspille, type StatusTon } from "@/components/ui/statuspille";
import { toast } from "@/components/ui/toast";
import { ZeilenHinweis } from "@/components/ui/zeilen-hinweis";
import {
  BearbeitenDialog,
  HinweisDialog,
  HinweisEntfernenDialog,
  HinzufuegenDialog,
  StreichenDialog,
  type AusstattungAktionBody,
} from "@/components/ausstattung/ausstattung-dialoge";
import {
  AusgabenDialog,
  type AusgabenAktionBody,
  type AusgabenDialogAnfrage,
} from "@/components/ausgaben/ausgaben-dialoge";
import {
  AUSGABEN_ZEILE_TEXTE,
  AusgabenZeile,
  ProtokollZeile,
  hatAusgabenFelder,
} from "@/components/ausgaben/ausgaben-zeile";
import { ausgabeBezeichnung } from "@/lib/ausgaben";
import {
  AUSSTATTUNG_KATEGORIE,
  aufgabenStandText,
  namenAufzaehlen,
  optionsZeilen,
  type AufgabenStatus,
  type AusstattungsGruppe,
  type AusstattungsHinweis,
  type AusstattungsUebersicht,
  type AusstattungsZeile,
} from "@/lib/ausstattung";

export const AUSSTATTUNG_KARTE_TEXTE = {
  erklaerung:
    "Jede Position ist eine Aufgabe der zuständigen Stelle, bei Schlüsseln und Zugängen jede gewählte Option.",
  hinzufuegen: "Position hinzufügen…",
  hinweisNeu: "Hinweis an eine Stelle…",
  /** Name des „…“-Menues neben „Position hinzufügen…“. */
  weitere: "Weitere Aktionen für Ausstattung & Zugänge",
  bearbeiten: "Bearbeiten…",
  streichen: "Streichen…",
  uebernehmen: "Als Position übernehmen…",
  gesehen: "Zur Kenntnis genommen",
  gesehenVermerk: "zur Kenntnis genommen",
  gestrichen: "gestrichen – entfällt für die Stelle",
  nichtMehrImKatalog: "nicht mehr im Katalog",
  adresseFehlt: "Für diese Stelle ist am Arbeitsort keine aktive Adresse hinterlegt.",
  nurHr: "Inhalt nur für die Personalabteilung sichtbar.",
  gespeichert: "Gespeichert.",
  fehler: "Die Änderung konnte nicht gespeichert werden.",
  verbindungsfehler: "Verbindungsfehler. Bitte erneut versuchen.",
} as const;

/** Ersatzziel des Fokus, wenn der Ausloeser eines Dialogs verschwunden ist (etwa nach dem Streichen). */
export const AUSSTATTUNG_KARTE_TITEL_ID = "ausstattung-checkliste-titel";

/** Ton der Statuspille je Stand der Aufgabe: offen = wartet auf die Stelle. */
export const AUSSTATTUNG_STAND_TON: Readonly<Record<AufgabenStatus, StatusTon>> = {
  offen: "wait",
  erledigt: "ok",
  entfaellt: "neutral",
};

/** Kennung des letzten Fehler-Toasts — ein Fehler bleibt stehen, bis ihn die naechste Meldung abloest. */
let letzterFehlerToast: number | null = null;

/** Ergebnis einer Aktion als Toast: Es gilt nur das letzte (ein ueberholter Fehler verschwindet). */
export function ausstattungMeldungMelden(art: "ok" | "fehler", text: string): void {
  if (letzterFehlerToast !== null) toast.schliessen(letzterFehlerToast);
  letzterFehlerToast = null;
  if (art === "ok") toast.ok(text);
  else letzterFehlerToast = toast.fehler(text);
}

/** Fokus auf den Kartentitel, wenn er sonst auf `body` laege (Ausloeser verschwunden). */
function fokusAufKarteFallsVerloren(): void {
  const aktiv = document.activeElement;
  if (aktiv && aktiv !== document.body && aktiv.isConnected) return;
  document.getElementById(AUSSTATTUNG_KARTE_TITEL_ID)?.focus();
}

// =============================================
// Aufruf der Route
// =============================================

/** Ausgang einer Aktion: `meldung` ist der Text des Servers (Erfolg oder Fehler). */
export interface AusstattungAktionsAusgang {
  ok: boolean;
  /** HTTP-Status; `null` bei einem Netzfehler (dann hat der Server nichts getan). */
  status: number | null;
  meldung: string;
  /**
   * Der Aufrufer hat nichts gesendet und den Grund schon selbst gemeldet (etwa
   * „Bitte kurz warten“, solange die Seite neu lädt): Die Karte meldet nichts
   * dazu, ein offener Dialog bleibt ohne Fehler offen.
   */
  gesperrt?: boolean;
}

/**
 * POST /api/onboarding/[id]/ausstattung mit dem Body eines Dialogs. Der Server
 * liefert bei Erfolg `meldung`, sonst `error` — beides wird 1:1 angezeigt,
 * nie ein erfundener Ersatztext, solange er einen liefert.
 */
export async function ausstattungAktionSenden(
  onboardingId: string,
  body: AusstattungAktionBody,
): Promise<AusstattungAktionsAusgang> {
  return aktionSenden(`/api/onboarding/${encodeURIComponent(onboardingId)}/ausstattung`, body);
}

/**
 * POST /api/onboarding/[id]/ausgaben (A4, G7) mit dem Body eines
 * Ausgaben-Dialogs — dieselbe Auswertung wie `ausstattungAktionSenden`: Erfolg
 * `meldung` (etwa „Bitte die Gebäudewirtschaft wegen der Schließung
 * informieren.“), sonst `error` des Servers.
 */
export async function ausgabenAktionSenden(
  onboardingId: string,
  body: AusgabenAktionBody,
): Promise<AusstattungAktionsAusgang> {
  return aktionSenden(`/api/onboarding/${encodeURIComponent(onboardingId)}/ausgaben`, body);
}

async function aktionSenden(url: string, body: unknown): Promise<AusstattungAktionsAusgang> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return { ok: false, status: null, meldung: AUSSTATTUNG_KARTE_TEXTE.verbindungsfehler };
  }
  const daten = (await res.json().catch(() => null)) as { meldung?: unknown; error?: unknown } | null;
  const text = (wert: unknown) => (typeof wert === "string" && wert.trim() ? wert : null);
  if (res.ok) return { ok: true, status: res.status, meldung: text(daten?.meldung) ?? AUSSTATTUNG_KARTE_TEXTE.gespeichert };
  return { ok: false, status: res.status, meldung: text(daten?.error) ?? AUSSTATTUNG_KARTE_TEXTE.fehler };
}


// =============================================
// Bausteine
// =============================================

/** Stand einer Aufgabe als Pille („offen · fällig 27.01.2027“), dazu „Eilt“ an einer offenen. */
function StandPille({
  aufgabe,
}: {
  aufgabe: { status: AufgabenStatus; faelligAm: string | null; erledigtAm?: string | null; eilt: boolean };
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Statuspille ton={AUSSTATTUNG_STAND_TON[aufgabe.status]} data-stand={aufgabe.status}>
        {aufgabenStandText(aufgabe)}
      </Statuspille>
      {aufgabe.eilt && aufgabe.status === "offen" && (
        <Statuspille
          ton="critical"
          data-kennzeichen="eilt"
          title="Die Frist wurde auf den Tag der Benachrichtigung vorgezogen."
        >
          Eilt
        </Statuspille>
      )}
    </span>
  );
}

/** Sichtbarer Text eines Knopfs, dahinter der Bezug nur fuer Screenreader („Bearbeiten… Dienst-iPad“). */
function MitBezug({ text, bezug }: { text: string; bezug: string }) {
  return (
    <>
      {text}
      <span className="sr-only">{` ${bezug}`}</span>
    </>
  );
}

/** `aria-describedby` nur, wenn es den Grund gibt. */
function beschrieben(id: string, an: boolean): string | undefined {
  return an ? id : undefined;
}

interface ZeilenProps {
  zeile: AusstattungsZeile;
  gruppe: AusstattungsGruppe;
  zeigeTexte: boolean;
  bearbeitbar: boolean;
  /** A4 (G7): Aktionen der Ausgaben — unabhaengig vom Zustand der Karte. */
  ausgabenBearbeitbar: boolean;
  sendet: boolean;
  onBearbeiten: () => void;
  onStreichen: () => void;
  onAusgabe: (anfrage: AusgabenDialogAnfrage) => void;
}

function Zeile({
  zeile,
  gruppe,
  zeigeTexte,
  bearbeitbar,
  ausgabenBearbeitbar,
  sendet,
  onBearbeiten,
  onStreichen,
  onAusgabe,
}: ZeilenProps) {
  const sperrId = useId();
  const titel = zeile.art === "ANGABE" ? `Angabe: ${zeile.angabe?.label ?? zeile.bezeichnung}` : zeile.bezeichnung;
  const einzel = zeile.art === "AUSWAHL" ? null : (zeile.aufgaben.find((a) => a.option === "") ?? null);
  const optionen = optionsZeilen(zeile);
  const meta = [
    zeile.erfasst,
    zeile.gestrichen ? AUSSTATTUNG_KARTE_TEXTE.gestrichen : null,
    zeile.nichtMehrImKatalog ? AUSSTATTUNG_KARTE_TEXTE.nichtMehrImKatalog : null,
  ].filter(Boolean);
  const mitAktionen = bearbeitbar && !zeile.gestrichen;
  const sperrGrund = mitAktionen && (!zeile.aktionen.aendern || !zeile.aktionen.streichen) ? zeile.aktionen.sperrGrund : null;

  return (
    <li className="py-3" data-zeile={zeile.id}>
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-64 space-y-1">
          <p className={zeile.gestrichen ? "text-sm text-ink-2 line-through" : "text-sm font-medium text-ink"}>{titel}</p>
          {zeile.art === "ANGABE" && (
            <p className="text-xs text-ink-2" data-angabe>
              {[
                zeigeTexte ? (zeile.angabe?.wert ?? "—") : AUSSTATTUNG_KARTE_TEXTE.nurHr,
                zeile.angabe && zeile.angabe.sichtbarFuer.length > 0 ? `sehen ${namenAufzaehlen(zeile.angabe.sichtbarFuer)}` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
          {zeigeTexte && zeile.bemerkung && (
            <div className="rounded-lg bg-surface px-3 py-2" data-bemerkung>
              <p className="text-xs font-medium text-ink-2">{zeile.bemerkung.label}</p>
              <p className="whitespace-pre-wrap text-xs text-ink wrap-break-word">{zeile.bemerkung.text}</p>
            </div>
          )}
          {meta.length > 0 && <p className="text-xs text-ink-2">{meta.join(" · ")}</p>}
          {zeile.vorlaufWarnung && (
            <ZeilenHinweis ton="critical" data-warnung="vorlauf">
              {zeile.vorlaufWarnung}
            </ZeilenHinweis>
          )}
          {sperrGrund && (
            <p id={sperrId} className="text-xs text-ink-2" data-sperrgrund>
              {sperrGrund}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          {einzel && <StandPille aufgabe={einzel} />}
          {mitAktionen && (
            <>
              <Button
                variante="secondary"
                groesse="sm"
                aria-disabled={sendet || !zeile.aktionen.aendern || undefined}
                aria-describedby={beschrieben(sperrId, !!sperrGrund && !zeile.aktionen.aendern)}
                onClick={onBearbeiten}
              >
                <MitBezug text={AUSSTATTUNG_KARTE_TEXTE.bearbeiten} bezug={titel} />
              </Button>
              <Button
                variante="secondary"
                groesse="sm"
                aria-disabled={sendet || !zeile.aktionen.streichen || undefined}
                aria-describedby={beschrieben(sperrId, !!sperrGrund && !zeile.aktionen.streichen)}
                onClick={onStreichen}
              >
                <MitBezug text={AUSSTATTUNG_KARTE_TEXTE.streichen} bezug={titel} />
              </Button>
            </>
          )}
        </div>
      </div>
      {einzel && (
        <AusgabenZeile
          aufgabe={einzel}
          bezug={ausgabeBezeichnung(zeile, "")}
          stelleName={gruppe.stelleName}
          bearbeitbar={ausgabenBearbeitbar}
          sendet={sendet}
          onDialog={onAusgabe}
        />
      )}
      {optionen.length > 0 && (
        <ul
          className="mt-2 space-y-1.5 border-l-2 border-hairline pl-3"
          aria-label={`Optionen ${zeile.bezeichnung} (${gruppe.stelleName})`}
        >
          {optionen.map((o) => (
            <li key={o.option} className="text-sm" data-option={o.option}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={o.aufgabe?.status === "entfaellt" ? "text-ink-2 line-through" : "text-ink"}>{o.option}</span>
                {o.aufgabe && <StandPille aufgabe={o.aufgabe} />}
              </div>
              {o.aufgabe && (
                <AusgabenZeile
                  aufgabe={o.aufgabe}
                  bezug={ausgabeBezeichnung(zeile, o.option)}
                  stelleName={gruppe.stelleName}
                  bearbeitbar={ausgabenBearbeitbar}
                  sendet={sendet}
                  onDialog={onAusgabe}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function HinweisBlock({
  gruppe,
  hinweis,
  zeigeTexte,
  bearbeitbar,
  sendet,
  onUebernehmen,
  onBearbeiten,
  onGesehen,
}: {
  gruppe: AusstattungsGruppe;
  hinweis: AusstattungsHinweis;
  zeigeTexte: boolean;
  bearbeitbar: boolean;
  sendet: boolean;
  onUebernehmen: () => void;
  onBearbeiten: () => void;
  onGesehen: () => void;
}) {
  const sperrId = useId();
  const bezug = `Hinweis an ${gruppe.stelleName}`;
  const sperrGrund = bearbeitbar && !hinweis.aktionen.aendern ? hinweis.aktionen.sperrGrund : null;
  return (
    <div className="mt-2 space-y-1 rounded-lg bg-surface px-3 py-2" data-hinweis={gruppe.departmentKey}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-ink-2">
          {hinweis.quelleLabel}
          {hinweis.gesehen ? ` · ${AUSSTATTUNG_KARTE_TEXTE.gesehenVermerk}` : ""}
        </p>
        {hinweis.status && (
          <StandPille aufgabe={{ status: hinweis.status, faelligAm: hinweis.faelligAm, erledigtAm: null, eilt: hinweis.eilt }} />
        )}
      </div>
      <p className="whitespace-pre-wrap text-sm text-ink wrap-break-word">
        {zeigeTexte ? hinweis.text : AUSSTATTUNG_KARTE_TEXTE.nurHr}
      </p>
      {sperrGrund && (
        <p id={sperrId} className="text-xs text-ink-2" data-sperrgrund>
          {sperrGrund}
        </p>
      )}
      {bearbeitbar && (
        <div className="flex flex-wrap gap-2 pt-1">
          <Button variante="secondary" groesse="sm" aria-disabled={sendet || undefined} onClick={onUebernehmen}>
            <MitBezug text={AUSSTATTUNG_KARTE_TEXTE.uebernehmen} bezug={bezug} />
          </Button>
          <Button
            variante="secondary"
            groesse="sm"
            aria-disabled={sendet || !hinweis.aktionen.aendern || undefined}
            aria-describedby={beschrieben(sperrId, !!sperrGrund)}
            onClick={onBearbeiten}
          >
            <MitBezug text={AUSSTATTUNG_KARTE_TEXTE.bearbeiten} bezug={bezug} />
          </Button>
          {!hinweis.gesehen && (
            <Button variante="ghost" groesse="sm" aria-disabled={sendet || undefined} onClick={onGesehen}>
              <MitBezug text={AUSSTATTUNG_KARTE_TEXTE.gesehen} bezug={bezug} />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

// =============================================
// Karte
// =============================================

/** Welcher Dialog offen ist — mit dem Stand beim Oeffnen (der Dialog bleibt stabil, waehrend die Seite neu laedt). */
type OffenerDialog =
  | { art: "hinzufuegen" }
  | { art: "uebernehmen"; gruppe: AusstattungsGruppe; hinweis: AusstattungsHinweis }
  | { art: "bearbeiten"; gruppe: AusstattungsGruppe; zeile: AusstattungsZeile }
  | { art: "streichen"; gruppe: AusstattungsGruppe; zeile: AusstattungsZeile }
  | { art: "hinweis"; gruppe: AusstattungsGruppe | null; hinweis: AusstattungsHinweis | null }
  | { art: "hinweis-entfernen"; gruppe: AusstattungsGruppe }
  | { art: "ausgabe"; anfrage: AusgabenDialogAnfrage };

export interface AusstattungKarteProps {
  /** Aus GET /api/onboarding/[id]; `null`/fehlend (keine HR-Rolle) = keine Karte. */
  uebersicht: AusstattungsUebersicht | null | undefined;
  /** Rolle in HR_EDIT_ROLES. Ohne Recht: keine Aktion und keine Freitexte (Regel 16). */
  darfBearbeiten?: boolean;
  /** Fuehrt eine Aktion aus (senden, dann neu laden). Ohne sie bleibt die Karte lesend. */
  onAktion?: (body: AusstattungAktionBody) => Promise<AusstattungAktionsAusgang>;
  /**
   * A4 (G7): fuehrt eine Ausgaben-Aktion aus (POST …/ausgaben, dann neu laden).
   * Ohne sie bietet die Karte an den Ausgaben keine Aktion an.
   */
  onAusgabenAktion?: (body: AusgabenAktionBody) => Promise<AusstattungAktionsAusgang>;
}

export function AusstattungKarte({ uebersicht, darfBearbeiten = false, onAktion, onAusgabenAktion }: AusstattungKarteProps) {
  const [dialog, setDialog] = useState<OffenerDialog | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [sendet, setSendet] = useState(false);
  // Ref zusaetzlich zum Zustand: Zwei Klicks vor dem naechsten Rendern saehen beide noch `sendet === false`.
  const laeuftRef = useRef(false);

  if (!uebersicht) return null;

  const recht = darfBearbeiten && uebersicht.darfBearbeiten;
  const bearbeitbar = recht && uebersicht.zustand === "BEARBEITBAR" && !!onAktion;
  // A4 (G7): HR traegt Ausgaben auch nach Abschluss und Absage nach — nicht am Zustand der Karte.
  const ausgabenBearbeitbar = recht && uebersicht.ausgabenBearbeitbar === true && !!onAusgabenAktion;
  const stellenOhneHinweis = uebersicht.stellen.filter(
    (s) => !uebersicht.gruppen.some((g) => g.departmentKey === s.departmentKey && g.hinweis),
  );

  const oeffnen = (d: OffenerDialog) => {
    if (laeuftRef.current) return;
    setFehler(null);
    setDialog(d);
  };
  const schliessen = () => {
    if (laeuftRef.current) return;
    setFehler(null);
    setDialog(null);
  };

  // Eine Ausfuehrung fuer beide Routen (Karte und Ausgaben): dieselbe Sperre,
  // dieselbe Meldung, derselbe Umgang mit dem offenen Dialog.
  const ausfuehren = async (
    aufruf: (() => Promise<AusstattungAktionsAusgang>) | null,
    imDialog: boolean,
  ) => {
    if (!aufruf || laeuftRef.current) return;
    laeuftRef.current = true;
    setSendet(true);
    setFehler(null);
    try {
      const ausgang = await aufruf();
      if (ausgang.gesperrt) {
        // gemeldet hat der Aufrufer
      } else if (ausgang.ok) {
        setDialog(null);
        ausstattungMeldungMelden("ok", ausgang.meldung);
      } else if (imDialog) {
        setFehler(ausgang.meldung);
      } else {
        ausstattungMeldungMelden("fehler", ausgang.meldung);
      }
    } finally {
      laeuftRef.current = false;
      setSendet(false);
      // Nach dem Neuzeichnen: Verschwand der Ausloeser einer Direktaktion
      // („Zur Kenntnis genommen“) mit dem neuen Stand, laege der Fokus auf
      // `body`. Dialoge geben ihn selbst zurueck (Ausloeser, sonst fokusZiel) —
      // ein eigener Sprung hier kaeme Radix zuvor und fokussierte zweimal.
      if (!imDialog) setTimeout(fokusAufKarteFallsVerloren, 0);
    }
  };
  const senden = (body: AusstattungAktionBody, imDialog: boolean) =>
    ausfuehren(onAktion ? () => onAktion(body) : null, imDialog);
  const ausDialog = (body: AusstattungAktionBody) => void senden(body, true);
  const ausgabeAusDialog = (body: AusgabenAktionBody) =>
    void ausfuehren(onAusgabenAktion ? () => onAusgabenAktion(body) : null, true);
  const ausgabeOeffnen = (anfrage: AusgabenDialogAnfrage) => oeffnen({ art: "ausgabe", anfrage });
  const dialogProps = {
    sendet,
    fehler,
    fokusZiel: AUSSTATTUNG_KARTE_TITEL_ID,
    onAbbrechen: schliessen,
    onSenden: ausDialog,
  };

  const hatGruppen = uebersicht.gruppen.length > 0;
  const nachAbschluss = ausgabenBearbeitbar && uebersicht.zustand === "NUR_LESEN" && hatAusgabenFelder(uebersicht);
  const mitProtokoll = !!uebersicht.protokoll?.text;

  return (
    <Gruppe
      titel={AUSSTATTUNG_KATEGORIE}
      titelId={AUSSTATTUNG_KARTE_TITEL_ID}
      ebene={3}
      data-karte="ausstattung-checkliste"
      data-zustand={uebersicht.zustand}
      aktion={
        bearbeitbar && (
          <div className="flex items-center gap-2">
            <Button
              variante="primary"
              groesse="sm"
              aria-disabled={sendet || undefined}
              onClick={() => oeffnen({ art: "hinzufuegen" })}
            >
              {AUSSTATTUNG_KARTE_TEXTE.hinzufuegen}
            </Button>
            {stellenOhneHinweis.length > 0 && (
              <Menue
                groesse="sm"
                label={AUSSTATTUNG_KARTE_TEXTE.weitere}
                gesperrt={sendet}
                punkte={[
                  {
                    text: AUSSTATTUNG_KARTE_TEXTE.hinweisNeu,
                    onWaehlen: () => oeffnen({ art: "hinweis", gruppe: null, hinweis: null }),
                  },
                ]}
              />
            )}
          </div>
        )
      }
    >
      {(uebersicht.satz || nachAbschluss || hatGruppen) && (
        <GruppenZeile className="space-y-1">
          {uebersicht.satz && (
            <ZeilenHinweis ton="info" data-satz="zustand">
              {uebersicht.satz}
            </ZeilenHinweis>
          )}
          {nachAbschluss && (
            <p className="text-xs text-ink-2" data-satz="ausgaben">
              {AUSGABEN_ZEILE_TEXTE.nachAbschluss}
            </p>
          )}
          {/* Im Kopf der Gruppe stuende der Satz neben den Knoepfen — auf dem Handy zu eng. */}
          {hatGruppen && (
            <p className="text-xs text-ink-2" data-satz="einleitung">
              {[uebersicht.einleitung, AUSSTATTUNG_KARTE_TEXTE.erklaerung].filter(Boolean).join(" ")}
            </p>
          )}
        </GruppenZeile>
      )}

      {hatGruppen
        ? uebersicht.gruppen.map((gruppe) => (
            <GruppenZeile key={gruppe.departmentKey}>
              <section data-stelle={gruppe.departmentKey} aria-label={gruppe.stelleName}>
                <h4 className="text-sm font-semibold text-ink">{gruppe.stelleName}</h4>
                {gruppe.adresseFehlt && (
                  <ZeilenHinweis ton="critical" className="mt-1" data-hinweis="adresse-fehlt">
                    {AUSSTATTUNG_KARTE_TEXTE.adresseFehlt}
                  </ZeilenHinweis>
                )}
                {gruppe.zeilen.length > 0 && (
                  <ul className="divide-y divide-hairline">
                    {gruppe.zeilen.map((zeile) => (
                      <Zeile
                        key={zeile.id}
                        zeile={zeile}
                        gruppe={gruppe}
                        zeigeTexte={recht}
                        bearbeitbar={bearbeitbar}
                        ausgabenBearbeitbar={ausgabenBearbeitbar}
                        sendet={sendet}
                        onBearbeiten={() => oeffnen({ art: "bearbeiten", gruppe, zeile })}
                        onStreichen={() => oeffnen({ art: "streichen", gruppe, zeile })}
                        onAusgabe={ausgabeOeffnen}
                      />
                    ))}
                  </ul>
                )}
                {gruppe.hinweis && (
                  <HinweisBlock
                    gruppe={gruppe}
                    hinweis={gruppe.hinweis}
                    zeigeTexte={recht}
                    bearbeitbar={bearbeitbar}
                    sendet={sendet}
                    onUebernehmen={() => gruppe.hinweis && oeffnen({ art: "uebernehmen", gruppe, hinweis: gruppe.hinweis })}
                    onBearbeiten={() => oeffnen({ art: "hinweis", gruppe, hinweis: gruppe.hinweis })}
                    onGesehen={() => void senden({ aktion: "hinweis-gesehen", departmentKey: gruppe.departmentKey }, false)}
                  />
                )}
              </section>
            </GruppenZeile>
          ))
        : uebersicht.leer && <Leerzustand symbol={PackageOpen} titel={uebersicht.leer} data-leer="ausstattung" />}

      {mitProtokoll && (
        <GruppenZeile>
          <ProtokollZeile protokoll={uebersicht.protokoll} className="" />
        </GruppenZeile>
      )}

      {dialog?.art === "hinzufuegen" && (
        <HinzufuegenDialog hinzufuegbar={uebersicht.hinzufuegbar} stellen={uebersicht.stellen} {...dialogProps} />
      )}
      {dialog?.art === "uebernehmen" && (
        <HinzufuegenDialog
          hinzufuegbar={uebersicht.hinzufuegbar}
          stellen={uebersicht.stellen}
          hinweis={{
            departmentKey: dialog.gruppe.departmentKey,
            stelleName: dialog.gruppe.stelleName,
            text: dialog.hinweis.text,
            quelleLabel: dialog.hinweis.quelleLabel,
          }}
          {...dialogProps}
        />
      )}
      {dialog?.art === "bearbeiten" && (
        <BearbeitenDialog
          zeile={dialog.zeile}
          departmentKey={dialog.gruppe.departmentKey}
          stelleName={dialog.gruppe.stelleName}
          stellen={uebersicht.stellen}
          {...dialogProps}
        />
      )}
      {dialog?.art === "streichen" && (
        <StreichenDialog zeile={dialog.zeile} stelleName={dialog.gruppe.stelleName} {...dialogProps} />
      )}
      {dialog?.art === "hinweis" && (
        <HinweisDialog
          bestand={
            dialog.gruppe && dialog.hinweis
              ? { departmentKey: dialog.gruppe.departmentKey, stelleName: dialog.gruppe.stelleName, hinweis: dialog.hinweis }
              : null
          }
          stellen={stellenOhneHinweis}
          onEntfernen={dialog.gruppe ? () => dialog.gruppe && oeffnen({ art: "hinweis-entfernen", gruppe: dialog.gruppe }) : undefined}
          {...dialogProps}
        />
      )}
      {dialog?.art === "hinweis-entfernen" && (
        <HinweisEntfernenDialog
          departmentKey={dialog.gruppe.departmentKey}
          stelleName={dialog.gruppe.stelleName}
          {...dialogProps}
        />
      )}
      {dialog?.art === "ausgabe" && (
        <AusgabenDialog anfrage={dialog.anfrage} {...dialogProps} onSenden={ausgabeAusDialog} />
      )}
    </Gruppe>
  );
}
