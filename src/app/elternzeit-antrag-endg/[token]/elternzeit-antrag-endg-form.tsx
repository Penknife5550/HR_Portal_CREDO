"use client";

/**
 * Elternzeit-Antrag (endgültig) — 3-Schritt-Formular (Phase 2)
 *
 * Schritt 1: Kind-Daten (Name, Geburtsdatum, Geschlecht, Fruehgeburt, Mehrlinge)
 * Schritt 2: Geburtsurkunde-Upload (PDF/JPG/PNG, max 10 MB)
 * Schritt 3: Bestaetigung + DSGVO + Absenden
 *
 * Single-Use Schutz im Backend, mehrfacher Datei-Upload erlaubt.
 *
 * UX-Umbau U5d.2 (Feinplan U5, Abschnitt 4.8): im `FormularRahmen` mit
 * `Fortschritt` und `SchrittFuss`; Hochladen, Pruefungen und Absenden sind
 * unveraendert (Charakterisierungstest `elternzeit-antrag-endg-seite.test.tsx`).
 * Neu: Beschriftungen sind mit ihren Feldern verknuepft (vorher nicht),
 * sichtbarer Sperrgrund unter „Weiter", Stand des Hochladens wird angesagt,
 * Geburtsdatum der Zusammenfassung in deutscher Schreibweise. Die beiden
 * Erklaerungen am Schluss bleiben Wort fuer Wort (Aenderung nur nach
 * Ruecksprache).
 */

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Upload } from "lucide-react";
import { DateiAblage } from "@/components/oeffentlich/datei-ablage";
import { DATEI_KNOPF } from "@/components/oeffentlich/datei-knopf";
import { Feld } from "@/components/oeffentlich/feld";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { Fortschritt } from "@/components/oeffentlich/fortschritt";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { SchrittFuss } from "@/components/oeffentlich/schritt-fuss";
import { Hinweis } from "@/components/ui/hinweis";
import { Statuspille } from "@/components/ui/statuspille";
import { FELD_KLASSE } from "@/components/ui/textfeld";
import { formatDatumDE } from "@/lib/format";
import type { ElternzeitAntragEndgData } from "./page";

const STEP_LABELS = ["Kind-Daten", "Geburtsurkunde", "Abschluss"];

/** Ueberschrift je Schritt (vorher im Inhalt, jetzt im Kopf der Karte). */
const SCHRITT_UEBERSCHRIFT = ["Angaben zum Kind", "Geburtsurkunde hochladen", "Bestätigung & Absenden"];

interface FormState {
  kindName: string;
  kindGeburtsdatum: string;
  kindGeschlecht: "TOCHTER" | "SOHN" | "";
  fruehgeburt: boolean;
  mehrlinge: boolean;
  bestaetigungAngabenKorrekt: boolean;
  dsgvoEinwilligung: boolean;
}

export function ElternzeitAntragEndgForm({
  token,
  initialData,
}: {
  token: string;
  initialData: ElternzeitAntragEndgData;
}) {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(initialData.geburtsurkundeBereitsHochgeladen);
  const [uploadFilename, setUploadFilename] = useState<string | null>(null);

  // Bei jedem Schrittwechsel nach oben — „Weiter“ steht in der klebenden
  // Fussleiste und laesst sich druecken, ohne ans Ende zu rollen.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const [form, setForm] = useState<FormState>({
    kindName: initialData.kindName ?? "",
    kindGeburtsdatum: initialData.kindGeburtsdatum ?? "",
    kindGeschlecht: initialData.kindGeschlecht ?? "",
    fruehgeburt: initialData.fruehgeburt,
    mehrlinge: initialData.mehrlinge,
    bestaetigungAngabenKorrekt: false,
    dsgvoEinwilligung: false,
  });

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  // Auswahl ueber das Feld und Ablage auf dem Knopf gehen denselben Weg.
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    void dateiHochladen(file);
  };

  const dateiHochladen = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/elternzeit-antrag-endg/${token}/upload`, {
        method: "POST",
        body: fd,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setError(err.error || "Upload fehlgeschlagen");
        return;
      }
      setUploadSuccess(true);
      setUploadFilename(file.name);
    } catch {
      setError("Verbindungsfehler beim Upload");
    } finally {
      setUploading(false);
    }
  };

  const canNext = (): boolean => {
    if (step === 1) {
      return Boolean(
        form.kindName.trim() &&
          form.kindGeburtsdatum &&
          (form.kindGeschlecht === "TOCHTER" || form.kindGeschlecht === "SOHN"),
      );
    }
    if (step === 2) return uploadSuccess;
    if (step === 3) {
      return form.bestaetigungAngabenKorrekt && form.dsgvoEinwilligung;
    }
    return true;
  };

  /**
   * Was „Weiter" noch festhaelt — in Worten, mit denselben Bedingungen wie
   * `canNext` (nur zur Anzeige; entschieden wird dort).
   */
  const offenePunkte = (): string[] => {
    if (step === 1) {
      return [
        !form.kindName.trim() && "Vorname des Kindes",
        !form.kindGeburtsdatum && "Geburtsdatum",
        !(form.kindGeschlecht === "TOCHTER" || form.kindGeschlecht === "SOHN") && "Geschlecht",
      ].filter((p): p is string => !!p);
    }
    if (step === 2) return uploadSuccess ? [] : ["Geburtsurkunde"];
    if (step === 3) {
      return [
        !form.bestaetigungAngabenKorrekt && "Bestätigung der Angaben",
        !form.dsgvoEinwilligung && "Einwilligung zum Datenschutz",
      ].filter((p): p is string => !!p);
    }
    return [];
  };

  const handleSubmit = async () => {
    if (!canNext()) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/elternzeit-antrag-endg/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kindName: form.kindName.trim(),
          kindGeburtsdatum: form.kindGeburtsdatum,
          kindGeschlecht: form.kindGeschlecht,
          fruehgeburt: form.fruehgeburt,
          mehrlinge: form.mehrlinge,
          geburtsurkundeHochgeladen: true,
          dsgvoEinwilligung: form.dsgvoEinwilligung,
          bestaetigungAngabenKorrekt: form.bestaetigungAngabenKorrekt,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setError(err.error || "Antrag konnte nicht abgesendet werden");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("Verbindungsfehler beim Absenden");
    } finally {
      setSubmitting(false);
    }
  };

  // „Weiter" ist der Absendeknopf des Formulars; im letzten Schritt sendet er.
  const weiter = (e: FormEvent) => {
    e.preventDefault();
    if (!canNext() || submitting) return;
    if (step < 3) setStep(step + 1);
    else handleSubmit();
  };

  if (submitted) {
    return (
      <LinkZustand
        titel="Elternzeit: endgültiger Antrag"
        unterzeile={initialData.organizationName}
        art="fertig"
        ueberschrift="Antrag erfolgreich abgesendet"
      >
        Vielen Dank! Wir haben Ihren endgültigen Elternzeit-Antrag und die Geburtsurkunde erhalten. Sie erhalten
        in Kürze eine Bestätigung der Personalabteilung.
      </LinkZustand>
    );
  }

  const offen = canNext() ? [] : offenePunkte();
  const sperrGrund = canNext() ? null : `Noch offen: ${offen.length ? offen.join(", ") : "Angaben in diesem Schritt"}`;

  return (
    <FormularRahmen
      titel="Elternzeit: endgültiger Antrag"
      unterzeile={initialData.organizationName}
      kopfZusatz={
        <span className="text-xs font-medium text-ink-2">
          Vorgang <span className="font-mono">{initialData.displayId}</span>
        </span>
      }
    >
      <h1 className="text-2xl font-semibold text-ink wrap-break-word">Endgültiger Elternzeit-Antrag</h1>
      <p className="mt-1 mb-6 text-sm text-ink-2">
        {initialData.employeeName} · {initialData.organizationName}
      </p>

      <Fortschritt schritte={STEP_LABELS.map((titel) => ({ titel }))} aktuell={step - 1} erreicht={step - 1} />

      {/* Fehler des letzten Hochlade- oder Absendeversuchs — angesagt; er bleibt
          bis zum naechsten Versuch (wie vorher). */}
      {error && (
        <Hinweis ton="critical" titel="Das hat nicht geklappt" ansagen className="mb-4">
          {error}
        </Hinweis>
      )}

      <form onSubmit={weiter} noValidate className="rounded-xl bg-card ring-1 ring-hairline">
        <div className="border-b border-hairline px-4 py-4 sm:px-6">
          <h2 className="text-lg font-semibold text-ink wrap-break-word">{SCHRITT_UEBERSCHRIFT[step - 1]}</h2>
        </div>

        <div className="p-4 sm:p-6">
          {/* Schritt 1: Kind-Daten */}
          {step === 1 && (
            <div className="space-y-4">
              <p className="text-sm text-ink-2">
                Bitte geben Sie die endgültigen Daten Ihres Kindes ein. Falls die Personalabteilung bereits Daten
                hinterlegt hat, können Sie diese hier korrigieren.
              </p>
              <Feld label="Vorname des Kindes" pflicht>
                {(p) => (
                  <input
                    {...p}
                    type="text"
                    value={form.kindName}
                    onChange={(e) => update("kindName", e.target.value)}
                    className={FELD_KLASSE}
                  />
                )}
              </Feld>
              <div className="grid gap-4 sm:grid-cols-2">
                <Feld label="Geburtsdatum" pflicht>
                  {(p) => (
                    <input
                      {...p}
                      type="date"
                      value={form.kindGeburtsdatum}
                      onChange={(e) => update("kindGeburtsdatum", e.target.value)}
                      className={FELD_KLASSE}
                    />
                  )}
                </Feld>
                <Feld label="Geschlecht" pflicht>
                  {(p) => (
                    <select
                      {...p}
                      value={form.kindGeschlecht}
                      onChange={(e) => update("kindGeschlecht", e.target.value as FormState["kindGeschlecht"])}
                      className={FELD_KLASSE}
                    >
                      <option value="">Bitte wählen</option>
                      <option value="TOCHTER">Tochter</option>
                      <option value="SOHN">Sohn</option>
                    </select>
                  )}
                </Feld>
              </div>
              <div>
                <Wahl>
                  <input
                    type="checkbox"
                    checked={form.fruehgeburt}
                    onChange={(e) => update("fruehgeburt", e.target.checked)}
                    className="h-4 w-4 shrink-0 accent-action"
                  />
                  Frühgeburt (vor der 37. SSW)
                </Wahl>
                <Wahl>
                  <input
                    type="checkbox"
                    checked={form.mehrlinge}
                    onChange={(e) => update("mehrlinge", e.target.checked)}
                    className="h-4 w-4 shrink-0 accent-action"
                  />
                  Mehrlingsgeburt (Zwillinge / Drillinge)
                </Wahl>
              </div>
            </div>
          )}

          {/* Schritt 2: Geburtsurkunde-Upload */}
          {step === 2 && (
            <div className="space-y-4">
              <p className="text-sm text-ink-2">
                Bitte laden Sie eine Kopie der Geburtsurkunde hoch. Erlaubte Formate: PDF, JPG, PNG, WebP. Maximale
                Größe: 10 MB.
              </p>

              <DateiAblage
                gesperrt={uploading}
                onDateien={(dateien) => void dateiHochladen(dateien[0])}
                className="relative rounded-lg bg-surface p-4"
              >
                <input
                  id="geburtsurkunde-datei"
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="peer sr-only bottom-0 left-0"
                />
                <label htmlFor="geburtsurkunde-datei" className={DATEI_KNOPF}>
                  <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {uploadSuccess ? "Andere Datei wählen" : "Geburtsurkunde wählen"}
                </label>
                {/* Stand des Hochladens: immer im DOM und nie verborgen, damit er
                    angesagt wird; Abstand nur mit Inhalt. */}
                <div role="status" className="text-sm text-ink-2 not-empty:mt-3">
                  {uploading && <p>Wird hochgeladen...</p>}
                  {uploadSuccess && !uploading && (
                    <Statuspille ton="ok">
                      Hochgeladen
                      {uploadFilename ? `: ${uploadFilename}` : ""}
                    </Statuspille>
                  )}
                </div>
              </DateiAblage>

              <p className="text-xs text-ink-2">
                Sie können die Datei jederzeit ersetzen, solange Sie den Antrag noch nicht abgesendet haben.
              </p>
            </div>
          )}

          {/* Schritt 3: Abschluss */}
          {step === 3 && (
            <div className="space-y-4">
              <section aria-labelledby="zusammenfassung-titel" className="rounded-lg bg-surface px-4 py-3">
                <h3 id="zusammenfassung-titel" className="text-sm font-medium text-ink">
                  Zusammenfassung
                </h3>
                <dl className="mt-2 divide-y divide-hairline text-sm">
                  <Angabe label="Kind">{form.kindName}</Angabe>
                  <Angabe label="Geburtsdatum">{formatDatumDE(form.kindGeburtsdatum)}</Angabe>
                  <Angabe label="Geschlecht">{form.kindGeschlecht === "TOCHTER" ? "Tochter" : "Sohn"}</Angabe>
                  <Angabe label="Geburtsurkunde">{uploadSuccess ? "Hochgeladen" : "Fehlt"}</Angabe>
                </dl>
              </section>

              <label className="flex items-start gap-3 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={form.bestaetigungAngabenKorrekt}
                  onChange={(e) => update("bestaetigungAngabenKorrekt", e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-action"
                />
                <span>
                  Ich bestaetige, dass meine Angaben vollstaendig und
                  wahrheitsgemaess sind.
                </span>
              </label>
              <label className="flex items-start gap-3 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={form.dsgvoEinwilligung}
                  onChange={(e) => update("dsgvoEinwilligung", e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-action"
                />
                <span>
                  Ich willige in die Verarbeitung meiner personenbezogenen
                  Daten gemäß DSGVO zur Bearbeitung des Elternzeit-Antrags ein.
                </span>
              </label>
            </div>
          )}

          <SchrittFuss
            onZurueck={step > 1 ? () => setStep(step - 1) : undefined}
            weiterText={step < 3 ? "Weiter" : submitting ? "Wird abgesendet..." : "Antrag absenden"}
            laedt={submitting}
            sperrGrund={sperrGrund}
          />
        </div>
      </form>
    </FormularRahmen>
  );
}

/** Ankreuzfeld mit Beschriftung, 44 px hoch. */
function Wahl({ children }: { children: ReactNode }) {
  return <label className="flex min-h-11 items-center gap-3 text-sm text-ink">{children}</label>;
}

function Angabe({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1.5">
      <dt className="text-ink-2">{label}</dt>
      <dd className="text-right font-medium text-ink wrap-anywhere">{children}</dd>
    </div>
  );
}
