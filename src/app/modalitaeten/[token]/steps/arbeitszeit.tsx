"use client";

/** Einstellungsmodalitaeten: Schritt „Arbeitszeit & Arbeitgeber" (aus page.tsx herausgeloest, U5b). */
import { useEntwurf, type EntwurfMeldung } from "@/components/oeffentlich/entwurf-speicher";
import { SchrittFuss } from "@/components/oeffentlich/schritt-fuss";
import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { zahlenFeld, zahlOderNull } from "@/lib/formular-zahlen";
import { supStep2Schema, type SupStep2Data } from "@/lib/validations/supervisor-data";
import { type OrgOption, SAMMEL_FEHLER, MAX_WOCHENSTUNDEN, type FelderMerker, zahlenfelderUmschalter } from "../hilfen";

// =============================================
// Step 2: Arbeitszeit & Arbeitgeber
// =============================================
export function SupStep2({
  data,
  onNext,
  onEntwurf,
  onBack,
  saving,
  organizations,
}: {
  data: Record<string, unknown>;
  onNext: (d: Record<string, unknown>) => void;
  /** Feldweises Speichern (U5b): jede Aenderung an die Seite melden. */
  onEntwurf?: (meldung: EntwurfMeldung) => void;
  onBack: () => void;
  saving: boolean;
  organizations: OrgOption[];
}) {
  const vollzeitStart = (data.vollzeit as boolean) ?? true;

  const { register, handleSubmit, watch, getValues, setValue, formState: { errors } } = useForm<SupStep2Data>({
    resolver: zodResolver(supStep2Schema),
    defaultValues: {
      vollzeit: vollzeitStart,
      // Nicht `(... as number) || null`: gespeicherte 0 waere dabei zu null
      // geworden. `setValueAs` greift auf defaultValues nicht, deshalb hier von
      // Hand normalisieren (siehe src/lib/formular-zahlen.ts).
      wochenstunden: zahlOderNull(data.wochenstunden),
      tageProWoche: zahlOderNull(data.tageProWoche),
      hauptarbeitgeberId: (data.hauptarbeitgeberId as string) || "",
      hauptarbeitgeberStunden: zahlOderNull(data.hauptarbeitgeberStunden),
      nebenarbeitgeberId: (data.nebenarbeitgeberId as string) || "",
      nebenarbeitgeberStunden: zahlOderNull(data.nebenarbeitgeberStunden),
      svPflichtig: (data.svPflichtig as boolean) ?? true,
      minijob: (data.minijob as boolean) || false,
      ehrenamt: (data.ehrenamt as boolean) || false,
    },
  });
  useEntwurf(watch, onEntwurf, { schema: supStep2Schema });

  const vollzeit = watch("vollzeit");
  const [sammelFehler, setSammelFehler] = useState("");

  // Teilzeit-Felder verschwinden hinter dem Haken "Vollzeit" – siehe
  // zahlenfelderUmschalter().
  const merkerTeilzeit = useRef<FelderMerker>({ sichtbar: !vollzeitStart, werte: {} });
  const teilzeitUmschalten = zahlenfelderUmschalter<SupStep2Data>(
    ["wochenstunden", "tageProWoche"],
    merkerTeilzeit,
    getValues,
    setValue,
  );

  return (
    <form
      onSubmit={handleSubmit(
        (v) => {
          setSammelFehler("");
          onNext(v as unknown as Record<string, unknown>);
        },
        () => setSammelFehler(SAMMEL_FEHLER),
      )}
      className="space-y-5"
    >
      <div className="rounded-lg border border-border bg-muted/50 p-4">
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            {...register("vollzeit", {
              onChange: (e) => teilzeitUmschalten(!e.target.checked),
            })}
            className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
          />
          <span className="text-sm font-medium text-foreground">Vollzeit</span>
        </label>
        {errors.vollzeit && <p className="mt-2 text-xs text-destructive">{errors.vollzeit.message}</p>}
      </div>

      {!vollzeit && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Wochenstunden</label>
            <input type="number" {...register("wochenstunden", zahlenFeld)} step={0.01} min={0} max={MAX_WOCHENSTUNDEN} className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring" />
            {errors.wochenstunden && <p className="text-xs text-destructive">{errors.wochenstunden.message}</p>}
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Tage pro Woche</label>
            <input type="number" {...register("tageProWoche", zahlenFeld)} min={1} max={7} className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring" />
            {errors.tageProWoche && <p className="text-xs text-destructive">{errors.tageProWoche.message}</p>}
          </div>
        </div>
      )}

      <div className="rounded-lg border border-[#009AC6]/20 bg-[#009AC6]/5 p-4">
        <p className="text-sm text-[#009AC6]">
          <strong>CREDO-Besonderheit:</strong> Ein Mitarbeiter kann bei zwei Einrichtungen gleichzeitig angestellt sein (Haupt- + Nebenarbeitgeber).
        </p>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Hauptarbeitgeber <span className="text-destructive">*</span></label>
        <select {...register("hauptarbeitgeberId")} className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring">
          <option value="">Bitte wählen...</option>
          {organizations.map((org) => (
            <option key={org.mandantNumber} value={org.mandantNumber}>
              {org.name} ({org.mandantNumber})
            </option>
          ))}
        </select>
        {errors.hauptarbeitgeberId && <p className="text-xs text-destructive">{errors.hauptarbeitgeberId.message}</p>}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Stunden beim Hauptarbeitgeber</label>
        <input type="number" {...register("hauptarbeitgeberStunden", zahlenFeld)} step={0.01} min={0} max={MAX_WOCHENSTUNDEN} className="w-32 rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring" />
        {errors.hauptarbeitgeberStunden && <p className="text-xs text-destructive">{errors.hauptarbeitgeberStunden.message}</p>}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Nebenarbeitgeber (optional)</label>
        <select {...register("nebenarbeitgeberId")} className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring">
          <option value="">Kein Nebenarbeitgeber</option>
          {organizations.map((org) => (
            <option key={org.mandantNumber} value={org.mandantNumber}>
              {org.name} ({org.mandantNumber})
            </option>
          ))}
        </select>
        {errors.nebenarbeitgeberId && <p className="text-xs text-destructive">{errors.nebenarbeitgeberId.message}</p>}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Stunden beim Nebenarbeitgeber</label>
        <input type="number" {...register("nebenarbeitgeberStunden", zahlenFeld)} step={0.01} min={0} max={MAX_WOCHENSTUNDEN} className="w-32 rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring" />
        {errors.nebenarbeitgeberStunden && <p className="text-xs text-destructive">{errors.nebenarbeitgeberStunden.message}</p>}
      </div>

      <div className="space-y-3 rounded-lg border border-border p-4">
        <p className="text-sm font-medium text-foreground">Vertragsart</p>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" {...register("svPflichtig")} className="h-4 w-4 rounded border-border text-primary focus:ring-primary" />
          SV-pflichtig
        </label>
        {errors.svPflichtig && <p className="text-xs text-destructive">{errors.svPflichtig.message}</p>}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" {...register("minijob")} className="h-4 w-4 rounded border-border text-primary focus:ring-primary" />
          Minijob (geringfügig beschäftigt)
        </label>
        {errors.minijob && <p className="text-xs text-destructive">{errors.minijob.message}</p>}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" {...register("ehrenamt")} className="h-4 w-4 rounded border-border text-primary focus:ring-primary" />
          Ehrenamt
        </label>
        {errors.ehrenamt && <p className="text-xs text-destructive">{errors.ehrenamt.message}</p>}
      </div>

      {sammelFehler && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm font-medium text-destructive">
          {sammelFehler}
        </p>
      )}

      <SchrittFuss onZurueck={onBack} laedt={saving} />
    </form>
  );
}
