"use client";

/**
 * LK-Antrag auf Verbeamtung (PSI) – Magic-Link Einstiegsseite
 *
 * Validiert den Token und zeigt entweder das Antragsformular
 * oder eine Fehlermeldung an.
 */

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { grundAusAntwort, type LinkGrund } from "@/lib/oeffentliche-links";
import { ApplicationForm } from "./application-form";

// =============================================
// Typen
// =============================================

export interface ApplicationData {
  processId: string;
  displayId: string;
  employeeName: string;
  employeeEmail: string;
  organizationName: string;
  organizationShortName: string | null;
  prerequisites: Record<string, unknown> | null;
  applicationData: {
    prerequisites?: Record<string, unknown>;
    employeeStatement?: string | null;
    lastSavedAt?: string;
  } | null;
}

const TITEL = "Antrag auf Verbeamtung";

export default function CivilServiceApplicationPage() {
  const params = useParams();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [grund, setGrund] = useState<LinkGrund | null>(null);
  const [data, setData] = useState<ApplicationData | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch(`/api/civil-service-application/${token}`);
      if (!res.ok) {
        setGrund(await grundAusAntwort(res));
        return;
      }
      const result = await res.json();
      setData(result.data);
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

  // Formular anzeigen
  return <ApplicationForm token={token} initialData={data!} />;
}
