"use client";

/**
 * Nachweise der Onboarding-Detailseite: Kasten „Offene Nachweise“, Warnbalken der Fristen
 * und das Ablauf-Abzeichen an einer Dokumentenzeile (stehen ueber jedem Reiter bzw. im Reiter Dokumente).
 *
 * Aus `dashboard/[id]/detail-content.tsx` herausgeloest (UX-Umbau, Tag 0 des
 * Feinplans Onboarding, docs/module/ux-ui/onboarding-feinplan.md) — ohne
 * inhaltliche Aenderung.
 */

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { alsEntfallenVermerkt, nachweisStandText, offeneNachweiseAktion, warnbalkenAktion, type NachforderungDialogAnfrage, type NachweisAktion, type UnterlagenUebersicht } from "@/lib/unterlagen";
import { documentTypeLabel, offeneNachweise, pflichtEingabenAusVorgang } from "@/lib/required-documents";
import { ABLAUF_KATEGORIE_META, ablaufAmpel, ablaufKalendertag, dringendeNachweisLagen, istFristpflichtig, nachweisLagen } from "@/lib/dokument-fristen";
import { nachweiseAbgegeben } from "@/lib/onboarding-spuren";
import type { DetailData, DocumentData, FristAenderung } from "./typen";

// =============================================
// Tab 2: Dokumente
// =============================================

/**
 * Der Kasten „Offene Nachweise" — die einzige Stelle, an der HR ueberhaupt
 * erfaehrt, dass etwas fehlt.
 *
 * **Warum es ihn gibt.** Nachreichbare Pflichten (Masernschutz,
 * Aufenthaltstitel, Arbeitserlaubnis, PKV-Nachweis) halten das Absenden nicht
 * auf. Beim Masernschutz ist der Verzicht auf die Sperre ausdruecklich damit
 * begruendet, dass das Infektionsschutzgesetz vom Arbeitgeber die MELDUNG eines
 * fehlenden Nachweises ans Gesundheitsamt verlangt — und der Fragebogen sagt
 * der Person zu, die Personalabteilung fordere die Unterlage bei ihr an
 * (`NACHREICHEN_FOLGEN_HINWEIS`). Beides setzt voraus, dass HR die Luecke
 * sieht. Der Protokolleintrag `DOKUMENTE_NACHZUREICHEN` allein leistet das
 * nicht: Er steht unter /audit-log hinter einem zugeklappten JSON, und die
 * Vorgangsansicht hat gar keine Protokollanzeige.
 *
 * **Der Weg dazu (Paket 4).** Seit „Unterlagen nachfordern" fuehrt der Kasten
 * selbst dorthin: Je Nachweis steht der Stand der Nachforderung daneben
 * (`nachweisStandText`: „eingegangen, bitte prüfen", „angefordert am …, Frist
 * …"), und die Knoepfe „Unterlagen nachfordern…", „Ergänzen…" bzw. „Zur
 * Nachforderung" oeffnen den Dialog mit genau den offenen Arten vorangekreuzt
 * (ohne frueher als entfallen vermerkte — deren Stand nennt die Zeile) oder
 * springen zur Karte. Was geht, entscheidet `offeneNachweiseAktion`
 * (src/lib/unterlagen.ts) aus der Uebersicht des Servers; der Satz „Mit
 * „Unterlagen nachfordern“ …" steht nur, wo er sich befolgen laesst, sonst der
 * Grund (etwa ein eingestellter Vorgang) bzw. ohne Recht ein Satz ueber die
 * Personalabteilung (`nachforderungsSatz`). Er sagt nur zu, was der Knopf
 * ankreuzt: Sind Arten frueher als entfallen vermerkt, nennt er die Ausnahme;
 * sind es alle, gibt es keinen Knopf, und der Satz verweist auf die Karte. Die
 * Rechnung selbst bleibt, wie sie ist: Erst ein ANGENOMMENES Dokument raeumt
 * einen Nachweis ab.
 *
 * **Warum LIVE gerechnet und nicht aus dem Protokolleintrag gelesen.** Der
 * Eintrag ist eine Momentaufnahme des Abgabezeitpunkts und taugt genau dafuer:
 * als Nachweis dessen, was damals offen war. Als Arbeitsvorrat taugt er nicht,
 * gleich zweifach — Vorgaenge, die VOR seiner Einfuehrung abgesendet wurden,
 * haben keinen (darunter der gemeldete Masernschutz-Fall), und wird die
 * Unterlage eine Woche spaeter hochgeladen, behauptet er weiter eine Luecke.
 * Die Rechnung hier stimmt fuer Bestandsakten mit und wird still, sobald das
 * Papier da ist.
 *
 * **Dieselben Funktionen wie Formular und Absendezweig** — keine zweite Regel:
 * `pflichtEingabenAusVorgang` baut die Eingaben (der Absendezweig nutzt
 * dieselbe Funktion), `offeneNachweise` rechnet daraus die Luecken. Ein
 * Nachbau liefe frueher oder spaeter auseinander, und dann mahnt HR etwas an,
 * das niemand verlangt hat.
 *
 * **Die zweite Haelfte: Nachweise ohne Ablaufdatum.** Der vorgangsweite
 * Warnbalken laesst diesen Fall bewusst aus (siehe `dringendeNachweisLagen`),
 * und der naechtliche Cron sieht solche Dokumente nie — er filtert auf
 * `gueltigBis: { not: null }`. Ein befristeter Aufenthaltstitel ohne erfasstes
 * Datum liefe damit ab, ohne dass irgendwer etwas erfaehrt. Der Kasten fragt
 * deshalb nach, er warnt nicht: Bei einer unbefristeten Niederlassungserlaubnis
 * gibt es kein Datum, und ein Vorwurf, den niemand ausraeumen kann, wird nach
 * zwei Wochen ignoriert. Ausraeumen laesst er sich seit Paket 4 (Z1): Ein
 * Dokument mit dem Kennzeichen `unbefristet` erscheint hier nicht mehr.
 * Setzen laesst es sich beim Annehmen einer nachgeforderten Unterlage und mit
 * dem Knopf „Unbefristet" an der Dokumentenzeile (`AblaufAbzeichen`) — auf den
 * der Satz im Kasten verweist.
 *
 * Erst ab Abgabe — und zwar BEIDE Haelften: Solange der Fragebogen offen ist,
 * laedt die Person selbst hoch, wird im Formular je Unterlage angemahnt und
 * bekommt das Ablaufdatum dort direkt neben der Datei abgefragt. Vorher zu
 * mahnen hiesse, HR hinter jemandem hertelefonieren zu lassen, der gerade in
 * Schritt 3 sitzt. Das Tor ist `nachweiseAbgegeben` (onboarding-spuren.ts):
 * die eigene Spur der Person, dazu REVIEWED und COMPLETED fuer Bestandsakten
 * ohne Zeitstempel — dort steht auch, warum die Link-Status NICHT zaehlen.
 */
/**
 * Die fehlenden Pflichtnachweise eines Vorgangs — erst ab Abgabe des
 * Fragebogens (siehe Kopf, „Erst ab Abgabe"), sonst leer. Dieselbe Rechnung
 * wie der Kasten; die Rueckfrage „Angaben geprüft?“ nennt ihre Zahl.
 */
export function offenePflichtnachweise(data: DetailData): string[] {
  if (!nachweiseAbgegeben(data)) return [];
  const pd = data.personalData;
  return offeneNachweise(
    pflichtEingabenAusVorgang({
      required: data.requiredDocuments,
      anzahlKinder: pd?.children.length ?? 0,
      organisationstyp: data.organization.type,
      personalData: pd,
    }),
    data.documents.map((d) => d.type),
  );
}

export function OffeneNachweiseKasten({
  data,
  onZuDenDokumenten,
  onNachfordern = null,
  onZurNachforderung = null,
}: {
  data: DetailData;
  onZuDenDokumenten: (() => void) | null;
  /**
   * Oeffnet den Dialog „Unterlagen nachfordern…" bzw. „Unterlagen ergänzen…"
   * mit den offenen Arten vorangekreuzt (und wechselt dafuer in den Reiter
   * „Dokumente"). Nur mit `HR_EDIT_ROLES`, sonst `null` — dann zeigt der Kasten
   * keinen schreibenden Knopf. Optional, damit Einbauten ohne Nachforderung
   * unveraendert bleiben.
   */
  onNachfordern?: ((anfrage: NachforderungDialogAnfrage) => void) | null;
  /** Zur Karte der laufenden Nachforderung im Reiter „Dokumente". */
  onZurNachforderung?: (() => void) | null;
}) {
  const abgegeben = nachweiseAbgegeben(data);
  const offen = offenePflichtnachweise(data);

  // `nachweisLagen` gruppiert je Nachweisart und liefert `ampel: null` genau
  // dann, wenn fuer diese Art ueberhaupt kein Ablaufdatum erfasst ist — ein
  // nachgereichtes Papier MIT Datum raeumt die Nachfrage also ab. Ebenso ein
  // ausdruecklich unbefristetes (Paket 4, Z1): Dessen Lage traegt zwar auch
  // `ampel: null`, dazu aber `unbefristet` — nachzufragen gibt es da nichts.
  //
  // `abgegeben` gilt hier GENAUSO wie fuer die Liste darueber. Vorher lief
  // diese Haelfte ungebremst: Wer in Schritt 3 seinen Aufenthaltstitel ohne
  // Datum hochlud, loeste den Kasten auf JEDEM Reiter der HR-Ansicht aus —
  // waehrend das Formular ihn selbst gerade nach dem Datum fragt. Genau davor
  // warnt der Absatz „Erst ab Abgabe" im Kopf dieser Komponente.
  const ohneFrist = abgegeben
    ? nachweisLagen(data.documents)
        .filter((l) => l.ampel === null && !l.unbefristet)
        .map((l) => l.typ)
    : [];

  if (offen.length === 0 && ohneFrist.length === 0) return null;

  const unterlagen = data.unterlagen ?? null;
  const aktion = offeneNachweiseAktion(offen, unterlagen);
  // Mit Recht heisst: Die Seite reicht den Rueckruf (HR_EDIT_ROLES) UND die
  // Uebersicht des Servers sagt dasselbe.
  const mitRecht = !!onNachfordern && !!unterlagen?.darfAktionen;
  const anfrage = mitRecht ? aktion.anfrage : null;
  const zurKarte = onZurNachforderung && aktion.zurNachforderung ? onZurNachforderung : null;
  // Als entfallen vermerkte Arten kreuzt kein Knopf an — frueher entfallene
  // nicht (dieselbe Regel wie im Dialog), in der laufenden entfallene nicht,
  // weil sie dort schon stehen. Der Satz sagt das, statt „genau diese
  // Nachweise" zuzusagen.
  const entfallen = offen.filter((typ) => alsEntfallenVermerkt(typ, unterlagen)).length;
  const wegSatz = nachforderungsSatz(aktion, mitRecht, {
    aufforderung:
      entfallen === 0
        ? NACHFORDERN_SAETZE.KASTEN
        : entfallen < offen.length
          ? NACHFORDERN_SAETZE.KASTEN_TEILS_ENTFALLEN
          : NACHFORDERN_SAETZE.KASTEN_ALLE_ENTFALLEN,
    ohneRecht: NACHFORDERN_SAETZE.KASTEN_OHNE_RECHT,
  });

  return (
    <div className="mb-6 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4" data-kasten="offene-nachweise">
      <p className="text-sm font-bold text-amber-800">Offene Nachweise</p>

      {offen.length > 0 && (
        <>
          <p className="mt-2 text-sm text-foreground" data-zeile="kasten-satz">
            Diese Pflichtunterlagen durften nachgereicht werden und liegen bis
            heute nicht vor.{wegSatz && ` ${wegSatz}`}
          </p>
          <ul className="mt-2 space-y-1">
            {/* Je Nachweis der Stand der Nachforderung, fertig aus der
                Uebersicht (P:1285) — die Bezeichnung in einem eigenen Element,
                der Zusatz daneben. */}
            {offen.map((typ) => {
              const stand = nachweisStandText(typ, unterlagen);
              return (
                <li key={typ} className="text-sm text-foreground" data-nachweis={typ}>
                  <span className="font-semibold">{documentTypeLabel(typ)}</span>
                  {stand && <span className="text-amber-900" data-zeile="stand">{` — ${stand}`}</span>}
                </li>
              );
            })}
          </ul>
          {offen.includes("MASERNSCHUTZ") && (
            <p className="mt-2 text-sm text-foreground">
              Bleibt der Masernschutz-Nachweis dauerhaft aus, muss die
              Personalabteilung das dem Gesundheitsamt melden — das
              Infektionsschutzgesetz verlangt die Meldung, nicht das Anhalten
              des Vorgangs.
            </p>
          )}
        </>
      )}

      {ohneFrist.length > 0 && (
        <>
          <p className={`text-sm text-foreground ${offen.length > 0 ? "mt-4" : "mt-2"}`}>
            Für diese Nachweise ist kein Ablaufdatum erfasst. Sie werden damit
            nicht überwacht — weder der Warnbalken noch die nächtliche
            Erinnerung erfassen sie. Ist der Nachweis unbefristet (etwa eine
            Niederlassungserlaubnis), klicken Sie an der Unterlage im Reiter
            „Dokumente“ auf „Unbefristet“; ist er befristet, tragen Sie dort
            das Ablaufdatum nach.
          </p>
          <ul className="mt-2 space-y-1">
            {ohneFrist.map((typ) => (
              <li key={typ} className="text-sm font-semibold text-foreground">
                {documentTypeLabel(typ)}
              </li>
            ))}
          </ul>
        </>
      )}

      {(anfrage || zurKarte || onZuDenDokumenten) && (
        <div className="mt-3 flex flex-wrap gap-1.5" data-block="kasten-knoepfe">
          {anfrage && (
            <button
              type="button"
              onClick={() => onNachfordern?.(anfrage)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-credo-blau px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-credo-blau/90"
            >
              {anfrage.modus === "ergaenzen" ? "Ergänzen…" : "Unterlagen nachfordern…"}
            </button>
          )}
          {zurKarte && (
            <button
              type="button"
              onClick={zurKarte}
              className="inline-flex items-center gap-1.5 rounded-lg border border-credo-gelb bg-credo-gelb/20 px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-credo-gelb/30"
            >
              Zur Nachforderung
            </button>
          )}
          {onZuDenDokumenten && (
            <button
              type="button"
              onClick={onZuDenDokumenten}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
            >
              Zu den Dokumenten
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Die Arten fuer „Verlängerten Nachweis anfordern…" am Warnbalken: die
 * abgelaufenen bzw. bald ablaufenden, beim Aufenthaltstitel dazu die
 * Arbeitserlaubnis — die Pflichtregel verlangt beide (required-documents.ts),
 * und meist steht die Erlaubnis auf dem Titel selbst (N4: dieselbe Karte zu
 * beiden Positionen, oder HR quittiert mit „Entfällt…"). Eine Regel des
 * Onboardings, deshalb hier und nicht im modulneutralen unterlagen.ts
 * (Feinplanung 2.1); ob und wie der Knopf erscheint, sagt `warnbalkenAktion`.
 * Rein, exportiert fuer den Test.
 */
export function verlaengerungVorauswahl(dringendeTypen: readonly string[]): string[] {
  const typen = Array.from(new Set(dringendeTypen));
  if (typen.includes("AUFENTHALTSTITEL") && !typen.includes("ARBEITSERLAUBNIS")) typen.push("ARBEITSERLAUBNIS");
  return typen;
}

/** Die Saetze von Kasten und Warnbalken zum Weg ueber „Unterlagen nachfordern" (P:1285). */
const NACHFORDERN_SAETZE = {
  KASTEN: "Mit „Unterlagen nachfordern“ schicken Sie der Person einen Link, über den sie genau diese Nachweise hochlädt.",
  // Als entfallen vermerkte Arten kreuzt kein Knopf an (`alsEntfallenVermerkt`,
  // frueher oder in der laufenden); „genau diese" stimmte dann nicht mehr.
  KASTEN_TEILS_ENTFALLEN:
    "Mit „Unterlagen nachfordern“ schicken Sie der Person einen Link, über den sie diese Nachweise hochlädt – außer den als entfallen vermerkten; die lassen sich im Dialog bei Bedarf dazunehmen.",
  // Alle so vermerkt: Der Kasten hat keinen Knopf (nichts vorzukreuzen), der
  // Weg fuehrt ueber die Karte — ohne laufende „Unterlagen nachfordern…", mit
  // laufender „Unterlagen ergänzen…".
  // Ohne „früheren": Auch eine in der LAUFENDEN Nachforderung entfallene Art
  // zaehlt; die Zeile darunter nennt je Art, wann sie vermerkt wurde.
  KASTEN_ALLE_ENTFALLEN:
    "Laut Nachforderung sind sie als entfallen vermerkt; werden sie doch gebraucht, fordern Sie sie in der Karte „Unterlagen nachfordern“ im Reiter „Dokumente“ wieder an.",
  KASTEN_OHNE_RECHT: "Die Personalabteilung kann sie über „Unterlagen nachfordern“ bei der Person anfordern.",
  // „Annehmen" allein genuegt nicht: Ohne Datum verdraengt der neue Nachweis
  // den abgelaufenen nie (`nachweisLagen`, Z1 „Datum später nachtragen").
  BALKEN:
    "Fordern Sie den verlängerten Nachweis bei der Person an und nehmen Sie ihn mit seinem Ablaufdatum oder als unbefristet an – ohne Datum bleibt der abgelaufene Nachweis maßgeblich und diese Warnung stehen.",
  BALKEN_OHNE_RECHT:
    "Die Personalabteilung kann den verlängerten Nachweis über „Unterlagen nachfordern“ bei der Person anfordern.",
} as const;

/**
 * Welcher Satz zum Weg ueber die Nachforderung dasteht — nur einer, der sich
 * befolgen laesst:
 * - mit Recht und moeglich (oder eine Nachforderung laeuft): die Aufforderung;
 * - mit Recht, aber gesperrt (etwa ein eingestellter Vorgang): der Grund des
 *   Servers statt einer Aufforderung ohne Knopf;
 * - ohne Recht: ein Satz ueber die Personalabteilung — ausser es laeuft schon
 *   eine, dann sprechen die Zeilen selbst („angefordert am …").
 * Bei einer laufenden Nachforderung eines eingestellten Vorgangs steht keiner;
 * warum, sagt die Karte hinter „Zur Nachforderung" (`eingestelltHinweis`).
 */
function nachforderungsSatz(
  aktion: NachweisAktion,
  mitRecht: boolean,
  saetze: { aufforderung: string; ohneRecht: string },
): string | null {
  if (!mitRecht) return aktion.zurNachforderung ? null : saetze.ohneRecht;
  if (aktion.aufforderung) return saetze.aufforderung;
  return aktion.grund;
}

/**
 * Der Warnbalken am Vorgang.
 *
 * Bewusst NUR bei „abgelaufen" und „kritisch" (14 Tage) — welche Lagen das sind,
 * entscheidet `dringendeNachweisLagen` in `src/lib/dokument-fristen.ts`; dort
 * steht auch, warum „kein Ablaufdatum erfasst" NICHT dazugehoert (die
 * unbefristete Niederlassungserlaubnis ist der Regelfall, nicht das Versaeumnis)
 * und warum BEOBACHTEN/WARNUNG an der Dokumentenzeile bleiben.
 *
 * Und er sperrt nichts (Entscheidung des Nutzers): Ein abgelaufener Titel ist
 * ein Problem der BESCHAEFTIGUNG, nicht der Aktenfuehrung. Wer hier den Vorgang
 * dichtmacht, hindert HR genau an der Arbeit, mit der das Problem behoben wird.
 *
 * Seit Paket 4 bietet er den Weg dazu an: „Verlängerten Nachweis anfordern…"
 * oeffnet den Dialog mit genau den betroffenen Arten vorangekreuzt
 * (`verlaengerungVorauswahl`, `warnbalkenAktion`; offene Nachweise stehen
 * darunter, nicht angekreuzt), mit laufender Nachforderung dazu „Zur
 * Nachforderung". Nimmt HR den neuen Nachweis MIT Datum oder als unbefristet
 * an, endet die Warnung von selbst — `nachweisLagen` nimmt das spaeteste Datum
 * bzw. ein unbefristetes Dokument; ohne Datum bleibt der alte Titel
 * massgeblich, und genau das sagt der Satz. Wie im Kasten steht die
 * Aufforderung nur, wo sie sich befolgen laesst (`nachforderungsSatz`).
 *
 * Exportiert fuer den Komponententest.
 */
export function NachweisFristenWarnung({
  documents,
  onZuDenDokumenten,
  unterlagen = null,
  onNachfordern = null,
  onZurNachforderung = null,
}: {
  documents: DocumentData[];
  onZuDenDokumenten: (() => void) | null;
  /** `unterlagen` aus GET /api/onboarding/[id] (Paket 4). */
  unterlagen?: UnterlagenUebersicht | null;
  /** Oeffnet den Dialog; nur mit `HR_EDIT_ROLES`, sonst `null`. */
  onNachfordern?: ((anfrage: NachforderungDialogAnfrage) => void) | null;
  /** Zur Karte der laufenden Nachforderung im Reiter „Dokumente". */
  onZurNachforderung?: (() => void) | null;
}) {
  const lagen = dringendeNachweisLagen(documents);
  if (lagen.length === 0) return null;

  const aktion = warnbalkenAktion(
    verlaengerungVorauswahl(lagen.map((l) => l.typ)),
    unterlagen,
  );
  const mitRecht = !!onNachfordern && !!unterlagen?.darfAktionen;
  const anfrage = mitRecht ? aktion.anfrage : null;
  const zurKarte = onZurNachforderung && aktion.zurNachforderung ? onZurNachforderung : null;
  const wegSatz = nachforderungsSatz(aktion, mitRecht, {
    aufforderung: NACHFORDERN_SAETZE.BALKEN,
    ohneRecht: NACHFORDERN_SAETZE.BALKEN_OHNE_RECHT,
  });
  // „Bleibt bedienbar" nur vor einem Weg — nicht vor dem Grund, warum es
  // keinen gibt (etwa ein eingestellter Vorgang).
  const gesperrt = mitRecht && !aktion.aufforderung;
  const balkenSatz = wegSatz && !gesperrt ? `Der Vorgang bleibt bedienbar. ${wegSatz}` : wegSatz;

  const abgelaufen = lagen.some((l) => l.ampel?.kategorie === "ABGELAUFEN");

  const rahmen = abgelaufen
    ? "border-credo-rot/40 bg-credo-rot/5"
    : "border-amber-300 bg-amber-50";
  const ueberschrift = abgelaufen
    ? "⚠ Nachweis abgelaufen"
    : "Nachweis läuft in Kürze ab";
  const titelFarbe = abgelaufen ? "text-credo-rot" : "text-amber-800";

  return (
    <div className={`mb-6 rounded-2xl border-2 p-4 ${rahmen}`} data-kasten="nachweis-fristen">
      <p className={`text-sm font-bold ${titelFarbe}`}>{ueberschrift}</p>
      <ul className="mt-2 space-y-1">
        {lagen.map((l) => (
          <li key={l.typ} className="text-sm text-foreground">
            <span className="font-semibold">{documentTypeLabel(l.typ)}:</span>{" "}
            {l.ampel?.text}
          </li>
        ))}
      </ul>
      {abgelaufen && (
        <p className="mt-2 text-sm text-foreground" data-zeile="balken-satz">
          Eine Beschäftigung ohne gültigen Aufenthaltstitel ist für den Arbeitgeber
          bußgeldbewehrt (§ 404 SGB III, § 98 AufenthG).{balkenSatz && ` ${balkenSatz}`}
        </p>
      )}
      {(anfrage || zurKarte || onZuDenDokumenten) && (
        <div className="mt-3 flex flex-wrap gap-1.5" data-block="warnbalken-knoepfe">
          {anfrage && (
            <button
              type="button"
              onClick={() => onNachfordern?.(anfrage)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-credo-blau px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-credo-blau/90"
            >
              Verlängerten Nachweis anfordern…
            </button>
          )}
          {zurKarte && (
            <button
              type="button"
              onClick={zurKarte}
              className="inline-flex items-center gap-1.5 rounded-lg border border-credo-gelb bg-credo-gelb/20 px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-credo-gelb/30"
            >
              Zur Nachforderung
            </button>
          )}
          {onZuDenDokumenten && (
            <button
              type="button"
              onClick={onZuDenDokumenten}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
            >
              Zu den Dokumenten
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Das Abzeichen an der Dokumentenzeile — Stufe, Klartext und das Ablaufdatum
 * selbst.
 *
 * Gestaltung wie die Vertragsende-Ampel (`contract-end-config.tsx`): rundes
 * Abzeichen, Farben aus dem Meta-Objekt als Inline-Stil, weil sie samt
 * Hintergrund aus der Fristenrechnung kommen und nicht aus Tailwind.
 *
 * Anders als dort bekommt auch die harmloseste Stufe ein Abzeichen: Bei einem
 * Vertragsende ist „noch weit weg" die Abwesenheit einer Aufgabe, hier ist es
 * die Auskunft „dieses Papier gilt bis ..." — genau die Auskunft, wegen der
 * jemand den Vorgang oeffnet.
 *
 * **Warum hier auch geschrieben wird.** Der Satz „andernfalls bitte das
 * Ablaufdatum nachtragen" stand hier, bevor es einen Weg dafuer gab:
 * Geschrieben werden konnte `gueltigBis` nur ueber den Magic Link der
 * beschaeftigten Person, und der ist mit dem Absenden des Fragebogens tot. Eine
 * Aufforderung ohne Schaltflaeche ist keine Aufforderung, sondern ein Vorwurf —
 * deshalb sitzt das Eingabefeld jetzt an derselben Stelle wie der Satz.
 *
 * **„Unbefristet" (Paket 4, Z1).** Der Knopf setzt das Kennzeichen
 * (`{ gueltigBis: null, unbefristet: true }`) statt nur das Datum zu leeren —
 * sonst bliebe ein alter, befristeter Titel maßgeblich, und Warnbalken und
 * Erinnerungen liefen weiter. Er steht auch ohne gespeichertes Datum da (der
 * haeufigste Fall: die Niederlassungserlaubnis kam ohne Datum), und ein so
 * gekennzeichnetes Dokument zeigt „Unbefristet" statt „Keine Frist
 * hinterlegt". Ein Datum nimmt das Kennzeichen zurueck (der Server setzt es
 * dann auf false).
 *
 * Exportiert fuer den Komponententest (Status nach einer Fristkorrektur).
 */
export function AblaufAbzeichen({
  doc,
  onboardingId,
  canEdit,
  onFristGeaendert,
}: {
  doc: DocumentData;
  onboardingId: string;
  canEdit: boolean;
  onFristGeaendert: (docId: string, aenderung: FristAenderung) => void;
}) {
  const [offen, setOffen] = useState(false);
  const [eingabe, setEingabe] = useState("");
  const [speichert, setSpeichert] = useState(false);
  const [fehler, setFehler] = useState("");
  // Nach dem Speichern verschwindet der geklickte Knopf (der Editor schliesst,
  // „Unbefristet" wechselt die Darstellung) — ohne Ziel laege der Fokus auf
  // `body`. Er geht auf den Einstieg der neuen Darstellung: „Ändern" bzw.
  // „Ablaufdatum nachtragen". Gesetzt erst, wenn die Seite das neue Dokument
  // gerendert hat (Effekt ohne Abhaengigkeiten, der Merker haelt ihn still).
  const einstiegRef = useRef<HTMLButtonElement>(null);
  const fokusNachSpeichern = useRef(false);
  useEffect(() => {
    if (!fokusNachSpeichern.current || offen || !einstiegRef.current) return;
    fokusNachSpeichern.current = false;
    einstiegRef.current.focus();
  });

  // `ablaufKalendertag` und nicht `slice(0, 10)`: Die Spalte ist `@db.Date` und
  // kommt als Mitternacht UTC herein; jede eigene Umrechnung waere die naechste
  // Gelegenheit fuer den Zeitzonenfehler, gegen den dieses Modul gebaut ist.
  const gespeicherterTag = ablaufKalendertag(doc.gueltigBis) ?? "";

  const oeffne = () => {
    setEingabe(gespeicherterTag);
    setFehler("");
    setOffen(true);
  };

  // Zwei Formen: ein Datum (`{ gueltigBis: "JJJJ-MM-TT" }`) oder das
  // Kennzeichen (`{ gueltigBis: null, unbefristet: true }`). Beides zugleich
  // weist der Server als Widerspruch ab.
  const speichere = async (anfrage: { gueltigBis: string } | { gueltigBis: null; unbefristet: true }) => {
    setSpeichert(true);
    setFehler("");
    try {
      const res = await fetch(
        `/api/onboarding/${onboardingId}/documents/${doc.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(anfrage),
        }
      );
      const koerper = await res.json().catch(() => null);
      if (!res.ok) {
        setFehler(
          koerper && typeof koerper.error === "string"
            ? koerper.error
            : "Das Ablaufdatum konnte nicht gespeichert werden."
        );
        return;
      }
      // Den Status aus der Antwort mitnehmen: Eine korrigierte Frist nimmt
      // EXPIRED zurueck, und das Abzeichen „Abgelaufen" soll nicht bis zum
      // Neuladen neben der gruenen Ampel stehen bleiben.
      onFristGeaendert(doc.id, {
        gueltigBis:
          koerper && typeof koerper.gueltigBis === "string"
            ? koerper.gueltigBis
            : null,
        status:
          koerper && typeof koerper.status === "string"
            ? koerper.status
            : undefined,
        unbefristet:
          koerper && typeof koerper.unbefristet === "boolean"
            ? koerper.unbefristet
            : undefined,
      });
      fokusNachSpeichern.current = true;
      setOffen(false);
    } catch {
      setFehler("Verbindungsfehler beim Speichern des Ablaufdatums.");
    } finally {
      setSpeichert(false);
    }
  };

  if (!istFristpflichtig(doc.type)) return null;

  const ampel = ablaufAmpel(doc.gueltigBis);

  const unbefristetKnopf = (klassen: string) => (
    <button
      type="button"
      disabled={speichert}
      onClick={() => speichere({ gueltigBis: null, unbefristet: true })}
      className={klassen}
      title="Der Nachweis gilt unbefristet (etwa eine Niederlassungserlaubnis)"
    >
      Unbefristet
    </button>
  );

  // Dieselbe Eingabezeile fuer beide Faelle — „noch keins" und „falsches".
  // Ein eigener Weg je Fall waere eine zweite Stelle, an der dieselbe Regel
  // steht.
  const editor = offen ? (
    <div className="mt-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="date"
          aria-label={`Ablaufdatum für ${documentTypeLabel(doc.type)}`}
          value={eingabe}
          onChange={(e) => setEingabe(e.target.value)}
          className="rounded-lg border border-input bg-background px-2 py-1 text-xs outline-none focus:border-ring focus:ring-1 focus:ring-ring"
        />
        <button
          type="button"
          disabled={speichert || eingabe === ""}
          onClick={() => speichere({ gueltigBis: eingabe })}
          className="rounded-lg border border-border px-2 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-accent disabled:opacity-50"
        >
          {speichert ? "Wird gespeichert..." : "Speichern"}
        </button>
        {/* Das Datum entfernen gibt es NUR hier, nicht ueber den Magic Link:
            Ein faelschlich eingetragenes Datum an einer unbefristeten
            Niederlassungserlaubnis waere sonst nicht mehr wegzubekommen. Seit
            Z1 setzt der Knopf dabei das Kennzeichen — auch ohne gespeichertes
            Datum. Jede Aenderung steht im Protokoll. */}
        {!doc.unbefristet && unbefristetKnopf("rounded-lg border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent disabled:opacity-50")}
        <button
          type="button"
          disabled={speichert}
          onClick={() => setOffen(false)}
          className="text-[11px] text-muted-foreground underline underline-offset-2 disabled:opacity-50"
        >
          Abbrechen
        </button>
      </div>
      {fehler && (
        <p role="alert" className="mt-1 text-[11px] text-credo-rot">
          {fehler}
        </p>
      )}
    </div>
  ) : null;

  // Ausdruecklich unbefristet (Z1): kein Vorwurf, keine Nachfrage — die
  // Auskunft selbst. „Ändern" bleibt: Ein Verklicken muss sich mit einem Datum
  // zuruecknehmen lassen (das nimmt das Kennzeichen zurueck).
  if (doc.unbefristet) {
    return (
      <div className="mb-3" data-ablauf="unbefristet">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="inline-flex rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-semibold text-foreground">
            Unbefristet
          </span>
          <span className="text-[11px] text-muted-foreground">
            Kein Ablaufdatum – der Nachweis gilt unbefristet.
          </span>
          {canEdit && !offen && (
            <button
              ref={einstiegRef}
              type="button"
              onClick={oeffne}
              className="text-[11px] text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground"
            >
              Ändern
            </button>
          )}
        </div>
        {editor}
      </div>
    );
  }

  // Kein Datum ist kein Fehler (der Titel kann unbefristet sein, das Feld kann
  // schlicht noch leer sein) — aber es muss sichtbar sein. Sonst liest HR die
  // schweigende Ampel als „alles in Ordnung", obwohl gar nichts geprueft wird.
  //
  // Hier und NUR hier: Der vorgangsweite Balken laesst diesen Fall bewusst aus
  // (siehe `dringendeNachweisLagen`). Deshalb muss der Satz an dieser Stelle
  // beide Lesarten offenhalten — und seit Z1 fuer beide einen Knopf anbieten:
  // „Ablaufdatum nachtragen" und „Unbefristet".
  if (!ampel.kategorie) {
    return (
      <div className="mb-3 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5" data-ablauf="ohne-frist">
        <p className="text-[11px] font-semibold text-amber-800">Keine Frist hinterlegt</p>
        <p className="text-[11px] text-amber-900">
          Kein Ablaufdatum erfasst — dieser Nachweis wird nicht überwacht. Ist
          der Nachweis unbefristet (etwa eine Niederlassungserlaubnis), klicken
          Sie auf „Unbefristet“; andernfalls tragen Sie das Ablaufdatum bitte
          hier nach.
        </p>
        {canEdit &&
          (editor ?? (
            <div className="mt-1.5 flex flex-wrap gap-2">
              <button
                ref={einstiegRef}
                type="button"
                onClick={oeffne}
                className="rounded-lg border border-amber-600 px-2 py-1 text-[11px] font-medium text-amber-900 transition-colors hover:bg-amber-100"
              >
                Ablaufdatum nachtragen
              </button>
              {unbefristetKnopf(
                "rounded-lg border border-amber-600 px-2 py-1 text-[11px] font-medium text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-50",
              )}
            </div>
          ))}
        {/* Ohne offenen Editor steht ein Fehler des direkten Knopfs sonst
            nirgends — als Alarm, denn der Fokus liegt noch auf dem Knopf. */}
        {!offen && fehler && (
          <p role="alert" className="mt-1 text-[11px] text-credo-rot">
            {fehler}
          </p>
        )}
      </div>
    );
  }

  const meta = ABLAUF_KATEGORIE_META[ampel.kategorie];
  const dringend = ampel.kategorie === "ABGELAUFEN" || ampel.kategorie === "KRITISCH";

  return (
    <div className="mb-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span
          className="inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
          style={{ color: meta.color, backgroundColor: meta.bg }}
        >
          {meta.label}
        </span>
        {/* Der Satz selbst bleibt in Theme-Farben: Die Meta-Farben sind fuer
            Text AUF ihrem eigenen Hintergrund gedacht; frei auf der Karte waeren
            sie im dunklen Erscheinungsbild kaum lesbar. */}
        <span className={`text-[11px] ${dringend ? "font-semibold text-credo-rot" : "text-muted-foreground"}`}>
          {ampel.text}
        </span>
        {/* Auch ein VORHANDENES Datum muss aenderbar sein: Ein Zahlendreher im
            Jahr laesst die Ampel jahrelang schweigen, und der verlaengerte
            Titel bringt ohnehin eine neue Frist mit. */}
        {canEdit && !offen && (
          <button
            ref={einstiegRef}
            type="button"
            onClick={oeffne}
            className="text-[11px] text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground"
          >
            Ändern
          </button>
        )}
      </div>
      {editor}
    </div>
  );
}
