/**
 * Hinweiszeilen der Karte „Aufgaben für Abteilungen“
 * (src/components/abteilungsaufgaben/abteilungen-karte.tsx), gezeichnet mit dem
 * Baustein `ZeilenHinweis` (src/components/ui/zeilen-hinweis.tsx):
 *
 *   NachtragHinweis  „Nach der Information geändert: „…“ hinzugefügt. Die
 *                    Stelle erfährt davon erst mit „Nachtrag senden“.“
 *                    (Ausstattung & Zugaenge, Regel 10) — aus `zeile.nachtrag`.
 *   WaechterHinweis  der rote Waechter (Regel 15) in den Sonderzeilen der
 *                    Karte (Stelle uebersprungen, Fuehrungskraft fehlt), die
 *                    den gewoehnlichen Hinweis der Zeile nicht zeigen — aus
 *                    `anzeige.hinweis` mit `anzeige.hinweisTon === "rot"`.
 *
 * Keine rechnet: Text und Ton baut der Server (`abteilungsZeilenBauen`,
 * `waechterHinweis`, `nachtragZeilenText` in src/lib/abteilungsaufgaben.ts).
 */
import { ZeilenHinweis } from "@/components/ui/zeilen-hinweis";
import type { AbteilungsZeile, Anzeige } from "@/lib/abteilungsaufgaben";

/** Die Zeile „Nach der Information geändert: …“ — nur mit offenem Nachtrag. */
export function NachtragHinweis({ nachtrag }: { nachtrag: AbteilungsZeile["nachtrag"] }) {
  if (!nachtrag || nachtrag.anzahl <= 0) return null;
  return (
    <ZeilenHinweis ton="info" data-hinweis="nachtrag">
      {nachtrag.text}
    </ZeilenHinweis>
  );
}

/** Der rote Waechter in einer Sonderzeile (sonst steht er als gewoehnlicher Hinweis da). */
export function WaechterHinweis({ anzeige }: { anzeige: Pick<Anzeige, "hinweis" | "hinweisTon"> }) {
  if (anzeige.hinweisTon !== "rot" || !anzeige.hinweis) return null;
  return (
    <ZeilenHinweis ton="critical" data-hinweis="waechter">
      {anzeige.hinweis}
    </ZeilenHinweis>
  );
}
