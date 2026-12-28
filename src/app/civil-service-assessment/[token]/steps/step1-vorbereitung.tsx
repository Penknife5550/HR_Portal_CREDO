/**
 * Step 1 — Vorbereitung
 *
 * Termin, Klasse, Fach, Vertrauenslehrkraft, Befangenheits-Erklärung.
 * Ueberschrift und Einleitung des Schritts stehen seit U5d.4 im Kopf der
 * Schrittkarte (`assessment-form.tsx`).
 *
 * Rechtsgrundlagen:
 * - BRL Nr. 8.3 — Ankündigungsfrist + Vertrauenslehrkraft
 * - BRL Nr. 4.10 — Befangenheit
 */

import { auswahlZeile } from "@/components/oeffentlich/auswahl-zeile";
import { Feld } from "@/components/oeffentlich/feld";
import { Gruppe, Zeile } from "@/components/ui/gruppe";
import { FELD_KLASSE } from "@/components/ui/textfeld";
import { cn } from "@/lib/utils";
import { LegalBox } from "./legal-box";
import type { StepProps } from "./types";

export function Step1Vorbereitung({
  initialData,
  formState,
  setFormState,
  onChange,
}: StepProps) {
  return (
    <div className="space-y-6">
      <LegalBox
        references={["BRL_8_3", "BRL_4_10"]}
        intro="Diese Vorbereitung ist Pflichtbestandteil jeder dienstlichen Beurteilung an Ersatzschulen NRW."
      />

      {/* Mitarbeiter-Info */}
      <Gruppe titel="Beurteilte Lehrkraft">
        <Zeile>
          <p className="text-base font-semibold text-ink wrap-break-word">{initialData.employee.name}</p>
          <p className="text-xs text-ink-2 wrap-break-word">{initialData.employee.organizationName}</p>
        </Zeile>
      </Gruppe>

      {/* Termin — die Umrechnung des Felds bleibt unveraendert (Bestand, eigener Fix) */}
      <Feld
        label="Termin Unterrichtsbesuch"
        hilfe={initialData.scheduledDate ? "(von HR vorgeschlagen — anpassbar)" : undefined}
      >
        {(p) => (
          <input
            {...p}
            type="datetime-local"
            value={formState.scheduledDate}
            onChange={(e) => {
              setFormState((prev) => ({ ...prev, scheduledDate: e.target.value }));
              onChange();
            }}
            className={FELD_KLASSE}
          />
        )}
      </Feld>

      {/* Fach + Klasse */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Feld label="Fach">
          {(p) => (
            <input
              {...p}
              type="text"
              value={formState.fach}
              onChange={(e) => {
                setFormState((prev) => ({ ...prev, fach: e.target.value }));
                onChange();
              }}
              placeholder="z.B. Mathematik"
              className={FELD_KLASSE}
              autoComplete="off"
            />
          )}
        </Feld>
        <Feld label="Klasse / Lerngruppe">
          {(p) => (
            <input
              {...p}
              type="text"
              value={formState.klasse}
              onChange={(e) => {
                setFormState((prev) => ({ ...prev, klasse: e.target.value }));
                onChange();
              }}
              placeholder="z.B. 7b"
              className={FELD_KLASSE}
              autoComplete="off"
            />
          )}
        </Feld>
      </div>

      {/* Vertrauenslehrkraft */}
      <Feld
        label="Vertrauenslehrkraft (optional)"
        hilfe="Auf Wunsch der zu beurteilenden Person darf eine Lehrkraft des Vertrauens beim Unterrichtsbesuch und beim Beurteilungsgespräch anwesend sein und Stellung nehmen (BRL Nr. 8.3)."
      >
        {(p) => (
          <input
            {...p}
            type="text"
            value={formState.vertrauenslehrkraft}
            onChange={(e) => {
              setFormState((prev) => ({
                ...prev,
                vertrauenslehrkraft: e.target.value,
              }));
              onChange();
            }}
            placeholder="Name der Vertrauenslehrkraft"
            className={FELD_KLASSE}
            autoComplete="off"
          />
        )}
      </Feld>

      {/* Befangenheits-Erklärung — Wortlaut unveraendert (Rechtstext) */}
      <label className={cn(auswahlZeile(formState.unbiasedConfirmed), "items-start p-4 sm:p-4")}>
        <input
          type="checkbox"
          required
          checked={formState.unbiasedConfirmed}
          onChange={(e) => {
            setFormState((prev) => ({
              ...prev,
              unbiasedConfirmed: e.target.checked,
            }));
            onChange();
          }}
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-action"
        />
        <span className="text-sm text-ink wrap-break-word">
          <strong>Befangenheits-Erklärung (Pflichtfeld):</strong> Ich
          bestätige hiermit, dass keine Gründe für eine Befangenheit gegenüber
          der zu beurteilenden Lehrkraft vorliegen. Mir ist keine persönliche,
          verwandtschaftliche oder wirtschaftliche Beziehung bekannt, die
          meine Objektivität beeinträchtigen könnte (BRL Nr. 4.10).
        </span>
      </label>
    </div>
  );
}
