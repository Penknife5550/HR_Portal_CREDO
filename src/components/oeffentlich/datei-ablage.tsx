"use client";

/**
 * Ablageflaeche um den Knopf „Datei wählen“ (UX-Umbau U5d.2, nach dem Review)
 *
 * Seit das Dateifeld unsichtbar ist (`DATEI_KNOPF`, `peer sr-only`), nimmt es
 * keine hineingezogene Datei mehr an — das Label ist kein Ablageziel. Der
 * Browser oeffnete die Datei dann im Tab, und die Seite samt ungesendeter
 * Angaben war weg. Die alten Seiten hatten ein sichtbares Dateifeld, auf das
 * man ablegen konnte.
 *
 * Regeln:
 *   - Reagiert nur auf gezogene DATEIEN (`types` enthaelt „Files“); gezogener
 *     Text oder Verweise bleiben beim Browser.
 *   - Abgelegte Dateien gehen an `onDateien` — denselben Weg wie die Auswahl
 *     ueber das Feld. Das Feld filtert mit `accept` nur die Dateiauswahl; den
 *     Typ prueft die Seite bzw. der Server wie bei jeder Datei.
 *   - Waehrend `gesperrt` (Hochladen laeuft, Feld `disabled`) faengt sie die
 *     Ablage ab, nimmt aber nichts an.
 *   - Solange eine Datei darueber schwebt, zeigt ein Ring die Flaeche; er ist
 *     nur Rueckmeldung, keine Aussage.
 */
import { useState, type DragEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface DateiAblageProps {
  onDateien: (dateien: File[]) => void;
  gesperrt?: boolean;
  className?: string;
  children: ReactNode;
}

function ziehtDateien(e: DragEvent): boolean {
  return Array.from(e.dataTransfer?.types ?? []).includes("Files");
}

export function DateiAblage({ onDateien, gesperrt = false, className, children }: DateiAblageProps) {
  const [darueber, setDarueber] = useState(false);

  return (
    <div
      data-datei-ablage=""
      className={cn(className, darueber && !gesperrt && "ring-2 ring-action")}
      onDragOver={(e) => {
        if (!ziehtDateien(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = gesperrt ? "none" : "copy";
        setDarueber(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
        setDarueber(false);
      }}
      onDrop={(e) => {
        if (!ziehtDateien(e)) return;
        e.preventDefault();
        setDarueber(false);
        if (gesperrt) return;
        const dateien = Array.from(e.dataTransfer.files ?? []);
        if (dateien.length > 0) onDateien(dateien);
      }}
    >
      {children}
    </div>
  );
}
