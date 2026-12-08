"use client";

/**
 * Dialog „Abteilungen informieren" (Paket 5, beide Module)
 *
 * Zwischen dem Knopf und dem Versand: Wer bekommt eine E-Mail, mit welchen
 * Aufgaben, und was steht darin ueber die Person? Der Versand geht an externe
 * Postfaecher — er soll nicht der erste Moment sein, in dem HR das sieht.
 *
 * Die Vorschau rechnet der Dialog NICHT selbst: `zeile.vorschau` (offene
 * Aufgaben in Mail-Reihenfolge, Gueltigkeit des Links) kommt fertig vom Server
 * (`abteilungsZeilenBauen`), der Abschnitt „Was die Empfänger sehen" aus
 * `sichtbarkeitsHinweis(modul, …)` — derselben Tabelle, nach der Payload und
 * Link-Seite zugeschnitten werden. Zwei Texte ueber dieselbe Sache gehen
 * auseinander; einer nicht.
 *
 * Der Dialog ruft KEINE Schnittstelle. Er meldet „senden" an die Karte, die
 * die Aktion ausfuehrt (`onAktion("informieren")`); das Ergebnis meldet die
 * Seite als Toast.
 *
 * Seit dem UX-Umbau (Feinplan Onboarding, Tag 7) der Baustein `Dialog`: Fokus
 * beim Oeffnen auf „Abbrechen“, waehrend des Versands schliesst nichts (weder
 * Escape noch Abbrechen noch das Kreuz), danach geht der Fokus zurueck auf den
 * Ausloeser; ohne Empfaenger steht der Grund sichtbar unter dem Sendeknopf.
 *
 * Ausstattung & Zugaenge (Mockup 6.4, Onboarding): je Stelle die Zeile „davon
 * N aus „Ausstattung & Zugänge“, M mit Bemerkung“ (`ausstattungVorschauSatz`
 * aus den Zaehlern der Vorschau) und unter „Was die Empfänger sehen“ der Satz
 * zu Bemerkungen, Angaben und Hinweis (`sichtbarkeitsHinweis(…).ausstattungSatz`
 * aus `abteilungen.ausstattungSicht`). Beides kommt aus derselben Regel wie
 * Mail und Link-Seite; der Dialog rechnet nichts selbst.
 */

import { Clock } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import {
  sichtbarkeitsHinweis,
  type AbteilungsUebersichtDaten,
  type AbteilungsZeile,
} from "@/lib/abteilungsaufgaben";
import { ausstattungVorschauSatz } from "@/lib/ausstattung";
import { formatDatumDE } from "@/lib/format";

/** Ab der wievielten Aufgabe je Empfaenger „…und n weitere" steht. */
const AUFGABEN_VORSCHAU_MAX = 3;

/** Sperrgrund des Sendeknopfs, wenn niemand angeschrieben wuerde. */
export const KEINE_EMPFAENGER = "Es gibt keine Abteilung, die jetzt informiert werden kann.";

export interface AbteilungenDialogProps {
  abteilungen: AbteilungsUebersichtDaten;
  /** Offen? Die Karte bindet den Dialog immer ein und steuert ihn hierueber; die Vorgabe `true` gilt fuer Aufrufer, die ihn selbst bedingt zeichnen (Tests). */
  offen?: boolean;
  /** Id eines Elements mit `tabIndex={-1}`, das den Fokus bekommt, wenn der Ausloeser nach dem Versand verschwunden ist. */
  fokusZiel?: string;
  /** Laeuft der Versand gerade? Dann „Wird gesendet …“; Abbrechen, Kreuz und Escape schliessen nicht. */
  sendet?: boolean;
  onAbbrechen: () => void;
  /** Meldet „senden" an die Karte — der Dialog ruft selbst nichts auf. */
  onSenden: () => void;
}

/** Zeilen, die „Abteilungen informieren" jetzt anschreiben wuerde. */
export function informierbareZeilen(daten: AbteilungsUebersichtDaten): AbteilungsZeile[] {
  return daten.zeilen.filter((z) => z.informierbar);
}

/**
 * Zeilen mit offenen Aufgaben, die KEINEN Link bekommen und auch keinen haben —
 * sie gingen sonst still unter (keine Adresse, Abteilung deaktiviert, keine
 * Fuehrungskraft). Bereits informierte Zeilen stehen hier nicht: Sie sind kein
 * Versaeumnis, sondern erledigt.
 */
export function nichtInformierteZeilen(daten: AbteilungsUebersichtDaten): AbteilungsZeile[] {
  return daten.zeilen.filter((z) => !z.informierbar && !z.link && z.aufgaben.offen > 0);
}

/**
 * Ein Datum fuer die Einleitung: Alle neuen Links laufen gleich lange, ein
 * verlaengerter Bestandslink kann laenger gelten. Sind die Werte verschieden,
 * nennt der Text das FRUEHESTE als Untergrenze — nie ein Datum, das fuer einen
 * Teil der Empfaenger zu spaet waere.
 */
export function gueltigkeitsText(zeilen: ReadonlyArray<AbteilungsZeile>): string {
  const roh = zeilen.map((z) => z.vorschau?.gueltigBis).filter((w): w is string => !!w);
  const formatiert = roh.map((w) => formatDatumDE(w)).filter(Boolean);
  if (formatiert.length === 0) return "";
  if (new Set(formatiert).size === 1) return `gültig bis ${formatiert[0]}`;
  const frueheste = roh
    .map((w) => new Date(w))
    .filter((d) => !Number.isNaN(d.getTime()))
    .sort((a, b) => a.getTime() - b.getTime())[0];
  return `mindestens gültig bis ${formatDatumDE(frueheste)}`;
}

export function AbteilungenDialog({
  abteilungen,
  offen = true,
  fokusZiel,
  sendet = false,
  onAbbrechen,
  onSenden,
}: AbteilungenDialogProps) {
  const empfaenger = informierbareZeilen(abteilungen);
  const uebersprungen = nichtInformierteZeilen(abteilungen);
  const sicht = sichtbarkeitsHinweis(abteilungen.modul, empfaenger, abteilungen.ausstattungSicht);
  const gueltigkeit = gueltigkeitsText(empfaenger);

  return (
    <Dialog
      offen={offen}
      onSchliessen={onAbbrechen}
      name="abteilungen-informieren"
      titel="Abteilungen informieren"
      beschreibung={`Folgende Stellen erhalten eine E-Mail mit einem Link zu ihren Aufgaben. Der Link funktioniert ohne Anmeldung und ist ${gueltigkeit || "zeitlich begrenzt gültig"}.`}
      breite="lg"
      gesperrt={sendet}
      fokusZiel={fokusZiel}
      bestaetigen={{
        text: `${empfaenger.length} ${empfaenger.length === 1 ? "E-Mail" : "E-Mails"} senden`,
        laeuftText: "Wird gesendet …",
        onClick: onSenden,
        sperrGrund: empfaenger.length === 0 ? KEINE_EMPFAENGER : null,
      }}
    >
      {/* ---- Empfaenger mit ihren Aufgaben ---- */}
      {empfaenger.length > 0 && (
        <ul className="divide-y divide-hairline rounded-xl ring-1 ring-hairline">
          {empfaenger.map((zeile) => (
            <EmpfaengerBlock key={zeile.departmentKey} zeile={zeile} />
          ))}
        </ul>
      )}

      {/* ---- Was die Empfaenger sehen ---- */}
      <section aria-labelledby="abteilungen-dialog-sichtbarkeit" data-block="sichtbarkeit" className="space-y-1.5">
        <h3 id="abteilungen-dialog-sichtbarkeit" className="text-sm font-semibold text-ink">
          Was die Empfänger sehen
        </h3>
        <p className="text-ink-2">{sicht.alle}</p>
        {sicht.zusaetzlich.length > 0 && (
          <ul className="space-y-0.5">
            {sicht.zusaetzlich.map((e) => (
              <li key={e.departmentKey} className="text-ink-2">
                {e.departmentName} zusätzlich: {e.felder.join(", ")}
              </li>
            ))}
          </ul>
        )}
        {sicht.ausstattungSatz && (
          <p className="text-ink-2" data-satz="ausstattung">
            {sicht.ausstattungSatz}
          </p>
        )}
        {sicht.hinweis && <p className="text-ink-2">{sicht.hinweis}</p>}
      </section>

      {/* ---- Nicht informiert werden ---- */}
      {uebersprungen.length > 0 && (
        <section aria-labelledby="abteilungen-dialog-uebersprungen" data-block="nicht-informiert" className="space-y-1.5">
          <h3 id="abteilungen-dialog-uebersprungen" className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Clock aria-hidden="true" className="h-4 w-4 shrink-0 text-wait" />
            Nicht informiert werden
          </h3>
          <ul className="space-y-0.5">
            {uebersprungen.map((z) => (
              <li key={z.departmentKey} className="text-ink">
                {z.departmentName} – {z.anzeige.text}
              </li>
            ))}
          </ul>
        </section>
      )}
    </Dialog>
  );
}

// =============================================
// Ein Empfaengerblock
// =============================================

function EmpfaengerBlock({ zeile }: { zeile: AbteilungsZeile }) {
  const aufgaben = zeile.vorschau?.aufgaben ?? [];
  const sichtbar = aufgaben.slice(0, AUFGABEN_VORSCHAU_MAX);
  const weitere = aufgaben.length - sichtbar.length;
  const adresse = zeile.empfaenger.email ?? zeile.email ?? "";
  const ausstattung = ausstattungVorschauSatz(zeile.vorschau);

  return (
    <li className="px-4 py-3" data-empfaenger={zeile.departmentKey}>
      <p className="font-medium text-ink wrap-anywhere">
        {zeile.departmentName}
        {adresse ? ` – ${adresse}` : ""}
      </p>
      {sichtbar.length === 0 ? (
        <p className="mt-1 text-xs text-ink-2">
          {zeile.aufgaben.offen} {zeile.aufgaben.offen === 1 ? "offene Aufgabe" : "offene Aufgaben"}
        </p>
      ) : (
        <ul className="mt-1 list-disc space-y-0.5 pl-5">
          {sichtbar.map((a) => (
            <li key={a.id} className="text-xs text-ink-2 wrap-break-word">
              {a.title}
              {a.dueDate ? ` – fällig ${formatDatumDE(a.dueDate)}` : ""}
            </li>
          ))}
          {weitere > 0 && <li className="list-none text-xs text-ink-2">…und {weitere} weitere</li>}
        </ul>
      )}
      {ausstattung && (
        <p className="mt-1 text-xs font-medium text-ink" data-zeile="ausstattung">
          {ausstattung}
        </p>
      )}
    </li>
  );
}
