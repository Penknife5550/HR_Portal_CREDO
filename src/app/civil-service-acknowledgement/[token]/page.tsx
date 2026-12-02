"use client";

/**
 * Lehrkraft-Bekanntgabe-Page (Magic Link)
 *
 * Validiert den Token und zeigt entweder das Acknowledgement-Formular
 * (Read-Only-Beurteilung + Gegenaeusserungs-Textarea + Quittierungs-Button)
 * oder eine Fehlermeldung an.
 *
 * Rechtsgrundlage: § 92 Abs. 1 LBG NRW (Bekanntgabe + Gegenaeusserungsrecht)
 */

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { grundAusAntwort, type LinkGrund } from "@/lib/oeffentliche-links";
import { AcknowledgementForm } from "./acknowledgement-form";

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

export interface AckTemplateSnapshot {
  templateId?: string | null;
  name?: string;
  version?: number;
  scaleType?: "BRL_1_5" | "SCHULNOTEN_1_6";
  scaleLabels?: Record<string, string>;
  categories: SnapshotCategory[];
}

export interface AcknowledgementData {
  id: string;
  assessmentNumber: number;
  assessmentType: "BEURTEILUNG" | "REFERENZ";
  recipientName: string | null;
  recipientEmail: string;

  templateSnapshot: AckTemplateSnapshot | null;
  scaleType: "BRL_1_5" | "SCHULNOTEN_1_6" | null;
  ratingsData: Record<string, number> | null;
  referenceData: Record<string, string> | null;
  gemeindeReferenz: string | null;
  overallGrade: number | null;
  meetsRequirementsManual: boolean | null;
  overallReasoning: string | null;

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

  submittedAt: string;
  releasedToEmployeeAt: string | null;
  acknowledgedByEmployeeAt: string | null;
  rebuttalText: string | null;
  rebuttalAt: string | null;
  archivedAt: string | null;
  verifyToken: string | null;

  employee: {
    name: string;
    organizationName: string;
  };
}

const TITEL = "Kenntnisnahme der Beurteilung";

export default function CivilServiceAcknowledgementPage() {
  const params = useParams();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [grund, setGrund] = useState<LinkGrund | null>(null);
  const [data, setData] = useState<AcknowledgementData | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch(`/api/civil-service-acknowledgement/${token}`);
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

  return <AcknowledgementForm token={token} initialData={data!} />;
}
