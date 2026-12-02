"use client";

/**
 * Elternzeit-Antrag (endgültig) — Magic-Link Einstiegsseite (Phase 2)
 *
 * Validiert Token 2 und zeigt entweder das 3-Schritt-Antragsformular
 * (Kind-Daten, Geburtsurkunde-Upload, Bestaetigung) oder eine Fehlermeldung.
 * Single-Use Schutz im Backend.
 */

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { grundAusAntwort, type LinkGrund } from "@/lib/oeffentliche-links";
import { ElternzeitAntragEndgForm } from "./elternzeit-antrag-endg-form";

export interface ElternzeitAntragEndgData {
  elternzeitId: string;
  displayId: string;
  employeeName: string;
  employeeFirstName: string;
  employeeLastName: string;
  organizationName: string;
  mandantNumber: string;
  personalgruppe: "TARIF_TV_L" | "BEAMTER" | "PLANSTELLENINHABER";
  geschlecht: "MUTTER" | "VATER";
  kindNummer: number;
  // Vorbelegung (HR-Eingaben)
  kindName: string | null;
  kindGeburtsdatum: string | null;
  kindGeschlecht: "TOCHTER" | "SOHN" | null;
  fruehgeburt: boolean;
  mehrlinge: boolean;
  geburtsurkundeBereitsHochgeladen: boolean;
  abschnitte: { abschnittNr: number; von: string; bis: string }[];
}

const TITEL = "Elternzeit: endgültiger Antrag";

export default function ElternzeitAntragEndgPage() {
  const params = useParams();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [grund, setGrund] = useState<LinkGrund | null>(null);
  const [data, setData] = useState<ElternzeitAntragEndgData | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch(`/api/elternzeit-antrag-endg/${token}`);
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

  return <ElternzeitAntragEndgForm token={token} initialData={data!} />;
}
