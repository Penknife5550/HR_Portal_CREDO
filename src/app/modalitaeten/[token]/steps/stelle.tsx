"use client";

/** Einstellungsmodalitaeten: Schritt „Stelle & Vertrag" (aus page.tsx herausgeloest, U5b). */
import { useEntwurf, type EntwurfMeldung } from "@/components/oeffentlich/entwurf-speicher";
import { SchrittFuss } from "@/components/oeffentlich/schritt-fuss";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FELD_BEZEICHNUNGEN } from "@/lib/formular-fehler";
import { alsEinzeiligeStellenbezeichnung } from "@/lib/stellenbezeichnung";
import { supStep1Schema, type SupStep1Data } from "@/lib/validations/supervisor-data";
import { type OrgOption, dateInputValue, SAMMEL_FEHLER, MAX_LAENGE, ZeichenZaehler } from "../hilfen";

// =============================================
// Step 1: Stelle & Vertrag
// =============================================
export function SupStep1({
  data,
  onNext,
  onEntwurf,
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
  const { register, handleSubmit, watch, formState: { errors } } = useForm<SupStep1Data>({
    resolver: zodResolver(supStep1Schema),
    defaultValues: {
      betriebsstaette: (data.betriebsstaette as string) || "",
      // Bestandswerte aus der Zeit des mehrzeiligen Feldes: Zeilenumbrueche
      // werden zu ", ". Ohne die Umwandlung entfernte das einzeilige
      // Eingabefeld sie STILL, und aus "Lehrkraft\nMathematik" wuerde
      // "LehrkraftMathematik" gespeichert (siehe stellenbezeichnung.ts).
      stellenbeschreibung: alsEinzeiligeStellenbezeichnung(data.stellenbeschreibung),
      vertragsbeginn: dateInputValue(data.vertragsbeginn),
      befristet: (data.befristet as boolean) || false,
      // Altdaten kennen nur das kalendermaessige Enddatum -> als KALENDER vorbelegen
      befristungsart:
        (data.befristungsart as "KALENDER" | "ZWECK" | "") ||
        (data.befristet ? "KALENDER" : ""),
      vertragsende: dateInputValue(data.vertragsende),
      befristungZweck: (data.befristungZweck as string) || "",
      vertragsendeVoraussichtlich: dateInputValue(data.vertragsendeVoraussichtlich),
      befristungSachgrund: (data.befristungSachgrund as string) || "",
    },
  });
  useEntwurf(watch, onEntwurf, { schema: supStep1Schema });

  const befristet = watch("befristet");
  const befristungsart = watch("befristungsart");
  // Fuer den Zeichenzaehler: `watch` liefert bei jedem Tastendruck den Stand.
  const stellenbeschreibung = watch("stellenbeschreibung");

  // Zweiter Rueckruf von handleSubmit: Scheitert die Pruefung, passiert sonst
  // sichtbar nichts – der Fehltext steht womoeglich weit oben ausserhalb des
  // Bildausschnitts. Die Sammelmeldung sitzt direkt ueber dem Knopf.
  const [sammelFehler, setSammelFehler] = useState("");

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
        <label className="text-sm font-medium text-foreground">Betriebsstätte <span className="text-destructive">*</span></label>
        <input type="text" {...register("betriebsstaette")} maxLength={MAX_LAENGE.betriebsstaette} placeholder="z.B. Gymnasium Minden" className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring" />
        {errors.betriebsstaette && <p className="text-xs text-destructive">{errors.betriebsstaette.message}</p>}
      </div>

      <div className="space-y-2">
        {/* Begriff aus FELD_BEZEICHNUNGEN (zentrale Quelle), Feldname bleibt stellenbeschreibung. */}
        <label className="text-sm font-medium text-foreground">{FELD_BEZEICHNUNGEN.stellenbeschreibung} (wird in Arbeitsvertrag übernommen!) <span className="text-destructive">*</span></label>
        <input type="text" {...register("stellenbeschreibung")} maxLength={MAX_LAENGE.stellenbeschreibung} placeholder="z.B. Lehrkraft für Mathematik und Physik" className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring" />
        <ZeichenZaehler wert={stellenbeschreibung} max={MAX_LAENGE.stellenbeschreibung} />
        {errors.stellenbeschreibung && <p className="text-xs text-destructive">{errors.stellenbeschreibung.message}</p>}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Vertragsbeginn <span className="text-destructive">*</span></label>
        <input type="date" {...register("vertragsbeginn")} className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring" />
        {errors.vertragsbeginn && <p className="text-xs text-destructive">{errors.vertragsbeginn.message}</p>}
      </div>

      <div className="rounded-lg border border-border bg-muted/50 p-4">
        <label className="flex items-center gap-3">
          <input type="checkbox" {...register("befristet")} className="h-4 w-4 rounded border-border text-primary focus:ring-primary" />
          <span className="text-sm font-medium text-foreground">Befristeter Vertrag</span>
        </label>
        {errors.befristet && <p className="mt-2 text-xs text-destructive">{errors.befristet.message}</p>}
      </div>

      {befristet && (
        <div className="space-y-4 rounded-lg border border-border p-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Art der Befristung <span className="text-destructive">*</span></label>
            <div className="space-y-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-input p-3 transition-colors hover:bg-accent/50">
                <input type="radio" value="KALENDER" {...register("befristungsart")} className="mt-0.5 h-4 w-4 border-border text-primary focus:ring-primary" />
                <span>
                  <span className="block text-sm font-medium text-foreground">Festes Enddatum</span>
                  <span className="block text-xs text-muted-foreground">Der Vertrag endet an einem konkreten Kalendertag.</span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-input p-3 transition-colors hover:bg-accent/50">
                <input type="radio" value="ZWECK" {...register("befristungsart")} className="mt-0.5 h-4 w-4 border-border text-primary focus:ring-primary" />
                <span>
                  <span className="block text-sm font-medium text-foreground">Zweckbefristung &ndash; kein festes Enddatum</span>
                  <span className="block text-xs text-muted-foreground">
                    Der Vertrag endet, sobald der Zweck erreicht ist bzw. die Finanzierung ausl&auml;uft &ndash; z.B. projektbezogen bis zum Ende einer Kostenzusage.
                  </span>
                </span>
              </label>
            </div>
            {errors.befristungsart && <p className="text-xs text-destructive">{errors.befristungsart.message}</p>}
          </div>

          {befristungsart === "KALENDER" && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Vertragsende <span className="text-destructive">*</span></label>
              <input type="date" {...register("vertragsende")} className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring" />
              {errors.vertragsende && <p className="text-xs text-destructive">{errors.vertragsende.message}</p>}
            </div>
          )}

          {befristungsart === "ZWECK" && (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Wodurch endet der Vertrag? <span className="text-destructive">*</span></label>
                <textarea
                  {...register("befristungZweck")}
                  rows={2}
                  maxLength={MAX_LAENGE.befristungZweck}
                  placeholder="z.B. Ende der Kostenzusage des Jugendamtes für das Projekt ..."
                  className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring"
                />
                {errors.befristungZweck && <p className="text-xs text-destructive">{errors.befristungZweck.message}</p>}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Voraussichtliches Ende (optional)</label>
                <input type="date" {...register("vertragsendeVoraussichtlich")} className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring" />
                {errors.vertragsendeVoraussichtlich && <p className="text-xs text-destructive">{errors.vertragsendeVoraussichtlich.message}</p>}
                <p className="text-xs text-muted-foreground">Unverbindlich &ndash; dient der Personalabteilung nur als Wiedervorlage.</p>
              </div>
            </>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Sachgrund der Befristung</label>
            <select {...register("befristungSachgrund")} className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring">
              <option value="">Ohne Sachgrund</option>
              <option value="vertretung">Vertretung</option>
              <option value="projektbezogen">Projektbezogen</option>
              <option value="erprobung">Erprobung</option>
              <option value="sonstig">Sonstiger Sachgrund</option>
            </select>
            {errors.befristungSachgrund && <p className="text-xs text-destructive">{errors.befristungSachgrund.message}</p>}
          </div>
        </div>
      )}

      {sammelFehler && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm font-medium text-destructive">
          {sammelFehler}
        </p>
      )}

      <SchrittFuss laedt={saving} />
    </form>
  );
}
