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
import { fragebogenEingereicht, type FragebogenStand } from "@/lib/fragebogen-stand";
import { FragebogenForm } from "./fragebogen-form";
import { FragebogenStatusSeite } from "./status-seite";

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
  /** Stand nach der Abgabe (U5b); fehlt bei aelteren Antworten. */
  stand?: FragebogenStand | null;
  personalData: Record<string, unknown> | null;
}

/** Regel und Begruendung: `fragebogenEingereicht` in src/lib/fragebogen-stand.ts. */
function istEingereicht(data: OnboardingData | null): boolean {
  if (!data) return false;
  return fragebogenEingereicht(data.mitarbeiterAbgesendet === true, data.status);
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

  // Nach der Abgabe: Statusseite (siehe istEingereicht). Ohne `stand`
  // (aeltere Antwort) bleibt die schlichte Fertig-Karte.
  if (istEingereicht(data)) {
    if (data?.stand) {
      return <FragebogenStatusSeite titel={TITEL} unterzeile={data.organization.name} stand={data.stand} />;
    }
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
