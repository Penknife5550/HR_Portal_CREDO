/**
 * Step 4 — Nachbesprechung & Beurteilungsgespräch
 *
 * Datum + Notizen für beide Gespräche. Beurteilungsgespräch ist Pflicht.
 * Die Umrechnung der Datumsfelder bleibt unveraendert (Bestand, eigener Fix).
 *
 * Rechtsgrundlagen:
 * - BRL Nr. 9.1 — Nachbesprechung in der Probezeit (zeitnah)
 * - BRL Nr. 10.1 — Beurteilungsgespräch zwingend vor Abfassung
 */

import { useId, type ReactNode } from "react";
import { Feld } from "@/components/oeffentlich/feld";
import { FELD_KLASSE } from "@/components/ui/textfeld";
import { cn } from "@/lib/utils";
import { LegalBox } from "./legal-box";
import type { StepProps } from "./types";

export function Step4Gespraech({
  formState,
  setFormState,
  onChange,
}: StepProps) {
  return (
    <div className="space-y-6">
      <LegalBox references={["BRL_9_1", "BRL_10_1"]} />

      {/* Nachbesprechung */}
      <Abschnitt
        titel="Nachbesprechung des Unterrichtsbesuchs"
        satz={
          <>
            Bei Probezeit-Beurteilungen ist die Nachbesprechung zeitnah zu
            führen (BRL Nr. 9.1). Optional, aber dringend empfohlen.
          </>
        }
      >
        <Feld label="Datum der Nachbesprechung">
          {(p) => (
            <input
              {...p}
              type="datetime-local"
              value={formState.postReviewAt}
              onChange={(e) => {
                setFormState((prev) => ({ ...prev, postReviewAt: e.target.value }));
                onChange();
              }}
              className={FELD_KLASSE}
            />
          )}
        </Feld>

        <Feld label="Inhalt / Stärken / Entwicklungsfelder">
          {(p) => (
            <textarea
              {...p}
              value={formState.postReviewNotes}
              onChange={(e) => {
                setFormState((prev) => ({
                  ...prev,
                  postReviewNotes: e.target.value,
                }));
                onChange();
              }}
              rows={4}
              placeholder="Welche Stärken wurden besprochen, welche Entwicklungsfelder wurden vereinbart?"
              className={cn(FELD_KLASSE, "resize-y py-2.5")}
            />
          )}
        </Feld>
      </Abschnitt>

      {/* Beurteilungsgespräch — Pflicht (BRL Nr. 10.1) */}
      <Abschnitt
        titel="Beurteilungsgespräch"
        pflicht
        satz={
          <>
            <strong>Pflichtfeld:</strong> Vor Abfassung der Beurteilung ist
            zwingend ein Beurteilungsgespräch mit der Lehrkraft zu führen
            (BRL Nr. 10.1). Auf Wunsch kann eine Vertrauenslehrkraft anwesend
            sein.
          </>
        }
      >
        <Feld label="Datum des Beurteilungsgesprächs" pflicht>
          {(p) => (
            <input
              {...p}
              type="datetime-local"
              value={formState.beurteilungsgespraechAt}
              onChange={(e) => {
                setFormState((prev) => ({
                  ...prev,
                  beurteilungsgespraechAt: e.target.value,
                }));
                onChange();
              }}
              className={FELD_KLASSE}
            />
          )}
        </Feld>

        <Feld label="Vergleich Selbsteinschätzung ↔ Fremdeinschätzung">
          {(p) => (
            <textarea
              {...p}
              value={formState.beurteilungsgespraechNotes}
              onChange={(e) => {
                setFormState((prev) => ({
                  ...prev,
                  beurteilungsgespraechNotes: e.target.value,
                }));
                onChange();
              }}
              rows={5}
              placeholder="Wie hat sich die Lehrkraft selbst eingeschätzt? Wo gab es Übereinstimmungen, wo Unterschiede? Welche konkreten Vereinbarungen wurden getroffen?"
              className={cn(FELD_KLASSE, "resize-y py-2.5")}
            />
          )}
        </Feld>
      </Abschnitt>
    </div>
  );
}

/** Ein Gespraech als Flaeche mit Ueberschrift (h2 unter der h1 des Schritts) und einem Satz. */
function Abschnitt({
  titel,
  pflicht = false,
  satz,
  children,
}: {
  titel: string;
  pflicht?: boolean;
  satz: ReactNode;
  children: ReactNode;
}) {
  const titelId = useId();
  return (
    <section aria-labelledby={titelId} className="space-y-4 rounded-xl p-4 ring-1 ring-hairline sm:p-5">
      <div>
        <h2 id={titelId} className="text-base font-semibold text-ink wrap-break-word">
          {titel}
          {pflicht && (
            <span className="text-critical" aria-hidden="true">
              {" "}
              *
            </span>
          )}
        </h2>
        <p className="mt-1 text-sm text-ink-2 wrap-break-word">{satz}</p>
      </div>
      {children}
    </section>
  );
}
