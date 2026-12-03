/**
 * Gemeinsame Hilfen der Modalitaeten-Schritte (aus page.tsx herausgeloest,
 * UX-Umbau U5b). Begruendungen stehen an den Funktionen.
 */
import type { FieldValues, Path, PathValue, UseFormGetValues, UseFormSetValue } from "react-hook-form";
import { zahlOderNull } from "@/lib/formular-zahlen";
import { STELLENBEZEICHNUNG_MAX_LAENGE } from "@/lib/stellenbezeichnung";
import { MAX_KOSTENSTELLE_LAENGE } from "@/lib/validations/kostenstellen";

export interface OrgOption {
  id: string;
  mandantNumber: string;
  name: string;
  shortName: string | null;
  type: string;
}

/** ISO-Datum aus der API ("2026-08-31T00:00:00.000Z") auf das Format von <input type="date"> kuerzen. */
export function dateInputValue(v: unknown): string {
  if (!v || typeof v !== "string") return "";
  return v.slice(0, 10);
}

/** Sammelmeldung unter dem Formular, wenn "Weiter" an der Pruefung scheitert. */
export const SAMMEL_FEHLER = "Bitte prüfen Sie die rot markierten Felder.";

/**
 * GRENZEN, DIE DER BROWSER SCHON KENNT
 * ============================================================================
 * Die Obergrenzen stehen in `supervisor-data.ts` und gelten dort fuer Client-
 * und Serverpruefung. Ohne Entsprechung im Eingabefeld erfaehrt die vorgesetzte
 * Person davon aber erst, wenn "Weiter" den ganzen Schritt abweist — bei 400
 * statt 40 Wochenstunden oder einer eingefuegten Zusatzvereinbarung also nach
 * dem Tippen statt waehrend des Tippens. `max` und `maxLength` spiegeln die
 * Schemagrenzen deshalb an der Stelle, an der die Eingabe entsteht.
 *
 * Die Werte muessen zu `supervisor-data.ts` passen. Sie sind bewusst NICHT von
 * dort importiert: Die Schemata legen sie in `.max(...)`-Aufrufen ab, aus denen
 * sich keine Zahl herauslesen laesst, ohne die interne Zod-Struktur anzufassen.
 */
export const MAX_WOCHENSTUNDEN = 60;

/** Zeichenobergrenzen der Textfelder — dieselben Werte wie in supervisor-data.ts. */
export const MAX_LAENGE = {
  betriebsstaette: 500,
  // Einzeilige Stellenbezeichnung (seit 09/2026, vorher 2000 in einem
  // dreizeiligen Feld). Aus derselben Konstante wie die Pruefschemata beider
  // Formulare — Onboarding und Vertragsverlaengerung tragen dieselbe Grenze.
  stellenbeschreibung: STELLENBEZEICHNUNG_MAX_LAENGE,
  // Nicht in der Befundliste, aber dasselbe Muster und dieselbe Schemagrenze:
  // ein freies Textfeld ohne sichtbare Obergrenze.
  befristungZweck: 500,
  bemerkungVerguetung: 2000,
  // Bestandsfeld ohne Eingabe. Die Zeilen der Aufteilung tragen dieselbe
  // Grenze — sie kommt fuer sie aus `MAX_KOSTENSTELLE_LAENGE`, damit Maske und
  // Pruefdatei nicht getrennt wandern koennen.
  kostenstelle: MAX_KOSTENSTELLE_LAENGE,
  kostenstellenBemerkung: 2000,
  zusatzvereinbarungen: 5000,
} as const;

/**
 * Zeichenzaehler unter einem langen Textfeld.
 *
 * `maxLength` allein genuegt bei diesen Feldern nicht: Der Browser kappt
 * eingefuegten Text STILL. Wer einen laengeren Text hineinkopiert (etwa eine
 * Zusatzvereinbarung oder eine zu lange Stellenbezeichnung), sieht nicht, dass
 * der Schluss fehlt — und der geht dann so in den Arbeitsvertrag. Der Zaehler
 * macht die Grenze sichtbar, bevor sie zuschlaegt.
 *
 * Warum der Zaehler mehr sein kann als `max`: Bestandsdaten aus der Zeit vor
 * diesen Grenzen werden von `maxLength` nicht gekuerzt, nur weiteres Tippen
 * verhindert. Genau dann steht der Hinweis in Rot.
 */
export function ZeichenZaehler({ wert, max }: { wert: string | undefined; max: number }) {
  const laenge = wert?.length ?? 0;
  // Ab neun Zehnteln faerben: Frueh genug, um noch zu kuerzen, spaet genug,
  // um nicht bei jedem Satz zu mahnen.
  const knapp = laenge >= max * 0.9;
  return (
    <p className={`text-right text-[10px] ${knapp ? "font-medium text-destructive" : "text-muted-foreground"}`}>
      {laenge.toLocaleString("de-DE")} / {max.toLocaleString("de-DE")} Zeichen
    </p>
  );
}

/**
 * Merker einer Feldgruppe, die zusammen ein- und ausgeblendet wird:
 * ob sie zuletzt sichtbar war und welche Werte beim Ausblenden darin standen.
 */
export type FelderMerker = { sichtbar: boolean; werte: Record<string, number | null> };

/**
 * WERTE AUSGEBLENDETER ZAHLENFELDER — warum es diese Funktion gibt
 * ============================================================================
 * Zod prueft immer den GANZEN Schritt, unabhaengig davon, was gerade auf dem
 * Bildschirm steht. Ein hinter "Vollzeit" verstecktes `tageProWoche: 9` laeuft
 * also gegen `.max(7)`, und `handleSubmit` ruft `onNext` nie auf — an einem
 * Feld, das die Person gar nicht mehr sehen und deshalb auch nicht berichtigen
 * kann. Dasselbe beim Wechsel des Verguetungsmodells und beim Entfernen der
 * Haken fuer Sachbezuege, Zulage und Probezeit.
 *
 * Deshalb wird der Wert beim Ausblenden ausdruecklich auf null gesetzt. null
 * ist in allen diesen Feldern gueltig (`z.number()....nullable()`), und es ist
 * auch fachlich richtig: Wer Vollzeit anhakt, hat keine Wochenstunden.
 *
 * WARUM NICHT `shouldUnregister: true` (der naheliegende Weg):
 * Das entfernt den Schluessel komplett aus den Formularwerten. Die Schemata in
 * `supervisor-data.ts` sind aber `.nullable()`, NICHT `.optional()` — ein
 * fehlender Schluessel ergaebe "Required" auf einem unsichtbaren Feld, also
 * genau die Blockade, die hier verschwinden soll. Zusaetzlich wuerde
 * `shouldUnregister` beim Absenden auch die Felder verschlucken, die gar kein
 * Eingabefeld haben (z.B. `sonderzahlungProzent`), und der Server bekaeme sie
 * nie zu sehen.
 *
 * WARUM EIN MERKER: Ein versehentliches Hin- und Herschalten darf nichts
 * vernichten. Beim Ausblenden wird der Wert gemerkt und beim Wiedereinblenden
 * zurueckgestellt — aber nur, wenn das Feld inzwischen leer geblieben ist,
 * damit eine frische Eingabe nicht ueberschrieben wird. Der Vergleich mit
 * `merker.current.sichtbar` sorgt dafuer, dass nur echte Wechsel etwas tun:
 * Ein Wechsel von TV-L auf TV-L S blendet dieselbe Gruppe erneut aus und
 * duerfte den gemerkten Wert nicht mit null ueberschreiben.
 */
export function zahlenfelderUmschalter<T extends FieldValues>(
  felder: readonly Path<T>[],
  merker: { current: FelderMerker },
  getValues: UseFormGetValues<T>,
  setValue: UseFormSetValue<T>,
): (sichtbar: boolean) => void {
  return (sichtbar) => {
    if (merker.current.sichtbar === sichtbar) return;
    merker.current.sichtbar = sichtbar;

    for (const feld of felder) {
      if (sichtbar) {
        const gemerkt = merker.current.werte[feld];
        if (gemerkt !== null && gemerkt !== undefined && getValues(feld) == null) {
          setValue(feld, gemerkt as unknown as PathValue<T, Path<T>>);
        }
      } else {
        const aktuell = getValues(feld);
        merker.current.werte[feld] =
          typeof aktuell === "number" && Number.isFinite(aktuell) ? aktuell : null;
        setValue(feld, null as unknown as PathValue<T, Path<T>>);
      }
    }
  };
}

// =============================================
// Kostenstellen-Aufteilung (Schritt 4)
// =============================================
/**
 * Eine Zeile der Aufteilung, so wie sie im Formular steht: BEIDE Werte als
 * Text.
 *
 * Warum der Anteil hier Text ist und nicht Zahl: Ein `<input type="number">`
 * hat waehrend des Tippens Zwischenstaende, die keine Zahl sind ("", "1,",
 * "-"). Wer sie sofort umwandelt, loescht die Eingabe unter den Fingern der
 * Person. Die Umwandlung passiert deshalb erst bei der Pruefung, ueber
 * `zahlOderNull` (nimmt auch das deutsche Komma).
 */
export interface KostenstellenZeileEingabe {
  bezeichnung: string;
  anteil: string;
}

export const leereKostenstellenZeile = (): KostenstellenZeileEingabe => ({
  bezeichnung: "",
  anteil: "",
});

/**
 * Die gespeicherten Zeilen eines Vorgangs in Formularzeilen uebersetzen.
 *
 * Kein Rueckfall auf das alte Einzelfeld an dieser Stelle: Der passiert
 * EINMAL beim Laden (`mitKostenstellenRueckfall`). Sonst brachte jeder Wechsel
 * zurueck auf Schritt 4 eine geloeschte Zeile wieder zum Vorschein — das alte
 * Feld bleibt in diesem Release ja stehen.
 */
export function kostenstellenAusBestand(
  data: Record<string, unknown>
): KostenstellenZeileEingabe[] {
  const roh = Array.isArray(data.kostenstellen) ? data.kostenstellen : [];
  return roh
    .filter(
      (zeile): zeile is Record<string, unknown> =>
        !!zeile && typeof zeile === "object"
    )
    .map((zeile) => ({
      bezeichnung:
        typeof zeile.bezeichnung === "string" ? zeile.bezeichnung : "",
      anteil: typeof zeile.anteil === "number" ? String(zeile.anteil) : "",
    }));
}

/**
 * BESTANDSDATEN, DIE NOCH KEINE ZEILE HABEN — einmal beim Laden umschreiben.
 *
 * Die einmalige Datenmigration (`KOSTENSTELLEN_AUFTEILUNG_V1`) hat auf einem
 * Server, der gerade erst aktualisiert wurde, womoeglich noch nicht gelaufen.
 * Ohne diesen Rueckfall saehe die vorgesetzte Person dann eine leere Tabelle,
 * obwohl im Vorgang eine Kostenstelle steht — und traege sie ein zweites Mal
 * ein oder gar nicht mehr.
 *
 * Dieselbe Regel wie in der Datenmigration, damit beide Wege zum gleichen
 * Ergebnis kommen: Fehlt der Anteil, traegt die eine Kostenstelle alles, also
 * 100 Prozent. Ein hinterlegter Anteil wird dagegen UNVERAENDERT uebernommen,
 * auch wenn er nicht 100 ergibt — die Zahl stammt von einem Menschen. Die
 * Luecke wird dann sichtbar (die Summe stimmt nicht) statt stillschweigend
 * geglaettet.
 *
 * ============================================================================
 * WORAUF DIESE FUNKTION SICH VERLAESST (bitte lesen, bevor jemand die
 * Bedingung lockert oder die Alt-Spalte anders behandelt)
 * ============================================================================
 * "Keine Zeile, aber ein Altwert" ist fuer sich genommen ZWEIDEUTIG: Es kann
 * "noch nicht migriert" heissen — oder "die Aufteilung wurde gerade bewusst
 * geleert". Wer das nicht auseinanderhaelt, baut einen Wiedergaenger: Die
 * vorgesetzte Person entfernt die Zeile, speichert, oeffnet den Link am
 * naechsten Tag erneut — und der Rueckfall setzt die geloeschte Zeile wieder
 * ein, das naechste "Weiter" schreibt sie zurueck in die Datenbank.
 *
 * Aufgeloest wird die Zweideutigkeit NICHT hier, sondern auf der
 * Schreibseite: PUT /api/modalitaeten/:token fuehrt die Alt-Spalte bei jedem
 * Speichern der Aufteilung mit (erste Zeile — oder null, wenn keine Zeile
 * mehr da ist), und nimmt sie aus der Feld-Whitelist, damit kein Aufruf sie
 * sonst noch setzen kann. Nach dem ersten bewussten Speichern sagen beide
 * Quellen dasselbe; "Altwert ohne Zeile" bleibt dann nur noch fuer den einen
 * Fall uebrig, fuer den dieser Rueckfall gedacht ist.
 *
 * Der Weg ueber den Merker der Datenmigration (`system_migrations`) waere die
 * naheliegende Alternative gewesen. Er kostet eine zusaetzliche Abfrage samt
 * neuem Feld in der GET-Antwort, laesst die beiden Quellen aber weiter
 * auseinanderlaufen — die Alt-Spalte bliebe eingefroren, und Vorgangsansicht,
 * CSV und PDF lesen sie in DIESEM Release noch.
 */
export function mitKostenstellenRueckfall(
  supervisorData: Record<string, unknown>
): Record<string, unknown> {
  const vorhanden = Array.isArray(supervisorData.kostenstellen)
    ? supervisorData.kostenstellen
    : [];
  if (vorhanden.length > 0) return supervisorData;

  const alt =
    typeof supervisorData.kostenstelle === "string"
      ? supervisorData.kostenstelle.trim()
      : "";
  if (!alt) return supervisorData;

  const anteil = zahlOderNull(supervisorData.kostenstelleAnteil);
  return {
    ...supervisorData,
    kostenstellen: [
      { bezeichnung: alt.slice(0, MAX_LAENGE.kostenstelle), anteil: anteil ?? 100 },
    ],
  };
}

/**
 * Aus den Befunden der Listenpruefung Saetze machen, die die Zeile benennen.
 *
 * Zod nummeriert ab null, Menschen ab eins. Gleiche Meldungen werden entdoppelt
 * — drei leere Anteile ergaeben sonst dreimal denselben Satz.
 */
export function kostenstellenMeldungen(
  befunde: readonly { path: (string | number)[]; message: string }[]
): string[] {
  const saetze = befunde.map((befund) => {
    const index = befund.path.find((teil) => typeof teil === "number");
    return typeof index === "number"
      ? `Zeile ${index + 1}: ${befund.message}`
      : befund.message;
  });
  return [...new Set(saetze)];
}
