/**
 * Detailseite Vertragsende (UX-Umbau, Pilot; Feinplan docs/module/ux-ui/
 * pilot-feinplan.md).
 *
 * Seit dem 03.12.2026 gibt es nur noch diese Ansicht: Das Personalbuero hat
 * die neue Ansicht im Pilot angenommen, die alte samt Vorschau-Schalter und
 * Cookie ist ohne Uebergangszeit entfallen (Feinplan Pilot, Abschnitt 8).
 *
 * - Das Bearbeitungsrecht rechnet die Seite auf dem Server (`HR_EDIT_ROLES`):
 *   `permissions.ts` zieht Prisma mit und darf nicht in Client-Code. Die
 *   Routen pruefen es ohnehin selbst; die Ansicht blendet nur aus.
 * - `?tab=` liest die Ansicht selbst aus der Adresse des Browsers
 *   (`useSearchParams` + `reiterAusSuche`), nicht die Seite: Eine Angabe von
 *   hier kennte nur die Adresse des Server-Aufrufs und zeigte nach einem
 *   Reiterwechsel und Zurueck/Vor den alten Reiter.
 * - Deshalb steht die Ansicht in einer `<Suspense>`-Grenze — die Regel von
 *   Next.js fuer `useSearchParams` in Client-Komponenten: Ohne sie bricht
 *   `next build` ab, sobald die Route einmal vorgerendert wird. Der
 *   Ersatzinhalt ist leer: Die Ansicht zeigt beim Laden ihr eigenes Skelett.
 */
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { HR_EDIT_ROLES } from "@/lib/permissions";
import { VertragsendeDetailAnsicht } from "./detail";

export default async function VertragsendeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { id } = await params;
  const darfBearbeiten = HR_EDIT_ROLES.includes(session.role);

  return (
    <div className="min-h-screen bg-surface">
      <Suspense fallback={null}>
        <VertragsendeDetailAnsicht vorgangId={id} darfBearbeiten={darfBearbeiten} />
      </Suspense>
    </div>
  );
}
