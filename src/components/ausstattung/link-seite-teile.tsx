/**
 * Ausstattung & Zugaenge auf der Link-Seite einer Stelle (Feinplan S14,
 * Mockup 6.5) — die Bausteine, die die gemeinsame Aufgabenseite
 * (src/components/abteilungsaufgaben/aufgaben-seite.tsx) nur einbindet:
 *
 *   BemerkungKasten     die Bemerkung zur Position als eigener Kasten an der
 *                       Aufgabe, getrennt vom festen Hinweis fuer die Stelle
 *                       aus dem Katalog (`description`); Beschriftung nach
 *                       Herkunft (Regel 8) kommt fertig vom Server
 *   EiltKennzeichen     Frist auf den Tag des Versands angehoben (Regel 14)
 *   EntfaelltKennzeichen  von der Personalabteilung gestrichen (R9, E-A21)
 *   AngabenEintraege    Angaben und Hinweis im Block „Nur für …“ (Regel 7)
 *
 * Was hier steht, hat der Server schon zugeschnitten (nur die eigene Stelle
 * und die fuer sie freigegebenen Angaben); die Bausteine zeigen nur, was
 * ankommt, und rechnen nichts. Texte im „Sie“ (Link-Seite ohne Anmeldung).
 *
 * UX-Umbau U5c (F6): Die beiden Kennzeichen sind `Statuspille`n — „Eilt“
 * `critical`, „Entfällt“ `neutral` (keine CI-Farbe als Zustand, E1). Sie
 * stehen auch im Reiter Checkliste des Portals (aufgabe-zusatz.tsx): eine
 * Optik fuer dieselbe Aussage. Bemerkung und Angaben nur mit Tokens.
 */

import { Statuspille } from "@/components/ui/statuspille";
import { HINWEIS_ANGABE_LABEL } from "@/lib/ausstattung";

/** Bemerkung an einer Aufgabe (Mockup 6.5: „Bemerkung der Führungskraft“). */
export function BemerkungKasten({ bemerkung }: { bemerkung: { text: string; label: string } | null | undefined }) {
  const text = bemerkung?.text?.trim();
  if (!bemerkung || !text) return null;
  return (
    <div className="mt-2 rounded-lg border-l-2 border-ink-2 bg-surface px-3 py-2" data-bemerkung>
      <p className="text-xs font-semibold text-ink">{bemerkung.label}</p>
      <p className="mt-0.5 whitespace-pre-wrap text-xs text-ink wrap-break-word">{text}</p>
    </div>
  );
}

/** Kennzeichen „Eilt“ neben der Faelligkeit einer offenen Aufgabe. */
export function EiltKennzeichen() {
  return (
    <Statuspille
      ton="critical"
      className="shrink-0"
      title="Die Frist wurde auf den Tag der Benachrichtigung vorgezogen."
      data-kennzeichen="eilt"
    >
      Eilt
    </Statuspille>
  );
}

/** Kennzeichen „Entfällt“ an einer gestrichenen Aufgabe. */
export function EntfaelltKennzeichen() {
  return (
    <Statuspille ton="neutral" className="shrink-0" data-kennzeichen="entfaellt">
      Entfällt
    </Statuspille>
  );
}

/** Erklaerung unter einer gestrichenen Aufgabe (ein Kommentar bleibt moeglich). */
export const ENTFAELLT_TEXT =
  "Die Personalabteilung hat diese Aufgabe gestrichen. Sie kann nicht mehr abgehakt werden; ein Kommentar ist weiter möglich.";

/**
 * Angaben (z. B. „Unterrichtsfächer“) und der Hinweis an diese Stelle als
 * Zeilen einer Beschreibungsliste — fuer die Gruppe „Nur für …“: Beschriftung
 * links, Wert rechts wie bei `Zeile`; der Hinweis steht ueber die ganze
 * Breite (bis 1000 Zeichen, mehrzeilig) und traegt dieselbe Beschriftung wie
 * im Infokasten der Mail.
 */
export function AngabenEintraege({
  angaben,
  hinweis,
}: {
  angaben: ReadonlyArray<{ label: string; wert: string }>;
  hinweis: string | null | undefined;
}) {
  const liste = angaben.filter((a) => a.wert.trim() !== "");
  const text = hinweis?.trim();
  if (liste.length === 0 && !text) return null;
  return (
    <dl className="divide-y divide-hairline text-sm" data-angaben>
      {liste.map((a) => (
        <div key={a.label} className="flex items-baseline justify-between gap-4 px-4 py-3" data-angabe={a.label}>
          <dt className="max-w-[50%] text-ink-2 wrap-break-word">{a.label}</dt>
          <dd className="min-w-0 whitespace-pre-wrap text-right font-medium text-ink wrap-anywhere">{a.wert}</dd>
        </div>
      ))}
      {text && (
        <div className="px-4 py-3" data-stellen-hinweis>
          <dt className="text-ink-2">{HINWEIS_ANGABE_LABEL}</dt>
          <dd className="mt-1 whitespace-pre-wrap text-ink wrap-break-word">{text}</dd>
        </div>
      )}
    </dl>
  );
}
