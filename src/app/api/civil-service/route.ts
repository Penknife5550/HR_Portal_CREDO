/**
 * API: /api/civil-service
 *
 * GET  – Alle Verbeamtungsvorgaenge auflisten (mit Filtern & Pagination)
 * POST – Neuen Verbeamtungsvorgang anlegen
 */

import { CivilServiceStatus } from "@prisma/client";
import { statusBedingung } from "@/lib/status-filter";
import { mandantBedingung, zeitraumBedingung } from "@/lib/listen-filter";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { createCivilServiceSchema } from "@/lib/validations/civil-service";
import { orgFilter, HR_EDIT_ROLES } from "@/lib/permissions";
import { triggerWebhooks } from "@/lib/webhooks";
import { formatEmployeeName } from "@/lib/format";
import { vorgangsjahrInBerlin } from "@/lib/vorgangsjahr";
import {
  CIVIL_SERVICE_CHECKLIST_TEMPLATE,
  CIVIL_SERVICE_PHASES,
} from "@/lib/civil-service-checklist-template";

// =============================================
// GET /api/civil-service – Alle Vorgaenge auflisten
// =============================================
export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: "Nicht authentifiziert" },
        { status: 401 }
      );
    }

    // Rollencheck: NUR HR — dieselbe Entscheidung wie an der Detailroute
    // (16.10.2026, die Verbeamtung ist reine HR-Arbeit). Vorher `PORTAL_ROLES`.
    //
    // Hier wiegt es besonders: Die Abfrage unten nimmt `include` ohne `select`
    // am Vorgang, die Antwort trug also je Zeile den LEBENDEN Antrags-Token
    // (`applicationToken`) und dazu `applicationData`, `prerequisites` (mit den
    // Art.-9-Angaben zu Amtsarzt und Gemeinde) und `stakeholders` — und das
    // fuer bis zu `limit` Vorgaenge auf einen Aufruf. Wer die Liste je fuer
    // mandantenbeschraenkte Rollen oeffnet, schneidet sie vorher per `select`
    // zu; die Rollenpruefung hier ist nicht der Ersatz dafuer, nur der
    // derzeitige Schutz.
    if (!HR_EDIT_ROLES.includes(session.role)) {
      return NextResponse.json(
        { error: "Keine Berechtigung" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const organizationId = searchParams.get("organizationId");
    const search = searchParams.get("search")?.trim();
    const page = Math.max(parseInt(searchParams.get("page") || "1"), 1);
    const rawLimit = parseInt(searchParams.get("limit") || "50");
    const limit = Math.min(Math.max(isNaN(rawLimit) ? 50 : rawLimit, 1), 200);
    const skip = (page - 1) * limit;

    // Sortierung
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? "asc" : "desc";
    const allowedSortFields = [
      "createdAt",
      "displayId",
      "targetStartDate",
      "status",
      "employeeLastName",
      "currentStep",
    ];
    const orderByField = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";
    const orderBy = { [orderByField]: sortOrder };

    // Datums-Filter
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    // Filter zusammenbauen (inkl. Org-Einschraenkung), ohne den Status: Den
    // bekommt nur die Liste, nicht die Status-Zaehler (unten).
    // Gewählte Einrichtung nur innerhalb der erlaubten; Zeitraum in Berliner
    // Kalendertagen, unlesbar = 400 (src/lib/listen-filter.ts).
    const zeitraum = zeitraumBedingung(from, to);
    if (!zeitraum.ok) {
      return NextResponse.json({ error: zeitraum.fehler }, { status: 400 });
    }
    const baseWhere: Record<string, unknown> = {
      ...mandantBedingung(await orgFilter(session), organizationId),
    };
    if (zeitraum.bedingung) baseWhere.createdAt = zeitraum.bedingung;
    if (search) {
      baseWhere.OR = [
        { displayId: { contains: search, mode: "insensitive" } },
        { employeeEmail: { contains: search, mode: "insensitive" } },
        { employeeFirstName: { contains: search, mode: "insensitive" } },
        { employeeLastName: { contains: search, mode: "insensitive" } },
      ];
    }

    const where: Record<string, unknown> = { ...baseWhere };
    // Eine Kachel kann mehrere Status tragen (`?status=A,B`, src/lib/status-filter.ts).
    Object.assign(where, statusBedingung(status, Object.values(CivilServiceStatus)));

    const [processes, total, statusCounts] = await Promise.all([
      prisma.civilServiceProcess.findMany({
        where,
        include: {
          organization: {
            select: { id: true, name: true, mandantNumber: true, type: true },
          },
          phases: {
            select: { phaseKey: true, status: true },
            orderBy: { orderIndex: "asc" },
          },
          _count: {
            select: {
              assessments: true,
              documents: true,
              checklistItems: true,
            },
          },
          checklistItems: {
            select: { isCompleted: true },
          },
        },
        orderBy,
        take: limit,
        skip,
      }),
      prisma.civilServiceProcess.count({ where }),
      // MIT dem Filter der Liste: Die Status-Zaehler zaehlten bis zum
      // 16.10.2026 ueber ALLE Traeger, waehrend die Liste darunter gefiltert
      // war — die Kacheln nannten also Zahlen aus Einrichtungen, die der
      // Abfrage nicht zustanden. Aber OHNE den Status (`baseWhere`, wie in der
      // Elternzeit): Die Kacheln sind der Statusfilter; mit ihm fielen nach
      // einem Klick alle anderen Kacheln auf 0.
      prisma.civilServiceProcess.groupBy({
        by: ["status"],
        where: baseWhere,
        _count: { status: true },
      }),
    ]);

    // Checklisten-Fortschritt aufbereiten
    const data = processes.map(({ checklistItems, ...rest }) => ({
      ...rest,
      checklistProgress: {
        completed: checklistItems.filter((item) => item.isCompleted).length,
        total: checklistItems.length,
      },
    }));

    // Status-Zaehler als Objekt
    const statusCountsMap: Record<string, number> = {};
    for (const sc of statusCounts) {
      statusCountsMap[sc.status] = sc._count.status;
    }

    return NextResponse.json({
      data,
      total,
      page,
      limit,
      statusCounts: statusCountsMap,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("Fehler beim Laden der Verbeamtungsvorgaenge:", error);
    return NextResponse.json(
      { error: "Interner Serverfehler" },
      { status: 500 }
    );
  }
}

// =============================================
// POST /api/civil-service – Neuen Vorgang anlegen
// =============================================
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: "Nicht authentifiziert" },
        { status: 401 }
      );
    }

    // Rollencheck: nur HR-Rollen
    const hrRoles = ["SUPER_ADMIN", "HR_LEITUNG", "HR_SACHBEARBEITER"];
    if (!hrRoles.includes(session.role)) {
      return NextResponse.json(
        { error: "Keine Berechtigung" },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = createCivilServiceSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.errors[0];
      return NextResponse.json({ error: firstError.message }, { status: 400 });
    }

    const {
      employeeFirstName,
      employeeLastName,
      employeeEmail,
      employeePersonalNr,
      organizationId,
      targetStartDate,
      employeeId,
      stakeholders,
    } = parsed.data;

    // Organisation pruefen
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
    });
    if (!org) {
      return NextResponse.json(
        { error: "Organisation nicht gefunden" },
        { status: 404 }
      );
    }

    // displayId generieren: "PSI-{year}-{orgShortName}-{sequential}" — Jahr
    // und Zaehlbereich in deutscher Zeit, der Container laeuft in UTC
    // (src/lib/vorgangsjahr.ts).
    const { jahr: currentYear, von: yearStart, bis: yearEnd } = vorgangsjahrInBerlin(new Date());
    const shortName = org.shortName || org.mandantNumber;

    let displayId = "";
    let sequentialNumber = 0;

    for (let attempt = 0; attempt < 3; attempt++) {
      const countThisYear = await prisma.civilServiceProcess.count({
        where: {
          organizationId,
          createdAt: { gte: yearStart, lt: yearEnd },
        },
      });
      sequentialNumber = countThisYear + 1 + attempt;
      displayId = `PSI-${currentYear}-${shortName}-${sequentialNumber
        .toString()
        .padStart(3, "0")}`;
      const exists = await prisma.civilServiceProcess.findUnique({
        where: { displayId },
        select: { id: true },
      });
      if (!exists) break;
    }

    // Gesamte Erstellung in einer Transaktion
    const civilService = await prisma.$transaction(async (tx) => {
      // Verbeamtungsvorgang erstellen
      const created = await tx.civilServiceProcess.create({
        data: {
          displayId,
          sequentialNumber,
          organizationId,
          employeeFirstName,
          employeeLastName,
          employeeEmail,
          employeePersonalNr: employeePersonalNr || null,
          employeeId: employeeId || null,
          targetStartDate: targetStartDate ? new Date(targetStartDate) : null,
          status: "DRAFT",
          currentStep: 1,
          initiatedById: session.userId,
          stakeholders: stakeholders ? (stakeholders as any) : undefined,
        },
        include: {
          organization: true,
        },
      });

      // Alle 11 Phasen erstellen
      await tx.civilServicePhase.createMany({
        data: CIVIL_SERVICE_PHASES.map((phase) => ({
          processId: created.id,
          phaseKey: phase.phaseKey,
          phaseName: phase.phaseName,
          orderIndex: phase.orderIndex,
          status: "PENDING",
        })),
      });

      // Alle Checklisten-Items aus Template erstellen
      await tx.civilServiceChecklistItem.createMany({
        data: CIVIL_SERVICE_CHECKLIST_TEMPLATE.map((item, index) => ({
          processId: created.id,
          step: item.step,
          phase: item.phase,
          category: item.category,
          title: item.title,
          description: item.description || null,
          assignee: item.assignee,
          isGatekeeper: item.isGatekeeper,
          linkedDocumentType: item.linkedDocumentType || null,
          orderIndex: index,
        })),
      });

      // Audit-Log
      await tx.auditLog.create({
        data: {
          civilServiceId: created.id,
          userId: session.userId,
          processType: "CIVIL_SERVICE",
          action: "CIVIL_SERVICE_CREATED",
          details: {
            employeeEmail,
            employeeName: `${employeeFirstName} ${employeeLastName}`,
            organization: org.name,
            displayId,
          },
        },
      });

      return created;
    });

    // Vorgang mit allen Includes zurueckgeben
    const result = await prisma.civilServiceProcess.findUnique({
      where: { id: civilService.id },
      include: {
        organization: true,
        phases: { orderBy: { orderIndex: "asc" } },
        checklistItems: { orderBy: { orderIndex: "asc" } },
      },
    });

    // Webhook fire-and-forget (triggerWebhooks wirft nie, blockiert Response nicht).
    // .catch() als doppelte Sicherheit für den theoretischen Fall, dass die
    // "wirft nie"-Garantie verletzt wird (z. B. durch Test-Mocks).
    triggerWebhooks("psi-created", {
      civilServiceId: civilService.id,
      displayId: civilService.displayId,
      employeeEmail: civilService.employeeEmail,
      employeeName: formatEmployeeName(civilService),
      organization: org.name,
      mandantNumber: org.mandantNumber,
      targetStartDate: civilService.targetStartDate?.toISOString() ?? null,
    }).catch((err) =>
      console.error("[psi-created] Webhook-Fehler:", err instanceof Error ? err.message : err)
    );

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Fehler beim Anlegen des Verbeamtungsvorgangs:", error);
    return NextResponse.json(
      { error: "Interner Serverfehler" },
      { status: 500 }
    );
  }
}
