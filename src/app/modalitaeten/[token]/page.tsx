"use client";

/**
 * Einstellungsmodalitäten – Vorgesetzten-Formular
 *
 * Der Vorgesetzte füllt hier die Vertragsdaten, Vergütung
 * und Arbeitgeber-Zuordnung für den neuen Mitarbeiter aus.
 *
 * Schrittliste aus `supSchritte(supervisorData.mitAusstattung)`: mit Merker
 * kommt vor der Zusammenfassung der Schritt „Ausstattung & Zugänge" hinzu
 * (Paket A2, src/components/ausstattung/ausstattung-schritt.tsx). Die Weiche
 * liest `schritt.key`, die Anzeigenummer ist `Index + 1` — nie eine feste Zahl.
 */
import { useState, useEffect, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import { Fortschritt } from "@/components/oeffentlich/fortschritt";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { Hinweis } from "@/components/ui/hinweis";
import { BestaetigungsDialog } from "@/components/ui/dialog";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { grundAusAntwort, type LinkGrund } from "@/lib/oeffentliche-links";
import { fehlerMeldung } from "@/lib/formular-fehler";
import { SUP_SCHRITT_AUSSTATTUNG, supSchritte, type SupSchrittKey } from "@/lib/validations/supervisor-data";
import { sichtNachSpeichern, type FuehrungskraftEingabe, type FuehrungskraftSicht } from "@/lib/ausstattung";
import { AusstattungSchritt } from "@/components/ausstattung/ausstattung-schritt";
import { AusstattungZusammenfassung } from "@/components/ausstattung/ausstattung-zusammenfassung";
import { mitKostenstellenRueckfall, type OrgOption } from "./hilfen";
import { useEntwurfSpeicher, type EntwurfMeldung } from "@/components/oeffentlich/entwurf-speicher";
import { SupStep1 } from "./steps/stelle";
import { SupStep2 } from "./steps/arbeitszeit";
import { SupStep3 } from "./steps/verguetung";
import { SupStep4 } from "./steps/zusatz";
import { SupStep5Summary } from "./steps/zusammenfassung";

interface ModalitaetenData {
  onboardingId: string;
  /** Name der Person oder eine neutrale Bezeichnung — nie ihre E-Mail-Adresse. */
  employeeName: string;
  organization: { name: string; mandantNumber: string; type: string };
  organizations: OrgOption[];
  supervisorData: Record<string, unknown> | null;
  status: string;
  /**
   * Hat die Fuehrungskraft selbst abgesendet? (`vorgesetzteAbgesendet` in
   * src/lib/onboarding-spuren.ts). Optional, weil aeltere Antworten und
   * Testfixtures es nicht tragen — fehlt es, bleibt das Formular sichtbar.
   */
  vorgesetzteAbgesendet?: boolean;
  /**
   * Schritt „Ausstattung & Zugänge" (Paket A2): Katalogausschnitt und eigene
   * Wahl, nur mit dem Merker `supervisorData.mitAusstattung` und solange das
   * Formular beschreibbar ist, sonst `null`. Optional, weil aeltere Antworten
   * und Testfixtures es nicht tragen. Ob der Schritt ERSCHEINT, sagt allein der
   * Merker (`supSchritte`), nie dieses Feld.
   */
  ausstattung?: FuehrungskraftSicht | null;
}

/**
 * Platzhalter der „Zusätzlichen Vereinbarungen" (Schritt 4). „Dienstwagen"
 * steht nicht mehr darin (E-A24: entgeltrelevante Positionen gehen nur an HR);
 * mit dem Ausstattungsschritt verweist er auf ihn, damit Wünsche zur
 * Ausstattung nicht wieder im Freitext landen, den nur HR liest.
 */
const ZUSATZ_PLATZHALTER = {
  mitAusstattung: `z. B. besondere Regelungen (Ausstattung bitte im Schritt „${SUP_SCHRITT_AUSSTATTUNG.title}“)`,
  ohneAusstattung: "z. B. besondere Regelungen",
} as const;

const TITEL = "Einstellungsmodalitäten";

/**
 * Schritte mit feldweisem Speichern (U5b, src/components/oeffentlich/
 * entwurf-speicher.ts): nur die, deren Eingaben vollstaendig in
 * react-hook-form liegen. „Zusätzliche Angaben" fuehrt die Kostenstellen-
 * Zeilen daneben (ein gesendetes `[]` LOESCHT die Aufteilung), „Ausstattung"
 * schreibt eigene Tabellen — beide speichern weiter erst mit „Weiter".
 */
const ENTWURF_SCHRITTE: ReadonlySet<SupSchrittKey> = new Set<SupSchrittKey>(["stelle", "arbeitszeit", "verguetung"]);

export default function ModalitaetenPage() {
  const params = useParams();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [grund, setGrund] = useState<LinkGrund | null>(null);
  const [pageData, setPageData] = useState<ModalitaetenData | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [gespeichertUm, setGespeichertUm] = useState<Date | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  // Sicht des Schritts „Ausstattung & Zugänge" — nach jedem „Weiter" dort mit
  // der gespeicherten Wahl fortgeschrieben (`sichtNachSpeichern`), damit
  // „Zurück" und die Zusammenfassung den gespeicherten Stand zeigen.
  const [ausstattung, setAusstattung] = useState<FuehrungskraftSicht | null>(null);

  /**
   * Weitester Schritt, der ueber „Weiter" erreicht ist. Schritte davor waren
   * schon durchlaufen und speichern feldweise nur als Ganzes (siehe
   * entwurf-speicher.ts) — sonst laege nach „Zurück" und Neuladen ein halb
   * geaenderter, ungepruefter Schritt in der Akte, und die Zusammenfassung
   * fuehrte an seiner Pruefung vorbei.
   */
  const weitesterRef = useRef(0);
  /** Ziel eines Wechsels, der Zurueckgehaltenes verwerfen wuerde (Rueckfrage). */
  const [wechselZiel, setWechselZiel] = useState<number | null>(null);

  const entwurf = useEntwurfSpeicher({
    url: `/api/modalitaeten/${token}`,
    onUebernommen: (daten) => setFormData((bisher) => ({ ...bisher, ...daten })),
    onGespeichert: () => setGespeichertUm(new Date()),
  });

  const loadData = useCallback(async () => {
    try {
      const res = await fetch(`/api/modalitaeten/${token}`);
      if (!res.ok) {
        setGrund(await grundAusAntwort(res));
        return;
      }
      const result = await res.json();
      setPageData(result);
      setAusstattung(result.ausstattung ?? null);
      if (result.supervisorData) {
        setFormData(mitKostenstellenRueckfall(result.supervisorData));
        // `currentStep` ist ein Index in die Schrittliste DIESES Formulars
        // (Merker `mitAusstattung`, Regel 2). Ein Wert jenseits des letzten
        // Schritts wird gekappt — sonst fehlte der Weiche jeder Schritt.
        const letzter = supSchritte(result.supervisorData.mitAusstattung === true).length - 1;
        const gespeichert = Number(result.supervisorData.currentStep);
        const start = Number.isFinite(gespeichert) ? Math.min(Math.max(0, Math.trunc(gespeichert)), letzter) : 0;
        weitesterRef.current = start;
        setCurrentStep(start);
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

  /**
   * Fehler der Serverantwort anzeigen.
   *
   * Das Rollen gehoert dazu: Der Fehlerbanner steht ueber dem Formular, der
   * Knopf, der ihn ausgeloest hat, weit darunter. Ohne das Rollen bliebe die
   * Meldung ausserhalb des Bildausschnitts – also genau die Stille, die hier
   * verschwinden soll.
   */
  const zeigeFehler = (text: string) => {
    setSaveError(true);
    setSaveMsg(text);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const saveStepData = async (
    stepData: Record<string, unknown>,
    nextStep: number
  ) => {
    setSaving(true);
    setSaveMsg("");
    setSaveError(false);
    try {
      const res = await fetch(`/api/modalitaeten/${token}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...stepData, currentStep: nextStep }),
      });
      if (!res.ok) {
        // Ohne Meldung wirkt der "Weiter"-Button wie tot – Fehler immer sichtbar machen.
        // `fehlerMeldung` liest auch das `details`-Feld der Antwort aus, in dem die
        // Route die Zod-Befunde mitschickt: Statt "Validierungsfehler" steht dann
        // dort, WELCHES Feld klemmt und warum.
        const err = await res.json().catch(() => ({}));
        zeigeFehler(fehlerMeldung(err));
        return false;
      }
      setGespeichertUm(new Date());
      entwurf.fehlerAus();
      return true;
    } catch {
      zeigeFehler("Fehler beim Speichern. Bitte prüfen Sie Ihre Internetverbindung und versuchen Sie es erneut.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async (stepData: Record<string, unknown>) => {
    // „Weiter" schickt den Schritt vollstaendig — Gesammeltes entfaellt, eine
    // laufende Sendung wird abgewartet (Reihenfolge).
    await entwurf.verwerfen();
    const merged = { ...formData, ...stepData };
    setFormData(merged);
    const nextStep = currentStep + 1;
    const saved = await saveStepData(stepData, nextStep);
    if (saved) {
      weitesterRef.current = Math.max(weitesterRef.current, nextStep);
      setCurrentStep(nextStep);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  /**
   * „Weiter" im Schritt „Ausstattung & Zugänge": Die Wahl geht nicht in
   * `formData` (sie gehoert nicht an SupervisorData, sondern in eigene
   * Tabellen), sondern als `{ ausstattung, hinweise }` in den PUT. Erst nach
   * dem Speichern wird die Sicht fortgeschrieben — scheitert der PUT (400 bei
   * einer inzwischen fremden Position), bleibt der Schritt mit der Meldung
   * stehen.
   */
  const handleAusstattungNext = async (eingabe: FuehrungskraftEingabe) => {
    const nextStep = currentStep + 1;
    const saved = await saveStepData({ ...eingabe }, nextStep);
    if (saved) {
      setAusstattung((alt) => (alt ? sichtNachSpeichern(alt, eingabe) : alt));
      weitesterRef.current = Math.max(weitesterRef.current, nextStep);
      setCurrentStep(nextStep);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  /** Wechsel ohne „Weiter" ausfuehren: Gepruefte Aenderungen gehen mit. */
  const wechsleZu = (ziel: number) => {
    setWechselZiel(null);
    void entwurf.senden();
    setCurrentStep(ziel);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /**
   * Zurueck auf einen frueheren Schritt. Haelt das Schema in einem Schritt mit
   * feldweisem Speichern etwas zurueck, das vom gespeicherten Stand abweicht,
   * wird erst gefragt (Code-Review 03.12.2026). Die uebrigen Schritte wechseln
   * wie bisher ohne Rueckfrage.
   */
  const wechsleZurueck = (ziel: number) => {
    if (ziel < 0 || ziel >= currentStep) return;
    const schluessel = pageData
      ? supSchritte(pageData.supervisorData?.mitAusstattung === true)[currentStep]?.key
      : undefined;
    if (schluessel && ENTWURF_SCHRITTE.has(schluessel) && entwurf.hatVerlust()) {
      setWechselZiel(ziel);
      return;
    }
    wechsleZu(ziel);
  };

  const handleBack = () => wechsleZurueck(currentStep - 1);

  const handleSubmit = async () => {
    setSaving(true);
    setSaveMsg("");
    setSaveError(false);
    try {
      const res = await fetch(`/api/modalitaeten/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        zeigeFehler(fehlerMeldung(err));
        return;
      }
      setSubmitted(true);
    } catch {
      zeigeFehler("Verbindungsfehler. Bitte prüfen Sie Ihre Internetverbindung und versuchen Sie es erneut.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LinkZustand titel={TITEL} art="laedt" />;

  if (grund) return <LinkZustand titel={TITEL} art="grund" grund={grund} onErneut={erneut} />;

  // Bereits eingereicht: an der EIGENEN Spur, nicht am Status. Sendet die
  // Fuehrungskraft vor der Person ab, bleibt der Status INVITED/IN_PROGRESS —
  // an `status === "SUPERVISOR_SUBMITTED"` gemessen, zeigte die Seite nach dem
  // Neuladen wieder das Formular. Geprueft/abgeschlossen sperren den Link
  // ohnehin fuers Schreiben.
  if (
    submitted ||
    pageData?.vorgesetzteAbgesendet === true ||
    pageData?.status === "REVIEWED" ||
    pageData?.status === "COMPLETED"
  ) {
    return (
      <LinkZustand titel={TITEL} unterzeile={pageData?.organization.name} art="fertig" ueberschrift="Vielen Dank!">
        Die Einstellungsmodalitäten sind bei der Personalabteilung eingegangen. Sie müssen nichts mehr tun.
      </LinkZustand>
    );
  }

  if (!pageData) return null;

  // Die Schrittliste DIESES Formulars: mit Merker `mitAusstattung` sechs
  // Schritte, sonst fuenf wie bisher (Regel 2: nur der Merker, nie der
  // Katalog). Weiche, Kopf und Schrittleiste lesen den `key` bzw. den Index —
  // nie eine feste Nummer.
  const mitAusstattung = pageData.supervisorData?.mitAusstattung === true;
  const schritte = supSchritte(mitAusstattung);
  const schritt = schritte[Math.min(currentStep, schritte.length - 1)];

  const stepProps = {
    data: formData,
    onNext: handleNext,
    onBack: handleBack,
    saving,
    organizations: pageData.organizations,
  };
  const onEntwurf = ENTWURF_SCHRITTE.has(schritt.key)
    ? (meldung: EntwurfMeldung) => entwurf.melden(meldung, { ganzOderGar: currentStep < weitesterRef.current })
    : undefined;

  return (
    <FormularRahmen
      titel="Einstellungsmodalitäten"
      unterzeile={`für ${pageData.employeeName} · ${pageData.organization.name}`}
      kopfKlebt
      speicherstand={
        saving || entwurf.laeuft
          ? { art: "speichert" }
          : entwurf.fehler
            ? { art: "fehler" }
            : entwurf.teilweise
              ? { art: "fehler", text: "Nicht alles gespeichert" }
              : gespeichertUm
                ? { art: "gespeichert", um: gespeichertUm }
                : null
      }
    >
      {/* Zurueck nur auf schon bestaetigte Schritte (wie bisher: alles vor dem
          aktuellen). */}
      <Fortschritt
        schritte={schritte.map((s) => ({ titel: s.title }))}
        aktuell={currentStep}
        erreicht={currentStep}
        onSprung={wechsleZurueck}
        gesperrt={saving}
      />

      {saveError && saveMsg && !saving && (
        <Hinweis ton="critical" titel="Das hat nicht geklappt" ansagen className="mb-4">
          {saveMsg}
        </Hinweis>
      )}

      <div className="rounded-xl bg-card ring-1 ring-hairline">
        <div className="border-b border-hairline px-4 py-4 sm:px-6">
          <h1 className="text-lg font-semibold text-ink wrap-break-word">{schritt.title}</h1>
          <p className="mt-0.5 text-sm text-ink-2">{schritt.description}</p>
        </div>
        <div className="p-4 sm:p-6">
          {schritt.key === "stelle" && <SupStep1 {...stepProps} onEntwurf={onEntwurf} />}
          {schritt.key === "arbeitszeit" && <SupStep2 {...stepProps} onEntwurf={onEntwurf} />}
          {schritt.key === "verguetung" && <SupStep3 {...stepProps} onEntwurf={onEntwurf} />}
          {schritt.key === "zusatz" && (
            <SupStep4
              {...stepProps}
              zusatzPlatzhalter={
                mitAusstattung ? ZUSATZ_PLATZHALTER.mitAusstattung : ZUSATZ_PLATZHALTER.ohneAusstattung
              }
            />
          )}
          {schritt.key === "ausstattung" && (
            <AusstattungSchritt
              sicht={ausstattung}
              saving={saving}
              onBack={handleBack}
              onNext={handleAusstattungNext}
            />
          )}
          {schritt.key === "zusammenfassung" && (
            <SupStep5Summary
              data={formData}
              onBack={handleBack}
              saving={saving}
              onSubmit={() => setShowConfirmDialog(true)}
              organizations={pageData.organizations}
              employeeName={pageData.employeeName}
              ausstattungKarte={
                mitAusstattung ? (
                  <AusstattungZusammenfassung
                    nummer={schritte.findIndex((s) => s.key === "ausstattung") + 1}
                    sicht={ausstattung}
                  />
                ) : null
              }
            />
          )}
        </div>
      </div>

      <BestaetigungsDialog
        offen={showConfirmDialog}
        onAbbrechen={() => setShowConfirmDialog(false)}
        onBestaetigen={() => {
          setShowConfirmDialog(false);
          handleSubmit();
        }}
        titel="Verbindlich absenden?"
        bestaetigenText="Verbindlich absenden"
        abbrechenText="Zurück zur Prüfung"
        gesperrt={saving}
        laeuftText="Wird gesendet …"
      >
        Sie reichen die Einstellungsmodalitäten für {pageData.employeeName} verbindlich ein. Danach
        lassen sich die Angaben nicht mehr ändern.
      </BestaetigungsDialog>

      <BestaetigungsDialog
        offen={wechselZiel !== null}
        onAbbrechen={() => setWechselZiel(null)}
        onBestaetigen={() => wechselZiel !== null && wechsleZu(wechselZiel)}
        titel="Eingaben auf dieser Seite gehen verloren"
        bestaetigenText="Ohne Speichern wechseln"
        abbrechenText="Hier bleiben"
      >
        Einige Angaben auf dieser Seite sind unvollständig oder ungültig und noch nicht gespeichert. Wenn
        Sie jetzt zu „{wechselZiel !== null ? schritte[wechselZiel]?.title : "einem anderen Schritt"}“
        wechseln, sind sie weg.
      </BestaetigungsDialog>

      <p className="mt-6 text-center text-xs text-ink-2">
        &copy; {new Date().getFullYear()} Christlicher Schulverein Minden e.V.
      </p>
    </FormularRahmen>
  );
}
