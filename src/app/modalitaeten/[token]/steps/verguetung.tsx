"use client";

/** Einstellungsmodalitaeten: Schritt „Vergütung" (aus page.tsx herausgeloest, U5b). */
import { useEntwurf, type EntwurfMeldung } from "@/components/oeffentlich/entwurf-speicher";
import { SchrittFuss } from "@/components/oeffentlich/schritt-fuss";
import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { zahlenFeld, zahlOderNull } from "@/lib/formular-zahlen";
import { supStep3Schema, type SupStep3Data } from "@/lib/validations/supervisor-data";
import { type OrgOption, SAMMEL_FEHLER, MAX_LAENGE, type FelderMerker, zahlenfelderUmschalter } from "../hilfen";

// =============================================
// Step 3: Vergütung
// =============================================
export function SupStep3({
  data,
  onNext,
  onEntwurf,
  onBack,
  saving,
}: {
  data: Record<string, unknown>;
  onNext: (d: Record<string, unknown>) => void;
  /** Feldweises Speichern (U5b): jede Aenderung an die Seite melden. */
  onEntwurf?: (meldung: EntwurfMeldung) => void;
  onBack: () => void;
  saving: boolean;
  organizations: OrgOption[];
}) {
  const modellStart = (data.verguetungsmodell as SupStep3Data["verguetungsmodell"]) || undefined;
  const sachbezStart = (data.sachbezuege as boolean) || false;
  const zulageStart = (data.zulage as boolean) || false;

  const { register, handleSubmit, watch, getValues, setValue, formState: { errors } } = useForm<SupStep3Data>({
    resolver: zodResolver(supStep3Schema),
    defaultValues: {
      verguetungsmodell: modellStart,
      entgeltgruppe: (data.entgeltgruppe as string) || "",
      stufe: (data.stufe as string) || "",
      // Nicht `(... as number) || null`: ein gespeichertes 0-Gehalt waere dabei
      // verschwunden. Siehe src/lib/formular-zahlen.ts.
      festgehalt: zahlOderNull(data.festgehalt),
      stundenlohn: zahlOderNull(data.stundenlohn),
      bemerkungVerguetung: (data.bemerkungVerguetung as string) || "",
      jahressonderzahlung: (data.jahressonderzahlung as boolean) ?? true,
      sonderzahlungProzent: zahlOderNull(data.sonderzahlungProzent),
      sachbezuege: sachbezStart,
      sachbezuegeBetrag: zahlOderNull(data.sachbezuegeBetrag),
      zulage: zulageStart,
      zulageBetrag: zahlOderNull(data.zulageBetrag),
    },
  });
  useEntwurf(watch, onEntwurf, { schema: supStep3Schema });

  const model = watch("verguetungsmodell");
  const sachbez = watch("sachbezuege");
  const zulage = watch("zulage");
  const [sammelFehler, setSammelFehler] = useState("");

  // Drei Feldgruppen blenden sich hier weg – siehe zahlenfelderUmschalter().
  const istFestbetragModell = (wert: unknown) => wert === "HAUSTARIF" || wert === "SONSTIGES";
  const merkerFestbetrag = useRef<FelderMerker>({ sichtbar: istFestbetragModell(modellStart), werte: {} });
  const festbetragUmschalten = zahlenfelderUmschalter<SupStep3Data>(
    ["festgehalt", "stundenlohn"],
    merkerFestbetrag,
    getValues,
    setValue,
  );

  const merkerSachbezuege = useRef<FelderMerker>({ sichtbar: sachbezStart, werte: {} });
  const sachbezuegeUmschalten = zahlenfelderUmschalter<SupStep3Data>(
    ["sachbezuegeBetrag"],
    merkerSachbezuege,
    getValues,
    setValue,
  );

  const merkerZulage = useRef<FelderMerker>({ sichtbar: zulageStart, werte: {} });
  const zulageUmschalten = zahlenfelderUmschalter<SupStep3Data>(
    ["zulageBetrag"],
    merkerZulage,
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
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Vergütungsmodell <span className="text-destructive">*</span></label>
        <select
          {...register("verguetungsmodell", {
            onChange: (e) => festbetragUmschalten(istFestbetragModell(e.target.value)),
          })}
          className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring"
        >
          <option value="">Bitte wählen...</option>
          <option value="TV_L">TV-L (Tarifvertrag der Länder)</option>
          <option value="TV_L_S">TV-L S (Sozial- und Erziehungsdienst)</option>
          <option value="HAUSTARIF">Haustarif</option>
          <option value="SONSTIGES">Sonstiges</option>
        </select>
        {errors.verguetungsmodell && <p className="text-xs text-destructive">{errors.verguetungsmodell.message}</p>}
      </div>

      {(model === "TV_L" || model === "TV_L_S") && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Entgeltgruppe</label>
            <select {...register("entgeltgruppe")} className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring">
              <option value="">Bitte wählen...</option>
              {model === "TV_L" ? (
                <>
                  <option value="E1">E 1</option><option value="E2">E 2</option>
                  <option value="E3">E 3</option><option value="E4">E 4</option>
                  <option value="E5">E 5</option><option value="E6">E 6</option>
                  <option value="E7">E 7</option><option value="E8">E 8</option>
                  <option value="E9a">E 9a</option><option value="E9b">E 9b</option>
                  <option value="E10">E 10</option><option value="E11">E 11</option>
                  <option value="E12">E 12</option><option value="E13">E 13</option>
                  <option value="E14">E 14</option><option value="E15">E 15</option>
                </>
              ) : (
                <>
                  <option value="S2">S 2</option><option value="S3">S 3</option>
                  <option value="S4">S 4</option><option value="S7">S 7</option>
                  <option value="S8a">S 8a</option><option value="S8b">S 8b</option>
                  <option value="S9">S 9</option><option value="S11a">S 11a</option>
                  <option value="S11b">S 11b</option><option value="S12">S 12</option>
                  <option value="S13">S 13</option><option value="S14">S 14</option>
                  <option value="S15">S 15</option><option value="S17">S 17</option>
                  <option value="S18">S 18</option>
                </>
              )}
            </select>
            {errors.entgeltgruppe && <p className="text-xs text-destructive">{errors.entgeltgruppe.message}</p>}
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Stufe</label>
            <select {...register("stufe")} className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring">
              <option value="">Bitte wählen...</option>
              <option value="1">Stufe 1</option><option value="2">Stufe 2</option>
              <option value="3">Stufe 3</option><option value="4">Stufe 4</option>
              <option value="5">Stufe 5</option><option value="6">Stufe 6</option>
            </select>
            {errors.stufe && <p className="text-xs text-destructive">{errors.stufe.message}</p>}
          </div>
        </div>
      )}

      {(model === "HAUSTARIF" || model === "SONSTIGES") && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Festgehalt (brutto/Monat)</label>
            <div className="relative">
              <input type="number" {...register("festgehalt", zahlenFeld)} step={0.01} min={0} className="w-full rounded-lg border border-input bg-background px-4 py-2.5 pr-12 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring" />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">EUR</span>
            </div>
            {errors.festgehalt && <p className="text-xs text-destructive">{errors.festgehalt.message}</p>}
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Stundenlohn (brutto)</label>
            <div className="relative">
              <input type="number" {...register("stundenlohn", zahlenFeld)} step={0.01} min={0} className="w-full rounded-lg border border-input bg-background px-4 py-2.5 pr-12 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring" />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">EUR</span>
            </div>
            {errors.stundenlohn && <p className="text-xs text-destructive">{errors.stundenlohn.message}</p>}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Bemerkung zur Vergütung</label>
        <textarea {...register("bemerkungVerguetung")} rows={2} maxLength={MAX_LAENGE.bemerkungVerguetung} className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring" />
        {errors.bemerkungVerguetung && <p className="text-xs text-destructive">{errors.bemerkungVerguetung.message}</p>}
      </div>

      <div className="space-y-3 rounded-lg border border-border p-4">
        <label className="flex items-center gap-3">
          <input type="checkbox" {...register("jahressonderzahlung")} className="h-4 w-4 rounded border-border text-primary focus:ring-primary" />
          <span className="text-sm font-medium text-foreground">Jahressonderzahlung</span>
        </label>
        {errors.jahressonderzahlung && <p className="text-xs text-destructive">{errors.jahressonderzahlung.message}</p>}
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            {...register("sachbezuege", {
              onChange: (e) => sachbezuegeUmschalten(e.target.checked),
            })}
            className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
          />
          <span className="text-sm font-medium text-foreground">Sachbezüge</span>
        </label>
        {errors.sachbezuege && <p className="text-xs text-destructive">{errors.sachbezuege.message}</p>}
        {sachbez && (
          <div className="ml-7 space-y-1">
            <input type="number" {...register("sachbezuegeBetrag", zahlenFeld)} step={0.01} min={0} placeholder="Betrag in EUR" className="w-40 rounded-lg border border-input bg-background px-4 py-2 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring" />
            {errors.sachbezuegeBetrag && <p className="text-xs text-destructive">{errors.sachbezuegeBetrag.message}</p>}
          </div>
        )}
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            {...register("zulage", {
              onChange: (e) => zulageUmschalten(e.target.checked),
            })}
            className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
          />
          <span className="text-sm font-medium text-foreground">Zulage</span>
        </label>
        {errors.zulage && <p className="text-xs text-destructive">{errors.zulage.message}</p>}
        {zulage && (
          <div className="ml-7 space-y-1">
            <input type="number" {...register("zulageBetrag", zahlenFeld)} step={0.01} min={0} placeholder="Betrag in EUR" className="w-40 rounded-lg border border-input bg-background px-4 py-2 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring" />
            {errors.zulageBetrag && <p className="text-xs text-destructive">{errors.zulageBetrag.message}</p>}
          </div>
        )}
      </div>

      {/* `sonderzahlungProzent` hat kein Eingabefeld, kann also auch keinen
          eigenen Fehlerabsatz bekommen. Der Wert wird aus den defaultValues
          unveraendert mitgeschickt. */}
      {sammelFehler && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm font-medium text-destructive">
          {sammelFehler}
        </p>
      )}

      <SchrittFuss onZurueck={onBack} laedt={saving} />
    </form>
  );
}
