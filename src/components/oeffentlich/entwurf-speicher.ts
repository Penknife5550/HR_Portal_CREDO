"use client";

/**
 * Feldweises Speichern der oeffentlichen Formulare (UX-Umbau U5b, Feinplan
 * 4.6, F4) — Fragebogen und Einstellungsmodalitaeten.
 *
 * Ein Schritt meldet jede Aenderung seiner react-hook-form-Werte ueber
 * `useEntwurf(watch, onEntwurf, { schema })`; die Seite sammelt sie mit
 * `useEntwurfSpeicher` und schickt sie nach einer Pause per PUT — OHNE
 * `currentStep` und mit dem Kopf `x-entwurf: 1`.
 *
 * Regeln (Code-Review 03.12.2026):
 *   - NUR fuer Schritte, deren Eingaben vollstaendig in react-hook-form
 *     liegen. Schritte mit Zustand daneben (Tabellenzeilen, Nachweise mit
 *     Zeitstempel, Felder, die beim Server LOESCHEN) speichern weiter erst mit
 *     „Weiter" — die Liste fuehrt jedes Formular selbst.
 *   - NIE UNGEPRUEFT. Der Entwurf laeuft durch das Schema des Schritts; ein
 *     Feld mit Befund bleibt im Browser (eine halbe IBAN erreicht den Server
 *     nicht — die Abgabe prueft die gespeicherten Werte nicht noch einmal).
 *     Ein Befund ohne Feld (Pfad leer) haelt den ganzen Schritt zurueck.
 *   - Ein Schritt, der schon durchlaufen war (`ganzOderGar`), speichert NUR,
 *     wenn er als Ganzes gueltig ist: Von dort fuehrt ein Sprung nach vorn an
 *     „Weiter" vorbei, ein halb geaenderter Schritt laege sonst ungeprueft in
 *     der Akte (etwa „Aufenthaltstitel: ja" ohne Datum). Auf dem vordersten
 *     Schritt geht es nur ueber „Weiter" weiter — dort duerfen gueltige
 *     Einzelfelder vorab hinaus.
 *   - Was zurueckgehalten wird und vom gespeicherten Stand abweicht, ist ein
 *     VERLUST beim Verlassen ohne „Weiter" (`hatVerlust`) — die Seite fragt
 *     dann nach, statt still zu verwerfen.
 *   - Eine aeltere Sendung landet nie nach einer neueren (Kette). „Weiter"
 *     verwirft Gesammeltes (`verwerfen`); ein Wiederholungsversuch, der vor
 *     dem Verwerfen begann, laeuft danach nie mehr los (Generation).
 *   - 400: Die bemaengelten Felder (`details[].path[0]`) fallen heraus, der
 *     Rest geht erneut — bis keine neuen Befunde kommen (hoechstens dreimal).
 *     Was der Server abweist, zaehlt als Verlust, der Kopf sagt „Nicht alles
 *     gespeichert".
 *   - 429, Netz, 5xx: neuer Versuch nach 10 s, der Kopf zeigt „Nicht
 *     gespeichert". Die Entwuerfe haben auf dem Server eine EIGENE Bremse
 *     (`entwurfIpRateLimiter`, `entwurfLinkRateLimiter`), damit sie hinter
 *     einer gemeinsamen IP (Schulnetz) nicht das Budget von „Weiter" und
 *     Absenden aufbrauchen.
 *   - Wer die Seite schliesst (`pagehide`), schickt Gesammeltes mit
 *     `keepalive` noch hinaus.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { FieldValues, UseFormWatch } from "react-hook-form";

/** Pause nach der letzten Aenderung, bevor gespeichert wird. */
export const ENTWURF_PAUSE_MS = 1500;
/** Neuer Versuch nach Bremse (429) oder Ausfall. */
export const ENTWURF_WIEDERHOLUNG_MS = 10_000;
/** Kopf, an dem der Server einen Entwurf erkennt (eigene Bremse, kein Schrittwechsel). */
export const ENTWURF_KOPF = "x-entwurf";
/** Hoechstens so viele Sendungen nach einer 400 (jeweils ohne die neuen Befunde). */
const MAX_400_RUNDEN = 3;
/** Marke fuer einen Befund ohne Feld: haelt den ganzen Schritt zurueck. */
const GANZER_SCHRITT = "";

/** Felder, die der Server in einer 400 bemaengelt (`details[].path[0]`). */
export function bemaengelteFelder(antwort: unknown): Set<string> {
  const details = (antwort as { details?: unknown } | null)?.details;
  const felder = new Set<string>();
  if (!Array.isArray(details)) return felder;
  for (const d of details) {
    const kopf = (d as { path?: unknown[] })?.path?.[0];
    if (typeof kopf === "string") felder.add(kopf);
  }
  return felder;
}

/** Ohne die bemaengelten Felder — die bleiben bis „Weiter" nur im Browser. */
export function ohneFelder(daten: Record<string, unknown>, felder: Set<string>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(daten).filter(([k]) => !felder.has(k)));
}

/** Ob ein Fehlschlag einen neuen Versuch lohnt (Bremse, Netz, Server). */
export function wiederholbar(status: number): boolean {
  return status === 0 || status === 429 || status >= 500;
}

/** Gleich im Sinne des Speicherns (Werte sind JSON). */
function gleich(a: unknown, b: unknown): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

/** Was ein Schritt bei jeder Aenderung meldet. */
export interface EntwurfMeldung {
  /** Alle Werte des Schritts, umgerechnet wie beim Absenden. */
  werte: Record<string, unknown>;
  /** Werte beim Oeffnen des Schritts (Identitaet stabil je Schritt). */
  start: Record<string, unknown>;
  /** Felder mit Befund im Schema; `""` = Befund ohne Feld. */
  ungueltig: string[];
}

/** Minimal das, was `safeParse` eines Zod-Schemas liefert. */
interface PruefSchema {
  safeParse(werte: unknown): { success: true } | { success: false; error: { issues: { path: PropertyKey[] }[] } };
}

/** Felder mit Befund (erster Pfadteil), `""` fuer einen Befund ohne Feld. */
export function ungueltigeFelder(schema: PruefSchema, werte: unknown): string[] {
  const ergebnis = schema.safeParse(werte);
  if (ergebnis.success) return [];
  const felder = new Set<string>();
  for (const befund of ergebnis.error.issues) {
    const kopf = befund.path[0];
    felder.add(typeof kopf === "string" ? kopf : GANZER_SCHRITT);
  }
  return [...felder];
}

/**
 * Meldet jede Aenderung der Formularwerte an `onEntwurf` — umgerechnet wie
 * beim Absenden (`nutzlast`) und mit den Feldern, die das Schema des Schritts
 * bemaengelt (geprueft werden die Formularwerte, wie es der Resolver tut).
 */
export function useEntwurf<T extends FieldValues>(
  watch: UseFormWatch<T>,
  onEntwurf: ((meldung: EntwurfMeldung) => void) | undefined,
  { schema, nutzlast = (w) => w as Record<string, unknown> }: {
    schema: PruefSchema;
    nutzlast?: (werte: T) => Record<string, unknown>;
  },
) {
  const meldenRef = useRef(onEntwurf);
  const schemaRef = useRef(schema);
  const nutzlastRef = useRef(nutzlast);
  const startRef = useRef<Record<string, unknown> | null>(null);
  useEffect(() => {
    meldenRef.current = onEntwurf;
    schemaRef.current = schema;
    nutzlastRef.current = nutzlast;
  });
  useEffect(() => {
    // Ohne Argument liefert `watch()` den Stand beim Oeffnen (die Vorbelegung).
    startRef.current = nutzlastRef.current(watch() as T);
    const abo = watch((werte) => {
      if (!meldenRef.current || !startRef.current) return;
      meldenRef.current({
        werte: nutzlastRef.current(werte as T),
        start: startRef.current,
        ungueltig: ungueltigeFelder(schemaRef.current, werte),
      });
    });
    return () => abo.unsubscribe();
  }, [watch]);
}

export interface EntwurfSpeicherOptionen {
  /** Adresse des PUT (die Route des Formulars). */
  url: string;
  /** Angenommenes gilt lokal (Sprung, Zurueck, Zusammenfassung). */
  onUebernommen: (daten: Record<string, unknown>) => void;
  /** Nach jeder erfolgreichen Sendung (Uhrzeit im Kopf). */
  onGespeichert: () => void;
}

export function useEntwurfSpeicher({ url, onUebernommen, onGespeichert }: EntwurfSpeicherOptionen) {
  /** Noch nicht gesendete, gepruefte Aenderungen des aktuellen Schritts. */
  const entwurfRef = useRef<Record<string, unknown> | null>(null);
  const uhrRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Kette der Sendungen — eine aeltere landet nie nach einer neueren. */
  const ketteRef = useRef<Promise<void>>(Promise.resolve());
  /** Jedes „Weiter" beginnt eine neue Generation; Aelteres re-armiert nichts. */
  const generationRef = useRef(0);
  /** Gespeicherter Stand des aktuellen Schritts (Start + Angenommenes). */
  const standRef = useRef<{ start: Record<string, unknown> | null; werte: Record<string, unknown> }>({
    start: null,
    werte: {},
  });
  /** Zurueckgehaltene Felder mit abweichendem Wert (Schema oder Server). */
  const verlustRef = useRef<Set<string>>(new Set());
  const rueckrufeRef = useRef({ onUebernommen, onGespeichert });
  useEffect(() => {
    rueckrufeRef.current = { onUebernommen, onGespeichert };
  });
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState(false);
  const [teilweise, setTeilweise] = useState(false);

  const uhrStoppen = () => {
    if (uhrRef.current) clearTimeout(uhrRef.current);
    uhrRef.current = null;
  };

  /** Alles Gesammelte jetzt senden. */
  const senden = useCallback((): Promise<void> => {
    uhrStoppen();
    const daten = entwurfRef.current;
    if (!daten) return ketteRef.current;
    entwurfRef.current = null;
    const generation = generationRef.current;
    // Lokal gilt es sofort — der Schritt zeigt es ohnehin, und ein Sprung
    // baut ihn aus `formData` neu auf. Was der Server abweist, wird unten
    // zurueckgenommen.
    rueckrufeRef.current.onUebernommen(daten);

    const put = async (body: Record<string, unknown>) => {
      try {
        const res = await fetch(url, {
          method: "PUT",
          headers: { "Content-Type": "application/json", [ENTWURF_KOPF]: "1" },
          body: JSON.stringify(body),
        });
        return { ok: res.ok, status: res.status, koerper: res.ok ? null : await res.json().catch(() => null) };
      } catch {
        return { ok: false, status: 0, koerper: null };
      }
    };

    const lauf = async () => {
      setLaeuft(true);
      let rest = daten;
      let antwort = await put(rest);
      // Unvollstaendige Felder weist der Server ab — dann der Rest ohne sie,
      // solange neue Befunde kommen. Sie prueft „Weiter".
      for (let runde = 1; antwort.status === 400 && runde < MAX_400_RUNDEN; runde++) {
        const kuerzer = ohneFelder(rest, bemaengelteFelder(antwort.koerper));
        if (!Object.keys(kuerzer).length || Object.keys(kuerzer).length === Object.keys(rest).length) break;
        rest = kuerzer;
        antwort = await put(rest);
      }
      setLaeuft(false);
      const aktuell = generation === generationRef.current;

      if (antwort.ok) {
        const abgewiesen = Object.keys(daten).filter((k) => !(k in rest));
        if (aktuell) {
          standRef.current.werte = { ...standRef.current.werte, ...rest };
          for (const k of Object.keys(rest)) verlustRef.current.delete(k);
          for (const k of abgewiesen) verlustRef.current.add(k);
          // Abgewiesenes gilt lokal wieder mit dem gespeicherten Wert.
          if (abgewiesen.length) {
            rueckrufeRef.current.onUebernommen(
              Object.fromEntries(abgewiesen.map((k) => [k, standRef.current.werte[k] ?? null])),
            );
          }
          setTeilweise(abgewiesen.length > 0);
        }
        rueckrufeRef.current.onGespeichert();
        setFehler(false);
        return;
      }
      if (!aktuell) return;
      setFehler(true);
      if (wiederholbar(antwort.status)) {
        entwurfRef.current = { ...daten, ...(entwurfRef.current ?? {}) };
        if (!uhrRef.current) {
          uhrRef.current = setTimeout(() => void senden(), ENTWURF_WIEDERHOLUNG_MS);
        }
      } else {
        for (const k of Object.keys(daten)) verlustRef.current.add(k);
      }
    };
    ketteRef.current = ketteRef.current.then(lauf);
    return ketteRef.current;
  }, [url]);

  /**
   * Eine Aenderung melden (an `useEntwurf` des Schritts geben).
   * `ganzOderGar`: Der Schritt war schon durchlaufen — nur als Ganzes speichern.
   */
  const melden = useCallback(
    (meldung: EntwurfMeldung, { ganzOderGar = false }: { ganzOderGar?: boolean } = {}) => {
      const stand = standRef.current;
      if (stand.start !== meldung.start) {
        // Neuer Schritt: sein gespeicherter Stand ist die Vorbelegung.
        standRef.current = { start: meldung.start, werte: { ...meldung.start } };
        verlustRef.current = new Set();
        setTeilweise(false);
      }
      const gespeichert = standRef.current.werte;
      const abweichend = Object.keys(meldung.werte).filter((k) => !gleich(meldung.werte[k], gespeichert[k]));
      const ungueltig = new Set(meldung.ungueltig);
      const ganzZurueck = ungueltig.has(GANZER_SCHRITT) || (ganzOderGar && ungueltig.size > 0);

      if (ganzZurueck) {
        uhrStoppen();
        entwurfRef.current = null;
        verlustRef.current = new Set(abweichend);
        return;
      }
      const gueltig = ohneFelder(meldung.werte, ungueltig);
      const geaendert = Object.fromEntries(Object.entries(gueltig).filter(([k]) => abweichend.includes(k)));
      verlustRef.current = new Set(abweichend.filter((k) => ungueltig.has(k)));
      // Jede Meldung traegt ALLE Werte des Schritts: Der naechste Entwurf ist
      // genau das, was gueltig ist und vom gespeicherten Stand abweicht (ein
      // zurueckgenommenes, noch nicht gesendetes Feld faellt so heraus).
      const naechster = geaendert;
      uhrStoppen();
      if (!Object.keys(naechster).length) {
        entwurfRef.current = null;
        return;
      }
      entwurfRef.current = naechster;
      uhrRef.current = setTimeout(() => void senden(), ENTWURF_PAUSE_MS);
    },
    [senden],
  );

  /** Ob beim Verlassen ohne „Weiter" Eingaben verloren gingen. */
  const hatVerlust = useCallback(() => verlustRef.current.size > 0, []);

  /** „Weiter": Gesammeltes verwerfen, laufende Sendung abwarten. */
  const verwerfen = useCallback(async () => {
    generationRef.current += 1;
    uhrStoppen();
    entwurfRef.current = null;
    verlustRef.current = new Set();
    standRef.current = { start: null, werte: {} };
    setTeilweise(false);
    await ketteRef.current;
    // Was waehrend des Wartens noch eine Uhr stellte, gehoert zur alten
    // Generation (siehe `lauf`) — sicherheitshalber abstellen.
    uhrStoppen();
    entwurfRef.current = null;
  }, []);

  /** Nach einem erfolgreichen „Weiter" ist der Fehler des Entwurfs erledigt. */
  const fehlerAus = useCallback(() => setFehler(false), []);

  // Wer die Seite schliesst, verliert die letzte Pause nicht.
  useEffect(() => {
    const weg = () => {
      const daten = entwurfRef.current;
      if (!daten) return;
      entwurfRef.current = null;
      void fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json", [ENTWURF_KOPF]: "1" },
        body: JSON.stringify(daten),
        keepalive: true,
      }).catch(() => undefined);
    };
    window.addEventListener("pagehide", weg);
    return () => {
      window.removeEventListener("pagehide", weg);
      if (uhrRef.current) clearTimeout(uhrRef.current);
    };
  }, [url]);

  return { melden, senden, verwerfen, fehlerAus, hatVerlust, laeuft, fehler, teilweise };
}
