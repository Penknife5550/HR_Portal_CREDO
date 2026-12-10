/**
 * API: /api/offboarding/export
 *
 * GET – CSV-Export aller Offboarding-Vorgaenge (mit Filtern)
 * Berechtigt: SUPER_ADMIN, HR_LEITUNG, HR_SACHBEARBEITER
 */

import { OffboardingStatus } from "@prisma/client";
import { statusBedingung } from "@/lib/status-filter";
import { mandantBedingung, zeitraumBedingung } from "@/lib/listen-filter";
import { orgFilter } from "@/lib/permissions";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { csvZelle } from "@/lib/csv";
import { getSession } from "@/lib/auth";
import { formatDatumDE } from "@/lib/format";
import { heuteInBerlin } from "@/lib/kalendertag";
import { rueckgabeOffen } from "@/lib/ausgaben";

const ALLOWED_ROLES = ["SUPER_ADMIN", "HR_LEITUNG", "HR_SACHBEARBEITER"];

const EXIT_TYPE_LABELS: Record<string, string> = {
  KUENDIGUNG_ARBEITNEHMER: "Kündigung Arbeitnehmer",
  KUENDIGUNG_ARBEITGEBER: "Kündigung Arbeitgeber",
  AUFHEBUNGSVERTRAG: "Aufhebungsvertrag",
  BEFRISTUNGSENDE: "Befristungsende",
  RENTE_PENSION: "Rente / Pension",
  ERWERBSMINDERUNG: "Erwerbsminderung",
  ENTLASSUNG_BEAMTER: "Entlassung (Beamter)",
  VERSETZUNG: "Versetzung",
  TOD: "Todesfall",
  SONSTIGES: "Sonstiges",
};

const STATUS_LABELS: Record<string, string> = {
  INITIATED: "Erfasst",
  NOTICE_PERIOD: "Kündigungsfrist",
  HANDOVER_PHASE: "Übergabe",
  FINAL_SETTLEMENT: "Endabrechnung",
  COMPLETED: "Abgeschlossen",
  CANCELLED: "Abgebrochen",
};

/**
 * CSV-Feld escapen.
 *
 * Liegt jetzt in src/lib/csv.ts, gemeinsam mit dem Onboarding-Export: Die
 * beiden frueheren Fassungen dachten nur an Trennzeichen und
 * Anfuehrungszeichen — nicht an fuehrende Formelzeichen, die Excel und
 * LibreOffice als Formel auswerten.
 */
const escapeCsvField = csvZelle;

/** Kalendertag in deutscher Zeit (der Container laeuft in UTC); leer → "". */
function formatDate(date: Date | null | undefined): string {
  return formatDatumDE(date);
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return new Response("Nicht authentifiziert", { status: 401 });
    }

    if (!ALLOWED_ROLES.includes(session.role)) {
      return new Response("Keine Berechtigung", { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const organizationId = searchParams.get("organizationId");
    const search = searchParams.get("search")?.trim();
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const zeitraum = zeitraumBedingung(from, to);
    if (!zeitraum.ok) {
      return new Response(zeitraum.fehler, { status: 400 });
    }

    // Filter zusammenbauen (gleiche Logik wie GET /api/offboarding): gewählte
    // Einrichtung nur innerhalb der erlaubten, Zeitraum in Berliner
    // Kalendertagen (src/lib/listen-filter.ts).
    const where: Record<string, unknown> = {
      ...mandantBedingung(await orgFilter(session), organizationId),
    };
    // Dieselbe Statusliste wie die Kachel der Liste (`?status=A,B`).
    Object.assign(where, statusBedingung(status, Object.values(OffboardingStatus)));
    if (search) {
      where.OR = [
        { displayId: { contains: search, mode: "insensitive" } },
        { employeeEmail: { contains: search, mode: "insensitive" } },
        { employeeFirstName: { contains: search, mode: "insensitive" } },
        { employeeLastName: { contains: search, mode: "insensitive" } },
      ];
    }
    if (zeitraum.bedingung) where.createdAt = zeitraum.bedingung;

    const offboardings = await prisma.offboardingProcess.findMany({
      where,
      include: {
        organization: {
          select: { name: true, mandantNumber: true },
        },
        checklistItems: {
          select: { isCompleted: true },
        },
        returnItems: {
          select: { isReturned: true, zustand: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // CSV-Header
    const headers = [
      "Vorgangs-ID",
      "Vorname",
      "Nachname",
      "Dienst-E-Mail",
      "Private E-Mail",
      "Personalnummer",
      "Einrichtung",
      "Mandantennummer",
      "Austrittsart",
      "Letzter Arbeitstag",
      "Status",
      "Erfasst am",
      "Abgeschlossen am",
      "Checkliste",
      "Rückgaben",
    ];

    const rows = offboardings.map((o) => {
      const checklistCompleted = o.checklistItems.filter((i) => i.isCompleted).length;
      const checklistTotal = o.checklistItems.length;
      // „Erledigt“ statt „zurückgegeben“ (A4, G16): auch „fehlt“, „verbleibt“, „entfällt“.
      const returnReturned = o.returnItems.filter((i) => !rueckgabeOffen(i)).length;
      const returnTotal = o.returnItems.length;

      return [
        o.displayId || "",
        o.employeeFirstName || "",
        o.employeeLastName || "",
        o.employeeEmail || "",
        o.employeePrivateEmail || "",
        o.employeePersonalNr || "",
        o.organization?.name || "",
        o.organization?.mandantNumber || "",
        EXIT_TYPE_LABELS[o.exitType] || o.exitType || "",
        formatDate(o.lastWorkingDay),
        STATUS_LABELS[o.status] || o.status || "",
        formatDate(o.createdAt),
        o.status === "COMPLETED" ? formatDate(o.updatedAt) : "",
        `${checklistCompleted}/${checklistTotal}`,
        `${returnReturned}/${returnTotal}`,
      ].map((v) => escapeCsvField(String(v)));
    });

    // BOM + CSV zusammenbauen
    const csvContent =
      "\uFEFF" +
      headers.join(";") +
      "\n" +
      rows.map((row) => row.join(";")).join("\n");

    return new Response(csvContent, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="offboarding-export-${heuteInBerlin()}.csv"`,
      },
    });
  } catch (error) {
    console.error("Fehler beim CSV-Export:", error);
    return new Response("Interner Serverfehler", { status: 500 });
  }
}
