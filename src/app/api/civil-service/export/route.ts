/**
 * API: /api/civil-service/export
 *
 * GET – CSV-Export der Verbeamtungsvorgänge mit den Filtern der Liste
 * (Kachel `?status=A,B`, Einrichtung, Suche, Zeitraum der Anlage).
 * Berechtigt: `HR_EDIT_ROLES` — dieselbe Rolle wie die Liste
 * (`GET /api/civil-service`).
 *
 * Den Knopf „CSV“ zeigte die Liste schon lange (`exportEndpoint` in
 * `civil-service-config.tsx`), die Route fehlte bis 12/2026 (404).
 *
 * Die Abfrage nimmt bewusst ein `select`: Der Vorgang trägt den lebenden
 * Antrags-Token, die Antworten der Lehrkraft und Art.-9-Angaben
 * (`prerequisites`) — nichts davon gehört in eine Datei, die auf einem
 * Arbeitsplatz liegen bleibt.
 */

import { CivilServiceStatus } from "@prisma/client";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { csvZelle } from "@/lib/csv";
import { getSession } from "@/lib/auth";
import { formatDatumDE } from "@/lib/format";
import { heuteInBerlin } from "@/lib/kalendertag";
import { fehlerKennung } from "@/lib/fehler-kennung";
import { orgFilter, HR_EDIT_ROLES } from "@/lib/permissions";
import { statusBedingung } from "@/lib/status-filter";
import { mandantBedingung, zeitraumBedingung } from "@/lib/listen-filter";
import { CIVIL_SERVICE_STATUS_LABELS, CIVIL_SERVICE_STEP_LABELS } from "@/lib/constants";

const ART_LABELS: Record<string, string> = {
  PROBE: "PSI auf Probe",
  LIFETIME: "PSI auf Lebenszeit",
};

/** Kopfzeile der Datei, in der Reihenfolge der Spalten. */
const CIVIL_SERVICE_EXPORT_SPALTEN = [
  "Vorgangs-ID",
  "Vorname",
  "Nachname",
  "E-Mail",
  "Personalnummer",
  "Schule",
  "Mandantennummer",
  "Art",
  "Status",
  "Schritt",
  "Geplanter Beginn",
  "Probezeit ab",
  "Probezeit bis",
  "Erfasst am",
  "Abgeschlossen am",
] as const;

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return new Response("Nicht authentifiziert", { status: 401 });
    }
    if (!HR_EDIT_ROLES.includes(session.role)) {
      return new Response("Keine Berechtigung", { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim();
    const zeitraum = zeitraumBedingung(searchParams.get("from"), searchParams.get("to"));
    if (!zeitraum.ok) {
      return new Response(zeitraum.fehler, { status: 400 });
    }

    // Dieselben Filter wie GET /api/civil-service.
    const where: Record<string, unknown> = {
      ...mandantBedingung(await orgFilter(session), searchParams.get("organizationId")),
      ...statusBedingung(searchParams.get("status"), Object.values(CivilServiceStatus)),
    };
    if (zeitraum.bedingung) where.createdAt = zeitraum.bedingung;
    if (search) {
      where.OR = [
        { displayId: { contains: search, mode: "insensitive" } },
        { employeeEmail: { contains: search, mode: "insensitive" } },
        { employeeFirstName: { contains: search, mode: "insensitive" } },
        { employeeLastName: { contains: search, mode: "insensitive" } },
      ];
    }

    const vorgaenge = await prisma.civilServiceProcess.findMany({
      where,
      select: {
        displayId: true,
        employeeFirstName: true,
        employeeLastName: true,
        employeeEmail: true,
        employeePersonalNr: true,
        type: true,
        status: true,
        currentStep: true,
        targetStartDate: true,
        probationStartDate: true,
        probationEndDate: true,
        createdAt: true,
        completedAt: true,
        organization: { select: { name: true, mandantNumber: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const zeilen = vorgaenge.map((v) =>
      [
        v.displayId,
        v.employeeFirstName,
        v.employeeLastName,
        v.employeeEmail,
        v.employeePersonalNr ?? "",
        v.organization?.name ?? "",
        v.organization?.mandantNumber ?? "",
        ART_LABELS[v.type] ?? v.type,
        CIVIL_SERVICE_STATUS_LABELS[v.status]?.label ?? v.status,
        CIVIL_SERVICE_STEP_LABELS[v.currentStep] ?? String(v.currentStep),
        formatDatumDE(v.targetStartDate),
        formatDatumDE(v.probationStartDate),
        formatDatumDE(v.probationEndDate),
        formatDatumDE(v.createdAt),
        formatDatumDE(v.completedAt),
      ].map((wert) => csvZelle(String(wert ?? ""))),
    );

    // BOM, damit Excel die Umlaute erkennt; Semikolon wie im Offboarding-Export.
    const csv =
      "﻿" +
      CIVIL_SERVICE_EXPORT_SPALTEN.join(";") +
      "\n" +
      zeilen.map((z) => z.join(";")).join("\n");

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="verbeamtung-export-${heuteInBerlin()}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[civil-service/export] Fehler:", fehlerKennung(error));
    return new Response("Interner Serverfehler", { status: 500 });
  }
}
