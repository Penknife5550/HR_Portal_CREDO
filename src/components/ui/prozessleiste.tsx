"use client";

/**
 * Prozessleiste (UX-Umbau „Klarer Weg", Pilot Vertragsende)
 *
 * Zeichnet einen `ProzessStand` (src/lib/prozess/prozess-stand.ts): oben die
 * Schritte als Punkte auf einer Linie, darunter der Kasten „Jetzt dran" — was
 * als Naechstes geschieht, bei wem es liegt, bis wann, und die EINE Handlung.
 *
 *   <Prozessleiste
 *     stand={vertragsendeProzessStand(vorgang, jetzt)}
 *     aktion={darfBearbeiten && <Button variante="primary" onClick={…}>Anfrage senden …</Button>}
 *     onReiter={setReiter}
 *   />
 *
 * Regeln:
 *   - Die Leiste kennt KEINE Fachbegriffe eines Moduls und ruft keine
 *     Schnittstelle. Sie zeichnet, was im Stand steht; den Stand rechnet der
 *     Adapter des Moduls, die Knoepfe gibt die Seite fertig mit — und nur mit
 *     Bearbeitungsrecht.
 *   - Die Schritte sind eine geordnete Liste (`ol`, benannt ueber `label`). Der
 *     Punkt mit Nummer bzw. Haken ist Zierde (`aria-hidden`): Die Stelle sagt
 *     die Liste, den Zustand ein Wort nur fuer Screenreader (`SCHRITT_WORT`).
 *   - Vier Zustaende, jeder auch OHNE Farbe erkennbar:
 *       erledigt       gefuellter Punkt mit Haken
 *       aktiv          dunkler Rand mit Hof, Titel fett, `aria-current="step"`
 *       kommend        heller Rand, Nummer, Titel zurueckgenommen
 *       uebersprungen  gestrichelter, dunklerer Rand, Titel durchgestrichen
 *     Ist der Ablauf zu Ende (`ende`), heisst ein kommender Schritt „nicht
 *     erreicht" — „kommt noch" waere dann falsch.
 *   - Die Linie ist gruen, soweit der Ablauf sie hinter sich hat — auch ueber
 *     uebersprungene Schritte hinweg; sie zeigt, wie weit er ist. Was auf dem
 *     Weg ausgelassen wurde, sagt der Punkt.
 *   - Ein Schritt mit `reiter` ist ein Knopf (der ganze Schritt), wenn die
 *     Seite `onReiter` mitgibt. Ohne Handler ist KEIN Schritt ein Knopf, ohne
 *     `reiter` nie.
 *   - „Jetzt dran": Satz, bei wem (`BEI_NAME`), Unterzeile, Frist. Eine
 *     dringende Frist traegt eine `Statuspille` mit Wort („Kritisch", „Frist
 *     naht") — nie nur Farbe. Ohne `jetztDran` steht dort das Ende
 *     („Abgeschlossen", „Abgebrochen"), ohne Ende gar nichts; Knoepfe gibt es
 *     nur MIT `jetztDran`, auch wenn die Seite welche mitgibt.
 *   - Reihenfolge der Knoepfe: der Hauptknopf steht ZUERST im Quelltext und
 *     damit links. Die Tab-Reihenfolge folgt dem Quelltext; wer mit der
 *     Tastatur aus den Schritten kommt, erreicht so zuerst die eine Handlung,
 *     und sie steht zuerst, wenn die Knoepfe auf schmalen Bildschirmen unter
 *     den Text rutschen. Eine gespiegelte Anzeige (`flex-row-reverse`) gibt es
 *     bewusst nicht: Gesehene und gelesene Reihenfolge blieben nicht gleich.
 *     Der Seitenkopf haelt es ebenso (Primaerknopf vor dem „…"-Menue).
 *   - Unter 640 px bleiben die Punkte in einer Zeile; Titel und Unterzeilen
 *     verschwinden nur optisch (`max-sm:sr-only`, nicht `hidden` — Screenreader
 *     lesen sie weiter), darunter steht die Kurzform „Schritt 4 von 5 ·
 *     Vertrag". Am Ende des Ablaufs entfaellt die Kurzform: Dann sagt es der
 *     Kasten.
 *   - Nichts wird abgeschnitten: Titel brechen zwischen den Woertern um, die
 *     Unterzeile von „Jetzt dran" (E-Mail-Adresse) notfalls an jeder Stelle.
 *   - Parallel (Onboarding, Feinplan 3.1): Zwei AKTIVE Schritte, die sich
 *     gegenseitig ueber `parallelZu` nennen (`parallelAktiv`), bekommen unter
 *     ihren Titeln eine Klammer mit dem Satz „Schritte 2 und 3 laufen parallel,
 *     in beliebiger Reihenfolge" (unter 640 px nur „parallel"; der Satz bleibt
 *     fuer Screenreader). Die Strecke zwischen ihnen ist gestrichelt — sie ist
 *     keine Reihenfolge. Das Wort des Zustands nennt den Nachbarn („aktuell,
 *     parallel zu Schritt 3"). Ist nur einer aktiv, zeichnet die Leiste wie
 *     immer: „parallel" heisst, dass BEIDE gerade laufen.
 *   - `fortschritt` („7/10") steht in der Unterzeile hinter der Zustaendigkeit.
 *   - Klebend (`klebend`, Entscheidung F4 des Onboardings; das Vertragsende
 *     bleibt ohne, P-F6): Ist die Leiste nach oben aus dem Bild gerollt,
 *     erscheint oben eine Kompaktzeile — Punkte, Kurzform, „Jetzt dran" und
 *     der EINE Knopf (`aktion`, nie `nebenAktion`). Sie steht nur im DOM,
 *     solange sie zu sehen ist, und nur MIT `jetztDran` (am Ende des Ablaufs
 *     gibt es nichts zu tun). Sie liegt `fixed` an der Oberkante, so breit wie
 *     die Leiste (gemessen) — `sticky` hinge am Elternelement der Seite. Ohne
 *     `IntersectionObserver` (jsdom, sehr alte Browser) erscheint sie nie.
 *     Weil `aktion` dann zweimal gezeichnet wird, traegt der Knopf keine `id`.
 *     Der Beobachter schaut nach unten unbegrenzt (`rootMargin`), sonst fiele
 *     ein Sprung von „unterhalb" nach „oberhalb" (Ende-Taste) nicht auf; er
 *     wertet den NEUESTEN Eintrag. Lage und Breite folgen `resize`, `scroll`
 *     (waagerecht) und der Groesse der Leiste. Solange die Zeile steht, haelt
 *     `scroll-padding-top` an der Wurzel ihre Hoehe frei — sonst laege ein
 *     beim Tabben hochgerolltes Element darunter (WCAG 2.4.11). Verschwindet
 *     sie, waehrend ihr Knopf den Fokus hat, geht der Fokus auf den Knopf in
 *     „Jetzt dran" (bzw. die Leiste selbst), nie auf `body`. Unter 640 px
 *     zeigt sie nur Punkte, Kurzform und Knopf (der Satz bleibt fuer
 *     Screenreader), bei sehr wenig Hoehe (unter 30rem) gar nichts — die
 *     Leiste im Fluss bleibt erreichbar. Im Windows-Kontrastmodus tragen ihre
 *     Punkte Systemfarben (erledigt gefuellt, aktiv hervorgehoben).
 *   - `PROZESS_FARBEN` ist die EINE Quelle der Farben; der Kontrasttest liest
 *     sie von hier. Die Leiste steht immer auf ihrer eigenen weissen Flaeche.
 *   - Windows-Kontrastmodus: Flaechen und Schatten entfallen dort, Raender
 *     bleiben. Der erledigte Punkt behaelt Rand und Haken, die Linie ist ein
 *     Rand, die Flaeche traegt einen durchsichtigen Rand — und der aktive
 *     Punkt, dessen Hof ein Schatten ist, bekommt die Auswahlfarbe des Systems.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Ban, Check, CircleCheck, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDatumDE } from "@/lib/format";
import {
  BEI_NAME,
  ENDE_NAME,
  parallelAktiv,
  schrittKurzform,
  type JetztDran,
  type ProzessSchritt,
  type ProzessStand,
  type SchrittStatus,
} from "@/lib/prozess/prozess-stand";
import { Statuspille, type StatusTon } from "@/components/ui/statuspille";

interface SchrittFarben {
  /** Rand, Flaeche und Schrift des Punkts — ein Text-auf-Grund-Paar. */
  punkt: string;
  titel: string;
  unterzeile: string;
}

/**
 * Farbklassen der Leiste. Ausgeschrieben, damit Tailwind sie findet; je
 * Eintrag hoechstens eine `bg-…`- und eine `text-…`-Klasse, damit der
 * Kontrasttest die Paare lesen kann. Titel, Unterzeilen und der Kasten stehen
 * ohne eigenen Grund auf der Flaeche der Leiste (`card`).
 */
export const PROZESS_FARBEN = {
  schritt: {
    erledigt: { punkt: "border-ok bg-ok text-card", titel: "text-ink", unterzeile: "text-ink-2" },
    aktiv: { punkt: "border-ink bg-card text-ink", titel: "text-ink", unterzeile: "text-ink-2" },
    // Der Rand in ink-3 ist Zierde; die Nummer darin ist Text und nimmt ink-2.
    kommend: { punkt: "border-ink-3 bg-card text-ink-2", titel: "text-ink-2", unterzeile: "text-ink-2" },
    // Hier TRAEGT der Rand: Unter 640 px ist der durchgestrichene Titel nicht
    // zu sehen, „uebersprungen" zeigt dann allein die Strichelung — sie braucht
    // 3:1 (ink-3 haette 2,8:1).
    uebersprungen: { punkt: "border-ink-2 bg-card text-ink-2", titel: "text-ink-2", unterzeile: "text-ink-2" },
  } satisfies Record<SchrittStatus, SchrittFarben>,
  /** Strecke zwischen zwei Punkten: zurueckgelegt oder noch offen (Zierde). */
  linie: { erledigt: "border-ok", offen: "border-hairline" },
  /** Hof um den aktiven Punkt (Zierde). */
  hof: "ring-action-soft",
  /** Der nicht gewaehlte Weg einer Verzweigung. */
  sonst: "border-ink-3 text-ink-2",
  /** Klammer unter zwei parallelen Schritten: Bogen (Zierde) und Satz. */
  klammer: { bogen: "border-ink-3", satz: "text-ink-2" },
  /**
   * Punkte der Kompaktzeile (Zierde, `aria-hidden` — den Stand sagt die
   * Kurzform daneben). Fuer sich unterscheidbar: gefuellt gruen, gefuellt
   * dunkel, heller Rand, gestrichelter Rand.
   */
  kompakt: {
    erledigt: "border-ok bg-ok",
    aktiv: "border-ink bg-ink",
    kommend: "border-ink-3 bg-card",
    uebersprungen: "border-ink-2 bg-card",
  } satisfies Record<SchrittStatus, string>,
  kurzform: "text-ink",
  jetztDran: { label: "text-ink-2", satz: "text-ink", unterzeile: "text-ink-2", frist: "text-ink" },
  /** Symbol vor dem Wort am Ende des Ablaufs; das Wort selbst ist `jetztDran.satz`. */
  ende: { abgeschlossen: "text-ok", abgebrochen: "text-ink-2", abgesagt: "text-ink-2" },
} as const;

/** Der Zustand eines Schritts als Wort — nur fuer Screenreader. */
export const SCHRITT_WORT: Record<SchrittStatus, string> = {
  erledigt: "erledigt",
  aktiv: "aktuell",
  kommend: "kommt noch",
  uebersprungen: "übersprungen",
};

/** Ein kommender Schritt in einem beendeten Ablauf. */
export const SCHRITT_WORT_NICHT_ERREICHT = "nicht erreicht";

/** Satz unter der Klammer zweier paralleler Schritte (Nummern ab 1). */
export function parallelSatz(erster: number, zweiter: number): string {
  return `Schritte ${erster} und ${zweiter} laufen parallel, in beliebiger Reihenfolge`;
}

const DRINGLICHKEIT: Record<NonNullable<JetztDran["dringlichkeit"]>, { ton: StatusTon; text: string }> = {
  critical: { ton: "critical", text: "Kritisch" },
  wait: { ton: "wait", text: "Frist naht" },
};

const ENDE_SYMBOL: Record<NonNullable<ProzessStand["ende"]>, LucideIcon> = {
  abgeschlossen: CircleCheck,
  abgebrochen: Ban,
  abgesagt: Ban,
};

/**
 * Die Linie liegt auf der Mitte des Punkts — 6 px Abstand oben (`pt-1.5` des
 * Schritts), 28 px Punkt, 2 px Linie — und endet 18 px vor seiner Mitte:
 * 14 px Halbmesser plus 4 px Hof.
 */
const LINIE = "absolute top-[19px] border-t-2";

const FOKUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action";

export interface ProzessleisteProps {
  stand: ProzessStand;
  /** Name der Leiste fuer Screenreader; Vorgabe „Ablauf". */
  label?: string;
  /** Die eine Handlung zu „Jetzt dran" – ein fertiges Element (ein `Button`). Die Seite gibt es nur mit Bearbeitungsrecht mit. */
  aktion?: ReactNode;
  /** Hoechstens eine zweite, nachrangige Handlung. */
  nebenAktion?: ReactNode;
  /** Ein Schritt mit `reiter` wird zum Knopf und ruft dies. Ohne Handler ist KEIN Schritt ein Knopf. */
  onReiter?: (reiter: string) => void;
  /** Kompaktzeile oben, sobald die Leiste aus dem Bild gerollt ist (siehe Kopf). */
  klebend?: boolean;
  className?: string;
}

/**
 * Die Strecke VOR dem Schritt `index` ist zurueckgelegt, wenn der Ablauf den
 * Schritt davor hinter sich hat (erledigt oder uebersprungen) und diesen
 * erreicht hat (alles ausser „kommend").
 */
function streckeZurueckgelegt(schritte: readonly ProzessSchritt[], index: number): boolean {
  const davor = schritte[index - 1].status;
  return (davor === "erledigt" || davor === "uebersprungen") && schritte[index].status !== "kommend";
}

const linienFarbe = (zurueckgelegt: boolean) =>
  zurueckgelegt ? PROZESS_FARBEN.linie.erledigt : PROZESS_FARBEN.linie.offen;

/** Liegt die Strecke VOR dem Schritt `index` zwischen zwei parallelen Schritten? */
const zwischenParallelen = (parallel: [number, number] | null, index: number) =>
  parallel !== null && index > parallel[0] && index <= parallel[1];

interface SchrittProps {
  schritte: readonly ProzessSchritt[];
  index: number;
  beendet: boolean;
  parallel: [number, number] | null;
  onReiter?: (reiter: string) => void;
}

function Schritt({ schritte, index, beendet, parallel, onReiter }: SchrittProps) {
  const schritt = schritte[index];
  const { status, reiter } = schritt;
  const farben = PROZESS_FARBEN.schritt[status];
  const unterzeile = [schritt.zustaendig, schritt.fortschritt, schritt.notiz, formatDatumDE(schritt.datum)]
    .filter(Boolean)
    .join(" · ");
  const nachbar = parallel === null ? null : index === parallel[0] ? parallel[1] : index === parallel[1] ? parallel[0] : null;
  const wort = [
    status === "kommend" && beendet ? SCHRITT_WORT_NICHT_ERREICHT : SCHRITT_WORT[status],
    nachbar !== null ? `parallel zu Schritt ${nachbar + 1}` : null,
  ]
    .filter(Boolean)
    .join(", ");
  const oeffnen = reiter && onReiter ? () => onReiter(reiter) : null;

  const inhalt = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold tabular-nums",
          farben.punkt,
          status === "uebersprungen" && "border-dashed",
          status === "aktiv" &&
            cn(
              "ring-4",
              PROZESS_FARBEN.hof,
              // Windows-Kontrastmodus: Der Hof ist ein Schatten und entfaellt
              // dort — der aktive Punkt saehe aus wie ein kommender.
              "forced-colors:forced-color-adjust-none forced-colors:border-[color:Highlight] forced-colors:bg-[Highlight] forced-colors:text-[color:HighlightText]",
            ),
        )}
      >
        {status === "erledigt" ? <Check className="h-4 w-4" strokeWidth={3} /> : index + 1}
      </span>
      <span
        className={cn(
          "mt-1.5 block max-w-full text-sm wrap-break-word max-sm:sr-only",
          status === "aktiv" ? "font-semibold" : "font-medium",
          farben.titel,
          status === "uebersprungen" && "line-through",
          // Durchgestrichen bleibt durchgestrichen: Unterstreichen und
          // Durchstreichen sind dieselbe CSS-Eigenschaft.
          oeffnen && status !== "uebersprungen" && "underline-offset-2 group-hover:underline",
        )}
      >
        {schritt.titel}
      </span>
      {" "}
      <span className="sr-only">({wort})</span>
      {unterzeile && (
        <>
          {" "}
          <span className={cn("mt-0.5 block max-w-full text-xs wrap-break-word max-sm:sr-only", farben.unterzeile)}>
            {unterzeile}
          </span>
        </>
      )}
      {schritt.sonst && (
        <>
          {" "}
          <span
            className={cn(
              "mt-1 inline-block max-w-full rounded-md border border-dashed px-1.5 py-px text-xs wrap-break-word max-sm:sr-only",
              PROZESS_FARBEN.sonst,
            )}
          >
            {schritt.sonst}
          </span>
        </>
      )}
    </>
  );

  // `relative`: Der Inhalt liegt ueber den Linien, nicht darunter. Der Abstand
  // oben haelt den Hof des aktiven Punkts innerhalb des Fokusrings. `max-w-full`
  // an den Texten: Ein Wort, das breiter ist als die Spalte, bricht dann um,
  // statt in die Nachbarspalte zu ragen.
  const rahmen = "relative flex w-full flex-col items-center px-1 pt-1.5 pb-1 text-center";

  return (
    <li data-status={status} aria-current={status === "aktiv" ? "step" : undefined} className="relative min-w-0 flex-1">
      {index > 0 && (
        <span
          aria-hidden="true"
          className={cn(
            LINIE,
            "left-0 right-[calc(50%+18px)]",
            linienFarbe(streckeZurueckgelegt(schritte, index)),
            zwischenParallelen(parallel, index) && "border-dashed",
          )}
        />
      )}
      {index < schritte.length - 1 && (
        <span
          aria-hidden="true"
          className={cn(
            LINIE,
            "left-[calc(50%+18px)] right-0",
            linienFarbe(streckeZurueckgelegt(schritte, index + 1)),
            zwischenParallelen(parallel, index + 1) && "border-dashed",
          )}
        />
      )}
      {oeffnen ? (
        <button type="button" onClick={oeffnen} className={cn(rahmen, "group cursor-pointer rounded-lg", FOKUS)}>
          {inhalt}
        </button>
      ) : (
        <div className={rahmen}>{inhalt}</div>
      )}
    </li>
  );
}

/**
 * Klammer unter zwei parallelen Schritten. Ein Raster mit so vielen Spalten wie
 * Schritte (gleich breit wie die `flex-1`-Schritte darueber), die Klammer
 * spannt von Spalte a bis b — so steht sie genau unter den beiden Punkten und
 * nimmt Hoehe im Fluss ein (kein `absolute`, nichts ueberdeckt etwas).
 */
function ParallelKlammer({ anzahl, parallel }: { anzahl: number; parallel: [number, number] }) {
  const [a, b] = parallel;
  return (
    <div data-parallel="" className="mt-1 grid" style={{ gridTemplateColumns: `repeat(${anzahl}, minmax(0, 1fr))` }}>
      <div className="px-1 text-center" style={{ gridColumn: `${a + 1} / ${b + 2}` }}>
        {/* Der Bogen reicht von Punktmitte zu Punktmitte: je Seite eine halbe
            Spalte eingerueckt (Prozent beziehen sich auf die n Spalten der Klammer). */}
        <span aria-hidden="true" className="block" style={{ paddingInline: `calc(50% / ${b - a + 1})` }}>
          <span className={cn("block h-2 rounded-b-md border-x-2 border-b-2", PROZESS_FARBEN.klammer.bogen)} />
        </span>
        <p className={cn("mt-1 text-xs font-medium wrap-break-word max-sm:sr-only", PROZESS_FARBEN.klammer.satz)}>
          {parallelSatz(a + 1, b + 1)}
        </p>
        <span aria-hidden="true" className={cn("mt-0.5 block text-xs font-medium sm:hidden", PROZESS_FARBEN.klammer.satz)}>
          parallel
        </span>
      </div>
    </div>
  );
}

/**
 * Ist die Leiste nach oben aus dem Bild gerollt? Nur fuer `aktiv`; ohne
 * `IntersectionObserver` immer `false`. Unterhalb des sichtbaren Bereichs
 * (Seite noch nicht so weit gerollt) zaehlt nicht.
 */
function useAusDemBildGerollt(ref: { current: HTMLElement | null }, aktiv: boolean): boolean {
  const [gerollt, setGerollt] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!aktiv || !el || typeof IntersectionObserver === "undefined") {
      setGerollt(false);
      return;
    }
    const beobachter = new IntersectionObserver(
      (eintraege) => {
        // Es wird nur die Leiste beobachtet: Der letzte Eintrag ist der neueste Stand.
        const eintrag = eintraege[eintraege.length - 1];
        if (!eintrag) return;
        const oben = eintrag.rootBounds?.top ?? 0;
        setGerollt(!eintrag.isIntersecting && eintrag.boundingClientRect.bottom <= oben);
      },
      // Nach unten unbegrenzt: „unterhalb des Bildes" zaehlt als sichtbar. So
      // aendert jeder Wechsel nach oberhalb `isIntersecting` und meldet sich —
      // auch ein Sprung in einem Schritt (Ende-Taste, Anker).
      { rootMargin: "0px 0px 100000px 0px" },
    );
    beobachter.observe(el);
    return () => beobachter.disconnect();
  }, [ref, aktiv]);
  return gerollt;
}

/** Linke Kante und Breite der Leiste, solange `aktiv` — die Kompaktzeile steht genau darueber. */
function useWaagerechteLage(ref: { current: HTMLElement | null }, aktiv: boolean) {
  const [lage, setLage] = useState<{ left: number; width: number } | null>(null);
  // Vor dem Zeichnen messen: Die Zeile erscheint nie einen Takt lang mit alter Breite.
  useLayoutEffect(() => {
    if (!aktiv) {
      setLage(null);
      return;
    }
    const messen = () => {
      const r = ref.current?.getBoundingClientRect();
      if (r) setLage((alt) => (alt && alt.left === r.left && alt.width === r.width ? alt : { left: r.left, width: r.width }));
    };
    messen();
    window.addEventListener("resize", messen);
    // Waagerechtes Rollen verschiebt die Leiste, nicht die `fixed` Zeile.
    window.addEventListener("scroll", messen, { passive: true });
    const groesse = typeof ResizeObserver !== "undefined" && ref.current ? new ResizeObserver(messen) : null;
    if (groesse && ref.current) groesse.observe(ref.current);
    return () => {
      window.removeEventListener("resize", messen);
      window.removeEventListener("scroll", messen);
      groesse?.disconnect();
    };
  }, [ref, aktiv]);
  return lage;
}

interface KompaktzeileProps {
  stand: ProzessStand;
  jetztDran: JetztDran;
  label: string;
  aktion?: ReactNode;
  lage: { left: number; width: number } | null;
  /** Laeuft beim Aushaengen, wenn der Fokus noch in der Zeile lag. */
  onFokusVerloren: () => void;
}

/** Abstand unter der Zeile, den `scroll-padding-top` zusaetzlich freihaelt. */
const SCROLL_LUFT = 8;

function Kompaktzeile({ stand, jetztDran, label, aktion, lage, onFokusVerloren }: KompaktzeileProps) {
  const kurzform = schrittKurzform(stand);
  const dringlichkeit = jetztDran.dringlichkeit ? DRINGLICHKEIT[jetztDran.dringlichkeit] : null;
  const zeileRef = useRef<HTMLDivElement>(null);
  const fokusVerloren = useRef(onFokusVerloren);
  fokusVerloren.current = onFokusVerloren;

  // Das Aufraeumen eines Layout-Effekts laeuft, BEVOR der Knoten entfernt wird:
  // `activeElement` liegt dann noch in der Zeile.
  useLayoutEffect(() => {
    const zeile = zeileRef.current;
    return () => {
      if (zeile && zeile.contains(document.activeElement)) fokusVerloren.current();
    };
  }, []);

  // Die eigene Hoehe beim Rollen in den Fokus freihalten, solange die Zeile steht.
  useLayoutEffect(() => {
    const zeile = zeileRef.current;
    if (!zeile) return;
    const wurzel = document.documentElement;
    const vorher = wurzel.style.scrollPaddingTop;
    const setzen = () => {
      wurzel.style.scrollPaddingTop = `${zeile.offsetHeight + SCROLL_LUFT}px`;
    };
    setzen();
    const groesse = typeof ResizeObserver !== "undefined" ? new ResizeObserver(setzen) : null;
    groesse?.observe(zeile);
    return () => {
      groesse?.disconnect();
      wurzel.style.scrollPaddingTop = vorher;
    };
  }, []);

  return (
    <div
      ref={zeileRef}
      data-prozessleiste-kompakt=""
      role="region"
      aria-label={`${label}, kompakt`}
      // Ohne Messung (erster Takt) ueber die volle Breite statt gar nicht. Bei
      // sehr wenig Hoehe (Querformat, starker Zoom) entfaellt sie ganz.
      className={cn("fixed top-0 z-30 [@media(max-height:30rem)]:hidden", lage ? "" : "inset-x-0")}
      style={lage ? { left: lage.left, width: lage.width } : undefined}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-b-xl border border-transparent bg-card px-4 py-2 shadow-overlay ring-1 ring-hairline">
        <span aria-hidden="true" className="flex shrink-0 items-center gap-1">
          {stand.schritte.map((schritt) => (
            <span
              key={schritt.key}
              className={cn(
                "h-2.5 w-2.5 rounded-full border-2",
                PROZESS_FARBEN.kompakt[schritt.status],
                schritt.status === "uebersprungen" && "border-dashed",
                // Kontrastmodus: Flaechen entfallen dort — erledigt und aktiv
                // waeren sonst leere Ringe wie „kommend".
                schritt.status === "erledigt" &&
                  "forced-colors:forced-color-adjust-none forced-colors:border-[color:CanvasText] forced-colors:bg-[CanvasText]",
                schritt.status === "aktiv" &&
                  "forced-colors:forced-color-adjust-none forced-colors:border-[color:Highlight] forced-colors:bg-[Highlight]",
              )}
            />
          ))}
        </span>
        <p className="min-w-0 grow basis-60 text-sm wrap-break-word">
          {kurzform && (
            <>
              <span className={cn("font-medium", PROZESS_FARBEN.kurzform)}>{kurzform}</span>
              <span className={cn("max-sm:sr-only", PROZESS_FARBEN.jetztDran.label)}> · </span>
            </>
          )}
          {/* Unter 640 px nur Kurzform und Knopf: Der Satz bliebe sonst mehrzeilig
              oben stehen. Fuer Screenreader bleibt er (sr-only, nie hidden). */}
          <span className={cn("max-sm:sr-only", PROZESS_FARBEN.jetztDran.label)}>
            Jetzt dran · {BEI_NAME[jetztDran.bei]}:{" "}
          </span>
          <span className={cn("font-semibold max-sm:sr-only", PROZESS_FARBEN.jetztDran.satz)}>{jetztDran.satz}</span>
        </p>
        {dringlichkeit && <Statuspille ton={dringlichkeit.ton}>{dringlichkeit.text}</Statuspille>}
        {aktion && <div className="flex shrink-0 items-center">{aktion}</div>}
      </div>
    </div>
  );
}

export function Prozessleiste({
  stand,
  label = "Ablauf",
  aktion,
  nebenAktion,
  onReiter,
  klebend = false,
  className,
}: ProzessleisteProps) {
  const { schritte, jetztDran, ende } = stand;
  const leisteRef = useRef<HTMLDivElement>(null);
  const gerollt = useAusDemBildGerollt(leisteRef, klebend && Boolean(jetztDran));
  const kompakt = gerollt && jetztDran ? jetztDran : null;
  const lage = useWaagerechteLage(leisteRef, kompakt !== null);
  const fokusInDieLeiste = useCallback(() => {
    // Erst nach dem Commit suchen: Verschwindet die Zeile mit einem neuen Stand
    // (etwa nach „Abschließen" aus der Zeile), steht beim Aufraeumen noch der
    // ALTE Knopf in „Jetzt dran" — der Fokus fiele mit ihm auf body
    // (Durchsicht Tag 10). Hat ihn inzwischen jemand anderes gesetzt, bleibt er.
    queueMicrotask(() => {
      const aktiv = document.activeElement;
      if (aktiv && aktiv !== document.body) return;
      const leiste = leisteRef.current;
      if (!leiste?.isConnected) return;
      const ziel = leiste.querySelector<HTMLElement>("[data-jetzt-dran] button, [data-jetzt-dran] a[href]") ?? leiste;
      // Liegt das Ziel ausserhalb des Bildes (die Zeile stand ja, weil die
      // Leiste oben hinausgerollt war), rollt der Fokus es ins Bild — sonst
      // laege er unsichtbar (WCAG 2.4.7). Im Bild: nicht rollen.
      const r = ziel.getBoundingClientRect();
      const imBild = r.bottom > 0 && r.top < window.innerHeight;
      ziel.focus({ preventScroll: imBild });
    });
  }, []);
  const parallel = parallelAktiv(stand);
  // Ohne aktiven Schritt waere die Kurzform das Wort fuer das Ende — das steht
  // schon im Kasten darunter.
  const kurzform = schritte.some((s) => s.status === "aktiv") ? schrittKurzform(stand) : "";
  const dringlichkeit = jetztDran?.dringlichkeit ? DRINGLICHKEIT[jetztDran.dringlichkeit] : null;
  const EndeSymbol = ende ? ENDE_SYMBOL[ende] : null;

  if (schritte.length === 0 && !jetztDran && !ende) return null;

  return (
    <>
      <div
        ref={leisteRef}
        // Ersatzziel fuer den Fokus, wenn die Kompaktzeile verschwindet und
        // „Jetzt dran" keinen Knopf hat (nur mit `klebend`).
        tabIndex={klebend ? -1 : undefined}
        data-prozessleiste=""
        className={cn(
          // Flaeche wie `Gruppe`; der durchsichtige Rand haelt sie im
          // Windows-Kontrastmodus sichtbar (der Ring ist ein Schatten).
          "divide-y divide-hairline rounded-xl border border-transparent bg-card ring-1 ring-hairline",
          klebend && FOKUS,
          className,
        )}
      >
        {schritte.length > 0 && (
          <div className="px-2 pt-2.5 pb-2 sm:px-4">
            {/* `role="list"` ausdruecklich: Tailwind nimmt der Liste die Zeichen
                (`list-style: none`), und Safari mit VoiceOver sagt eine Liste ohne
                Zeichen ausserhalb von `nav` nicht mehr als Liste an — „3 von 5"
                entfiele, und die Nummer im Punkt ist Zierde. */}
            <ol role="list" aria-label={label} className="flex items-start">
              {schritte.map((schritt, index) => (
                <Schritt
                  key={schritt.key}
                  schritte={schritte}
                  index={index}
                  beendet={Boolean(ende)}
                  parallel={parallel}
                  onReiter={onReiter}
                />
              ))}
            </ol>
            {parallel && <ParallelKlammer anzahl={schritte.length} parallel={parallel} />}
            {kurzform && (
              <p className={cn("mt-2 text-center text-xs font-medium wrap-break-word sm:hidden", PROZESS_FARBEN.kurzform)}>
                {kurzform}
              </p>
            )}
          </div>
        )}

        {jetztDran ? (
          <div data-jetzt-dran="" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3">
            <div className="min-w-0 grow basis-72">
              <p
                className={cn(
                  "font-heading text-2xs font-semibold uppercase tracking-label",
                  PROZESS_FARBEN.jetztDran.label,
                )}
              >
                Jetzt dran · {BEI_NAME[jetztDran.bei]}
              </p>
              <p className={cn("mt-0.5 text-sm font-semibold wrap-break-word", PROZESS_FARBEN.jetztDran.satz)}>
                {jetztDran.satz}
              </p>
              {jetztDran.unterzeile && (
                <p className={cn("mt-0.5 text-xs wrap-anywhere", PROZESS_FARBEN.jetztDran.unterzeile)}>
                  {jetztDran.unterzeile}
                </p>
              )}
              {(jetztDran.frist || dringlichkeit) && (
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                  {jetztDran.frist && (
                    <span className={cn("min-w-0 text-xs font-medium wrap-break-word", PROZESS_FARBEN.jetztDran.frist)}>
                      {jetztDran.frist}
                    </span>
                  )}
                  {dringlichkeit && <Statuspille ton={dringlichkeit.ton}>{dringlichkeit.text}</Statuspille>}
                </p>
              )}
            </div>
            {/* Hauptknopf zuerst: Tab-Reihenfolge = Quelltext = Anzeige (siehe Kopf). */}
            {(aktion || nebenAktion) && (
              <div className="flex flex-wrap items-center gap-2">
                {aktion}
                {nebenAktion}
              </div>
            )}
          </div>
        ) : ende && EndeSymbol ? (
          <div data-ende={ende} className="flex items-center gap-2 px-4 py-3">
            <EndeSymbol aria-hidden="true" className={cn("h-4 w-4 shrink-0", PROZESS_FARBEN.ende[ende])} />
            <p className={cn("text-sm font-semibold", PROZESS_FARBEN.jetztDran.satz)}>{ENDE_NAME[ende]}</p>
          </div>
        ) : null}
      </div>
      {kompakt && (
        <Kompaktzeile
          stand={stand}
          jetztDran={kompakt}
          label={label}
          aktion={aktion}
          lage={lage}
          onFokusVerloren={fokusInDieLeiste}
        />
      )}
    </>
  );
}
