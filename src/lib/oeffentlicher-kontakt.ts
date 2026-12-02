/**
 * Antwortadresse der Personalabteilung fuer die oeffentlichen Link-Seiten
 * (UX-Umbau U5a, Feinplan Abschnitt 4.3, Entscheidung F2 vom 02.12.2026).
 *
 * Das ist `SmtpConfig.replyToEmail` — dasselbe Funktionspostfach, das als
 * Reply-To unter jeder Mail des Portals steht und das die Person also schon
 * kennt. Die Fehlerseite eines Links nennt es, damit „wenden Sie sich an die
 * Personalabteilung" einen Weg hat.
 *
 * Nur Server. Ein Fehler (Datenbank weg) ist hier kein Grund, die Seite
 * scheitern zu lassen: Dann steht der Satz ohne Adresse da.
 */
import { prisma } from "@/lib/db";
import { fehlerKennung } from "@/lib/fehler-kennung";

/** Grobe Formpruefung: eine Adresse, keine Liste, kein Name davor. */
export function kontaktAdresseOderLeer(wert: string | null | undefined): string {
  const t = (wert ?? "").trim();
  return /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(t) ? t : "";
}

export async function oeffentlicherKontakt(): Promise<string> {
  try {
    const smtp = await prisma.smtpConfig.findUnique({
      where: { id: "default" },
      select: { replyToEmail: true },
    });
    return kontaktAdresseOderLeer(smtp?.replyToEmail);
  } catch (error) {
    console.error("[oeffentlicher-kontakt]", fehlerKennung(error));
    return "";
  }
}
