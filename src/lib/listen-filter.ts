/**
 * Filter der Vorgangslisten (Offboarding, Verbeamtung, Vertragsende,
 * Mutterschutz, Elternzeit und ihre CSV-Exporte) — rein, ohne Prisma.
 *
 * Die Onboarding-Liste (`GET /api/onboarding`) nimmt nur `mandantBedingung`
 * (seit 28.12.2026) — einen Zeitraum kennt sie nicht.
 *
 * Neben `status-filter.ts`; beide lesen Parameter der Liste. Entstanden nach
 * dem Review vom 10.12.2026 (Übergabe UX-Umbau, Punkt 6):
 *
 * - **Einrichtung:** `?organizationId=` überschrieb in jeder Liste den
 *   Mandantenfilter (`where.organizationId = organizationId` NACH `orgFilter`).
 *   Eine mandantenbeschränkte Rolle sah damit jede fremde Einrichtung. Heute
 *   sperrt die Middleware diese Rollen für die Listen, die Lücke wäre aber mit
 *   der ersten Freigabe offen gewesen.
 * - **Zeitraum:** „bis“ endete um 23:59:59 UTC (`setHours` im Container) —
 *   Vorgänge aus den ersten ein bis zwei Stunden des Folgetags zählten mit.
 *   Ein ungültiges Datum (`?from=abc`) endete als 500.
 */
import { istKalendertag, tageSpaeter } from "@/lib/kalendertag";
import { beginnDesBerlinerTages } from "@/lib/vorgangsjahr";

/**
 * Die gewählte Einrichtung, aber nur innerhalb der erlaubten.
 *
 * `erlaubt` ist das Ergebnis von `orgFilter(session)`: `{}` (keine
 * Einschränkung) oder `{ organizationId: { in: [...] } }`. Eine Einrichtung
 * außerhalb dieser Liste ergibt eine leere Liste — dieselbe Antwort wie eine
 * unbekannte, damit der Aufruf nichts verrät.
 */
export function mandantBedingung(
  erlaubt: Record<string, unknown>,
  organizationId: string | null | undefined,
): Record<string, unknown> {
  if (!organizationId) return erlaubt;
  const grenze = erlaubt.organizationId as { in?: unknown } | undefined;
  if (grenze === undefined) return { ...erlaubt, organizationId };
  const ids = Array.isArray(grenze.in) ? grenze.in : [];
  return { ...erlaubt, organizationId: ids.includes(organizationId) ? organizationId : { in: [] } };
}

/** Text der 400-Antwort bei einem unlesbaren Datum. */
export const ZEITRAUM_UNGUELTIG = "Ungültiger Zeitraum: Datum bitte als JJJJ-MM-TT angeben.";

export type ZeitraumErgebnis =
  | { ok: true; bedingung: { gte?: Date; lt?: Date } | null }
  | { ok: false; fehler: string };

/**
 * `?from=` und `?to=` als Bedingung für ein Datumsfeld, in Berliner
 * Kalendertagen: ab Beginn des Tages `from`, bis VOR Beginn des Tages nach
 * `to` (der Tag `to` zählt ganz mit). Leer oder fehlend = keine Grenze;
 * alles außer einem echten `YYYY-MM-DD` = Fehler (400 in der Route).
 */
export function zeitraumBedingung(
  from: string | null | undefined,
  to: string | null | undefined,
): ZeitraumErgebnis {
  const von = from?.trim() || null;
  const bis = to?.trim() || null;
  if ((von !== null && !istKalendertag(von)) || (bis !== null && !istKalendertag(bis))) {
    return { ok: false, fehler: ZEITRAUM_UNGUELTIG };
  }
  if (von === null && bis === null) return { ok: true, bedingung: null };
  const bedingung: { gte?: Date; lt?: Date } = {};
  if (von !== null) bedingung.gte = beginnDesBerlinerTages(von);
  if (bis !== null) bedingung.lt = beginnDesBerlinerTages(tageSpaeter(bis, 1));
  return { ok: true, bedingung };
}
