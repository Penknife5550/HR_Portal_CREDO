/**
 * Rechte der Onboarding-Detailseite je Rolle — so, wie `page.tsx` sie aus
 * `permissions.ts` rechnet. Hier fest, weil `permissions.ts` Prisma mitzieht;
 * `onboarding-rechte.test.ts` haelt die Listen gegen `permissions.ts`.
 */
import type { SeitenRechte } from "@/app/(portal)/vorgaenge/onboarding/[id]/typen";

const HR_EDIT = ["SUPER_ADMIN", "HR_LEITUNG", "HR_SACHBEARBEITER"];
const ADMIN = ["SUPER_ADMIN", "HR_LEITUNG"];
const EXPORT = ["SUPER_ADMIN", "HR_LEITUNG", "HR_SACHBEARBEITER", "EINRICHTUNGSLEITUNG"];
const CHECKLIST = ["SUPER_ADMIN", "HR_LEITUNG", "HR_SACHBEARBEITER", "EINRICHTUNGSLEITUNG", "VORGESETZTER", "SERVICE"];

export const ONBOARDING_RECHTE_LISTEN = { HR_EDIT, ADMIN, EXPORT, CHECKLIST };

export function onboardingRechte(rolle: string): SeitenRechte {
  return {
    bearbeiten: HR_EDIT.includes(rolle),
    pruefenUndAbschliessen: ADMIN.includes(rolle),
    exportieren: EXPORT.includes(rolle),
    abhaken: CHECKLIST.includes(rolle),
  };
}
