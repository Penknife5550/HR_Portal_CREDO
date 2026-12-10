/**
 * Statusfilter der Vorgangslisten (Offboarding, Verbeamtung, Vertragsende,
 * Mutterschutz, Elternzeit) — rein und client-sicher.
 *
 * Eine Kachel der Liste steht seit 12/2026 fuer EINEN ODER MEHRERE Status
 * (`StatusTile.statuses`, src/components/process-dashboard/types.ts). Vorher
 * zaehlte jede Kachel genau einen Status: Vorgaenge in einem Status ohne eigene
 * Kachel (Elternzeit „Antrag versandt“, Vertragsende „Anfrage beim
 * Vorgesetzten“ …) fehlten in jeder Kachel, und ein Klick liess sie
 * verschwinden. Der Parameter `status` traegt deshalb eine kommagetrennte Liste.
 */

/**
 * Liest `?status=A,B` gegen die erlaubten Werte des Moduls.
 *
 * - `null` = kein Filter (Parameter fehlt oder ist leer).
 * - Sonst die Liste der bekannten Werte, ohne Doppelte. Unbekannte fallen weg;
 *   bleibt keiner uebrig, ist die Liste leer — die Abfrage findet dann nichts.
 *   Frueher ging ein unbekannter Wert ungeprueft an Prisma und endete in 500
 *   (etwa die Kachel „Frist!“ der Verbeamtung, die es als Status nie gab).
 */
export function statusFilterLesen<T extends string>(
  roh: string | null,
  erlaubt: readonly T[],
): T[] | null {
  if (roh === null || roh.trim() === "") return null;
  const bekannt = new Set<string>(erlaubt);
  const werte = roh
    .split(",")
    .map((w) => w.trim())
    .filter((w): w is T => bekannt.has(w));
  return [...new Set(werte)];
}

/** WHERE-Teil fuer Prisma: kein Filter → nichts, sonst `{ status: { in: [...] } }`. */
export function statusBedingung<T extends string>(
  roh: string | null,
  erlaubt: readonly T[],
): { status?: { in: T[] } } {
  const liste = statusFilterLesen(roh, erlaubt);
  return liste === null ? {} : { status: { in: liste } };
}
