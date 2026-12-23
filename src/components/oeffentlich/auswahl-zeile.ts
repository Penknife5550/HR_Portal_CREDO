/**
 * Antwortzeile der oeffentlichen Formulare (UX-Umbau U5d.1, geteilt seit U5d.3)
 *
 *   [ ] Besseres Gehaltsangebot         ← ganze Flaeche klickbar, 44 px hoch
 *   [x] Persoenliche Gruende            ← gewaehlt: Flaeche und Rand in `action`
 *
 * Klassen fuer ein `<label>`, das ein Ankreuzfeld oder einen Auswahlknopf
 * umschliesst: Ankreuz- und Auswahlfragen des Exit-Interviews, die
 * Entscheidung im Vertragsformular. Die Auswahl zeigt nie nur die Farbe —
 * das Feld darin traegt Haken bzw. Punkt.
 */
import { cn } from "@/lib/utils";

export function auswahlZeile(gewaehlt: boolean): string {
  return cn(
    "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 ring-1 ring-inset sm:px-4",
    gewaehlt ? "bg-action-soft ring-action" : "ring-hairline hover:bg-surface",
  );
}
