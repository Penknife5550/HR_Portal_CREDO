"use client";

/**
 * Feldweises Speichern der oeffentlichen Formulare (UX-Umbau U5b, Feinplan
 * 4.6, F4) — Fragebogen und Einstellungsmodalitaeten.
 *
 * Ein Schritt meldet jede Aenderung seiner react-hook-form-Werte ueber
 * `useEntwurf(watch, onEntwurf)`; die Seite sammelt sie mit
 * `useEntwurfSpeicher` und schickt sie nach einer Pause per PUT — OHNE
 * `currentStep` und ohne Pruefung im Browser (die bleibt bei „Weiter").
 *
 * Regeln:
 *   - NUR fuer Schritte, deren Eingaben vollstaendig in react-hook-form
 *     liegen. Schritte mit Zustand daneben (Tabellenzeilen, Nachweise mit
 *     Zeitstempel, Felder, die beim Server LOESCHEN) speichern weiter erst mit
 *     „Weiter" — die Liste fuehrt jedes Formular selbst.
 *   - Eine aeltere Sendung landet nie nach einer neueren (Kette).
 *   - 400: Die bemaengelten Felder (`details[].path[0]`) bleiben bis „Weiter"
 *     nur im Browser, der Rest geht ohne sie hinaus.
 *   - 429, Netz, 5xx: neuer Versuch nach 10 s, der Kopf zeigt „Nicht
 *     gespeichert". Die Bremse der PUT-Routen (`tokenRateLimiter`, 20/min je
 *     IP) haelt eine Pause von 1,5 s aus.
 *   - „Weiter" verwirft Gesammeltes (`verwerfen`) und wartet die laufende
 *     Sendung ab — es schickt den Schritt ohnehin vollstaendig.
 *   - Wer die Seite schliesst (`pagehide`), schickt Gesammeltes mit
 *     `keepalive` noch hinaus.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { FieldValues, UseFormWatch } from "react-hook-form";

/** Pause nach der letzten Aenderung, bevor gespeichert wird. */
export const ENTWURF_PAUSE_MS = 1500;
/** Neuer Versuch nach Bremse (429) oder Ausfall. */
export const ENTWURF_WIEDERHOLUNG_MS = 10_000;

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

/**
 * Meldet jede Aenderung der Formularwerte, umgerechnet wie beim Absenden
 * (`nutzlast`), an `onEntwurf`.
 */
export function useEntwurf<T extends FieldValues>(
  watch: UseFormWatch<T>,
  onEntwurf: ((werte: Record<string, unknown>) => void) | undefined,
  nutzlast: (werte: T) => Record<string, unknown> = (w) => w as Record<string, unknown>,
) {
  const meldenRef = useRef(onEntwurf);
  const nutzlastRef = useRef(nutzlast);
  useEffect(() => {
    meldenRef.current = onEntwurf;
    nutzlastRef.current = nutzlast;
  });
  useEffect(() => {
    const abo = watch((werte) => {
      meldenRef.current?.(nutzlastRef.current(werte as T));
    });
    return () => abo.unsubscribe();
  }, [watch]);
}

export interface EntwurfSpeicherOptionen {
  /** Adresse des PUT (die Route des Formulars). */
  url: string;
  /** Gesammeltes gilt lokal, sobald es hinausgeht (Sprung, Zurueck). */
  onUebernommen: (daten: Record<string, unknown>) => void;
  /** Nach jeder erfolgreichen Sendung (Uhrzeit im Kopf). */
  onGespeichert: () => void;
}

export function useEntwurfSpeicher({ url, onUebernommen, onGespeichert }: EntwurfSpeicherOptionen) {
  /** Noch nicht gesendete Aenderungen des aktuellen Schritts. */
  const entwurfRef = useRef<Record<string, unknown> | null>(null);
  const uhrRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Kette der Sendungen — eine aeltere landet nie nach einer neueren. */
  const ketteRef = useRef<Promise<void>>(Promise.resolve());
  const rueckrufeRef = useRef({ onUebernommen, onGespeichert });
  useEffect(() => {
    rueckrufeRef.current = { onUebernommen, onGespeichert };
  });
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState(false);

  const uhrStoppen = () => {
    if (uhrRef.current) clearTimeout(uhrRef.current);
    uhrRef.current = null;
  };

  /** Alles Gesammelte jetzt senden. Lokal gilt es sofort. */
  const senden = useCallback((): Promise<void> => {
    if (uhrRef.current) clearTimeout(uhrRef.current);
    uhrRef.current = null;
    const daten = entwurfRef.current;
    if (!daten) return ketteRef.current;
    entwurfRef.current = null;
    rueckrufeRef.current.onUebernommen(daten);

    const put = async (body: Record<string, unknown>) => {
      try {
        const res = await fetch(url, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        return { ok: res.ok, status: res.status, koerper: res.ok ? null : await res.json().catch(() => null) };
      } catch {
        return { ok: false, status: 0, koerper: null };
      }
    };

    const lauf = async () => {
      setLaeuft(true);
      let antwort = await put(daten);
      // Unvollstaendige Felder (etwa ein geleerter Pflichtname) weist der
      // Server ab — dann der Rest ohne sie; sie prueft „Weiter".
      if (antwort.status === 400) {
        const rest = ohneFelder(daten, bemaengelteFelder(antwort.koerper));
        antwort =
          Object.keys(rest).length && Object.keys(rest).length < Object.keys(daten).length
            ? await put(rest)
            : antwort;
      }
      setLaeuft(false);
      if (antwort.ok) {
        rueckrufeRef.current.onGespeichert();
        setFehler(false);
        return;
      }
      setFehler(true);
      if (wiederholbar(antwort.status)) {
        entwurfRef.current = { ...daten, ...(entwurfRef.current ?? {}) };
        if (!uhrRef.current) {
          uhrRef.current = setTimeout(() => void senden(), ENTWURF_WIEDERHOLUNG_MS);
        }
      }
    };
    ketteRef.current = ketteRef.current.then(lauf);
    return ketteRef.current;
  }, [url]);

  /** Eine Aenderung melden (an `useEntwurf` des Schritts geben). */
  const melden = useCallback(
    (werte: Record<string, unknown>) => {
      entwurfRef.current = { ...(entwurfRef.current ?? {}), ...werte };
      if (uhrRef.current) clearTimeout(uhrRef.current);
      uhrRef.current = setTimeout(() => void senden(), ENTWURF_PAUSE_MS);
    },
    [senden],
  );

  /** „Weiter": Gesammeltes verwerfen, laufende Sendung abwarten. */
  const verwerfen = useCallback(async () => {
    uhrStoppen();
    entwurfRef.current = null;
    await ketteRef.current;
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
        headers: { "Content-Type": "application/json" },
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

  return { melden, senden, verwerfen, fehlerAus, laeuft, fehler };
}
