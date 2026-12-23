"use client";

/**
 * Elternzeit-Antrag (vorläufig) — 5-Schritt-Formular
 *
 * Schritt 1: Persönliche Daten / Adresse
 * Schritt 2: Kind & Betreuungsabsicht
 * Schritt 3: Elternzeit-Zeitraeume (1-3 Abschnitte)
 * Schritt 4: Teilzeit waehrend Elternzeit
 * Schritt 5: DSGVO + Abschluss
 *
 * Feriensperrfrist-Warnung: nicht-blockierend, Pflichtbegruendung nur Beamte/PSI.
 *
 * UX-Umbau U5d.2 (Feinplan U5, Abschnitt 4.8): im `FormularRahmen` mit
 * `Fortschritt` und `SchrittFuss`; Pruefungen, Feriensperrfrist und Absenden
 * sind unveraendert (Charakterisierungstest `elternzeit-antrag-seite.test.tsx`).
 * Neu ist nur der sichtbare Sperrgrund unter „Weiter" (`offenePunkte`, dieselben
 * Bedingungen wie `canProceed`). Der Datenschutztext bleibt Wort fuer Wort
 * (Rechtstext, Aenderung nur nach Ruecksprache).
 */

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Feld } from "@/components/oeffentlich/feld";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { Fortschritt } from "@/components/oeffentlich/fortschritt";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { SchrittFuss } from "@/components/oeffentlich/schritt-fuss";
import { Button } from "@/components/ui/button";
import { Hinweis } from "@/components/ui/hinweis";
import { FELD_KLASSE } from "@/components/ui/textfeld";
import type { ElternzeitAntragData } from "./page";

interface AbschnittInput {
  abschnittNr: number;
  von: string;
  bis: string;
  uebertragung3bis8: boolean;
  teilzeit: boolean;
  teilzeitStunden: number | null;
  ferienBegruendung: string;
}

interface FormState {
  // Schritt 1
  adresseStrasse: string;
  adressePlz: string;
  adresseOrt: string;
  dienstbezeichnung: string;
  schulnummer: string;
  // Schritt 2
  betreuungsabsicht: string;
  gleichzeitigeEZ: boolean;
  // Schritt 3
  abschnitte: AbschnittInput[];
  // Schritt 5
  dsgvoEinwilligung: boolean;
}

const STEP_LABELS = ["Persönliche Daten", "Kind & Betreuung", "Elternzeit-Zeiträume", "Teilzeit", "Abschluss"];

export function ElternzeitAntragForm({ token, initialData }: { token: string; initialData: ElternzeitAntragData }) {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Bei jedem Schrittwechsel nach oben — „Weiter“ steht in der klebenden
  // Fussleiste und laesst sich druecken, ohne ans Ende zu rollen.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const [form, setForm] = useState<FormState>({
    adresseStrasse: "",
    adressePlz: "",
    adresseOrt: "",
    dienstbezeichnung: "",
    schulnummer: "",
    betreuungsabsicht: "",
    gleichzeitigeEZ: false,
    abschnitte: [
      {
        abschnittNr: 1,
        von: "",
        bis: "",
        uebertragung3bis8: false,
        teilzeit: false,
        teilzeitStunden: null,
        ferienBegruendung: "",
      },
    ],
    dsgvoEinwilligung: false,
  });

  // Feriensperrfrist-Check (lokal, für Vorschau-Warnung)
  const ferienWarnungen = useMemo(() => {
    const warnungen: { abschnittNr: number; bezeichnung: string; hinweis: string }[] = [];
    for (const a of form.abschnitte) {
      if (!a.von || !a.bis) continue;
      const von = new Date(a.von);
      const bis = new Date(a.bis);
      for (const f of initialData.schulferien) {
        const fVon = new Date(f.von);
        const fBis = new Date(f.bis);
        const wochen = f.ferienTyp === "SOMMER" ? 6 : 2;
        const sperrVon = new Date(fVon);
        sperrVon.setDate(sperrVon.getDate() - wochen * 7);
        const sperrBis = new Date(fBis);
        sperrBis.setDate(sperrBis.getDate() + wochen * 7);
        const inSperr = (von >= sperrVon && von <= sperrBis) || (bis >= sperrVon && bis <= sperrBis);
        if (inSperr) {
          warnungen.push({
            abschnittNr: a.abschnittNr,
            bezeichnung: f.bezeichnung,
            hinweis: `Liegt in der Sperrzone der ${f.bezeichnung} (§ 11 FrUrlV NRW)`,
          });
        }
      }
    }
    return warnungen;
  }, [form.abschnitte, initialData.schulferien]);

  function updateAbschnitt(idx: number, patch: Partial<AbschnittInput>) {
    setForm((f) => ({
      ...f,
      abschnitte: f.abschnitte.map((a, i) => (i === idx ? { ...a, ...patch } : a)),
    }));
  }

  function addAbschnitt() {
    if (form.abschnitte.length >= 3) return;
    setForm((f) => ({
      ...f,
      abschnitte: [
        ...f.abschnitte,
        {
          abschnittNr: f.abschnitte.length + 1,
          von: "",
          bis: "",
          uebertragung3bis8: false,
          teilzeit: false,
          teilzeitStunden: null,
          ferienBegruendung: "",
        },
      ],
    }));
  }

  function removeAbschnitt(idx: number) {
    setForm((f) => ({
      ...f,
      abschnitte: f.abschnitte.filter((_, i) => i !== idx).map((a, i) => ({ ...a, abschnittNr: i + 1 })),
    }));
  }

  function canProceed(): boolean {
    if (step === 1) {
      return !!(form.adresseStrasse && form.adressePlz.match(/^\d{5}$/) && form.adresseOrt && form.dienstbezeichnung);
    }
    if (step === 2) {
      return form.betreuungsabsicht.trim().length >= 10;
    }
    if (step === 3) {
      return form.abschnitte.every((a) => a.von && a.bis && new Date(a.bis) >= new Date(a.von));
    }
    if (step === 4) {
      return form.abschnitte.every((a) => !a.teilzeit || (a.teilzeitStunden && a.teilzeitStunden <= 32));
    }
    if (step === 5) return form.dsgvoEinwilligung;
    return true;
  }

  /**
   * Was „Weiter" noch festhaelt — in Worten, mit denselben Bedingungen wie
   * `canProceed` (nur zur Anzeige; entschieden wird dort).
   */
  function offenePunkte(): string[] {
    if (step === 1) {
      return [
        !form.adresseStrasse && "Straße + Hausnummer",
        !form.adressePlz.match(/^\d{5}$/) && "PLZ (5 Ziffern)",
        !form.adresseOrt && "Ort",
        !form.dienstbezeichnung && "Dienst-/Tarifbezeichnung",
      ].filter((p): p is string => !!p);
    }
    if (step === 2) {
      return form.betreuungsabsicht.trim().length >= 10 ? [] : ["Erklärung zur Betreuungsabsicht (mind. 10 Zeichen)"];
    }
    if (step === 3) {
      return form.abschnitte.flatMap((a) => {
        if (!a.von || !a.bis) return [`Zeitraum in Abschnitt ${a.abschnittNr}`];
        if (new Date(a.bis) < new Date(a.von)) return [`Zeitraum in Abschnitt ${a.abschnittNr} (Bis liegt vor Von)`];
        return [];
      });
    }
    if (step === 4) {
      return form.abschnitte
        .filter((a) => a.teilzeit && !(a.teilzeitStunden && a.teilzeitStunden <= 32))
        .map((a) => `Stunden/Woche in Abschnitt ${a.abschnittNr} (höchstens 32)`);
    }
    if (step === 5) return form.dsgvoEinwilligung ? [] : ["Einwilligung zum Datenschutz"];
    return [];
  }

  async function handleSubmit() {
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        adresseStrasse: form.adresseStrasse,
        adressePlz: form.adressePlz,
        adresseOrt: form.adresseOrt,
        dienstbezeichnung: form.dienstbezeichnung,
        schulnummer: form.schulnummer || null,
        betreuungsabsicht: form.betreuungsabsicht,
        gleichzeitigeEZ: form.gleichzeitigeEZ,
        abschnitte: form.abschnitte.map((a) => ({
          abschnittNr: a.abschnittNr,
          von: a.von,
          bis: a.bis,
          uebertragung3bis8: a.uebertragung3bis8,
          teilzeit: a.teilzeit,
          teilzeitStunden: a.teilzeit ? a.teilzeitStunden : null,
          ferienBegruendung: a.ferienBegruendung || null,
        })),
        dsgvoEinwilligung: form.dsgvoEinwilligung,
      };
      const res = await fetch(`/api/elternzeit-antrag/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const j = await res.json();
        setError(j.error || "Fehler beim Absenden.");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("Verbindungsfehler. Bitte versuchen Sie es erneut.");
    } finally {
      setSubmitting(false);
    }
  }

  // „Weiter" ist der Absendeknopf des Formulars; im letzten Schritt sendet er.
  function weiter(e: FormEvent) {
    e.preventDefault();
    if (!canProceed() || submitting) return;
    if (step < 5) setStep(step + 1);
    else handleSubmit();
  }

  if (submitted) {
    return (
      <LinkZustand
        titel="Antrag auf Elternzeit"
        unterzeile={initialData.organizationName}
        art="fertig"
        ueberschrift="Antrag eingereicht"
      >
        Vielen Dank! Ihr vorläufiger Elternzeit-Antrag ist bei der Personalabteilung eingegangen. Sie erhalten in Kürze
        die vorläufige Genehmigung.
      </LinkZustand>
    );
  }

  const offen = canProceed() ? [] : offenePunkte();
  const sperrGrund = canProceed()
    ? null
    : `Noch offen: ${offen.length ? offen.join(", ") : "Angaben in diesem Schritt"}`;

  return (
    <FormularRahmen
      titel="Antrag auf Elternzeit"
      unterzeile={initialData.organizationName}
      kopfZusatz={
        <span className="text-xs font-medium text-ink-2">
          Vorgang <span className="font-mono">{initialData.displayId}</span>
        </span>
      }
    >
      <h1 className="text-2xl font-semibold text-ink wrap-break-word">Antrag auf Elternzeit (vorläufig)</h1>
      <p className="mt-1 mb-6 text-sm text-ink-2">
        {initialData.employeeName} — {initialData.geschlecht === "MUTTER" ? "Mutter" : "Vater"} —{" "}
        {initialData.kindNummer}. Kind
      </p>

      <Fortschritt schritte={STEP_LABELS.map((titel) => ({ titel }))} aktuell={step - 1} erreicht={step - 1} />

      {/* Fehler des letzten Absendeversuchs — angesagt, weil er nach dem Klick
          erscheint; er bleibt bis zum naechsten Absenden (wie vorher). */}
      {error && (
        <Hinweis ton="critical" titel="Das hat nicht geklappt" ansagen className="mb-4">
          {error}
        </Hinweis>
      )}

      <form onSubmit={weiter} noValidate className="rounded-xl bg-card ring-1 ring-hairline">
        <div className="border-b border-hairline px-4 py-4 sm:px-6">
          <h2 className="text-lg font-semibold text-ink wrap-break-word">{STEP_LABELS[step - 1]}</h2>
        </div>

        <div className="p-4 sm:p-6">
          {/* Schritt 1 */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="rounded-lg bg-surface px-4 py-3 text-sm">
                <p className="font-medium text-ink">{initialData.employeeName}</p>
                {initialData.employeePersonalNr && (
                  <p className="text-xs text-ink-2">Personalnummer: {initialData.employeePersonalNr}</p>
                )}
              </div>
              <FeldRaster>
                <Feld label="Straße + Hausnummer" pflicht>
                  {(p) => (
                    <input
                      {...p}
                      type="text"
                      autoComplete="street-address"
                      value={form.adresseStrasse}
                      onChange={(e) => setForm({ ...form, adresseStrasse: e.target.value })}
                      className={FELD_KLASSE}
                    />
                  )}
                </Feld>
                <Feld label="PLZ" pflicht>
                  {(p) => (
                    <input
                      {...p}
                      type="text"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      value={form.adressePlz}
                      onChange={(e) => setForm({ ...form, adressePlz: e.target.value })}
                      className={FELD_KLASSE}
                      maxLength={5}
                    />
                  )}
                </Feld>
                <Feld label="Ort" pflicht>
                  {(p) => (
                    <input
                      {...p}
                      type="text"
                      autoComplete="address-level2"
                      value={form.adresseOrt}
                      onChange={(e) => setForm({ ...form, adresseOrt: e.target.value })}
                      className={FELD_KLASSE}
                    />
                  )}
                </Feld>
                <Feld label="Dienst-/Tarifbezeichnung" pflicht>
                  {(p) => (
                    <input
                      {...p}
                      type="text"
                      value={form.dienstbezeichnung}
                      onChange={(e) => setForm({ ...form, dienstbezeichnung: e.target.value })}
                      placeholder="z.B. L EG 13 TV-L oder Studienrätin"
                      className={FELD_KLASSE}
                    />
                  )}
                </Feld>
                <Feld label="Schulnummer (optional)">
                  {(p) => (
                    <input
                      {...p}
                      type="text"
                      value={form.schulnummer}
                      onChange={(e) => setForm({ ...form, schulnummer: e.target.value })}
                      className={FELD_KLASSE}
                    />
                  )}
                </Feld>
              </FeldRaster>
            </div>
          )}

          {/* Schritt 2 */}
          {step === 2 && (
            <div className="space-y-6">
              <Feld label="Erklärung zur Betreuungsabsicht" pflicht>
                {(p) => (
                  <textarea
                    {...p}
                    value={form.betreuungsabsicht}
                    onChange={(e) => setForm({ ...form, betreuungsabsicht: e.target.value })}
                    rows={4}
                    placeholder="Bitte erläutern Sie kurz, dass Sie Ihr Kind in dieser Zeit selbst betreuen werden."
                    className={`${FELD_KLASSE} resize-none`}
                  />
                )}
              </Feld>
              <fieldset className="min-w-0">
                <legend className="mb-2 text-sm font-semibold text-ink wrap-break-word">
                  Nimmt der/die andere Elternteil gleichzeitig Elternzeit?
                </legend>
                <div className="flex gap-6">
                  <Wahl>
                    <input
                      type="radio"
                      name="gleichzeitigeEZ"
                      checked={!form.gleichzeitigeEZ}
                      onChange={() => setForm({ ...form, gleichzeitigeEZ: false })}
                      className="h-4 w-4 accent-action"
                    />
                    Nein
                  </Wahl>
                  <Wahl>
                    <input
                      type="radio"
                      name="gleichzeitigeEZ"
                      checked={form.gleichzeitigeEZ}
                      onChange={() => setForm({ ...form, gleichzeitigeEZ: true })}
                      className="h-4 w-4 accent-action"
                    />
                    Ja
                  </Wahl>
                </div>
              </fieldset>
            </div>
          )}

          {/* Schritt 3 */}
          {step === 3 && (
            <div className="space-y-4">
              {form.abschnitte.map((a, idx) => {
                const warns = ferienWarnungen.filter((w) => w.abschnittNr === a.abschnittNr);
                return (
                  // Die Legende muss das erste Kind sein, sonst benennt sie die
                  // Gruppe nicht; `float-left` holt sie aus dem Rand in den Inhalt.
                  <fieldset
                    key={idx}
                    className="min-w-0 rounded-lg p-4 ring-1 ring-hairline"
                    data-abschnitt={a.abschnittNr}
                  >
                    <legend className="float-left py-1.5 text-sm font-semibold text-ink">
                      Abschnitt {a.abschnittNr}
                    </legend>
                    {form.abschnitte.length > 1 && (
                      <div className="flex justify-end">
                        <Button
                          variante="ghost"
                          groesse="sm"
                          onClick={() => removeAbschnitt(idx)}
                          aria-label={`Abschnitt ${a.abschnittNr} entfernen`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          Entfernen
                        </Button>
                      </div>
                    )}
                    <div className="clear-left space-y-4 pt-3">
                      <FeldRaster>
                        <Feld label="Von" pflicht>
                          {(p) => (
                            <input
                              {...p}
                              type="date"
                              value={a.von}
                              onChange={(e) => updateAbschnitt(idx, { von: e.target.value })}
                              className={FELD_KLASSE}
                            />
                          )}
                        </Feld>
                        <Feld label="Bis" pflicht>
                          {(p) => (
                            <input
                              {...p}
                              type="date"
                              value={a.bis}
                              onChange={(e) => updateAbschnitt(idx, { bis: e.target.value })}
                              className={FELD_KLASSE}
                            />
                          )}
                        </Feld>
                      </FeldRaster>
                      <Wahl>
                        <input
                          type="checkbox"
                          checked={a.uebertragung3bis8}
                          onChange={(e) => updateAbschnitt(idx, { uebertragung3bis8: e.target.checked })}
                          className="h-4 w-4 accent-action"
                        />
                        Übertragung auf 3.–8. Lebensjahr (AG-Zustimmung erforderlich)
                      </Wahl>

                      {warns.length > 0 && (
                        <Hinweis ton="wait" titel="Feriensperrfrist-Hinweis" ebene={3}>
                          <ul className="list-disc pl-4">
                            {warns.map((w, i) => (
                              <li key={i}>{w.hinweis}</li>
                            ))}
                          </ul>
                        </Hinweis>
                      )}
                      {warns.length > 0 && initialData.ferienBegruendungPflicht && (
                        <Feld label="Begründung zur Feriensperrfrist">
                          {(p) => (
                            <textarea
                              {...p}
                              value={a.ferienBegruendung}
                              onChange={(e) => updateAbschnitt(idx, { ferienBegruendung: e.target.value })}
                              placeholder="Pflicht (Beamte/PSI): sachgerechte Begründung gem. § 11 FrUrlV NRW"
                              rows={2}
                              className={`${FELD_KLASSE} resize-none`}
                            />
                          )}
                        </Feld>
                      )}
                    </div>
                  </fieldset>
                );
              })}
              {form.abschnitte.length < 3 && (
                <Button variante="secondary" onClick={addAbschnitt} className="w-full">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Weiteren Abschnitt hinzufügen (max. 3)
                </Button>
              )}
            </div>
          )}

          {/* Schritt 4 */}
          {step === 4 && (
            <div className="space-y-4">
              <p className="text-sm text-ink-2">
                Sie können während der Elternzeit in Teilzeit arbeiten (max. 32 Stunden/Woche, § 15 Abs. 7 BEEG). Bei
                Wunsch nach Teilzeit ist ein separater Antrag erforderlich.
              </p>
              {form.abschnitte.map((a, idx) => (
                <fieldset key={idx} className="min-w-0 rounded-lg p-4 ring-1 ring-hairline">
                  <legend className="float-left py-1.5 text-sm font-semibold text-ink">
                    Abschnitt {a.abschnittNr}
                  </legend>
                  <div className="clear-left space-y-4 pt-1">
                    <Wahl>
                      <input
                        type="checkbox"
                        checked={a.teilzeit}
                        onChange={(e) =>
                          updateAbschnitt(idx, {
                            teilzeit: e.target.checked,
                            teilzeitStunden: e.target.checked ? a.teilzeitStunden : null,
                          })
                        }
                        className="h-4 w-4 accent-action"
                      />
                      Teilzeit während dieses Abschnitts gewünscht
                    </Wahl>
                    {a.teilzeit && (
                      <Feld label="Stunden/Woche (max. 32)" pflicht className="sm:max-w-xs">
                        {(p) => (
                          <input
                            {...p}
                            type="number"
                            step={0.5}
                            min={0}
                            max={32}
                            value={a.teilzeitStunden ?? ""}
                            onChange={(e) =>
                              updateAbschnitt(idx, {
                                teilzeitStunden: e.target.value ? parseFloat(e.target.value) : null,
                              })
                            }
                            className={FELD_KLASSE}
                          />
                        )}
                      </Feld>
                    )}
                  </div>
                </fieldset>
              ))}
            </div>
          )}

          {/* Schritt 5 */}
          {step === 5 && (
            <div className="space-y-4">
              <div className="rounded-lg bg-surface px-4 py-3 text-sm">
                <h3 className="font-medium text-ink">Zusammenfassung</h3>
                <p className="mt-1 text-xs text-ink-2">
                  {form.abschnitte.length} Abschnitt(e), {form.abschnitte.filter((a) => a.teilzeit).length} mit Teilzeit
                </p>
              </div>
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.dsgvoEinwilligung}
                  onChange={(e) => setForm({ ...form, dsgvoEinwilligung: e.target.checked })}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-action"
                />
                <span className="text-ink-2">
                  Ich willige in die Verarbeitung meiner personenbezogenen Daten gemäß DSGVO durch die
                  CREDO-Schultraegergruppe zur Bearbeitung meines Elternzeit-Antrags ein. Die Daten werden
                  ausschliesslich für den genannten Zweck verwendet und nach Ablauf der gesetzlichen
                  Aufbewahrungsfristen geloescht.
                </span>
              </label>
            </div>
          )}

          <SchrittFuss
            onZurueck={step > 1 ? () => setStep(step - 1) : undefined}
            weiterText={step < 5 ? "Weiter" : submitting ? "Wird gesendet..." : "Antrag absenden"}
            laedt={submitting}
            sperrGrund={sperrGrund}
          />
        </div>
      </form>
    </FormularRahmen>
  );
}

function FeldRaster({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}

/** Ankreuzfeld bzw. Auswahlknopf mit Beschriftung, 44 px hoch. */
function Wahl({ children }: { children: ReactNode }) {
  return <label className="flex min-h-11 items-center gap-3 text-sm text-ink">{children}</label>;
}
