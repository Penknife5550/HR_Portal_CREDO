/**
 * NoteMarke — eine vergebene Note als Zahl und Wort (UX-Umbau U5d.4:
 * Kenntnisnahme und Pruefseite der dienstlichen Beurteilung).
 *
 *   [4]  Übertrifft die Anforderungen
 *
 * Regeln:
 *   - Neutral (`neutral-soft`), keine Ampel: Eine Note ist kein Zustand
 *     (Entscheidung F9, E1). Gewaehlt wird hier nichts — zum Waehlen gibt es
 *     die `Bewertungsskala`.
 *   - Gehoert wird „Note 4: Übertrifft die Anforderungen“; ohne Wort der Skala
 *     nur „Note 4“.
 *   - Ohne Note ein Strich (Zierde), gehoert wird „nicht bewertet“ — auf beiden
 *     Seiten derselbe Satz.
 */
import { cn } from "@/lib/utils";

export interface NoteMarkeProps {
  /** Die Note; ohne Zahl gilt das Kriterium als nicht bewertet. */
  note: number | null | undefined;
  /** Wort der Skala zur Note (sichtbar neben der Zahl). */
  wort?: string | null;
  className?: string;
}

export function NoteMarke({ note, wort, className }: NoteMarkeProps) {
  if (typeof note !== "number") {
    return (
      <p className={cn("text-xs text-ink-2", className)}>
        <span aria-hidden="true">—</span>
        <span className="sr-only">nicht bewertet</span>
      </p>
    );
  }
  return (
    <p className={cn("flex min-w-0 max-w-full items-start gap-2", className)}>
      <span className="sr-only">Note </span>
      <span className="inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-md bg-neutral-soft px-2 text-xs font-bold text-ink">
        {note}
      </span>
      {wort ? (
        <>
          <span className="sr-only">: </span>
          <span className="min-w-0 pt-1 text-xs text-ink-2 wrap-break-word">{wort}</span>
        </>
      ) : null}
    </p>
  );
}
