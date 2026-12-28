"use client";

/**
 * Oeffentliche Seite (Magic-Link): Vorgesetzte:r ENTSCHEIDET ueber die Uebernahme
 * und erfasst bei Ja die neuen Vertragsdaten (Strang A). Kein Login.
 * GET laedt (inkl. mandantenspezifischer Feld-Konfiguration), PUT speichert
 * zwischen, POST sendet die Rueckmeldung verbindlich ab.
 *
 * Welche Felder sichtbar/Pflicht sind und ihre Labels kommen pro Mandant aus
 * `fieldConfig` (Admin: /mandanten/[id]/vertragsende-config).
 *
 * UX-Umbau U5d.3 (Feinplan U5, Abschnitt 4.8): Entscheidung und Vorstand-Frage
 * als Auswahlgruppen (vorher Knoepfe ohne hoerbare Auswahl), jedes Feld mit
 * `Feld` (verknuepfte Beschriftung, Pflichtstern nach der Konfiguration),
 * Hinweise als `ZeilenHinweis`, Meldungen ueber den Knoepfen (Fehler als
 * angesagter `Hinweis`, „Zwischengespeichert." als Statusmeldung), Knoepfe aus
 * dem Baustein, Datum ueber `formatDatumDE`. Laden, Nutzlast, Pruefungen und
 * Aufrufe sind unveraendert (Charakterisierungstest
 * `vertrag-formular-seite.test.tsx`).
 */

import { useCallback, useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { ContractEndFieldHelper, type ContractEndFieldConfig } from "@/lib/contract-end-fields";
import {
  STELLENBEZEICHNUNG_MAX_LAENGE,
  alsEinzeiligeStellenbezeichnung,
} from "@/lib/stellenbezeichnung";
import { auswahlZeile } from "@/components/oeffentlich/auswahl-zeile";
import { Feld, type FeldEigenschaften } from "@/components/oeffentlich/feld";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { Button } from "@/components/ui/button";
import { BestaetigungsDialog } from "@/components/ui/dialog";
import { Hinweis } from "@/components/ui/hinweis";
import { FELD_KLASSE } from "@/components/ui/textfeld";
import { ZeilenHinweis } from "@/components/ui/zeilen-hinweis";
import { formatDatumDE } from "@/lib/format";
import { grundAusAntwort, type LinkGrund } from "@/lib/oeffentliche-links";
import { cn } from "@/lib/utils";

interface Betriebsstaette {
  id: string;
  name: string;
  mandantNumber: string;
}

interface PageData {
  displayId: string;
  employeeName: string;
  contractStartDate: string | null;
  contractEndDate: string;
  organization: string;
  organizationId: string;
  fieldConfig: ContractEndFieldConfig[];
  betriebsstaetten: Betriebsstaette[];
  status: string;
  decision: string | null;
  declineReason: string | null;
  alreadySubmitted: boolean;
  renewalData: Record<string, unknown> | null;
  /** Zwischengespeicherte Vorstand-/GF-Antwort (PUT persistiert sie). */
  vorstandAbgestimmt?: boolean | null;
  vorstandAbstimmungVermerk?: string | null;
  /** Vorbefuellung aus dem aktuellen Vertrag (n8n/DokuBit) — nur fuer leere Felder. */
  vorbefuellung?: {
    vertragsbeginn?: string | null;
    wochenstunden?: number | null;
    entgeltgruppe?: string | null;
    stufe?: string | null;
    stellenbeschreibung?: string | null;
    probezeitMonate?: number | null;
  } | null;
}

type FormState = {
  vertragsbeginn: string;
  befristet: boolean;
  vertragsende: string;
  befristungSachgrund: string;
  vollzeit: boolean;
  wochenstunden: string;
  tageProWoche: string;
  verguetungsmodell: string;
  entgeltgruppe: string;
  stufe: string;
  urlaubstageProJahr: string;
  probezeit: boolean;
  probezeitMonate: string;
  stellenbeschreibung: string;
  betriebsstaetteOrgId: string;
  zusatzvereinbarungen: string;
};

/** Felder des Formulars, die Text tragen (Eingabezeilen). */
type TextSchluessel = { [K in keyof FormState]: FormState[K] extends string ? K : never }[keyof FormState];

function dateInput(v: unknown): string {
  if (!v || typeof v !== "string") return "";
  return v.slice(0, 10);
}

const PROBEZEIT_HINT =
  "Hinweis: Bei Verlängerung desselben Arbeitsverhältnisses ist eine erneute Probezeit i.d.R. unzulässig.";

const TITEL = "Vertragsdaten erfassen";
/** Die eine Erfolgsmeldung im Meldungsfeld; alles andere dort ist ein Fehler. */
const ZWISCHENGESPEICHERT = "Zwischengespeichert.";

export default function VertragFormularPage() {
  const params = useParams();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [grund, setGrund] = useState<LinkGrund | null>(null);
  const [pageData, setPageData] = useState<PageData | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // Meldung ueber den Knoepfen: ein Fehler oder ZWISCHENGESPEICHERT (ein Feld wie vorher).
  const [msg, setMsg] = useState<string | null>(null);
  // Rueckfrage vor dem verbindlichen Absenden (ersetzt window.confirm)
  const [bestaetigungOffen, setBestaetigungOffen] = useState(false);
  const [sendeFehler, setSendeFehler] = useState<string | null>(null);
  const [decision, setDecision] = useState<"" | "UEBERNAHME" | "KEINE_UEBERNAHME">("");
  const [declineReason, setDeclineReason] = useState("");
  // Vorstand-/GF-Abstimmung (Pflicht bei Uebernahme, sofern Feld sichtbar)
  const [vorstandAbgestimmt, setVorstandAbgestimmt] = useState<boolean | null>(null);
  const [vorstandVermerk, setVorstandVermerk] = useState("");

  const [form, setForm] = useState<FormState>({
    vertragsbeginn: "",
    befristet: false,
    vertragsende: "",
    befristungSachgrund: "",
    vollzeit: true,
    wochenstunden: "",
    tageProWoche: "",
    verguetungsmodell: "",
    entgeltgruppe: "",
    stufe: "",
    urlaubstageProJahr: "",
    probezeit: false,
    probezeitMonate: "",
    stellenbeschreibung: "",
    betriebsstaetteOrgId: "",
    zusatzvereinbarungen: "",
  });

  // Sichtbarkeit / Pflicht / Label pro Mandant (Fallback: Defaults)
  const helper = useMemo(
    () => new ContractEndFieldHelper(pageData?.fieldConfig ?? null),
    [pageData],
  );
  const vis = (n: string) => helper.isVisible(n);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch(`/api/vertrag-formular/${token}`);
      if (!res.ok) {
        setGrund(await grundAusAntwort(res));
        return;
      }
      const j: PageData = await res.json();
      setPageData(j);
      if (j.alreadySubmitted) setSubmitted(true);
      if (j.decision === "UEBERNAHME" || j.decision === "KEINE_UEBERNAHME") setDecision(j.decision);
      if (j.declineReason) setDeclineReason(j.declineReason);
      // Zwischengespeicherte Vorstand-/GF-Antwort wiederherstellen
      if (typeof j.vorstandAbgestimmt === "boolean") setVorstandAbgestimmt(j.vorstandAbgestimmt);
      if (j.vorstandAbstimmungVermerk) setVorstandVermerk(j.vorstandAbstimmungVermerk);
      const rd = j.renewalData;
      if (rd) {
        setForm((f) => ({
          ...f,
          vertragsbeginn: dateInput(rd.vertragsbeginn),
          befristet: Boolean(rd.befristet),
          vertragsende: dateInput(rd.vertragsende),
          befristungSachgrund: (rd.befristungSachgrund as string) || "",
          vollzeit: rd.vollzeit == null ? true : Boolean(rd.vollzeit),
          wochenstunden: rd.wochenstunden != null ? String(rd.wochenstunden) : "",
          tageProWoche: rd.tageProWoche != null ? String(rd.tageProWoche) : "",
          verguetungsmodell: (rd.verguetungsmodell as string) || "",
          entgeltgruppe: (rd.entgeltgruppe as string) || "",
          stufe: (rd.stufe as string) || "",
          urlaubstageProJahr: rd.urlaubstageProJahr != null ? String(rd.urlaubstageProJahr) : "",
          probezeit: Boolean(rd.probezeit),
          probezeitMonate: rd.probezeitMonate != null ? String(rd.probezeitMonate) : "",
          // Zwischenstaende aus der Zeit des mehrzeiligen Feldes: Umbrueche
          // werden zu ", ", sonst entfernte das einzeilige Feld sie still.
          stellenbeschreibung: alsEinzeiligeStellenbezeichnung(rd.stellenbeschreibung),
          betriebsstaetteOrgId: (rd.betriebsstaetteOrgId as string) || "",
          zusatzvereinbarungen: (rd.zusatzvereinbarungen as string) || "",
        }));
      }
      // Vorbefuellung aus dem aktuellen Vertrag (n8n/DokuBit) — greift NUR fuer
      // Felder, die weder gespeichert (renewalData) noch bereits gesetzt sind.
      const vb = j.vorbefuellung;
      if (vb && !j.alreadySubmitted) {
        setForm((f) => ({
          ...f,
          vertragsbeginn: f.vertragsbeginn || dateInput(vb.vertragsbeginn),
          wochenstunden:
            f.wochenstunden || (vb.wochenstunden != null ? String(vb.wochenstunden) : ""),
          entgeltgruppe: f.entgeltgruppe || vb.entgeltgruppe || "",
          stufe: f.stufe || vb.stufe || "",
          // Die aktuelle Position aus DokuBit — eine Bezeichnung, also genau
          // das, was das Feld fragt. Einzeilig gemacht wie oben.
          stellenbeschreibung:
            f.stellenbeschreibung || alsEinzeiligeStellenbezeichnung(vb.stellenbeschreibung),
          probezeitMonate:
            f.probezeitMonate || (vb.probezeitMonate != null ? String(vb.probezeitMonate) : ""),
        }));
      }
    } catch {
      setGrund("NETZ");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const erneut = () => {
    setGrund(null);
    setLoading(true);
    loadData();
  };

  function buildPayload(): Record<string, unknown> {
    const num = (s: string) => (s.trim() === "" ? undefined : Number(s.replace(",", ".")));
    return {
      decision: decision || undefined,
      declineReason: decision === "KEINE_UEBERNAHME" ? declineReason || undefined : undefined,
      vorstandAbgestimmt:
        decision === "UEBERNAHME" && vorstandAbgestimmt !== null ? vorstandAbgestimmt : undefined,
      vorstandAbstimmungVermerk:
        decision === "UEBERNAHME" && vorstandAbgestimmt === true
          ? vorstandVermerk || undefined
          : undefined,
      vertragsbeginn: form.vertragsbeginn || undefined,
      befristet: form.befristet,
      vertragsende: form.befristet ? form.vertragsende || undefined : undefined,
      befristungSachgrund: form.befristet ? form.befristungSachgrund || undefined : undefined,
      vollzeit: form.vollzeit,
      wochenstunden: num(form.wochenstunden),
      tageProWoche: num(form.tageProWoche),
      verguetungsmodell: form.verguetungsmodell || undefined,
      entgeltgruppe: form.entgeltgruppe || undefined,
      stufe: form.stufe || undefined,
      urlaubstageProJahr: num(form.urlaubstageProJahr),
      probezeit: form.probezeit,
      probezeitMonate: form.probezeit ? num(form.probezeitMonate) : undefined,
      stellenbeschreibung: form.stellenbeschreibung || undefined,
      betriebsstaetteOrgId: form.betriebsstaetteOrgId || undefined,
      zusatzvereinbarungen: form.zusatzvereinbarungen || undefined,
    };
  }

  async function zwischenspeichern() {
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/vertrag-formular/${token}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setMsg(j.error || "Speichern fehlgeschlagen.");
        return;
      }
      setMsg(ZWISCHENGESPEICHERT);
    } catch {
      setMsg("Verbindungsfehler.");
    } finally {
      setSaving(false);
    }
  }

  /** Sichtbare Pflichtfelder pruefen (mandantenspezifisch). */
  function missingRequired(): string | null {
    const checks: [string, string, boolean][] = [
      ["vertragsbeginn", form.vertragsbeginn, true],
      ["vertragsende", form.vertragsende, form.befristet],
      ["befristungSachgrund", form.befristungSachgrund, form.befristet],
      ["wochenstunden", form.wochenstunden, true],
      ["tageProWoche", form.tageProWoche, true],
      ["verguetungsmodell", form.verguetungsmodell, true],
      ["entgeltgruppe", form.entgeltgruppe, true],
      ["stufe", form.stufe, true],
      ["urlaubstageProJahr", form.urlaubstageProJahr, true],
      ["betriebsstaette", form.betriebsstaetteOrgId, true],
      ["stellenbeschreibung", form.stellenbeschreibung, true],
      ["probezeitMonate", form.probezeitMonate, form.probezeit],
      ["zusatzvereinbarungen", form.zusatzvereinbarungen, true],
    ];
    for (const [name, val, relevant] of checks) {
      if (relevant && vis(name) && helper.isRequired(name) && !String(val).trim()) {
        return helper.getLabel(name);
      }
    }
    return null;
  }

  async function absenden() {
    // Erst leeren UND zeichnen: Derselbe Hinweis noch einmal waere sonst keine
    // Aenderung — das Element bliebe stehen, und wer erneut absendet, hoerte nichts.
    flushSync(() => setMsg(null));
    if (!decision) {
      setMsg("Bitte treffen Sie zuerst eine Entscheidung (übernehmen ja/nein).");
      return;
    }
    if (decision === "KEINE_UEBERNAHME" && !declineReason.trim()) {
      setMsg("Bitte geben Sie eine kurze Begründung für die Nicht-Übernahme an.");
      return;
    }
    if (decision === "UEBERNAHME") {
      if (
        vis("vorstandAbstimmung") &&
        helper.isRequired("vorstandAbstimmung") &&
        vorstandAbgestimmt === null
      ) {
        setMsg("Bitte beantworten Sie die Frage zur Abstimmung mit Vorstand/Geschäftsführung.");
        return;
      }
      if (vorstandAbgestimmt === true && !vorstandVermerk.trim()) {
        setMsg("Bitte geben Sie an, mit wem und wann die Abstimmung erfolgt ist.");
        return;
      }
      const missing = missingRequired();
      if (missing) {
        setMsg(`Bitte füllen Sie das Pflichtfeld „${missing}" aus.`);
        return;
      }
      // Vor der Rueckfrage pruefen, nicht erst am Server: `maxLength` verhindert
      // nur weiteres Tippen, ein laengerer Zwischenstand aus der Zeit des
      // 2000-Zeichen-Feldes bleibt stehen. Ohne diese Pruefung bestaetigte die
      // Fuehrungskraft "verbindlich absenden" und bekaeme danach eine Abweisung.
      if (
        vis("stellenbeschreibung") &&
        form.stellenbeschreibung.length > STELLENBEZEICHNUNG_MAX_LAENGE
      ) {
        setMsg(
          `„${helper.getLabel("stellenbeschreibung")}" ist zu lang: höchstens ${STELLENBEZEICHNUNG_MAX_LAENGE} Zeichen. Bitte kürzen Sie die Angabe.`,
        );
        return;
      }
    }
    setMsg(null);
    setSendeFehler(null);
    setBestaetigungOffen(true);
  }

  /** Nach der Rueckfrage: verbindlich absenden. Ein Fehler bleibt im Dialog stehen. */
  async function verbindlichSenden() {
    setSubmitting(true);
    setSendeFehler(null);
    try {
      const res = await fetch(`/api/vertrag-formular/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setSendeFehler(j.error || "Absenden fehlgeschlagen.");
        return;
      }
      setBestaetigungOffen(false);
      setSubmitted(true);
    } catch {
      setSendeFehler("Verbindungsfehler. Bitte versuchen Sie es gleich noch einmal.");
    } finally {
      setSubmitting(false);
    }
  }

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  // ----- Zustaende -----
  const unterzeile = pageData ? `für ${pageData.employeeName} · ${pageData.organization}` : undefined;

  if (loading) return <LinkZustand titel={TITEL} art="laedt" />;

  if (grund) return <LinkZustand titel={TITEL} art="grund" grund={grund} onErneut={erneut} />;

  if (submitted) {
    return (
      <LinkZustand titel={TITEL} unterzeile={unterzeile} art="fertig" ueberschrift="Vielen Dank!">
        {decision === "KEINE_UEBERNAHME"
          ? "Ihre Rückmeldung (keine Weiterbeschäftigung) wurde übermittelt. Die Personalabteilung übernimmt alles Weitere."
          : "Die Vertragsdaten wurden erfolgreich übermittelt. Die Personalabteilung übernimmt alles Weitere."}
      </LinkZustand>
    );
  }

  const betriebsstaetten = pageData?.betriebsstaetten ?? [];
  const gespeichert = msg === ZWISCHENGESPEICHERT;
  const fehlerMeldung = msg && !gespeichert ? msg : null;
  const stelleZuLang = form.stellenbeschreibung.length > STELLENBEZEICHNUNG_MAX_LAENGE;

  /** Ein Feld nach der Konfiguration des Mandanten: Beschriftung und Pflicht. */
  function konfigFeld(
    name: string,
    eingabe: (p: FeldEigenschaften) => ReactNode,
    zusatz: { hilfe?: ReactNode; fehler?: string | null; ansagen?: boolean; className?: string } = {},
  ) {
    return (
      <Feld label={helper.getLabel(name)} pflicht={helper.isRequired(name)} {...zusatz}>
        {eingabe}
      </Feld>
    );
  }

  /** Eingabezeile fuer ein Textfeld des Formulars. */
  function zeile(
    schluessel: TextSchluessel,
    art: { inputMode?: "decimal" | "numeric"; placeholder?: string; maxLength?: number } = {},
  ) {
    return function zeileEingabe(p: FeldEigenschaften) {
      return (
        <input
          {...p}
          type="text"
          value={form[schluessel]}
          onChange={(e) => set(schluessel, e.target.value)}
          className={FELD_KLASSE}
          {...art}
        />
      );
    };
  }

  /** Datumsfeld des Formulars. */
  function datum(schluessel: "vertragsbeginn" | "vertragsende") {
    return function datumEingabe(p: FeldEigenschaften) {
      return (
        <input
          {...p}
          type="date"
          value={form[schluessel]}
          onChange={(e) => set(schluessel, e.target.value)}
          className={FELD_KLASSE}
        />
      );
    };
  }

  return (
    <FormularRahmen titel={TITEL} unterzeile={unterzeile}>
      <div className="rounded-xl bg-card px-5 py-6 ring-1 ring-hairline sm:px-8">
        <h1 className="text-xl font-bold text-ink wrap-break-word">Weiterbeschäftigung nach dem Vertragsende</h1>
        <p className="mt-2 text-sm text-ink-2">
          Bisheriges Vertragsende: <strong className="font-semibold text-ink">{pageData ? formatDatumDE(pageData.contractEndDate) : ""}</strong>.
          Bitte entscheiden Sie, ob der Mitarbeiter über das Vertragsende hinaus weiterbeschäftigt wird.
        </p>

        {/* Entscheidung der Fuehrungskraft — eine Auswahlgruppe (vorher zwei
            Knoepfe, deren Auswahl nur die Farbe zeigte). */}
        <fieldset className="mt-6 min-w-0">
          <legend className="mb-2 text-sm font-semibold text-ink">Ihre Entscheidung</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <EntscheidungsWahl
              gewaehlt={decision === "UEBERNAHME"}
              onWaehlen={() => setDecision("UEBERNAHME")}
              titel="Ja, weiterbeschäftigen"
              text="Neue Vertragsdaten erfassen."
            />
            <EntscheidungsWahl
              gewaehlt={decision === "KEINE_UEBERNAHME"}
              onWaehlen={() => setDecision("KEINE_UEBERNAHME")}
              titel="Nein, nicht weiterbeschäftigen"
              text="Das Arbeitsverhältnis endet mit dem Vertragsende."
            />
          </div>
        </fieldset>

        {decision === "UEBERNAHME" && (
          <div className="mt-6 space-y-5">
            {vis("vorstandAbstimmung") && (
              <fieldset className="min-w-0 rounded-lg p-4 ring-1 ring-hairline">
                <legend className="float-left w-full text-sm font-semibold text-ink wrap-break-word">
                  {helper.getLabel("vorstandAbstimmung")}
                  {helper.isRequired("vorstandAbstimmung") && (
                    <span className="text-critical" aria-hidden="true">
                      {" *"}
                    </span>
                  )}
                </legend>
                <div className="clear-both flex gap-6 pt-1">
                  <Wahl>
                    <input
                      type="radio"
                      name="vorstandAbgestimmt"
                      checked={vorstandAbgestimmt === true}
                      onChange={() => setVorstandAbgestimmt(true)}
                      className="h-4 w-4 accent-action"
                    />
                    Ja
                  </Wahl>
                  <Wahl>
                    <input
                      type="radio"
                      name="vorstandAbgestimmt"
                      checked={vorstandAbgestimmt === false}
                      onChange={() => setVorstandAbgestimmt(false)}
                      className="h-4 w-4 accent-action"
                    />
                    Nein
                  </Wahl>
                </div>
                {vorstandAbgestimmt === true && (
                  <Feld label="Abgestimmt mit (Name/Funktion), am (Datum)" pflicht className="mt-2">
                    {(p) => (
                      <input
                        {...p}
                        type="text"
                        value={vorstandVermerk}
                        onChange={(e) => setVorstandVermerk(e.target.value)}
                        placeholder="z.B. Hr. Mustermann (Vorstand), 05.07.2026"
                        maxLength={300}
                        className={FELD_KLASSE}
                      />
                    )}
                  </Feld>
                )}
                {vorstandAbgestimmt === false && (
                  <ZeilenHinweis ton="wait" className="mt-2">
                    Hinweis: Die Personalabteilung wird auf die fehlende Abstimmung hingewiesen.
                    Bitte holen Sie die Abstimmung zeitnah nach.
                  </ZeilenHinweis>
                )}
              </fieldset>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {vis("vertragsbeginn") && konfigFeld("vertragsbeginn", datum("vertragsbeginn"))}
              {vis("befristet") && (
                <Kreuz checked={form.befristet} onChange={(v) => set("befristet", v)}>
                  {helper.getLabel("befristet")}
                </Kreuz>
              )}
              {form.befristet && vis("vertragsende") && konfigFeld("vertragsende", datum("vertragsende"))}
              {form.befristet && vis("befristungSachgrund") && konfigFeld("befristungSachgrund", zeile("befristungSachgrund"))}
              {vis("wochenstunden") &&
                konfigFeld("wochenstunden", zeile("wochenstunden", { inputMode: "decimal", placeholder: "z.B. 25,5" }))}
              {vis("tageProWoche") && konfigFeld("tageProWoche", zeile("tageProWoche", { inputMode: "numeric" }))}
              {vis("vollzeit") && (
                <Kreuz checked={form.vollzeit} onChange={(v) => set("vollzeit", v)}>
                  {helper.getLabel("vollzeit")}
                </Kreuz>
              )}
              {vis("verguetungsmodell") &&
                konfigFeld("verguetungsmodell", zeile("verguetungsmodell", { placeholder: "z.B. TV-L" }))}
              {vis("entgeltgruppe") && konfigFeld("entgeltgruppe", zeile("entgeltgruppe", { placeholder: "z.B. E11" }))}
              {vis("stufe") && konfigFeld("stufe", zeile("stufe"))}
              {vis("urlaubstageProJahr") &&
                konfigFeld("urlaubstageProJahr", zeile("urlaubstageProJahr", { inputMode: "numeric" }))}
              {vis("betriebsstaette") &&
                konfigFeld("betriebsstaette", (p) => (
                  <select
                    {...p}
                    value={form.betriebsstaetteOrgId}
                    onChange={(e) => set("betriebsstaetteOrgId", e.target.value)}
                    className={FELD_KLASSE}
                  >
                    <option value="">— bitte wählen —</option>
                    {betriebsstaetten.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.mandantNumber})
                      </option>
                    ))}
                  </select>
                ))}
              {vis("probezeit") && (
                <Kreuz checked={form.probezeit} onChange={(v) => set("probezeit", v)}>
                  {helper.getLabel("probezeit")}
                </Kreuz>
              )}
              {form.probezeit && vis("probezeitMonate") &&
                konfigFeld("probezeitMonate", zeile("probezeitMonate", { inputMode: "numeric" }))}
            </div>

            {vis("probezeit") && <ZeilenHinweis ton="wait">{PROBEZEIT_HINT}</ZeilenHinweis>}

            {/* Einzeilig wie im Onboarding (seit 09/2026): gefragt ist ein Titel, keine Beschreibung. */}
            {vis("stellenbeschreibung") &&
              konfigFeld(
                "stellenbeschreibung",
                zeile("stellenbeschreibung", {
                  maxLength: STELLENBEZEICHNUNG_MAX_LAENGE,
                  placeholder: "z.B. Lehrkraft für Mathematik und Physik",
                }),
                {
                  fehler: stelleZuLang
                    ? `${form.stellenbeschreibung.length.toLocaleString("de-DE")} / ${STELLENBEZEICHNUNG_MAX_LAENGE} Zeichen – bitte kürzen Sie die Angabe.`
                    : null,
                  // Steht schon beim Laden (Altbestand, `maxLength` laesst kein
                  // Zeichen mehr dazu) und zaehlt beim Kuerzen mit — angesagt
                  // hoerte man ihn bei jedem Tastendruck.
                  ansagen: false,
                },
              )}
            {vis("zusatzvereinbarungen") &&
              konfigFeld("zusatzvereinbarungen", (p) => (
                <textarea
                  {...p}
                  value={form.zusatzvereinbarungen}
                  onChange={(e) => set("zusatzvereinbarungen", e.target.value)}
                  rows={2}
                  className={FELD_KLASSE}
                />
              ))}
          </div>
        )}

        {decision === "KEINE_UEBERNAHME" && (
          <Feld
            label="Begründung der Nicht-Weiterbeschäftigung"
            pflicht
            hilfe="Diese Begründung sieht nur die Personalabteilung."
            className="mt-6"
          >
            {(p) => (
              <textarea
                {...p}
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                rows={3}
                placeholder="z.B. Stelle entfällt, Vertretung ausgelaufen, Bedarf gedeckt …"
                className={FELD_KLASSE}
              />
            )}
          </Feld>
        )}

        {decision && (
          <div className="mt-6 space-y-3">
            {/* Fehler — angesagt; er bleibt bis zum naechsten Speichern bzw. Absenden (wie vorher). */}
            {fehlerMeldung && (
              <Hinweis ton="critical" titel="Das hat nicht geklappt" ansagen>
                {fehlerMeldung}
              </Hinweis>
            )}
            <div className="flex flex-wrap items-center justify-end gap-3">
              <p role="status" className="mr-auto flex items-center gap-1.5 text-sm text-ink-2">
                {gespeichert && (
                  <>
                    <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0 text-ok" />
                    {msg}
                  </>
                )}
              </p>
              {decision === "UEBERNAHME" && (
                <Button variante="secondary" onClick={zwischenspeichern} laedt={saving} aria-disabled={submitting || undefined}>
                  {saving ? "Speichern…" : "Zwischenspeichern"}
                </Button>
              )}
              <Button variante="primary" onClick={absenden} laedt={submitting} aria-disabled={saving || undefined}>
                {submitting ? "Wird gesendet…" : decision === "KEINE_UEBERNAHME" ? "Nicht-Übernahme melden" : "Verbindlich absenden"}
              </Button>
            </div>
          </div>
        )}
      </div>
      <BestaetigungsDialog
        offen={bestaetigungOffen}
        onAbbrechen={() => setBestaetigungOffen(false)}
        onBestaetigen={verbindlichSenden}
        titel={
          decision === "KEINE_UEBERNAHME"
            ? "Nicht-Übernahme verbindlich melden?"
            : "Vertragsdaten verbindlich absenden?"
        }
        bestaetigenText="Verbindlich absenden"
        laeuftText="Wird gesendet …"
        gesperrt={submitting}
        fehler={sendeFehler}
      >
        Danach ist keine Änderung mehr möglich.
      </BestaetigungsDialog>
    </FormularRahmen>
  );
}

/** Eine der beiden Antworten auf die Frage nach der Weiterbeschaeftigung. */
function EntscheidungsWahl({
  gewaehlt,
  onWaehlen,
  titel,
  text,
}: {
  gewaehlt: boolean;
  onWaehlen: () => void;
  titel: string;
  text: string;
}) {
  const id = useId();
  return (
    <label className={cn(auswahlZeile(gewaehlt), "items-start p-4")}>
      <input
        type="radio"
        name="entscheidung"
        checked={gewaehlt}
        onChange={onWaehlen}
        aria-labelledby={`${id}-titel`}
        aria-describedby={`${id}-text`}
        className="mt-0.5 h-4 w-4 shrink-0 accent-action"
      />
      <span className="min-w-0">
        <span id={`${id}-titel`} className="block text-sm font-bold text-ink">
          {titel}
        </span>
        <span id={`${id}-text`} className="mt-1 block text-xs text-ink-2">
          {text}
        </span>
      </span>
    </label>
  );
}

/** Auswahlknopf mit Beschriftung, 44 px hoch. */
function Wahl({ children }: { children: ReactNode }) {
  return <label className="flex min-h-11 items-center gap-3 text-sm text-ink">{children}</label>;
}

/** Ankreuzfeld mit Beschriftung im Raster der Felder, 44 px hoch, unten buendig. */
function Kreuz({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (wert: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex min-h-11 items-center gap-3 self-end text-sm font-semibold text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 shrink-0 accent-action"
      />
      {children}
    </label>
  );
}
