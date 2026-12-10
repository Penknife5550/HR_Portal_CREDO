/**
 * @jest-environment jsdom
 */

/**
 * Status-Kacheln der Vorgangslisten (Offboarding, Verbeamtung, Vertragsende,
 * Mutterschutz, Elternzeit) — Rueckmeldung des Personalbueros vom 10.12.2026:
 *
 *  1. „Abgebrochen“ (Offboarding) bzw. „Abgeschlossen“ (Verbeamtung) zaehlten
 *     3 bzw. 1, die Liste darunter blieb nach dem Klick leer: Die Liste blendete
 *     „Archiv“-Status im Browser aus, auch wenn genau diese Kachel gewaehlt war.
 *  2. Elternzeit: jede Kachel 0, obwohl ein Vorgang existierte („Antrag
 *     versandt“ hatte keine Kachel); ein Klick liess ihn verschwinden. Dasselbe
 *     bei Vertragsende, Mutterschutz und Verbeamtung fuer jeden Status ohne
 *     eigene Kachel.
 *
 * Belegt wird: die Kacheln jedes Moduls decken JEDEN Status genau einmal ab
 * (gegen die Prisma-Enums), der Statusfilter der Routen liest Listen und
 * verwirft Unbekanntes, und die Liste zeigt nach einem Klick auf eine
 * Archiv-Kachel deren Vorgaenge.
 */

import "@testing-library/jest-dom";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  CivilServiceStatus,
  ContractEndStatus,
  ElternzeitStatus,
  MutterschutzStatus,
  OffboardingStatus,
} from "@prisma/client";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("@/components/analytics-dashboard", () => ({ AnalyticsDashboard: () => null }));

import { ProcessDashboard, kachelStatus, sichtbareZeilen } from "@/components/process-dashboard/process-dashboard";
import type { ProcessDashboardConfig } from "@/components/process-dashboard/types";
import { offboardingDashboardConfig } from "@/app/(portal)/dashboard/offboarding-config";
import { civilServiceDashboardConfig } from "@/app/(portal)/dashboard/civil-service-config";
import { contractEndDashboardConfig } from "@/app/(portal)/dashboard/contract-end-config";
import { mutterschutzDashboardConfig } from "@/app/(portal)/dashboard/mutterschutz-config";
import { elternzeitDashboardConfig } from "@/app/(portal)/dashboard/elternzeit-config";
import { statusBedingung, statusFilterLesen } from "@/lib/status-filter";

const MODULE: [string, ProcessDashboardConfig, Record<string, string>][] = [
  ["Offboarding", offboardingDashboardConfig, OffboardingStatus],
  ["Verbeamtung", civilServiceDashboardConfig, CivilServiceStatus],
  ["Vertragsende", contractEndDashboardConfig, ContractEndStatus],
  ["Mutterschutz", mutterschutzDashboardConfig, MutterschutzStatus],
  ["Elternzeit", elternzeitDashboardConfig, ElternzeitStatus],
];

describe("Kacheln je Modul", () => {
  it.each(MODULE)("%s: jeder Status steht in genau einer Kachel, keine Kachel nennt einen unbekannten", (_m, config, statusEnum) => {
    const alle = Object.values(statusEnum).sort();
    const gezaehlt = config.statusTiles.flatMap((t) => [...kachelStatus(t)]).sort();
    expect(gezaehlt).toEqual(alle);
  });

  it.each(MODULE)("%s: Schluessel eindeutig, hoechstens sechs Kacheln (eine Zeile)", (_m, config) => {
    const schluessel = config.statusTiles.map((t) => t.key);
    expect(new Set(schluessel).size).toBe(schluessel.length);
    expect(schluessel.length).toBeLessThanOrEqual(6);
  });
});

describe("Routen hinter den Knöpfen", () => {
  // CSV und Statistik der Verbeamtung führten auf 404 (12/2026): Jede in einer
  // Konfiguration genannte Schnittstelle muss es als Route geben.
  const routeVorhanden = (pfad: string) =>
    require("fs").existsSync(require("path").join(process.cwd(), "src/app", pfad, "route.ts"));

  it.each(MODULE)("%s", (_m, config) => {
    for (const pfad of [config.apiEndpoint, config.exportEndpoint, config.analyticsEndpoint]) {
      if (pfad) expect({ pfad, vorhanden: routeVorhanden(pfad) }).toEqual({ pfad, vorhanden: true });
    }
  });
});

describe("statusFilterLesen / statusBedingung", () => {
  const ERLAUBT = ["A", "B", "C"] as const;

  it("ohne Parameter kein Filter", () => {
    expect(statusFilterLesen(null, ERLAUBT)).toBeNull();
    expect(statusFilterLesen("  ", ERLAUBT)).toBeNull();
    expect(statusBedingung(null, ERLAUBT)).toEqual({});
  });

  it("Liste, ohne Leerraum und Doppelte", () => {
    expect(statusFilterLesen("A, C,A", ERLAUBT)).toEqual(["A", "C"]);
    expect(statusBedingung("B", ERLAUBT)).toEqual({ status: { in: ["B"] } });
  });

  it("Unbekanntes faellt weg; bleibt nichts, findet die Abfrage nichts (statt 500)", () => {
    expect(statusFilterLesen("A,OVERDUE", ERLAUBT)).toEqual(["A"]);
    expect(statusBedingung("OVERDUE", ERLAUBT)).toEqual({ status: { in: [] } });
  });
});

describe("sichtbareZeilen", () => {
  const ZEILEN = [
    { id: "1", status: "INITIATED" },
    { id: "2", status: "CANCELLED" },
    { id: "3", status: "COMPLETED" },
  ];

  it("ohne Kachel und ohne Archiv: abgeschlossene und abgebrochene ausgeblendet", () => {
    expect(sichtbareZeilen(ZEILEN, false, false).map((z) => z.id)).toEqual(["1"]);
  });

  it("mit gewaehlter Kachel oder Archiv: alles, was der Server liefert", () => {
    expect(sichtbareZeilen(ZEILEN, false, true).map((z) => z.id)).toEqual(["1", "2", "3"]);
    expect(sichtbareZeilen(ZEILEN, true, false).map((z) => z.id)).toEqual(["1", "2", "3"]);
  });
});

/** jsdom kennt kein `Response` — die Liste liest nur `json()`. */
const antwort = (daten: unknown) => ({ json: async () => daten }) as unknown as Response;

describe("Liste im Browser", () => {
  const abgebrochen = { id: "off-1", displayId: "OFF-2026-T-001", status: "CANCELLED", employeeFirstName: "Erika", employeeLastName: "Beispiel" };
  let aufrufe: string[];

  beforeEach(() => {
    aufrufe = [];
    global.fetch = jest.fn(async (url: RequestInfo | URL) => {
      const adresse = String(url);
      aufrufe.push(adresse);
      if (adresse.startsWith("/api/organizations")) return antwort({ data: [] });
      const status = new URL(adresse, "http://x").searchParams.get("status");
      const daten = status?.split(",").includes("CANCELLED") ? [abgebrochen] : [];
      return antwort({ data: daten, total: daten.length, statusCounts: { CANCELLED: 3, INITIATED: 0 } });
    }) as typeof fetch;
  });

  it("Offboarding: Klick auf „Abgebrochen“ zeigt die abgebrochenen Vorgaenge (vorher leer)", async () => {
    render(<ProcessDashboard config={offboardingDashboardConfig} />);
    const kachel = await screen.findByRole("button", { name: /Abgebrochen/ });
    await waitFor(() => expect(kachel).toHaveTextContent("3"));
    expect(kachel).toHaveAttribute("aria-pressed", "false");

    await act(async () => {
      fireEvent.click(kachel);
    });
    expect(await screen.findByText("OFF-2026-T-001")).toBeInTheDocument();
    expect(kachel).toHaveAttribute("aria-pressed", "true");
    expect(aufrufe.some((a) => a.startsWith("/api/offboarding?") && a.includes("status=CANCELLED"))).toBe(true);
  });

  it("Elternzeit: die Kachel zaehlt alle ihre Status und filtert mit der ganzen Liste", async () => {
    global.fetch = jest.fn(async (url: RequestInfo | URL) => {
      const adresse = String(url);
      aufrufe.push(adresse);
      if (adresse.startsWith("/api/organizations")) return antwort({ data: [] });
      return antwort({ data: [], total: 0, statusCounts: { ANTRAG_VORL_VERSANDT: 1, ANTRAG_ENDG_EINGEREICHT: 2 } });
    }) as typeof fetch;
    render(<ProcessDashboard config={elternzeitDashboardConfig} />);
    const kachel = await screen.findByRole("button", { name: /Antrag läuft/ });
    await waitFor(() => expect(kachel).toHaveTextContent("3"));

    await act(async () => {
      fireEvent.click(kachel);
    });
    await waitFor(() =>
      expect(
        aufrufe.some((a) =>
          a.includes(
            `status=${encodeURIComponent("ANTRAG_VORL_VERSANDT,ANTRAG_VORL_EINGEREICHT,ANTRAG_ENDG_VERSANDT,ANTRAG_ENDG_EINGEREICHT")}`,
          ),
        ),
      ).toBe(true),
    );
  });

  it("eine späte Antwort auf eine ältere Abfrage überschreibt die neuere Liste nicht (12/2026)", async () => {
    const abgeschlossen = { ...abgebrochen, id: "off-2", displayId: "OFF-2026-T-002", status: "COMPLETED" };
    let ersteAntwort: (v: Response) => void = () => {};
    global.fetch = jest.fn((url: RequestInfo | URL) => {
      const adresse = String(url);
      aufrufe.push(adresse);
      if (adresse.startsWith("/api/organizations")) return Promise.resolve(antwort({ data: [] }));
      const status = new URL(adresse, "http://x").searchParams.get("status");
      const zaehler = { CANCELLED: 1, COMPLETED: 1 };
      // „Abgebrochen“ antwortet erst, nachdem „Abgeschlossen“ schon da ist.
      if (status === "CANCELLED") return new Promise<Response>((r) => { ersteAntwort = r; });
      if (status === "COMPLETED") return Promise.resolve(antwort({ data: [abgeschlossen], total: 1, statusCounts: zaehler }));
      return Promise.resolve(antwort({ data: [], total: 0, statusCounts: zaehler }));
    }) as typeof fetch;

    render(<ProcessDashboard config={offboardingDashboardConfig} />);
    await act(async () => {
      fireEvent.click(await screen.findByRole("button", { name: /Abgebrochen/ }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Abgeschlossen/ }));
    });
    expect(await screen.findByText("OFF-2026-T-002")).toBeInTheDocument();

    await act(async () => {
      ersteAntwort(antwort({ data: [abgebrochen], total: 1, statusCounts: { CANCELLED: 1, COMPLETED: 1 } }));
    });
    expect(screen.getByText("OFF-2026-T-002")).toBeInTheDocument();
    expect(screen.queryByText("OFF-2026-T-001")).not.toBeInTheDocument();
  });

  it("„Archiv anzeigen“ ist bei gewählter Kachel gesperrt — sie zeigt ohnehin alle ihre Vorgänge", async () => {
    render(<ProcessDashboard config={offboardingDashboardConfig} />);
    const archiv = await screen.findByRole("button", { name: "Archiv anzeigen" });
    expect(archiv).toBeEnabled();
    await act(async () => {
      fireEvent.click(await screen.findByRole("button", { name: /Abgebrochen/ }));
    });
    expect(archiv).toBeDisabled();
    expect(archiv).toHaveAttribute("title", "Eine gewählte Kachel zeigt immer alle ihre Vorgänge.");
  });
});
