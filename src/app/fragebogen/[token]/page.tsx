"use client";

/**
 * Personalfragebogen – Magic-Link Einstiegsseite
 *
 * Validiert den Token und zeigt entweder den Fragebogen
 * oder eine Fehlermeldung an.
 */

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { grundAusAntwort, type LinkGrund } from "@/lib/oeffentliche-links";
import { FragebogenForm } from "./fragebogen-form";

interface OnboardingData {
  onboardingId: string;
  email: string;
  organization: {
    name: string;
    mandantNumber: string;
    type: string;
  };
  questionnaireType: string;
  status: string;
  /**
   * Hat die Person selbst abgesendet? Kommt aus der API
   * (`mitarbeiterAbgesendet` in src/lib/onboarding-spuren.ts). Optional, weil
   * aeltere Antworten und Testfixtures es nicht tragen — fehlt es, gilt es als
   * nicht abgesendet, und das Formular bleibt sichtbar.
   */
  mitarbeiterAbgesendet?: boolean;
  personalData: Record<string, unknown> | null;
}

/**
 * Wann die Karte „bereits eingereicht" statt des Formulars erscheint.
 *
 * Nur wenn die Person SELBST abgesendet hat — oder HR den Vorgang schon
 * geprueft oder abgeschlossen hat (dann ist der Link fuer sie ohnehin zu).
 * Frueher reichte ein Status SUPERVISOR_PENDING/SUPERVISOR_SUBMITTED: Sendete
 * die Fuehrungskraft zuerst ab, sah die Person „bereits eingereicht", obwohl
 * ihr Fragebogen bei Schritt 4 stand — und kam nie mehr hinein.
 */
function istEingereicht(data: OnboardingData | null): boolean {
  if (!data) return false;
  return (
    data.mitarbeiterAbgesendet === true ||
    data.status === "REVIEWED" ||
    data.status === "COMPLETED"
  );
}

const TITEL = "Personalfragebogen";

export default function FragebogenPage() {
  const params = useParams();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [grund, setGrund] = useState<LinkGrund | null>(null);
  const [data, setData] = useState<OnboardingData | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch(`/api/fragebogen/${token}`);
      if (!res.ok) {
        setGrund(await grundAusAntwort(res));
        return;
      }
      const result = await res.json();
      setData(result);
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

  if (loading) return <LinkZustand titel={TITEL} art="laedt" />;

  if (grund) return <LinkZustand titel={TITEL} art="grund" grund={grund} onErneut={erneut} />;

  // Fragebogen bereits eingereicht (siehe istEingereicht)
  if (istEingereicht(data)) {
    return (
      <LinkZustand titel={TITEL} unterzeile={data?.organization.name} art="fertig" ueberschrift="Fragebogen bereits eingereicht">
        Vielen Dank! Ihr Personalfragebogen ist bei der Personalabteilung eingegangen. Sie müssen nichts
        mehr tun.
      </LinkZustand>
    );
  }

  // Fragebogen anzeigen
  return (
    <FragebogenForm
      token={token}
      initialData={data!}
    />
  );
}
