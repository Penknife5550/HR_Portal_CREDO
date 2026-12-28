/**
 * Texte der Pruefseite, die mehrere Dateien des Segments brauchen (U5d.4).
 *
 * Eigene Datei ohne Importe: `error.tsx` ist eine Client-Komponente und darf
 * nichts aus `audit-view.tsx` ziehen (dort haengt ueber `verify-assessment`
 * die Datenbank dran).
 */

/** Titel im Kopf des Rahmens — derselbe in allen Zustaenden der Seite. */
export const PRUEFSEITE_TITEL = "Verifikation";

/** Satz der Sperrseite der Bremse (Wortlaut wie vor U5d.4). */
export const SPERRE_SATZ =
  "Bitte versuchen Sie es in Kürze erneut. Diese Verifikations-Sicht ist gegen automatisierte Zugriffe geschützt.";

/**
 * Satz unter „Dieser Link ist nicht gültig“: Der Link kommt hier aus dem
 * QR-Code im Beurteilungs-PDF, nicht aus einer E-Mail wie im Satz des
 * Katalogs (`LINK_TEXTE.UNBEKANNT`).
 */
export const NICHT_GEFUNDEN_SATZ =
  "Bitte scannen Sie den QR-Code im Beurteilungs-PDF erneut oder öffnen Sie den vollständigen Link. Hilft das nicht, wenden Sie sich an die Personalabteilung.";
