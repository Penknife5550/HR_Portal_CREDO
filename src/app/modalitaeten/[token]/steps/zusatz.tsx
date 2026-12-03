"use client";

/** Einstellungsmodalitaeten: Schritt „Zusätzliche Angaben" (mit Kostenstellen-Aufteilung) (aus page.tsx herausgeloest, U5b). */
import { SchrittFuss } from "@/components/oeffentlich/schritt-fuss";
import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { zahlenFeld, zahlOderNull } from "@/lib/formular-zahlen";
import { MAX_KOSTENSTELLEN_ZEILEN, VOLLE_HUNDERT_HUNDERTSTEL, hundertstel, kostenstellenListeSchema, prozentText, summeHundertstel, summenFehler } from "@/lib/validations/kostenstellen";
import { supStep4Schema, type SupStep4Data } from "@/lib/validations/supervisor-data";
import { type OrgOption, SAMMEL_FEHLER, MAX_LAENGE, ZeichenZaehler, type FelderMerker, zahlenfelderUmschalter, type KostenstellenZeileEingabe, leereKostenstellenZeile, kostenstellenAusBestand, kostenstellenMeldungen } from "../hilfen";

// =============================================
// Step 4: Zusätzliche Angaben
// =============================================
export function SupStep4({
  data,
  onNext,
  onBack,
  saving,
  zusatzPlatzhalter,
}: {
  data: Record<string, unknown>;
  onNext: (d: Record<string, unknown>) => void;
  onBack: () => void;
  saving: boolean;
  organizations: OrgOption[];
  /** Platzhalter der Zusatzvereinbarungen (ZUSATZ_PLATZHALTER, je nach Ausstattungsschritt). */
  zusatzPlatzhalter: string;
}) {
  const probezeitStart = (data.probezeit as boolean) ?? true;

  // `formState: { errors }` fehlte hier ganz – in diesem Schritt konnte deshalb
  // NIE ein Feldfehler erscheinen, und "Weiter" blieb wortlos stehen.
  const { register, handleSubmit, watch, getValues, setValue, formState: { errors } } = useForm<SupStep4Data>({
    resolver: zodResolver(supStep4Schema),
    defaultValues: {
      // BESTAND, KEIN EINGABEFELD MEHR. Die beiden Werte stehen hier nur noch,
      // weil `supStep4Schema` sie verlangt (ein fehlender Schluessel ergaebe
      // "Required" auf einem unsichtbaren Feld). AN DEN SERVER GEHEN SIE NICHT
      // MEHR SO, WIE SIE HIER STEHEN: `abschicken` ersetzt sie unten durch die
      // erste Zeile der Aufteilung, und die Route schreibt sie ohnehin nur noch
      // selbst. Wuerde der geladene Altwert unveraendert zurueckgereicht,
      // stuende nach dem Leeren der Aufteilung wieder die geloeschte
      // Kostenstelle in der Datenbank.
      //
      // WARUM SIE HIER IN DIE GRENZEN GEZWUNGEN WERDEN: Beide stehen weiter in
      // `supStep4Schema`, haben aber kein Eingabefeld mehr. Ein Bestandswert
      // ausserhalb der Grenze (ein vor deren Einfuehrung gespeicherter, zu
      // langer Text) liesse die Pruefung an einem Feld scheitern, das niemand
      // sehen und deshalb auch nicht berichtigen kann — "Weiter" bliebe
      // wortlos stehen. Gekuerzt wird genau wie in der Datenmigration und im
      // Rueckfall oben, die Zeile traegt denselben Text.
      kostenstelle: ((data.kostenstelle as string) || "").slice(
        0,
        MAX_LAENGE.kostenstelle,
      ),
      // Nicht `(... as number) || null`: ein gespeicherter Anteil von 0 waere
      // dabei verschwunden. Siehe src/lib/formular-zahlen.ts.
      kostenstelleAnteil: (() => {
        const anteil = zahlOderNull(data.kostenstelleAnteil);
        return anteil === null ? null : Math.min(100, Math.max(0, anteil));
      })(),
      kostenstellenBemerkung: (data.kostenstellenBemerkung as string) || "",
      probezeit: probezeitStart,
      probezeitMonate: zahlOderNull(data.probezeitMonate) ?? 6,
      urlaubstageProJahr: zahlOderNull(data.urlaubstageProJahr) ?? 30,
      masernschutzErforderlich: (data.masernschutzErforderlich as boolean) || false,
      masernschutzVorArbeitsbeginn: (data.masernschutzVorArbeitsbeginn as boolean) || false,
      zeiterfassung: (data.zeiterfassung as boolean) ?? true,
      zusatzvereinbarungen: (data.zusatzvereinbarungen as string) || "",
    },
  });

  const probezeit = watch("probezeit");
  const masern = watch("masernschutzErforderlich");
  // Fuer den Zeichenzaehler: `watch` liefert bei jedem Tastendruck den Stand.
  const zusatzvereinbarungen = watch("zusatzvereinbarungen");
  const kostenstellenBemerkung = watch("kostenstellenBemerkung");
  const [sammelFehler, setSammelFehler] = useState("");

  /**
   * Die Zeilen der Kostenstellen-Aufteilung liegen NEBEN react-hook-form, in
   * schlichtem `useState` — genau wie die Tabellen in step6-employment.tsx des
   * Fragebogens. `useFieldArray` kommt im ganzen Projekt nicht vor; ein
   * einzelner neuer Mechanismus fuer eine einzelne Tabelle waere ein zweites
   * Muster fuer dieselbe Sache.
   */
  const [zeilen, setZeilen] = useState<KostenstellenZeileEingabe[]>(() =>
    kostenstellenAusBestand(data),
  );
  const [zeilenFehler, setZeilenFehler] = useState<string[]>([]);

  // Die laufende Summe wird in GANZEN HUNDERTSTELN gerechnet, nicht in Prozent
  // als Gleitkommazahl — die Begruendung steht im Kopf von
  // validations/kostenstellen.ts. Hier wird sie nur benutzt, nicht wiederholt.
  const zeilenMitZahl = zeilen.map((zeile) => ({
    bezeichnung: zeile.bezeichnung.trim(),
    // Ein leeres Feld zaehlt fuer die ANZEIGE als 0 — es fehlt dann sichtbar an
    // 100 Prozent. Bei der Pruefung bleibt es dagegen `null`, damit Zod es als
    // fehlende Angabe meldet und nicht als eingetragene Null.
    anteil: zahlOderNull(zeile.anteil) ?? 0,
  }));
  const summe = summeHundertstel(zeilenMitZahl);
  const differenz = VOLLE_HUNDERT_HUNDERTSTEL - summe;
  // Derselbe Satz, den auch `kostenstellenListeSchema` und die Route melden.
  // Selbst formuliert stuende beim Weiterklicken ein anderer Wortlaut da als
  // beim Tippen.
  const summenMeldung = summenFehler(zeilenMitZahl);
  // Null Zeilen sind erlaubt (Entscheidung des Nutzers): Wer die Kostenstelle
  // beim Ausfuellen noch nicht kennt, darf weiterkommen. Erst SOBALD eine Zeile
  // da ist, muss die Summe stimmen.
  const summeStimmt = summenMeldung === null;
  const grenzeErreicht = zeilen.length >= MAX_KOSTENSTELLEN_ZEILEN;

  // "Rest zuschlagen" traegt die Differenz auf die letzte Zeile — so, wie die
  // Kostenrechnung den Rundungsrest ohnehin behandelt. Nur moeglich, solange
  // die letzte Zeile den Rest auch tragen kann (kein negativer Anteil, nicht
  // ueber 100 Prozent).
  const letzterAnteil =
    zeilen.length > 0
      ? hundertstel(zahlOderNull(zeilen[zeilen.length - 1].anteil) ?? 0)
      : 0;
  const restZiel = letzterAnteil + differenz;
  const restZuschlagbar =
    zeilen.length > 0 &&
    differenz !== 0 &&
    restZiel >= 0 &&
    restZiel <= VOLLE_HUNDERT_HUNDERTSTEL;

  const restZuschlagen = () => {
    if (!restZuschlagbar) return;
    // Ganzzahl durch 100: `String(3334 / 100)` ist "33.34" — der Punkt ist
    // richtig so, `<input type="number">` erwartet ihn.
    const neu = String(restZiel / 100);
    setZeilen(
      zeilen.map((zeile, i) =>
        i === zeilen.length - 1 ? { ...zeile, anteil: neu } : zeile,
      ),
    );
  };

  /**
   * Trotz gesperrtem Knopf noch einmal pruefen.
   *
   * Der Knopf laesst sich im Browser wieder freischalten, und die Sperre kennt
   * ohnehin nur die Summe — Doppelungen, zu viele Nachkommastellen und leere
   * Bezeichnungen faengt erst `kostenstellenListeSchema` ab. Dieselbe Datei
   * prueft auch der Server; zwei Rechenwege darf es nicht geben.
   */
  const abschicken = (werte: SupStep4Data) => {
    const geprueft = kostenstellenListeSchema.safeParse(
      zeilen.map((zeile) => ({
        bezeichnung: zeile.bezeichnung,
        anteil: zahlOderNull(zeile.anteil),
      })),
    );
    if (!geprueft.success) {
      setSammelFehler("");
      setZeilenFehler(kostenstellenMeldungen(geprueft.error.issues));
      return;
    }
    setZeilenFehler([]);
    setSammelFehler("");
    onNext({
      ...(werte as unknown as Record<string, unknown>),
      kostenstellen: geprueft.data,
      /**
       * Die Alt-Spalten derselben Regel folgen lassen wie in der Route:
       * erste Zeile, sonst leer.
       *
       * Sie gehen zwar nicht mehr als Eingabe an den Server (die Route hat
       * sie aus der Feld-Whitelist genommen und leitet sie selbst ab) — aber
       * `handleNext` legt genau dieses Objekt auch in `formData` ab, und die
       * Zusammenfassung in Schritt 5 zeigt `data.kostenstelle` an, solange
       * keine Zeile da ist. Ohne diese zwei Zeilen stuende dort nach dem
       * Entfernen der letzten Zeile weiter die geloeschte Kostenstelle: Die
       * Person bestaetigte beim Absenden eine Angabe, die weder auf ihrem
       * Schirm noch in der Datenbank sein soll.
       *
       * Leerer String statt `null`: `modalitaetenFieldsSchema` in der Route
       * erwartet fuer `kostenstelle` einen String, ein `null` im Rumpf
       * ergaebe einen 400er "Validierungsfehler" an einem Feld, das die
       * Person gar nicht sieht.
       */
      kostenstelle: geprueft.data[0]?.bezeichnung ?? "",
      kostenstelleAnteil: geprueft.data[0]?.anteil ?? null,
    });
  };

  // Die Monatsangabe verschwindet mit dem Haken "Probezeit" – siehe
  // zahlenfelderUmschalter().
  const merkerProbezeit = useRef<FelderMerker>({ sichtbar: probezeitStart, werte: {} });
  const probezeitUmschalten = zahlenfelderUmschalter<SupStep4Data>(
    ["probezeitMonate"],
    merkerProbezeit,
    getValues,
    setValue,
  );

  return (
    <form
      onSubmit={handleSubmit(abschicken, () => setSammelFehler(SAMMEL_FEHLER))}
      className="space-y-5"
    >
      <div className="space-y-3 rounded-lg border border-border p-4">
        <div>
          <p className="text-sm font-medium text-foreground">Kostenstellen</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Das Gehalt kann auf mehrere Kostenstellen aufgeteilt werden. Sind
            Zeilen eingetragen, müssen ihre Anteile zusammen genau 100 % ergeben.
            Wenn die Kostenstelle noch nicht feststeht, lassen Sie die Tabelle
            leer.
          </p>
        </div>

        {zeilen.length > 0 && (
          <div className="space-y-2">
            {zeilen.map((zeile, i) => (
              <div
                key={i}
                className="grid gap-2 sm:grid-cols-[1fr_8rem_auto] sm:items-end"
              >
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    Kostenstelle {i + 1}
                  </label>
                  <input
                    type="text"
                    value={zeile.bezeichnung}
                    maxLength={MAX_LAENGE.kostenstelle}
                    placeholder="z.B. 4711"
                    onChange={(e) =>
                      setZeilen(
                        zeilen.map((z, x) =>
                          x === i ? { ...z, bezeichnung: e.target.value } : z,
                        ),
                      )
                    }
                    className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">
                    Anteil %
                  </label>
                  <input
                    type="number"
                    value={zeile.anteil}
                    step={0.01}
                    min={0}
                    max={100}
                    onChange={(e) =>
                      setZeilen(
                        zeilen.map((z, x) =>
                          x === i ? { ...z, anteil: e.target.value } : z,
                        ),
                      )
                    }
                    className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setZeilen(zeilen.filter((_, x) => x !== i))}
                  className="justify-self-start rounded-lg border border-border px-3 py-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 sm:justify-self-auto"
                >
                  Entfernen
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={grenzeErreicht}
            onClick={() => setZeilen([...zeilen, leereKostenstellenZeile()])}
            className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:text-muted-foreground"
          >
            + Kostenstelle hinzufügen
          </button>
          {/* Der Rundungsrest per Klick auf die letzte Zeile — sonst muesste
              man 33,33/33,33/33,34 von Hand ausrechnen. */}
          {zeilen.length > 0 && differenz !== 0 && (
            <button
              type="button"
              disabled={!restZuschlagbar}
              onClick={restZuschlagen}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:text-muted-foreground"
            >
              Rest der letzten Zeile zuschlagen
            </button>
          )}
        </div>

        {/* Die Grenze meldet das Formular, nicht erst der Server: Ein Knopf,
            der ohne Begruendung nicht mehr reagiert, ist keine Rueckmeldung. */}
        {grenzeErreicht && (
          <p className="text-xs text-muted-foreground">
            Sie haben {MAX_KOSTENSTELLEN_ZEILEN} Kostenstellen erfasst — mehr
            können wir über dieses Formular nicht entgegennehmen. Bitte sprechen
            Sie uns auf weitere an.
          </p>
        )}

        {/* Die laufende Summe. Stimmt sie nicht, steht hier woertlich der Satz
            aus der Pruefdatei — denselben bekommt die Person beim Absenden zu
            lesen, und derselbe kaeme vom Server. */}
        {zeilen.length > 0 &&
          (summenMeldung ? (
            <p className="text-sm font-medium text-destructive">{summenMeldung}</p>
          ) : (
            <p className="text-sm font-medium text-green-700">
              Summe: {prozentText(summe)} % — vollständig aufgeteilt.
            </p>
          ))}

        {zeilen.length > 0 && differenz !== 0 && !restZuschlagbar && (
          <p className="text-xs text-muted-foreground">
            Die letzte Zeile kann den Rest nicht tragen. Bitte passen Sie die
            Anteile von Hand an.
          </p>
        )}

        <div className="space-y-2 pt-1">
          <label className="text-sm font-medium text-foreground">
            Bemerkung zur Kostenstellen-Aufteilung
          </label>
          <textarea
            {...register("kostenstellenBemerkung")}
            rows={2}
            maxLength={MAX_LAENGE.kostenstellenBemerkung}
            placeholder="z.B. Aufteilung gilt ab dem zweiten Halbjahr"
            className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring"
          />
          <ZeichenZaehler
            wert={kostenstellenBemerkung}
            max={MAX_LAENGE.kostenstellenBemerkung}
          />
          {errors.kostenstellenBemerkung && (
            <p className="text-xs text-destructive">
              {errors.kostenstellenBemerkung.message}
            </p>
          )}
        </div>

        {zeilenFehler.length > 0 && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
            <p className="text-sm font-semibold text-destructive">
              Bitte prüfen Sie die Kostenstellen:
            </p>
            <ul className="mt-1 list-disc pl-5 text-xs text-destructive">
              {zeilenFehler.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-border bg-muted/50 p-4 space-y-3">
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            {...register("probezeit", {
              onChange: (e) => probezeitUmschalten(e.target.checked),
            })}
            className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
          />
          <span className="text-sm font-medium text-foreground">Probezeit</span>
        </label>
        {errors.probezeit && <p className="text-xs text-destructive">{errors.probezeit.message}</p>}
        {probezeit && (
          <div className="ml-7 space-y-2">
            <label className="text-xs text-muted-foreground">Dauer in Monaten</label>
            <input type="number" {...register("probezeitMonate", zahlenFeld)} min={0} max={12} className="w-24 rounded-lg border border-input bg-background px-4 py-2 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring" />
            {errors.probezeitMonate && <p className="text-xs text-destructive">{errors.probezeitMonate.message}</p>}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Urlaubstage pro Jahr</label>
        <input type="number" {...register("urlaubstageProJahr", zahlenFeld)} min={0} max={50} className="w-24 rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring" />
        {errors.urlaubstageProJahr && <p className="text-xs text-destructive">{errors.urlaubstageProJahr.message}</p>}
      </div>

      <div className="space-y-3 rounded-lg border border-border p-4">
        <label className="flex items-center gap-3">
          <input type="checkbox" {...register("masernschutzErforderlich")} className="h-4 w-4 rounded border-border text-primary focus:ring-primary" />
          <span className="text-sm font-medium text-foreground">Masernschutz erforderlich</span>
        </label>
        {errors.masernschutzErforderlich && <p className="text-xs text-destructive">{errors.masernschutzErforderlich.message}</p>}
        {masern && (
          <>
            <label className="ml-7 flex items-center gap-3">
              <input type="checkbox" {...register("masernschutzVorArbeitsbeginn")} className="h-4 w-4 rounded border-border text-primary focus:ring-primary" />
              <span className="text-sm text-foreground">Muss vor Arbeitsbeginn vorliegen</span>
            </label>
            {errors.masernschutzVorArbeitsbeginn && <p className="ml-7 text-xs text-destructive">{errors.masernschutzVorArbeitsbeginn.message}</p>}
          </>
        )}
      </div>

      <div className="rounded-lg border border-border bg-muted/50 p-4">
        <label className="flex items-center gap-3">
          <input type="checkbox" {...register("zeiterfassung")} className="h-4 w-4 rounded border-border text-primary focus:ring-primary" />
          <span className="text-sm font-medium text-foreground">Zeiterfassung erforderlich</span>
        </label>
        {errors.zeiterfassung && <p className="mt-2 text-xs text-destructive">{errors.zeiterfassung.message}</p>}
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Zusätzliche Vereinbarungen / Bemerkungen</label>
        <textarea {...register("zusatzvereinbarungen")} rows={4} maxLength={MAX_LAENGE.zusatzvereinbarungen} placeholder={zusatzPlatzhalter} className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring" />
        <ZeichenZaehler wert={zusatzvereinbarungen} max={MAX_LAENGE.zusatzvereinbarungen} />
        {errors.zusatzvereinbarungen && <p className="text-xs text-destructive">{errors.zusatzvereinbarungen.message}</p>}
      </div>

      {sammelFehler && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm font-medium text-destructive">
          {sammelFehler}
        </p>
      )}

      {/* Der Grund steht sichtbar ueber dem gesperrten Knopf (SchrittFuss) —
          ein Knopf, der ohne Erklaerung nicht reagiert, kommt im
          Personalbuero als „das Formular hängt" an. `abschicken` prueft die
          Summe zusaetzlich selbst (Enter im Feld). */}
      <SchrittFuss
        onZurueck={onBack}
        laedt={saving}
        sperrGrund={summeStimmt ? null : "Die Anteile der Kostenstellen müssen zusammen genau 100 % ergeben."}
      />
    </form>
  );
}
