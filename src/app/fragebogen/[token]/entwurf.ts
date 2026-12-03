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
import type { FragebogenStepKey } from "@/lib/fragebogen-steps";

export const ENTWURF_SCHRITTE: ReadonlySet<FragebogenStepKey> = new Set<FragebogenStepKey>([
  "personal",
  "address",
  "bank",
  "tax",
  "education",
]);

// Die Mechanik teilen Fragebogen und Modalitaeten
// (src/components/oeffentlich/entwurf-speicher.ts).
export {
  ENTWURF_PAUSE_MS,
  ENTWURF_WIEDERHOLUNG_MS,
  bemaengelteFelder,
  ohneFelder,
  wiederholbar,
  useEntwurf,
  type EntwurfMeldung,
} from "@/components/oeffentlich/entwurf-speicher";
