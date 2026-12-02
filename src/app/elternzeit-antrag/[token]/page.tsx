"use client";

/**
 * Elternzeit-Antrag (vorläufig) — Magic-Link Einstiegsseite
 *
 * Validiert den Token und zeigt entweder das 5-Schritt-Antragsformular
 * oder eine Fehlermeldung an. Single-Use Schutz im Backend.
 */

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { grundAusAntwort, type LinkGrund } from "@/lib/oeffentliche-links";
import { ElternzeitAntragForm } from "./elternzeit-antrag-form";

export interface ElternzeitAntragData {
  elternzeitId: string;
  displayId: string;
  employeeName: string;
  employeeFirstName: string;
  employeeLastName: string;
  employeePersonalNr: string | null;
  organizationName: string;
  mandantNumber: string;
  personalgruppe: "TARIF_TV_L" | "BEAMTER" | "PLANSTELLENINHABER";
  geschlecht: "MUTTER" | "VATER";
  kindNummer: number;
  ferienBegruendungPflicht: boolean;
  schulferien: {
    bezeichnung: string;
    von: string;
    bis: string;
    ferienTyp: "SOMMER" | "SONSTIGE";
  }[];
}

const TITEL = "Antrag auf Elternzeit";

export default function ElternzeitAntragPage() {
  const params = useParams();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [grund, setGrund] = useState<LinkGrund | null>(null);
  const [data, setData] = useState<ElternzeitAntragData | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch(`/api/elternzeit-antrag/${token}`);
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

  return <ElternzeitAntragForm token={token} initialData={data!} />;
}
