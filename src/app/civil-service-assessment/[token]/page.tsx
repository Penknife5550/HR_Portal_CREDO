"use client";

/**
 * Beurteilungs-Magic-Link – Einstiegsseite für Schulleitungen
 *
 * Validiert den Token und zeigt entweder den Bewertungsbogen
 * (BEURTEILUNG oder REFERENZ) oder eine Fehlermeldung an.
 */

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { grundAusAntwort, type LinkGrund } from "@/lib/oeffentliche-links";
import { AssessmentForm } from "./assessment-form";

// =============================================
// Typen
// =============================================

export interface SnapshotCriterion {
  id: string;
  name: string;
  description: string | null;
  weight: number;
  orderIndex: number;
}

export interface SnapshotCategory {
  id: string;
  name: string;
  description?: string | null;
  weight: number;
  orderIndex: number;
  isMandatory?: boolean;
  legalReference?: string | null;
  criteria: SnapshotCriterion[];
}

export interface TemplateSnapshot {
  templateId?: string | null;
  name?: string;
  version?: number;
  scaleType?: "BRL_1_5" | "SCHULNOTEN_1_6";
  scaleLabels?: Record<string, string>;
  categories: SnapshotCategory[];
}

export interface AssessmentData {
  id: string;
  assessmentNumber: number;
  assessmentType: "BEURTEILUNG" | "REFERENZ";
  recipientName: string | null;
  recipientEmail: string;
  templateSnapshot: TemplateSnapshot | null;
  scaleType: "BRL_1_5" | "SCHULNOTEN_1_6" | null;
  ratingsData: Record<string, number> | null;
  referenceData: Record<string, string> | null;
  gemeindeReferenz: string | null;
  overallGrade: number | null;
  meetsRequirements: boolean | null;
  meetsRequirementsManual: boolean | null;
  overallReasoning: string | null;
  // Workflow-Felder Phase 3
  scheduledDate: string | null;
  announcedAt: string | null;
  fach: string | null;
  klasse: string | null;
  vertrauenslehrkraft: string | null;
  unbiasedConfirmed: boolean | null;
  unbiasedConfirmedAt: string | null;
  postReviewAt: string | null;
  postReviewNotes: string | null;
  beurteilungsgespraechAt: string | null;
  beurteilungsgespraechNotes: string | null;
  verifyToken: string | null;
  employee: {
    name: string;
    organizationName: string;
  };
}

const TITEL = "Dienstliche Beurteilung";

export default function CivilServiceAssessmentPage() {
  const params = useParams();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [grund, setGrund] = useState<LinkGrund | null>(null);
  const [data, setData] = useState<AssessmentData | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch(`/api/civil-service-assessment/${token}`);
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

  // Beurteilungsbogen anzeigen
  return <AssessmentForm token={token} initialData={data!} />;
}
