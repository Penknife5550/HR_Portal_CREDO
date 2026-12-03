"use client";

/** Einstellungsmodalitaeten: Zusammenfassung vor dem Absenden (aus page.tsx herausgeloest, U5b). */
import { SchrittFuss } from "@/components/oeffentlich/schritt-fuss";
import type { ReactNode } from "react";
import { getBefristungSachgrundLabel, getBefristungsartLabel } from "@/lib/constants";
import { zahlOderNull } from "@/lib/formular-zahlen";
import { FELD_BEZEICHNUNGEN } from "@/lib/formular-fehler";
import { hundertstel, prozentText, summeHundertstel } from "@/lib/validations/kostenstellen";
import { type OrgOption, dateInputValue } from "../hilfen";

// =============================================
// Step 5: Zusammenfassung
// =============================================
export function SupStep5Summary({
  data,
  onBack,
  saving,
  onSubmit,
  organizations,
  employeeName,
  ausstattungKarte,
}: {
  data: Record<string, unknown>;
  onBack: () => void;
  saving: boolean;
  onSubmit: () => void;
  organizations: OrgOption[];
  employeeName: string;
  /** Karte „5. Ausstattung & Zugänge" (AusstattungZusammenfassung), nur mit Merker; sonst `null`. */
  ausstattungKarte: ReactNode;
}) {
  const str = (v: unknown): string => (v ? String(v) : "—");
  const dateDe = (v: unknown): string => {
    const iso = dateInputValue(v);
    if (!iso) return "—";
    const [y, m, d] = iso.split("-");
    return `${d}.${m}.${y}`;
  };
  const findOrg = (id: unknown): string => {
    const org = organizations.find((o) => o.mandantNumber === id);
    return org ? `${org.name} (${org.mandantNumber})` : str(id);
  };

  /**
   * Die Zeilen der Kostenstellen-Aufteilung, wie sie Schritt 4 hinterlassen
   * hat. Zeilen ohne brauchbaren Anteil fallen heraus — in der Zusammenfassung
   * stuende sonst "NaN %".
   */
  const kostenstellenZeilen: { bezeichnung: string; anteil: number }[] = (
    Array.isArray(data.kostenstellen) ? data.kostenstellen : []
  )
    .filter(
      (zeile): zeile is Record<string, unknown> =>
        !!zeile && typeof zeile === "object"
    )
    .map((zeile) => ({
      bezeichnung: typeof zeile.bezeichnung === "string" ? zeile.bezeichnung : "",
      anteil: zahlOderNull(zeile.anteil) ?? 0,
    }));
  const kostenstellenSumme = summeHundertstel(kostenstellenZeilen);

  const MODELL_LABELS: Record<string, string> = {
    TV_L: "TV-L",
    TV_L_S: "TV-L S (Sozial- und Erziehungsdienst)",
    HAUSTARIF: "Haustarif",
    SONSTIGES: "Sonstiges",
  };

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-green-200 bg-green-50 p-4">
        <p className="text-sm text-green-800">
          Bitte prüfen Sie alle Angaben für <strong>{employeeName}</strong> sorgfältig.
        </p>
      </div>

      {/* Stelle & Vertrag */}
      <div className="rounded-lg border border-border">
        <div className="border-b bg-muted/50 px-4 py-2"><h3 className="text-sm font-semibold">1. Stelle & Vertrag</h3></div>
        <div className="px-4 py-3 text-xs space-y-1">
          <div className="flex justify-between"><span className="text-muted-foreground">Betriebsstätte</span><span className="font-medium">{str(data.betriebsstaette)}</span></div>
          {/* Gleiche Aufteilung wie "Ende bei": Ein Bestandswert kann laenger als eine Zeile sein. */}
          <div className="flex justify-between gap-4"><span className="shrink-0 text-muted-foreground">{FELD_BEZEICHNUNGEN.stellenbeschreibung}</span><span className="max-w-[60%] text-right font-medium">{str(data.stellenbeschreibung)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Vertragsbeginn</span><span className="font-medium">{dateDe(data.vertragsbeginn)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Befristet</span><span className="font-medium">{data.befristet ? "Ja" : "Nein"}</span></div>
          {!!data.befristet && (
            <>
              <div className="flex justify-between"><span className="text-muted-foreground">Art der Befristung</span><span className="font-medium">{getBefristungsartLabel(data.befristungsart as string) || "—"}</span></div>
              {data.befristungsart === "ZWECK" ? (
                <>
                  <div className="flex justify-between gap-4"><span className="shrink-0 text-muted-foreground">Ende bei</span><span className="max-w-[60%] text-right font-medium">{str(data.befristungZweck)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Voraussichtliches Ende</span><span className="font-medium">{dateDe(data.vertragsendeVoraussichtlich)}</span></div>
                </>
              ) : (
                <div className="flex justify-between"><span className="text-muted-foreground">Vertragsende</span><span className="font-medium">{dateDe(data.vertragsende)}</span></div>
              )}
              <div className="flex justify-between"><span className="text-muted-foreground">Sachgrund</span><span className="font-medium">{getBefristungSachgrundLabel(data.befristungSachgrund as string)}</span></div>
            </>
          )}
        </div>
      </div>

      {/* Arbeitszeit */}
      <div className="rounded-lg border border-border">
        <div className="border-b bg-muted/50 px-4 py-2"><h3 className="text-sm font-semibold">2. Arbeitszeit & Arbeitgeber</h3></div>
        <div className="px-4 py-3 text-xs space-y-1">
          <div className="flex justify-between"><span className="text-muted-foreground">Vollzeit</span><span className="font-medium">{data.vollzeit ? "Ja" : "Nein"}</span></div>
          {!data.vollzeit && <div className="flex justify-between"><span className="text-muted-foreground">Wochenstunden</span><span className="font-medium">{str(data.wochenstunden)}</span></div>}
          <div className="flex justify-between"><span className="text-muted-foreground">Hauptarbeitgeber</span><span className="font-medium">{findOrg(data.hauptarbeitgeberId)}</span></div>
          {!!data.nebenarbeitgeberId && <div className="flex justify-between"><span className="text-muted-foreground">Nebenarbeitgeber</span><span className="font-medium">{findOrg(data.nebenarbeitgeberId)}</span></div>}
        </div>
      </div>

      {/* Vergütung */}
      <div className="rounded-lg border border-border">
        <div className="border-b bg-muted/50 px-4 py-2"><h3 className="text-sm font-semibold">3. Vergütung</h3></div>
        <div className="px-4 py-3 text-xs space-y-1">
          <div className="flex justify-between"><span className="text-muted-foreground">Modell</span><span className="font-medium">{MODELL_LABELS[str(data.verguetungsmodell)] || str(data.verguetungsmodell)}</span></div>
          {!!data.entgeltgruppe && <div className="flex justify-between"><span className="text-muted-foreground">Entgeltgruppe</span><span className="font-medium">{str(data.entgeltgruppe)}</span></div>}
          {!!data.stufe && <div className="flex justify-between"><span className="text-muted-foreground">Stufe</span><span className="font-medium">{str(data.stufe)}</span></div>}
          {!!data.festgehalt && <div className="flex justify-between"><span className="text-muted-foreground">Festgehalt</span><span className="font-medium">{str(data.festgehalt)} EUR</span></div>}
        </div>
      </div>

      {/* Zusätzliches */}
      <div className="rounded-lg border border-border">
        <div className="border-b bg-muted/50 px-4 py-2"><h3 className="text-sm font-semibold">4. Zusätzliche Angaben</h3></div>
        <div className="px-4 py-3 text-xs space-y-1">
          {kostenstellenZeilen.length > 0 ? (
            <div className="space-y-1 border-b border-border pb-2">
              <span className="text-muted-foreground">Kostenstellen</span>
              {kostenstellenZeilen.map((zeile, i) => (
                <div key={i} className="flex justify-between gap-4 pl-3">
                  <span className="text-muted-foreground">{zeile.bezeichnung}</span>
                  <span className="font-medium">{prozentText(hundertstel(zeile.anteil))} %</span>
                </div>
              ))}
              <div className="flex justify-between gap-4 pl-3">
                <span className="text-muted-foreground">Summe</span>
                <span className="font-medium">{prozentText(kostenstellenSumme)} %</span>
              </div>
              {!!data.kostenstellenBemerkung && (
                <div className="flex justify-between gap-4 pl-3">
                  <span className="shrink-0 text-muted-foreground">Bemerkung</span>
                  <span className="max-w-[60%] text-right font-medium">{str(data.kostenstellenBemerkung)}</span>
                </div>
              )}
            </div>
          ) : (
            // Rueckfall fuer einen Vorgang, der noch keine Zeile hat: Sonst
            // verschwaende eine gespeicherte Kostenstelle aus der Anzeige.
            // Dass hier nicht eine GELOESCHTE Kostenstelle stehen bleibt,
            // haengt an `abschicken` in Schritt 4: Der Schritt fuehrt
            // `kostenstelle` mit der Aufteilung mit und leert es, sobald die
            // letzte Zeile entfernt ist.
            !!data.kostenstelle && <div className="flex justify-between"><span className="text-muted-foreground">Kostenstelle</span><span className="font-medium">{str(data.kostenstelle)}</span></div>
          )}
          <div className="flex justify-between"><span className="text-muted-foreground">Probezeit</span><span className="font-medium">{data.probezeit ? `${str(data.probezeitMonate)} Monate` : "Nein"}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Urlaubstage</span><span className="font-medium">{str(data.urlaubstageProJahr)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Zeiterfassung</span><span className="font-medium">{data.zeiterfassung ? "Ja" : "Nein"}</span></div>
          {!!data.zusatzvereinbarungen && <div className="flex justify-between"><span className="text-muted-foreground">Zusatzvereinbarungen</span><span className="font-medium max-w-[60%] text-right">{str(data.zusatzvereinbarungen)}</span></div>}
        </div>
      </div>

      {ausstattungKarte}

      {/* Eigenes Formular nur fuer die Fussleiste: „Verbindlich absenden"
          oeffnet die Rueckfrage, gesendet wird erst dort. */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <SchrittFuss onZurueck={onBack} laedt={saving} weiterText="Verbindlich absenden" />
      </form>
    </div>
  );
}
