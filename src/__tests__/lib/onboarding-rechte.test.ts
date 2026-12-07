/**
 * Die Rollenlisten des Test-Helfers `hilfen/onboarding-rechte.ts` sind die
 * aus `permissions.ts`, mit denen `page.tsx` der Onboarding-Detailseite die
 * Rechte rechnet.
 */
jest.mock("@/lib/db", () => ({ prisma: {} }));

import { ADMIN_ROLES, CHECKLIST_ROLES, EXPORT_ROLES, HR_EDIT_ROLES } from "@/lib/permissions";
import { ONBOARDING_RECHTE_LISTEN } from "../hilfen/onboarding-rechte";

it("Helfer und permissions.ts nennen dieselben Rollen", () => {
  expect(ONBOARDING_RECHTE_LISTEN).toEqual({
    HR_EDIT: HR_EDIT_ROLES,
    ADMIN: ADMIN_ROLES,
    EXPORT: EXPORT_ROLES,
    CHECKLIST: CHECKLIST_ROLES,
  });
});
