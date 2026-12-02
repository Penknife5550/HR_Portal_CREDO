"use client";

/**
 * Feldweises Speichern im Fragebogen (UX-Umbau U5b, Feinplan 4.3, F4).
 *
 * Ein Schritt meldet jede Aenderung seiner react-hook-form-Werte ueber
 * `onEntwurf`; die Seite sammelt sie und schickt sie nach einer Pause per PUT
 * (ohne `currentStep`, ohne Pruefung — die Pruefung bleibt bei „Weiter").
 *
 * NUR fuer Schritte, deren Eingaben vollstaendig in react-hook-form liegen
 * (`ENTWURF_SCHRITTE`). Die uebrigen fuehren Zustand daneben (Kinderzeilen,
 * Beschaeftigungstabellen, deren Kategorien beim Server LOESCHEN, Masern,
 * Rentenentscheidung mit Zeitstempel als Nachweis, Zusammenfassung) und
 * speichern weiter erst mit „Weiter" — dort bleibt die Rueckfrage vor dem
 * Sprung.
 */
import { useEffect, useRef } from "react";
import type { FieldValues, UseFormWatch } from "react-hook-form";
import type { FragebogenStepKey } from "@/lib/fragebogen-steps";

export const ENTWURF_SCHRITTE: ReadonlySet<FragebogenStepKey> = new Set<FragebogenStepKey>([
  "personal",
  "address",
  "bank",
  "tax",
  "education",
]);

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
