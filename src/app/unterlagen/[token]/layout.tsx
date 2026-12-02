/**
 * Rahmen der oeffentlichen Upload-Seite „Unterlagen nachreichen" (Paket 4)
 *
 * Nur fuer die Kopfdaten: Die Seite selbst ist eine Client-Komponente
 * (page.tsx) und kann kein `metadata` exportieren.
 *
 *   - `robots: noindex` — die URL traegt den persoenlichen Token. Dazu steht
 *     `Disallow: /unterlagen/` in public/robots.txt.
 *   - `referrer: no-referrer` (Feinplanung 5.3) — nur die ZWEITE Schicht.
 *     Next.js 15 streamt die Metadaten fuer normale Browser in den Body
 *     (`<div hidden>` mit Suspense); das `<meta name="referrer">` greift also
 *     erst NACH den Anfragen aus dem `<head>` (Skripte, CSS, Schrift unter
 *     /_next/static). Massgeblich ist deshalb der HTTP-Kopf
 *     `Referrer-Policy: no-referrer`, den die Middleware fuer `/unterlagen/`
 *     setzt (src/middleware.ts) — sonst gaelte dort
 *     `strict-origin-when-cross-origin`, an die eigene Domain also die volle
 *     URL samt Token im Referer. Nach aussen geht der Token nicht: Die Seite hat keine externen Links,
 *     die Schrift liefert next/font selbst aus.
 *
 * CSP, X-Frame-Options und nosniff kommen weiter von der Middleware: Die
 * SEITE bleibt im Matcher, nur `/api/unterlagen/*` ist ausgenommen.
 *
 * Seit U5a liest das Layout ausserdem die Antwortadresse der
 * Personalabteilung fuer die Fehlerseite (`oeffentlicherKontakt`, wie
 * `kontakt-layout.tsx` der uebrigen oeffentlichen Seiten).
 */

import type { Metadata } from "next";
import type { ReactNode } from "react";
import { KontaktAnbieter } from "@/components/oeffentlich/kontakt";
import { oeffentlicherKontakt } from "@/lib/oeffentlicher-kontakt";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Unterlagen nachreichen – CREDO HR-Portal",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
  referrer: "no-referrer",
};

export default async function UnterlagenLayout({ children }: { children: ReactNode }) {
  const kontakt = await oeffentlicherKontakt();
  return <KontaktAnbieter kontakt={kontakt}>{children}</KontaktAnbieter>;
}
