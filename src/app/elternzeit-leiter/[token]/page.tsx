"use client";

/**
 * Einrichtungsleiter-Genehmigung — Magic-Link Page (Phase 2)
 *
 * Token-validierte Single-Use-Page. Zeigt den Antrag an und erlaubt
 * Genehmigung oder Ablehnung mit Begruendung.
 */

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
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

const TITEL = "Elternzeit: Stellungnahme";

export default function LeiterPage() {
  const params = useParams();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [ladeGrund, setLadeGrund] = useState<LinkGrund | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<LeiterAntragData | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<"GENEHMIGT" | "ABGELEHNT" | null>(
    null,
  );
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

  const submit = async (entscheidung: "GENEHMIGT" | "ABGELEHNT") => {
    if (entscheidung === "ABGELEHNT" && grund.trim().length < 10) {
      setError("Bitte mind. 10 Zeichen Begruendung angeben.");
      return;
    }
    setSubmitting(true);
    setError(null);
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
      setSubmitting(false);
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
      kopfZusatz={<p className="font-mono text-sm font-semibold text-ink">{data.displayId}</p>}
    >
      <h1 className="text-2xl font-bold">Stellungnahme zur Elternzeit</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {data.organizationName} · {data.employeeName} · {data.kindNummer}. Kind
      </p>

      {error && (
        <div className="mt-4 rounded-lg border border-credo-rot/30 bg-credo-rot/10 px-4 py-3 text-sm text-credo-rot">
          {error}
        </div>
      )}

      <section className="mt-6 rounded-lg border bg-card p-6">
        <h2 className="text-sm font-semibold text-primary">
          Beantragte Zeitraeume
        </h2>
        <div className="mt-3 space-y-2">
          {data.abschnitte.map((a) => (
            <div key={a.abschnittNr} className="text-sm">
              <span className="font-medium">Abschnitt {a.abschnittNr}:</span>{" "}
              {new Date(a.von).toLocaleDateString("de-DE")} bis{" "}
              {new Date(a.bis).toLocaleDateString("de-DE")}
              {a.uebertragung3bis8 && (
                <span className="ml-2 text-xs text-muted-foreground">
                  (Uebertragung 3.–8. Lj.)
                </span>
              )}
              {a.teilzeit && a.teilzeitStunden && (
                <span className="ml-2 text-xs text-muted-foreground">
                  (Teilzeit {a.teilzeitStunden} h/Woche)
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-lg border bg-card p-6">
        <h2 className="text-sm font-semibold text-primary">Ihre Entscheidung</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Bitte bestaetigen Sie den Antrag oder lehnen Sie mit Begruendung ab.
        </p>

        <textarea
          value={grund}
          onChange={(e) => setGrund(e.target.value)}
          rows={3}
          placeholder="Optionale Anmerkung — bei Ablehnung Pflicht (mind. 10 Zeichen)"
          className="mt-3 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
        />

        <div className="mt-4 flex gap-2">
          <button
            onClick={() => submit("GENEHMIGT")}
            disabled={submitting}
            className="rounded-lg bg-credo-gruen px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Genehmigen
          </button>
          <button
            onClick={() => submit("ABGELEHNT")}
            disabled={submitting}
            className="rounded-lg border border-destructive px-4 py-2 text-sm font-medium text-destructive disabled:opacity-50"
          >
            Ablehnen
          </button>
        </div>
      </section>
    </FormularRahmen>
  );
}
