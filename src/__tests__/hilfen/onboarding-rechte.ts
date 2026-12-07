/**
 * Rechte der Onboarding-Detailseite je Rolle — so, wie `page.tsx` sie aus
 * `permissions.ts` rechnet. Hier fest, weil `permissions.ts` Prisma mitzieht;
 * `onboarding-rechte.test.ts` haelt die Listen gegen `permissions.ts`.
 */
import type { OnboardingRechte } from "@/lib/prozess/onboarding";

const HR_EDIT = ["SUPER_ADMIN", "HR_LEITUNG", "HR_SACHBEARBEITER"];
const ADMIN = ["SUPER_ADMIN", "HR_LEITUNG"];
const EXPORT = ["SUPER_ADMIN", "HR_LEITUNG", "HR_SACHBEARBEITER", "EINRICHTUNGSLEITUNG"];

export const ONBOARDING_RECHTE_LISTEN = { HR_EDIT, ADMIN, EXPORT };

export function onboardingRechte(rolle: string): OnboardingRechte {
  return {
    bearbeiten: HR_EDIT.includes(rolle),
    pruefenUndAbschliessen: ADMIN.includes(rolle),
    exportieren: EXPORT.includes(rolle),
  };
}
