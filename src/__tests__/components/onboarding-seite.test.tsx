/**
 * @jest-environment jsdom
 */

/**
 * Detailseite Onboarding (`page.tsx`, Feinplan Onboarding, Tag 6). Geprueft
 * wird, was die Seite selbst tut: Anmeldung, die vier Rechte auf dem Server aus
 * den Rollenlisten von `permissions.ts`, Suspense-Grenze. Die Ansicht hat ihren
 * eigenen Test (`onboarding-detail.test.tsx`).
 */
import "@testing-library/jest-dom";
import { Suspense, isValidElement, type ReactElement, type ReactNode } from "react";
import { render } from "@testing-library/react";

const redirect = jest.fn((ziel: string) => {
  throw new Error(`REDIRECT:${ziel}`);
});
let sitzung: { userId: string; email: string; role: string; firstName: string; lastName: string } | null = null;

jest.mock("next/navigation", () => ({ redirect: (ziel: string) => redirect(ziel) }));
jest.mock("@/lib/auth", () => ({ getSession: async () => sitzung }));
// `permissions.ts` zieht Prisma mit; die Rollenlisten selbst bleiben echt.
jest.mock("@/lib/db", () => ({ prisma: {} }));

const ansicht = jest.fn();
jest.mock("@/app/(portal)/vorgaenge/onboarding/[id]/detail", () => ({
  OnboardingDetailAnsicht: (props: Record<string, unknown>) => {
    ansicht(props);
    return <main>Ansicht</main>;
  },
}));

import OnboardingDetailPage from "@/app/(portal)/vorgaenge/onboarding/[id]/page";

const ID = "3f6d3b0c-1111-4222-8333-444455556666";
const aufruf = () => OnboardingDetailPage({ params: Promise.resolve({ id: ID }) });

function nutzer(role: string) {
  return { userId: "u1", email: "erika@example.org", role, firstName: "Erika", lastName: "Muster" };
}

/** Die Typen der Elemente ueber dem ersten Element, auf das `treffer` passt. */
function ahnenVon(
  knoten: ReactNode,
  treffer: (element: ReactElement<Record<string, unknown>>) => boolean,
  ahnen: unknown[] = [],
): unknown[] | null {
  if (Array.isArray(knoten)) {
    for (const kind of knoten) {
      const gefunden = ahnenVon(kind, treffer, ahnen);
      if (gefunden) return gefunden;
    }
    return null;
  }
  if (!isValidElement<Record<string, unknown>>(knoten)) return null;
  if (treffer(knoten)) return ahnen;
  return ahnenVon(knoten.props.children as ReactNode, treffer, [...ahnen, knoten.type]);
}

beforeEach(() => {
  redirect.mockClear();
  ansicht.mockClear();
  sitzung = nutzer("HR_LEITUNG");
});

describe("Detailseite Onboarding", () => {
  it("ohne Sitzung geht es zur Anmeldung", async () => {
    sitzung = null;
    await expect(aufruf()).rejects.toThrow("REDIRECT:/login");
    expect(ansicht).not.toHaveBeenCalled();
  });

  it("zeigt die Ansicht mit Vorgang und Rechten — den Reiter liest sie selbst aus der Adresse", async () => {
    render(await aufruf());
    expect(ansicht).toHaveBeenCalledTimes(1);
    expect(ansicht).toHaveBeenCalledWith({
      vorgangId: ID,
      rechte: { bearbeiten: true, pruefenUndAbschliessen: true, exportieren: true, abhaken: true },
    });
  });

  it("die Ansicht steht in einer Suspense-Grenze (useSearchParams)", async () => {
    const ahnen = ahnenVon(await aufruf(), (e) => e.props.vorgangId === ID);
    expect(ahnen).not.toBeNull();
    expect(ahnen).toContain(Suspense);
  });

  // bearbeiten = HR_EDIT_ROLES, pruefenUndAbschliessen = ADMIN_ROLES (F2),
  // exportieren = EXPORT_ROLES, abhaken = CHECKLIST_ROLES.
  it.each([
    ["SUPER_ADMIN", true, true, true, true],
    ["HR_LEITUNG", true, true, true, true],
    ["HR_SACHBEARBEITER", true, false, true, true],
    ["EINRICHTUNGSLEITUNG", false, false, true, true],
    ["VORGESETZTER", false, false, false, true],
    ["BEM_BEAUFTRAGTER", false, false, false, false],
  ])("%s: bearbeiten %p, prüfen/abschließen %p, exportieren %p, abhaken %p", async (rolle, bearbeiten, pruefen, exportieren, abhaken) => {
    sitzung = nutzer(rolle);
    render(await aufruf());
    expect(ansicht).toHaveBeenCalledWith(
      expect.objectContaining({ rechte: { bearbeiten, pruefenUndAbschliessen: pruefen, exportieren, abhaken } }),
    );
  });
});
