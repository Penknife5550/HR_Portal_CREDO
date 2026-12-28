/**
 * Public Verify-/Audit-Page (Phase 6).
 *
 * SSR, kein Login, keine Indizierung. Wird über einen kryptografisch starken
 * `verifyToken` (UUID) erreicht und zeigt eine Read-Only-Sicht auf die
 * dienstliche Beurteilung — für Bezirksregierung und unabhaengige Auditoren.
 *
 * Liefert KEINE sensitiven Felder (IBAN, SV-Nr, Steuer-ID).
 */

import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { createRateLimiter, getClientIp } from "@/lib/rate-limit";
import { loadVerifyAssessment } from "@/lib/verify-assessment";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { AuditView } from "./audit-view";
import { PRUEFSEITE_TITEL, SPERRE_SATZ } from "./texte";

const verifyPageLimiter = createRateLimiter("verify-assessment-page", {
  maxRequests: 30,
  windowMs: 60_000,
});

// Audit-Log muss bei jedem Aufruf laufen — keine Static Generation.
export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Verifikation — CREDO HR-Portal",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
};

export default async function VerifyAssessmentPage({
  params,
}: {
  params: Promise<{ verifyToken: string }>;
}) {
  const { verifyToken } = await params;

  const headerList = await headers();
  // Hier bewusst `getClientIp` und NICHT `getClientIpOrNull`: Der Wert speist
  // gleich zwei Stellen, die einen String verlangen — den Zaehlerschluessel der
  // Bremse unten und `loadVerifyAssessment`, das die IP als `ipAddress: string`
  // ins Protokoll schreibt. Ein `null`, das jemand spaeter mit `?? ""`
  // glattzieht, liesse alle Zugriffe ohne Proxy-Header in EINEN Bremstopf unter
  // dem leeren Schluessel fallen. `"unknown"` ist derselbe gemeinsame Topf, aber
  // wenigstens benannt. Eine Server-Komponente hat kein Request-Objekt, nur
  // `await headers()` — genau dafuer nimmt die Funktion auch `Headers` entgegen.
  const ip = getClientIp(headerList);

  const rl = verifyPageLimiter.check(ip);
  if (!rl.allowed) {
    // Seit U5d.4 im Rahmen der Link-Seiten (Entscheidung F13): Titel aus dem
    // Katalog, der eigene Satz bleibt. Status bleibt 200 wie bisher.
    return (
      <LinkZustand titel={PRUEFSEITE_TITEL} art="grund" grund="ZU_VIELE">
        {SPERRE_SATZ}
      </LinkZustand>
    );
  }

  const data = await loadVerifyAssessment(verifyToken, ip);
  if (!data) {
    notFound();
  }

  return <AuditView data={data} />;
}
