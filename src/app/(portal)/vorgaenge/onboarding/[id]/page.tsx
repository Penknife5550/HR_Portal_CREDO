/**
 * Detailseite Onboarding (UX-Umbau, Feinplan docs/module/ux-ui/
 * onboarding-feinplan.md, 3.3). Die Ansicht liegt daneben, je Reiter eine
 * Datei.
 *
 * - Die Rechte rechnet die Seite auf dem Server: `permissions.ts` zieht Prisma
 *   mit und darf nicht in Client-Code. Die Routen pruefen sie ohnehin selbst;
 *   die Ansicht bietet nur an, was die Rolle darf (Adapter, `AKTION_RECHT`).
 * - `?tab=` liest die Ansicht selbst (`useSearchParams`), deshalb die
 *   `<Suspense>`-Grenze (Regel von Next.js; ohne sie bricht `next build` ab).
 *   Der Ersatzinhalt ist leer: Die Ansicht zeigt beim Laden ihr eigenes Skelett.
 */
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ADMIN_ROLES, CHECKLIST_ROLES, EXPORT_ROLES, HR_EDIT_ROLES } from "@/lib/permissions";
import { OnboardingDetailAnsicht } from "./detail";
import type { SeitenRechte } from "./typen";

export default async function OnboardingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { id } = await params;
  const rechte: SeitenRechte = {
    bearbeiten: HR_EDIT_ROLES.includes(session.role),
    pruefenUndAbschliessen: ADMIN_ROLES.includes(session.role),
    exportieren: EXPORT_ROLES.includes(session.role),
    abhaken: CHECKLIST_ROLES.includes(session.role),
  };

  return (
    <div className="min-h-screen bg-surface">
      <Suspense fallback={null}>
        <OnboardingDetailAnsicht vorgangId={id} rechte={rechte} />
      </Suspense>
    </div>
  );
}
