"use client";

/**
 * Die Ausgaben an einer Ausstattungsaufgabe in der Karte „Ausstattung &
 * Zugänge“ (Reiter Checkliste der Onboarding-Detailseite) — Ausstattung &
 * Zugaenge Stufe 2, Feinplan A4, S26, G7, G19, G20, 1.8.
 *
 *   AusgabenZeile   je Option bzw. ganzer Position: die Stuecke („übergeben
 *                   28.01.2027 · FES-IPAD-0412 · über den Link“, fruehere mit
 *                   ihrem Zustand dahinter, grau), darunter gelb „Übergabe nicht
 *                   vermerkt“ (erledigte Aufgabe ohne Vermerk und ohne
 *                   Loeschmerker) bzw. grau „Ausgaben nach Ablauf der
 *                   Aufbewahrungsfrist gelöscht“; dazu die Aktionen, die der
 *                   Server je Stueck erlaubt (`aktionen`), und „Übergabe
 *                   vermerken…“ (`vermerken`). Ein an einen Austritt
 *                   gebundenes Stueck nennt seinen Sperrgrund.
 *   ProtokollZeile  je Vorgang „Unterschriebenes Übergabeprotokoll: fehlt“ bzw.
 *                   „… hochgeladen am TT.MM.JJJJ“ (`uebersicht.protokoll`),
 *                   nur, solange ein aktives Stueck zurueckkommt.
 *
 * Die Bausteine rechnen NICHTS selbst: Texte, Hinweis, erlaubte Aktionen und
 * Sperrgrund kommen fertig vom Server (`ausgabenAnzeigeBauen`, `ausgabenZeile`,
 * `protokollAnzeige` in src/lib/ausgaben.ts). Fehlen die Ausgabe-Felder an
 * einer Aufgabe (Zeile ohne „Beim Austritt“: A4 ist dort aus, G27), zeichnet
 * `AusgabenZeile` nichts. Die Aktionen gibt es nur mit `bearbeitbar` (die
 * Karte: Rolle in HR_EDIT_ROLES, `ausgabenBearbeitbar` — auch bei einem
 * abgeschlossenen oder abgesagten Vorgang — und eine Aktion der Seite); die
 * Anzeige bleibt ohne Recht. Ein Klick oeffnet einen Dialog der Karte
 * (ausgaben-dialoge.tsx).
 *
 * Zeichnung (UX-Umbau, Feinplan Onboarding Tag 8): Knoepfe als `Button`
 * (waehrend einer Aktion `aria-disabled`, fokussierbar), Hinweise als
 * `ZeilenHinweis`, nur Farb-Tokens und lucide-react (Stand 0 in der
 * Sperrklinke). `ProtokollZeile` steht auch im Reiter „Rückgaben“ des
 * Offboardings und in der Karte des Uebergabeprotokolls.
 */

import { useId } from "react";
import { FileCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ZeilenHinweis } from "@/components/ui/zeilen-hinweis";
import { cn } from "@/lib/utils";
import { artTexte, type AusgabenDialogAnfrage, type StueckDialogArt } from "@/components/ausgaben/ausgaben-dialoge";
import type { AusgabeStand, ProtokollAnzeige } from "@/lib/ausgaben";
import type { AusstattungsAufgabeStand, AusstattungsUebersicht } from "@/lib/ausstattung";

export const AUSGABEN_ZEILE_TEXTE = {
  korrigieren: "Korrigieren…",
  tauschen: "Tauschen…",
  entfernen: "Entfernen…",
  liste: (bezug: string): string => `Ausgaben: ${bezug}`,
  /** Unter dem Satz „… nur noch lesbar“: Die Ausgaben bleiben bearbeitbar (G7). */
  nachAbschluss: "Übergaben lassen sich weiterhin vermerken, korrigieren und tauschen.",
} as const;

/** Sichtbarer Text eines Knopfs, dahinter der Bezug nur fuer Screenreader („Tauschen… Dienst-iPad FES-0412“). */
function MitBezug({ text, bezug }: { text: string; bezug: string }) {
  return (
    <>
      {text}
      <span className="sr-only">{` ${bezug}`}</span>
    </>
  );
}

/**
 * Zeigt die Karte Ausgaben-Felder? Dann gilt der Satz „nur noch lesbar“ eines
 * abgeschlossenen Vorgangs fuer die Ausgaben nicht (G7).
 */
export function hatAusgabenFelder(u: Pick<AusstattungsUebersicht, "gruppen"> | null | undefined): boolean {
  return (u?.gruppen ?? []).some((g) => g.zeilen.some((z) => z.aufgaben.some((a) => a.ausgaben !== undefined)));
}

interface StueckProps {
  stueck: AusgabeStand;
  aufgabe: AusstattungsAufgabeStand;
  bezug: string;
  stelleName: string;
  bearbeitbar: boolean;
  sendet: boolean;
  onDialog: (anfrage: AusgabenDialogAnfrage) => void;
}

function Stueck({ stueck, aufgabe, bezug, stelleName, bearbeitbar, sendet, onDialog }: StueckProps) {
  const sperrId = useId();
  const texte = artTexte(aufgabe.ausgabeArt);
  const a = stueck.aktionen;
  const bezugStueck = [bezug, stueck.kennung].filter(Boolean).join(" ");
  const oeffnen = (art: StueckDialogArt) => onDialog({ art, aufgabe, stueck, bezug, stelleName });
  const knoepfe: { art: StueckDialogArt; text: string; kritisch?: boolean }[] =
    bearbeitbar
      ? [
          ...(a.korrigieren ? [{ art: "korrigieren" as const, text: AUSGABEN_ZEILE_TEXTE.korrigieren }] : []),
          ...(a.tauschen ? [{ art: "tauschen" as const, text: AUSGABEN_ZEILE_TEXTE.tauschen }] : []),
          ...(a.zurueckgenommen ? [{ art: "zurueckgenommen" as const, text: `${texte.zuruecknehmen}…` }] : []),
          ...(a.entfernen ? [{ art: "entfernen" as const, text: AUSGABEN_ZEILE_TEXTE.entfernen, kritisch: true }] : []),
        ]
      : [];
  const sperrGrund = bearbeitbar ? stueck.sperrGrund : null;

  return (
    <li
      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-surface px-3 py-1.5"
      data-ausgabe={stueck.id}
      data-ausgabe-zustand={stueck.zustand}
    >
      <span className={cn("min-w-0 text-xs wrap-break-word", stueck.aktiv ? "text-ink" : "text-ink-2")}>
        {stueck.text}
      </span>
      {knoepfe.length > 0 && (
        <span className="flex flex-wrap gap-1.5">
          {knoepfe.map((k) => (
            <Button
              key={k.art}
              variante={k.kritisch ? "ghost" : "secondary"}
              groesse="sm"
              aria-disabled={sendet || undefined}
              aria-describedby={sperrGrund ? sperrId : undefined}
              onClick={() => oeffnen(k.art)}
            >
              <MitBezug text={k.text} bezug={bezugStueck} />
            </Button>
          ))}
        </span>
      )}
      {sperrGrund && (
        <span id={sperrId} className="w-full text-xs text-ink-2" data-ausgabe-sperrgrund>
          {sperrGrund}
        </span>
      )}
    </li>
  );
}

export interface AusgabenZeileProps {
  /** Die Aufgabe mit ihren Ausgabe-Feldern (`AusgabenAufgabeAnzeige`); ohne sie zeichnet der Baustein nichts. */
  aufgabe: AusstattungsAufgabeStand;
  /** Bezeichnung des Stuecks („Schlüssel: Haupteingang“, `ausgabeBezeichnung`). */
  bezug: string;
  /** Ausgebende Stelle (Untertitel der Dialoge). */
  stelleName: string;
  /** Aktionen anbieten (Recht, `ausgabenBearbeitbar`, Aktion der Seite). */
  bearbeitbar: boolean;
  sendet: boolean;
  onDialog: (anfrage: AusgabenDialogAnfrage) => void;
}

export function AusgabenZeile({ aufgabe, bezug, stelleName, bearbeitbar, sendet, onDialog }: AusgabenZeileProps) {
  if (!aufgabe.ausgaben) return null;
  const stuecke = aufgabe.ausgaben;
  const hinweis = aufgabe.ausgabenHinweis ?? null;
  const vermerken = bearbeitbar && aufgabe.vermerken === true;
  if (stuecke.length === 0 && !hinweis && !vermerken) return null;
  const texte = artTexte(aufgabe.ausgabeArt);

  return (
    <div className="mt-1.5 space-y-1.5" data-ausgaben={aufgabe.checklistItemId}>
      {stuecke.length > 0 && (
        <ul className="space-y-1" aria-label={AUSGABEN_ZEILE_TEXTE.liste(bezug)}>
          {stuecke.map((s) => (
            <Stueck
              key={s.id}
              stueck={s}
              aufgabe={aufgabe}
              bezug={bezug}
              stelleName={stelleName}
              bearbeitbar={bearbeitbar}
              sendet={sendet}
              onDialog={onDialog}
            />
          ))}
        </ul>
      )}
      {(hinweis || vermerken) && (
        <div className="flex flex-wrap items-center gap-2">
          {hinweis &&
            (hinweis.ton === "gelb" ? (
              <ZeilenHinweis ton="wait" className="min-w-0 flex-1" data-ausgaben-hinweis="gelb">
                {hinweis.text}
              </ZeilenHinweis>
            ) : (
              <span className="text-xs text-ink-2" data-ausgaben-hinweis="grau">
                {hinweis.text}
              </span>
            ))}
          {vermerken && (
            <Button
              variante="secondary"
              groesse="sm"
              aria-disabled={sendet || undefined}
              onClick={() => onDialog({ art: "vermerken", aufgabe, bezug, stelleName })}
            >
              <MitBezug text={`${texte.vermerken}…`} bezug={bezug} />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * „Unterschriebenes Übergabeprotokoll: fehlt / hochgeladen am …“ — nur mit
 * Text (G19). `className` setzt den Abstand (Vorgabe `mt-3` fuer die Karten
 * des Offboardings und des Uploads; in einer `Zeile` leer).
 */
export function ProtokollZeile({
  protokoll,
  className = "mt-3",
}: {
  protokoll: ProtokollAnzeige | null | undefined;
  className?: string;
}) {
  if (!protokoll?.text) return null;
  if (!protokoll.hochgeladenAm) {
    return (
      <ZeilenHinweis ton="wait" className={className} data-protokoll="fehlt">
        {protokoll.text}
      </ZeilenHinweis>
    );
  }
  return (
    <p className={cn("flex items-start gap-2 text-xs text-ink", className)} data-protokoll="hochgeladen">
      <FileCheck className="mt-px h-3.5 w-3.5 shrink-0 text-ok" aria-hidden="true" />
      <span className="min-w-0 wrap-break-word">{protokoll.text}</span>
    </p>
  );
}
