"use client";

/**
 * Exit-Interview – Magic-Link Einstiegsseite
 *
 * Validiert den Token und zeigt entweder das Exit-Interview-Formular
 * oder eine Fehlermeldung an.
 */

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { grundAusAntwort, type LinkGrund } from "@/lib/oeffentliche-links";
import { ExitInterviewForm } from "./exit-interview-form";

export interface TemplateSnapshotQuestion {
  id: string;
  questionText: string;
  questionType: "RATING_5_STAR" | "FREE_TEXT" | "MULTIPLE_CHOICE" | "SINGLE_CHOICE" | "ENPS";
  isRequired: boolean;
  orderIndex: number;
  options: string[] | null;
  roleFilter: string | null;
}

export interface TemplateSnapshotCategory {
  id: string;
  name: string;
  description: string | null;
  orderIndex: number;
  questions: TemplateSnapshotQuestion[];
}

export interface TemplateSnapshot {
  templateId: string;
  name: string;
  description: string | null;
  version: number;
  introText: string | null;
  dsgvoText: string | null;
  categories: TemplateSnapshotCategory[];
}

export interface ExitInterviewResponse {
  id: string;
  snapshotQuestionId: string;
  ratingValue: number | null;
  textValue: string | null;
  choiceValues: string[] | null;
  singleChoiceValue: string | null;
}

export interface ExitInterviewData {
  templateSnapshot: TemplateSnapshot;
  responses: ExitInterviewResponse[];
  employeeFirstName: string;
  organizationName: string;
  dsgvoAccepted: boolean;
}

const TITEL = "Exit-Interview";

export default function ExitInterviewPage() {
  const params = useParams();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [grund, setGrund] = useState<LinkGrund | null>(null);
  const [data, setData] = useState<ExitInterviewData | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch(`/api/exit-interview/${token}`);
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

  // Ungueltig, abgelaufen — oder schon abgeschlossen (410 „bereits
  // abgeschlossen" → BEREITS_ABGEGEBEN, als Erfolg gezeigt)
  if (grund) return <LinkZustand titel={TITEL} art="grund" grund={grund} onErneut={erneut} />;

  // Formular anzeigen
  return (
    <ExitInterviewForm
      token={token}
      initialData={data!}
    />
  );
}
