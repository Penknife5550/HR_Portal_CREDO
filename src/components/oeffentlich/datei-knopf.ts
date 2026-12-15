/**
 * Knopf „Datei wählen“ der oeffentlichen Formulare (UX-Umbau U5c, geteilt seit
 * U5d.2: Upload-Seite „Unterlagen nachreichen“, endgültiger Elternzeit-Antrag).
 *
 * Das Dateifeld ist unsichtbar (`peer sr-only`), sein Label ist der Knopf —
 * gezeichnet wie ein `Button` `secondary` (dieselben Farben aus
 * `BUTTON_FARBEN`), dazu 44 px Tippflaeche und der Fokusring des Feldes.
 * Das Label steht DIREKT nach dem Feld (`peer-…`). Ein unsichtbares Feld nimmt
 * keine hineingezogene Datei an: Feld und Knopf stehen deshalb immer in einer
 * `DateiAblage` (`datei-ablage.tsx`).
 */
import { BUTTON_FARBEN } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const DATEI_KNOPF = cn(
  "inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-transparent px-4 py-2 text-center text-sm font-semibold transition-colors sm:w-auto",
  BUTTON_FARBEN.secondary.ruhe,
  BUTTON_FARBEN.secondary.hover,
  "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-action",
  "peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
);
