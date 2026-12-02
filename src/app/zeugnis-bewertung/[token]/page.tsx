"use client";

/**
 * Zeugnis-Bewertungsbogen – Magic-Link Einstiegsseite
 *
 * Validiert den Token und zeigt entweder den Bewertungsbogen
 * für den jeweiligen Vorgesetzten oder eine Fehlermeldung an.
 */

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { grundAusAntwort, type LinkGrund } from "@/lib/oeffentliche-links";
import { ZeugnisBewertungForm } from "./zeugnis-bewertung-form";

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
  description: string | null;
  weight: number;
  orderIndex: number;
  criteria: SnapshotCriterion[];
}

export interface TemplateSnapshot {
  templateId: string;
  templateName: string;
  version: number;
  jobGroup: string;
  categories: SnapshotCategory[];
  formulierungen: {
    id: string;
    criterionKey: string;
    grade: number;
    formulation: string;
  }[];
}

export interface ExistingRating {
  id: string;
  snapshotCriterionId: string;
  snapshotCategoryId: string;
  grade: number;
  comment: string | null;
}

export interface ZeugnisBewertungData {
  id: string;
  status: string;
  supervisorName: string | null;
  jobGroup: string;
  templateSnapshot: TemplateSnapshot;
  ratings: ExistingRating[];
  overallGrade: number | null;
  overallGradeRounded: number | null;
  employee: {
    name: string;
    organizationName: string;
    lastWorkingDay: string;
  };
}

const TITEL = "Zeugnis-Bewertung";

export default function ZeugnisBewertungPage() {
  const params = useParams();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [grund, setGrund] = useState<LinkGrund | null>(null);
  const [data, setData] = useState<ZeugnisBewertungData | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch(`/api/zeugnis-bewertung/${token}`);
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

  // Bewertungsbogen anzeigen
  return <ZeugnisBewertungForm token={token} initialData={data!} />;
}
