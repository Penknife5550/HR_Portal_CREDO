/**
 * @jest-environment jsdom
 */

/**
 * Detailseite Vertragsende (`page.tsx`). Seit dem 03.12.2026 gibt es nur noch
 * die neue Ansicht — alte Ansicht, Vorschau-Schalter und Cookie sind entfallen
 * (Feinplan Pilot, Abschnitt 8). Geprueft wird, was die Seite selbst tut:
 * Anmeldung, Bearbeitungsrecht auf dem Server, Suspense-Grenze, kein Cookie.
 * Die Ansicht ist ersetzt; sie hat ihren eigenen Seitentest
 * (`vertragsende-detail.test.tsx`).
 */
import "@testing-library/jest-dom";
import { Suspense, isValidElement, type ReactElement, type ReactNode } from "react";
import { render, screen } from "@testing-library/react";

const redirect = jest.fn((ziel: string) => {
  throw new Error(`REDIRECT:${ziel}`);
});
let sitzung: { userId: string; email: string; role: string; firstName: string; lastName: string } | null = null;
const cookiesGelesen = jest.fn();

jest.mock("next/navigation", () => ({ redirect: (ziel: string) => redirect(ziel) }));
jest.mock("next/headers", () => ({ cookies: async () => cookiesGelesen() }));
jest.mock("@/lib/auth", () => ({ getSession: async () => sitzung }));
// `permissions.ts` zieht Prisma mit; in jsdom liesse sich der Client nicht
// bauen. Die Rollenlisten selbst bleiben echt.
jest.mock("@/lib/db", () => ({ prisma: {} }));

const ansicht = jest.fn();
jest.mock("@/app/(portal)/vorgaenge/vertragsende/[id]/detail", () => ({
  VertragsendeDetailAnsicht: (props: Record<string, unknown>) => {
    ansicht(props);
    return <main>Ansicht</main>;
  },
}));

import VertragsendeDetailPage from "@/app/(portal)/vorgaenge/vertragsende/[id]/page";

const ID = "3f6d3b0c-1111-4222-8333-444455556666";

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
  cookiesGelesen.mockClear();
  sitzung = nutzer("HR_LEITUNG");
});

describe("Detailseite Vertragsende", () => {
  it("ohne Sitzung geht es zur Anmeldung", async () => {
    sitzung = null;
    await expect(VertragsendeDetailPage({ params: Promise.resolve({ id: ID }) })).rejects.toThrow("REDIRECT:/login");
    expect(ansicht).not.toHaveBeenCalled();
  });

  it("zeigt die Ansicht mit Vorgang und Recht — ohne Schalter, ohne Cookie", async () => {
    render(await VertragsendeDetailPage({ params: Promise.resolve({ id: ID }) }));
    expect(ansicht).toHaveBeenCalledTimes(1);
    // Kein Startreiter von hier: Den liest die Ansicht selbst aus der Adresse.
    expect(ansicht).toHaveBeenCalledWith({ vorgangId: ID, darfBearbeiten: true });
    expect(cookiesGelesen).not.toHaveBeenCalled();
    expect(screen.queryByRole("complementary", { name: "Ansicht dieser Seite" })).toBeNull();
  });

  it("die Ansicht steht in einer Suspense-Grenze (useSearchParams verlangt sie, sobald die Route statisch wird)", async () => {
    const baum = await VertragsendeDetailPage({ params: Promise.resolve({ id: ID }) });
    const ahnen = ahnenVon(baum, (e) => e.props.vorgangId === ID);
    expect(ahnen).not.toBeNull();
    expect(ahnen).toContain(Suspense);
  });

  it.each([
    ["SUPER_ADMIN", true],
    ["HR_LEITUNG", true],
    ["HR_SACHBEARBEITER", true],
    ["EINRICHTUNGSLEITUNG", false],
    ["VORGESETZTER", false],
    ["VIEWER", false],
  ])("%s: darfBearbeiten = %p (HR_EDIT_ROLES, auf dem Server gerechnet)", async (rolle, recht) => {
    sitzung = nutzer(rolle);
    render(await VertragsendeDetailPage({ params: Promise.resolve({ id: ID }) }));
    expect(ansicht).toHaveBeenCalledWith(expect.objectContaining({ darfBearbeiten: recht }));
  });
});
