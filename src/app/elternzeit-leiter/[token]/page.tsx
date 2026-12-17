"use client";

/**
 * Einrichtungsleiter-Genehmigung — Magic-Link Page (Phase 2)
 *
 * Token-validierte Single-Use-Page. Zeigt den Antrag an und erlaubt
 * Genehmigung oder Ablehnung mit Begruendung.
 *
 * UX-Umbau U5d.2 (Feinplan U5, Abschnitt 4.8): Zeitraeume und Entscheidung
 * als `Gruppe`, Daten ueber `formatDatumDE`, Knoepfe als `Button`, die
 * Anmerkung mit sichtbarer Beschriftung. Laden, Pruefung und Absenden sind
 * unveraendert (Charakterisierungstest `elternzeit-leiter-seite.test.tsx`) —
 * auch, dass Genehmigen die Anmerkung NICHT mitschickt (Befund, Feinplan 4.8).
 * Der Hinweis zur Mindestlaenge steht jetzt am Feld statt im Fehlerkasten.
 */

import { useState, useEffect, useCallback } from "react";
import { flushSync } from "react-dom";
import { useParams } from "next/navigation";
import { Feld } from "@/components/oeffentlich/feld";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { Button } from "@/components/ui/button";
import { Gruppe, Zeile } from "@/components/ui/gruppe";
import { Hinweis } from "@/components/ui/hinweis";
import { FELD_KLASSE } from "@/components/ui/textfeld";
import { formatDatumDE } from "@/lib/format";
import { grundAusAntwort, type LinkGrund } from "@/lib/oeffentliche-links";

interface Abschnitt {
  abschnittNr: number;
  von: string;
  bis: string;
  uebertragung3bis8: boolean;
  teilzeit: boolean;
  teilzeitStunden: number | null;
}

interface LeiterAntragData {
  elternzeitId: string;
  displayId: string;
  employeeName: string;
  organizationName: string;
  kindNummer: number;
  geschlecht: "MUTTER" | "VATER";
  einrichtungsleiterName: string | null;
  abschnitte: Abschnitt[];
}

type Entscheidung = "GENEHMIGT" | "ABGELEHNT";

const TITEL = "Elternzeit: Stellungnahme";
const MINDESTLAENGE = "Bitte mind. 10 Zeichen Begründung angeben.";

export default function LeiterPage() {
  const params = useParams();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [ladeGrund, setLadeGrund] = useState<LinkGrund | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Hinweis zur Mindestlaenge — am Feld; wie `error` bis zum naechsten Absenden.
  const [grundFehler, setGrundFehler] = useState<string | null>(null);
  const [data, setData] = useState<LeiterAntragData | null>(null);
  const [submitting, setSubmitting] = useState<Entscheidung | null>(null);
  const [submitted, setSubmitted] = useState<Entscheidung | null>(null);
  const [grund, setGrund] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/elternzeit-leiter/${token}`);
      if (!res.ok) {
        setLadeGrund(await grundAusAntwort(res));
        return;
      }
      const j = await res.json();
      setData(j.data);
    } catch {
      setLadeGrund("NETZ");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (entscheidung: Entscheidung) => {
    if (submitting) return;
    // Erst leeren UND zeichnen: Derselbe Hinweis noch einmal waere sonst keine
    // Aenderung — das Element bliebe stehen, und wer erneut ablehnt, hoerte nichts.
    flushSync(() => {
      setError(null);
      setGrundFehler(null);
    });
    if (entscheidung === "ABGELEHNT" && grund.trim().length < 10) {
      setGrundFehler(MINDESTLAENGE);
      return;
    }
    setSubmitting(entscheidung);
    try {
      const res = await fetch(`/api/elternzeit-leiter/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entscheidung,
          ablehnungGrund: entscheidung === "ABGELEHNT" ? grund : null,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "Fehler beim Absenden");
        return;
      }
      setSubmitted(entscheidung);
    } catch {
      setError("Verbindungsfehler");
    } finally {
      setSubmitting(null);
    }
  };

  const erneut = () => {
    setLadeGrund(null);
    setLoading(true);
    load();
  };

  if (loading) return <LinkZustand titel={TITEL} art="laedt" />;

  if (ladeGrund) return <LinkZustand titel={TITEL} art="grund" grund={ladeGrund} onErneut={erneut} />;

  if (submitted) {
    return (
      <LinkZustand
        titel={TITEL}
        unterzeile={data?.organizationName}
        art="fertig"
        ueberschrift={submitted === "GENEHMIGT" ? "Genehmigung erfasst" : "Ablehnung erfasst"}
      >
        Vielen Dank für Ihre Rückmeldung. Die Personalabteilung wurde benachrichtigt.
      </LinkZustand>
    );
  }

  if (!data) return null;

  return (
    <FormularRahmen
      titel={TITEL}
      unterzeile={data.organizationName}
      kopfZusatz={
        <span className="text-xs font-medium text-ink-2">
          Vorgang <span className="font-mono">{data.displayId}</span>
        </span>
      }
    >
      <h1 className="text-2xl font-semibold text-ink wrap-break-word">Stellungnahme zur Elternzeit</h1>
      <p className="mt-1 text-sm text-ink-2">
        {data.organizationName} · {data.employeeName} · {data.kindNummer}. Kind
      </p>

      {/* Fehler des letzten Absendeversuchs — angesagt; er bleibt bis zum
          naechsten Absenden (wie vorher). */}
      {error && (
        <Hinweis ton="critical" titel="Das hat nicht geklappt" ansagen className="mt-6">
          {error}
        </Hinweis>
      )}

      <Gruppe titel="Beantragte Zeiträume" className="mt-6">
        {data.abschnitte.map((a) => (
          <Zeile key={a.abschnittNr} label={`Abschnitt ${a.abschnittNr}`}>
            {formatDatumDE(a.von)} bis {formatDatumDE(a.bis)}
            {a.uebertragung3bis8 && (
              <span className="block text-xs font-normal text-ink-2">(Übertragung 3.–8. Lj.)</span>
            )}
            {a.teilzeit && a.teilzeitStunden && (
              <span className="block text-xs font-normal text-ink-2">(Teilzeit {a.teilzeitStunden} h/Woche)</span>
            )}
          </Zeile>
        ))}
      </Gruppe>

      <Gruppe
        titel="Ihre Entscheidung"
        beschreibung="Bitte bestätigen Sie den Antrag oder lehnen Sie mit Begründung ab."
        className="mt-6"
      >
        <div className="space-y-4 p-4">
          <Feld label="Anmerkung" fehler={grundFehler}>
            {(p) => (
              <textarea
                {...p}
                value={grund}
                onChange={(e) => setGrund(e.target.value)}
                rows={3}
                placeholder="Optionale Anmerkung — bei Ablehnung Pflicht (mind. 10 Zeichen)"
                className={FELD_KLASSE}
              />
            )}
          </Feld>

          <div className="flex flex-wrap gap-2">
            <Button
              variante="primary"
              onClick={() => submit("GENEHMIGT")}
              laedt={submitting === "GENEHMIGT"}
              aria-disabled={submitting === "ABGELEHNT" || undefined}
            >
              Genehmigen
            </Button>
            <Button
              variante="secondary"
              onClick={() => submit("ABGELEHNT")}
              laedt={submitting === "ABGELEHNT"}
              aria-disabled={submitting === "GENEHMIGT" || undefined}
            >
              Ablehnen
            </Button>
          </div>
        </div>
      </Gruppe>
    </FormularRahmen>
  );
}
