/**
 * Unbekannter Pruefcode (U5d.4, Entscheidung F13): `notFound()` aus `page.tsx`
 * landet hier statt auf der allgemeinen 404 mit „Zur Startseite“ — im Rahmen der
 * Link-Seiten, mit der Antwortadresse der Personalabteilung (Layout des
 * Segments). Der Status bleibt 404.
 *
 * Titel aus dem Katalog (`LINK_TEXTE.UNBEKANNT`), der Satz eigen: Der Link
 * kommt hier aus dem QR-Code im PDF, nicht aus einer E-Mail.
 */
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { NICHT_GEFUNDEN_SATZ, PRUEFSEITE_TITEL } from "./texte";

export default function PruefseiteNichtGefunden() {
  return (
    <LinkZustand titel={PRUEFSEITE_TITEL} art="grund" grund="UNBEKANNT">
      {NICHT_GEFUNDEN_SATZ}
    </LinkZustand>
  );
}
