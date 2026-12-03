"use client";

/**
 * Fussleiste eines Formularschritts (UX-Umbau U5b, Feinplan 4.1)
 *
 *                                      Noch offen: Ort, Datenschutz
 *   [Zurück]                                                [Weiter]
 *
 * Regeln:
 *   - Klebt am unteren Bildschirmrand, solange ihr Formular sichtbar ist
 *     (`sticky`, innerhalb des Formulars). Sie hebt den Innenabstand der
 *     Schrittkarte auf (p-4, ab sm p-6). Der umgebende Rahmen darf
 *     KEIN `overflow-hidden` tragen — das machte ihn zum Bezug und die Leiste
 *     klebte nie.
 *   - „Weiter" ist der Absendeknopf des Formulars (`type="submit"`), die
 *     Pruefung bleibt beim Schritt.
 *   - Ein `sperrGrund` sperrt „Weiter" (fokussierbar, `aria-disabled`) und steht
 *     als sichtbarer Text daneben — nie ein gesperrter Knopf ohne Begruendung.
 *     Der Text haengt per `aria-describedby` am Knopf.
 *   - Waehrend `laedt` ist alles gesperrt; der Text des Knopfs bleibt.
 */
import { useId } from "react";
import { Button } from "@/components/ui/button";

export interface SchrittFussProps {
  /** Ohne: kein „Zurück" (erster Schritt). */
  onZurueck?: () => void;
  weiterText?: string;
  laedt?: boolean;
  /** Warum „Weiter" noch nicht geht. Leer = frei. */
  sperrGrund?: string | null;
}

export function SchrittFuss({ onZurueck, weiterText = "Weiter", laedt = false, sperrGrund }: SchrittFussProps) {
  const grundId = useId();
  const gesperrt = !!sperrGrund?.trim();

  return (
    <div
      data-schritt-fuss=""
      className="sticky bottom-0 z-10 -mx-4 -mb-4 mt-6 rounded-b-xl border-t border-hairline bg-card px-4 py-4 sm:-mx-6 sm:-mb-6 sm:px-6"
    >
      {/* Der Grund steht in einer eigenen Zeile ueber den Knoepfen: neben dem
          Knopf braeche er je nach Laenge unberechenbar um. */}
      {gesperrt && (
        <p id={grundId} className="mb-3 text-right text-sm text-ink-2 wrap-break-word">
          {sperrGrund}
        </p>
      )}
      <div className="flex items-center gap-3">
        {onZurueck && (
          <Button variante="secondary" onClick={onZurueck} laedt={laedt}>
            Zurück
          </Button>
        )}
        <Button
          type="submit"
          variante="primary"
          laedt={laedt}
          className="ml-auto"
          aria-disabled={gesperrt || undefined}
          aria-describedby={gesperrt ? grundId : undefined}
        >
          {weiterText}
        </Button>
      </div>
    </div>
  );
}
