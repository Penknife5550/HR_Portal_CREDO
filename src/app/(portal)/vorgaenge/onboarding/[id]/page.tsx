/**
 * Duenne Seiten-Datei. Die Ansicht liegt seit Tag 0 des Feinplans Onboarding
 * (docs/module/ux-ui/onboarding-feinplan.md) daneben, je Reiter eine Datei.
 */
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DetailContent } from "./detail";

export default async function OnboardingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { id } = await params;
  return <DetailContent onboardingId={id} user={session} />;
}
