/**
 * Elternzeit Dashboard – Konfiguration für ProcessDashboard
 */

import { vorgangPfad } from "@/lib/adressen";
import type { ProcessDashboardConfig } from "@/components/process-dashboard/types";

const ELTERNZEIT_STATUS_LABELS: Record<
  string,
  { label: string; color: string }
> = {
  ANGELEGT: { label: "Angelegt", color: "bg-gray-100 text-gray-800" },
  ANTRAG_VORL_VERSANDT: {
    label: "Antrag versandt",
    color: "bg-blue-100 text-blue-800",
  },
  ANTRAG_VORL_EINGEREICHT: {
    label: "Antrag eingereicht",
    color: "bg-yellow-100 text-yellow-800",
  },
  VORLAEUFIG_GENEHMIGT: {
    label: "Vorl. genehmigt",
    color: "bg-purple-100 text-purple-800",
  },
  VORLAEUFIG_ABGELEHNT: {
    label: "Vorl. abgelehnt",
    color: "bg-red-100 text-red-800",
  },
  ANTRAG_ENDG_VERSANDT: {
    label: "Endg. Antrag versandt",
    color: "bg-blue-100 text-blue-800",
  },
  ANTRAG_ENDG_EINGEREICHT: {
    label: "Endg. eingereicht",
    color: "bg-yellow-100 text-yellow-800",
  },
  GENEHMIGT: { label: "Genehmigt", color: "bg-green-100 text-green-800" },
  AKTIV: { label: "Aktiv", color: "bg-green-100 text-green-800" },
  UNTERBROCHEN: { label: "Unterbrochen", color: "bg-orange-100 text-orange-800" },
  RUECKKEHR_GEPLANT: {
    label: "Rueckkehr geplant",
    color: "bg-purple-100 text-purple-800",
  },
  BEENDET: { label: "Beendet", color: "bg-gray-100 text-gray-800" },
  ABGELEHNT: { label: "Abgelehnt", color: "bg-red-100 text-red-800" },
};

const PERSONALGRUPPE_LABELS: Record<string, string> = {
  TARIF_TV_L: "TV-L",
  BEAMTER: "Beamter",
  PLANSTELLENINHABER: "PSI",
};

export const elternzeitDashboardConfig: ProcessDashboardConfig = {
  apiEndpoint: "/api/elternzeit",
  detailPfad: (id) => vorgangPfad("elternzeit", id),
  title: "Elternzeit",
  createButtonLabel: "Neue Elternzeit",
  searchPlaceholder: "Name, E-Mail oder Vorgangs-ID...",

  // Jede Kachel zaehlt und filtert ALLE ihre Status (`statuses`); zusammen
  // decken die Kacheln jeden Status genau einmal ab (Test
  // process-dashboard-kacheln.test.tsx) — sonst fehlt ein Vorgang in allen
  // Kacheln und verschwindet bei jedem Klick.
  // Bis 12/2026 zaehlte jede Kachel nur einen von 13 Status — ein Vorgang mit
  // „Antrag versandt“ stand in keiner Kachel.
  statusTiles: [
    { key: "ANGELEGT", label: "Angelegt", color: "bg-gray-50", statuses: ["ANGELEGT"] },
    {
      key: "ANTRAG",
      label: "Antrag läuft",
      color: "bg-yellow-50",
      statuses: ["ANTRAG_VORL_VERSANDT", "ANTRAG_VORL_EINGEREICHT", "ANTRAG_ENDG_VERSANDT", "ANTRAG_ENDG_EINGEREICHT"],
    },
    { key: "GENEHMIGT", label: "Genehmigt", color: "bg-purple-50", statuses: ["VORLAEUFIG_GENEHMIGT", "GENEHMIGT"] },
    { key: "AKTIV", label: "Aktiv", color: "bg-green-50", statuses: ["AKTIV", "UNTERBROCHEN", "RUECKKEHR_GEPLANT"] },
    { key: "BEENDET", label: "Beendet", color: "bg-gray-50", statuses: ["BEENDET"] },
    { key: "ABGELEHNT", label: "Abgelehnt", color: "bg-card", statuses: ["VORLAEUFIG_ABGELEHNT", "ABGELEHNT"] },
  ],

  statusLabels: ELTERNZEIT_STATUS_LABELS,

  columns: [
    {
      key: "displayId",
      label: "Vorgangs-ID",
      sortable: true,
      render: (value) =>
        value ? (
          <span className="inline-flex rounded bg-muted px-2 py-0.5 font-mono text-xs font-medium text-foreground">
            {String(value)}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      key: "employeeName",
      label: "Mitarbeiter/in",
      render: (_v, row) => (
        <div>
          <div className="font-medium text-foreground">
            {String(row.employeeFirstName || "")}{" "}
            {String(row.employeeLastName || "")}
          </div>
          <div className="text-xs text-muted-foreground">
            {row.geschlecht === "MUTTER" ? "Mutter" : "Vater"} ·{" "}
            {String(row.kindNummer || 1)}. Kind
          </div>
        </div>
      ),
    },
    {
      key: "organization",
      label: "Einrichtung",
      render: (value) => {
        const org = value as { name: string; mandantNumber: string } | null;
        if (!org) return <span className="text-muted-foreground">—</span>;
        return (
          <div>
            <span className="text-foreground">{org.name}</span>
            <span className="ml-1 text-xs text-muted-foreground">
              ({org.mandantNumber})
            </span>
          </div>
        );
      },
    },
    {
      key: "personalgruppe",
      label: "Personalgruppe",
      render: (value) => (
        <span className="inline-flex rounded bg-muted px-2 py-0.5 text-xs">
          {PERSONALGRUPPE_LABELS[String(value)] || String(value)}
        </span>
      ),
    },
    {
      key: "abschnitte",
      label: "EZ-Beginn",
      render: (value) => {
        const abs = value as { abschnittNr: number; von: string }[] | null;
        if (!abs || abs.length === 0)
          return <span className="text-muted-foreground">—</span>;
        const first = abs[0];
        return (
          <span className="text-xs">
            {new Date(first.von).toLocaleDateString("de-DE")}
          </span>
        );
      },
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (value) => {
        const info =
          ELTERNZEIT_STATUS_LABELS[String(value)] ||
          ELTERNZEIT_STATUS_LABELS.ANGELEGT;
        return (
          <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${info.color}`}
          >
            {info.label}
          </span>
        );
      },
    },
  ],

  defaultSortBy: "createdAt",
  defaultSortOrder: "desc",
  pageSize: 25,

  emptyStateText: "Keine Elternzeit-Vorgaenge vorhanden",
  emptyStateHint: "Erstellen Sie einen neuen Elternzeit-Vorgang.",
  emptyFilterText: "Keine Vorgaenge für diese Filter gefunden",
};
