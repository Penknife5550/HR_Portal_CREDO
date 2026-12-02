/**
 * Gemeinsames Layout der oeffentlichen Link-Seiten (U5a): liest die
 * Antwortadresse der Personalabteilung einmal auf dem Server.
 *
 * Jede oeffentliche Route bindet es mit zwei Zeilen ein:
 *
 *   export { default } from "@/components/oeffentlich/kontakt-layout";
 *   export const dynamic = "force-dynamic";
 *
 * (`dynamic` muss in der Routen-Datei selbst stehen; Next.js liest
 * Segment-Einstellungen nicht ueber einen Re-Export.)
 */
import type { ReactNode } from "react";
import { oeffentlicherKontakt } from "@/lib/oeffentlicher-kontakt";
import { KontaktAnbieter } from "./kontakt";

export default async function KontaktLayout({ children }: { children: ReactNode }) {
  const kontakt = await oeffentlicherKontakt();
  return <KontaktAnbieter kontakt={kontakt}>{children}</KontaktAnbieter>;
}
