"use client";

/**
 * Reiter „Checkliste“ der Onboarding-Detailseite (Feinplan Onboarding 3.3,
 * Tag 4).
 *
 * Reihenfolge (Mockup 6.3): Fortschritt, Karte „Ausstattung & Zugänge“, Karte
 * „Aufgaben für Abteilungen“, dann die Aufgaben als `Gruppe` je Kategorie.
 * Die beiden Karten sind unverändert eingebunden (neu gezeichnet an Tag 7–9).
 * Ohne Checklistenpunkte stehen sie VOR dem Leerzustand (Regel 20) — ein
 * Vorgang ohne Checklisten-Vorlage hat trotzdem Ausstattung und Abteilungen;
 * der Leerzustand ersetzt nur Fortschritt und Liste. Bewusst EIN Baum mit
 * festen Plätzen: Legt eine Aktion der Karte die erste Aufgabe an, wechselte
 * die Seite sonst den Zweig, und die Karte verlöre mitten in der Aktion ihre
 * Meldung.
 *
 * Der Haken folgt der Route (`onboardingAufgabeImPortalAendern`):
 *   - `CHECKLIST_ROLES` (`darfAbhaken`), sonst nur der Stand ohne Knopf;
 *   - Aufgaben mit `herkunft` (Ausstattung, Hinweis) nur `HR_EDIT_ROLES`
 *     (`darfHrAufgaben`);
 *   - entfallene Aufgaben (F2) nie (`EntfaelltHaken`);
 *   - ein abgesagter Vorgang (EXPIRED) nimmt keinen Statuswechsel mehr an —
 *     die interne Notiz schon.
 * Jede Zählung läuft über `checklistFortschritt` (Entfallene zählen nicht).
 * Reihenfolge der Aufgaben: `orderIndex` zuerst, gruppiert nach erstem
 * Auftreten der Kategorie (CLAUDE.md, Checklisten-Vorlagen).
 */

import { useEffect, useRef } from "react";
import { Check, ListChecks, MessageSquare, MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Gruppe, Zeile } from "@/components/ui/gruppe";
import { Leerzustand } from "@/components/ui/leerzustand";
import { TEXTFELD_FARBEN } from "@/components/ui/textfeld";
import { abteilungLabel } from "@/lib/constants";
import type { AbteilungsAktion, AbteilungsUebersichtDaten, Fuehrungskraft } from "@/lib/abteilungsaufgaben";
import { AbteilungenKarte, erledigtText, type AktionsMeldung } from "@/components/abteilungsaufgaben/abteilungen-karte";
import { AusstattungKarte, type AusstattungAktionsAusgang } from "@/components/ausstattung/ausstattung-karte";
import type { AusstattungAktionBody } from "@/components/ausstattung/ausstattung-dialoge";
import type { AusgabenAktionBody } from "@/components/ausgaben/ausgaben-dialoge";
import { AufgabeZusatz, EntfaelltHaken, istEntfallen } from "@/components/ausstattung/aufgabe-zusatz";
import {
  AUSSTATTUNG_KATEGORIE,
  bemerkungJeAufgabe,
  checklistFortschritt,
  type AusstattungsUebersicht,
} from "@/lib/ausstattung";
import { formatDatumDE } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ChecklistItemData } from "./typen";

/** Farben des Hakens; gerechnet im Kontrasttest (Rand 3:1 als Bedienelement). */
export const HAKEN_FARBEN = {
  offen: "border-ink-2 bg-card text-ink",
  erledigt: "border-action bg-action text-action-foreground",
} as const;

const NOTIZ_KNOPF_ID = (id: string) => `notiz-knopf-${id}`;

export interface ReiterChecklisteProps {
  checklistItems: ChecklistItemData[];
  togglingItems: Set<string>;
  toggleChecklistItem: (id: string, current: boolean) => void;
  editingNoteId: string | null;
  setEditingNoteId: (id: string | null) => void;
  checklistNoteText: string;
  setChecklistNoteText: (v: string) => void;
  savingChecklistNote: boolean;
  saveChecklistNote: (id: string) => void;
  /** Ablehnung des Servers beim Abhaken/Notieren (z. B. Vorgang abgesagt). */
  checklistFehler: string | null;
  /** `CHECKLIST_ROLES` auf aktuellem Stand: Haken und interne Notiz. */
  darfAbhaken: boolean;
  /** Die Seite wartet auf den neuen Stand: Haken gesperrt, aber fokussierbar. */
  gesperrt?: boolean;
  /** Vorgang abgesagt (EXPIRED): kein Statuswechsel mehr (Route 409), Notiz geht. */
  vorgangAbgesagt?: boolean;
  /** Karte „Aufgaben für Abteilungen“ (fehlt, solange die API sie nicht liefert). */
  abteilungen?: AbteilungsUebersichtDaten;
  fuehrungskraft?: Fuehrungskraft;
  darfAbteilungsAktionen?: boolean;
  /** Nur Admins sehen den Link zu den Checklisten-Vorlagen (Route ist gesperrt). */
  istAdmin?: boolean;
  onAbteilungsAktion: (aktion: AbteilungsAktion, departmentKey?: string) => Promise<unknown> | void;
  abteilungsMeldung?: AktionsMeldung | null;
  onAbteilungsMeldungSchliessen?: () => void;
  abteilungenDialogOffen: boolean;
  setAbteilungenDialogOffen: (offen: boolean) => void;
  /**
   * Karte „Ausstattung & Zugänge“ (Paket A3) — nur für HR_EDIT_ROLES, sonst
   * `null`/fehlend: dann keine Karte und keine Bemerkung an den Aufgaben.
   */
  ausstattung?: AusstattungsUebersicht | null;
  /**
   * `HR_EDIT_ROLES`: Aktionen der Ausstattungskarte UND Haken/Notiz an
   * Aufgaben mit `herkunft` (Route: 403 für andere Rollen).
   */
  darfAusstattungBearbeiten?: boolean;
  onAusstattungAktion?: (body: AusstattungAktionBody) => Promise<AusstattungAktionsAusgang>;
  onAusgabenAktion?: (body: AusgabenAktionBody) => Promise<AusstattungAktionsAusgang>;
}

export function ReiterCheckliste({
  checklistItems,
  togglingItems,
  toggleChecklistItem,
  editingNoteId,
  setEditingNoteId,
  checklistNoteText,
  setChecklistNoteText,
  savingChecklistNote,
  saveChecklistNote,
  checklistFehler,
  darfAbhaken,
  gesperrt = false,
  vorgangAbgesagt = false,
  abteilungen,
  fuehrungskraft,
  darfAbteilungsAktionen = true,
  istAdmin = false,
  onAbteilungsAktion,
  abteilungsMeldung,
  onAbteilungsMeldungSchliessen,
  abteilungenDialogOffen,
  setAbteilungenDialogOffen,
  ausstattung,
  darfAusstattungBearbeiten = false,
  onAusstattungAktion,
  onAusgabenAktion,
}: ReiterChecklisteProps) {
  // Schließt der Editor (Abbrechen, gespeichert), verschwindet der Knopf mit
  // dem Fokus — der Fokus geht zurück auf den Notiz-Knopf seiner Aufgabe.
  const offeneNotiz = useRef<string | null>(editingNoteId);
  useEffect(() => {
    const vorher = offeneNotiz.current;
    offeneNotiz.current = editingNoteId;
    if (vorher && vorher !== editingNoteId) {
      const editorHatteFokus = !document.activeElement || document.activeElement === document.body;
      if (editorHatteFokus) document.getElementById(NOTIZ_KNOPF_ID(vorher))?.focus();
    }
  }, [editingNoteId]);

  const leer = checklistItems.length === 0;
  const { erledigt: completed, gesamt: total, prozent: pct } = checklistFortschritt(checklistItems);
  // Bemerkung zur Position je Aufgabe — nur aus der Übersicht, die nur HR bekommt (Regel 16).
  const bemerkungen = bemerkungJeAufgabe(ausstattung);

  // Anzeigename je Zuständigkeit: der Name aus der Karte (bei eigenen
  // Schlüsseln z. B. „Empfang FES Minden“ statt „EMPFANG“), sonst das Label.
  // Nie der rohe Schlüssel — „VORGESETZTER“ ist keine Beschriftung.
  const abteilungsName = (key: string) =>
    abteilungen?.zeilen.find((z) => z.departmentKey === key)?.departmentName ?? abteilungLabel(key);

  // orderIndex zuerst (stabil), gruppiert nach erstem Auftreten der Kategorie.
  const gruppen = new Map<string, ChecklistItemData[]>();
  for (const item of [...checklistItems].sort((a, b) => a.orderIndex - b.orderIndex)) {
    const liste = gruppen.get(item.category) ?? [];
    liste.push(item);
    gruppen.set(item.category, liste);
  }

  // Die Aufgaben aus „Ausstattung & Zugänge“ stehen in einer gleichnamigen
  // Kategorie; neben der Karte gleichen Titels hiesse die Seite zweimal
  // „Ausstattung & Zugänge, Bereich“ (axe `landmark-unique`, Durchsicht Tag 10).
  const kategorieTitel = (kategorie: string) =>
    ausstattung && kategorie === AUSSTATTUNG_KATEGORIE ? `Aufgaben: ${kategorie}` : kategorie;

  function notizUmschalten(item: ChecklistItemData) {
    if (editingNoteId === item.id) {
      setEditingNoteId(null);
      setChecklistNoteText("");
    } else {
      setEditingNoteId(item.id);
      setChecklistNoteText(item.notes || "");
    }
  }

  return (
    <div className="space-y-6">
      {/* Die Karten bringen eigene Überschriften mit; die Kategorien stehen darunter als h3. */}
      <h2 className="sr-only">Checkliste</h2>

      {!leer && (
        <div className="rounded-xl bg-card p-4 ring-1 ring-hairline" data-fortschritt="checkliste">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-medium text-ink">
              {completed} von {total} Aufgaben erledigt
            </p>
            <p className="text-sm text-ink-2" aria-hidden="true">
              {pct} %
            </p>
          </div>
          <div
            role="progressbar"
            aria-label="Fortschritt der Checkliste"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            className="mt-2 h-2 overflow-hidden rounded-full bg-neutral-soft"
          >
            <div className="h-full rounded-full bg-action" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      {ausstattung && (
        <AusstattungKarte
          uebersicht={ausstattung}
          darfBearbeiten={darfAusstattungBearbeiten}
          onAktion={onAusstattungAktion}
          onAusgabenAktion={onAusgabenAktion}
        />
      )}

      {abteilungen && (
        <AbteilungenKarte
          abteilungen={abteilungen}
          fuehrungskraft={fuehrungskraft ?? null}
          bezugsdatumLabel="Vertragsbeginn"
          darfAktionen={darfAbteilungsAktionen}
          abgebrochen={abteilungen.vorgangAbgebrochen}
          zeigeVorlagenLink={istAdmin}
          onAktion={onAbteilungsAktion}
          meldung={abteilungsMeldung}
          onMeldungSchliessen={onAbteilungsMeldungSchliessen}
          dialogOffen={abteilungenDialogOffen}
          setDialogOffen={setAbteilungenDialogOffen}
        />
      )}

      {checklistFehler && (
        <p role="alert" className="rounded-lg bg-critical-soft px-4 py-3 text-sm text-ink">
          {checklistFehler}
        </p>
      )}

      {leer && (
        <Leerzustand symbol={ListChecks} titel="Keine Checkliste" mitFlaeche data-leer="checkliste">
          Diesem Vorgang ist keine Checkliste zugeordnet.
        </Leerzustand>
      )}

      {[...gruppen.entries()].map(([kategorie, items]) => (
        <Gruppe key={kategorie} titel={kategorieTitel(kategorie)} ebene={3}>
          {items.map((item) => {
            const name = item.assignee ? abteilungsName(item.assignee) : null;
            const entfaellt = istEntfallen(item);
            const erledigt = item.isCompleted && !entfaellt ? erledigtText(item) : "";
            // `faelligAm` = gespeicherte Fälligkeit ODER die aus Vertragsbeginn
            // und Tagen berechnete Vorschau — deshalb Vorrang vor `dueDate`.
            const faellig = entfaellt ? null : (item.faelligAm ?? item.dueDate);
            const mitRecht = darfAbhaken && (item.herkunft == null || darfAusstattungBearbeiten);
            const hakenFrei = mitRecht && !vorgangAbgesagt;
            const laeuft = togglingItems.has(item.id);
            const notizOffen = editingNoteId === item.id;

            return (
              <Zeile key={item.id} data-aufgabe={item.id}>
                <div className="flex items-start gap-3">
                  {entfaellt ? (
                    <EntfaelltHaken />
                  ) : hakenFrei ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (gesperrt || laeuft) return;
                        toggleChecklistItem(item.id, item.isCompleted);
                      }}
                      aria-disabled={gesperrt || laeuft || undefined}
                      aria-busy={laeuft || undefined}
                      aria-label={item.isCompleted ? "Als offen markieren" : "Als erledigt markieren"}
                      aria-pressed={item.isCompleted}
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action",
                        item.isCompleted ? HAKEN_FARBEN.erledigt : HAKEN_FARBEN.offen,
                      )}
                    >
                      {item.isCompleted && <Check className="h-4 w-4" aria-hidden="true" />}
                    </button>
                  ) : (
                    <span
                      role="img"
                      aria-label={item.isCompleted ? "Erledigt" : "Offen"}
                      data-haken="nur-lesen"
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2",
                        item.isCompleted ? HAKEN_FARBEN.erledigt : HAKEN_FARBEN.offen,
                      )}
                    >
                      {item.isCompleted && <Check className="h-4 w-4" aria-hidden="true" />}
                    </span>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className={cn("font-medium", item.isCompleted ? "text-ink-2 line-through" : "text-ink")}>
                        {item.title}
                      </p>
                      {mitRecht && (
                        <Button
                          id={NOTIZ_KNOPF_ID(item.id)}
                          variante="ghost"
                          groesse="sm"
                          aria-label="Interne Notiz"
                          aria-expanded={notizOffen}
                          title="Interne Notiz"
                          onClick={() => notizUmschalten(item)}
                        >
                          {item.notes ? (
                            <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <MessageSquare className="h-4 w-4" aria-hidden="true" />
                          )}
                        </Button>
                      )}
                    </div>

                    {/* Hinweis aus der Vorlage — steht auch auf der Link-Seite */}
                    {item.description && (
                      <p className="mt-1 whitespace-pre-wrap text-xs text-ink-2">{item.description}</p>
                    )}

                    {(name || faellig || erledigt) && (
                      <p className="mt-1 flex flex-wrap gap-x-2 text-xs text-ink-2">
                        {name && <span>{name}</span>}
                        {faellig && <span>fällig {formatDatumDE(faellig)}</span>}
                        {erledigt && <span data-urheber>{erledigt}</span>}
                      </p>
                    )}

                    {/* Ausstattung & Zugänge: „Entfällt“, „Eilt“, Bemerkung (nur HR) */}
                    <AufgabeZusatz item={item} bemerkung={bemerkungen[item.id] ?? null} />

                    {/* Kommentar der Abteilung (über ihren Link) — React maskiert */}
                    {item.abteilungKommentar && (
                      <div className="mt-2 rounded-md bg-info-soft px-3 py-2" data-box="abteilungskommentar">
                        <p className="whitespace-pre-wrap text-xs text-ink">
                          <span className="font-semibold">
                            Kommentar {name ?? "der Abteilung"}
                            {item.abteilungKommentarAm ? `, ${formatDatumDE(item.abteilungKommentarAm)}` : ""}:
                          </span>{" "}
                          {item.abteilungKommentar}
                        </p>
                      </div>
                    )}

                    {/* Interne HR-Notiz — nur im Portal */}
                    {item.notes && !notizOffen && (
                      <div className="mt-2 rounded-md bg-neutral-soft px-3 py-2" data-box="interne-notiz">
                        <p className="text-xs font-semibold text-ink">Interne Notiz (nur im Portal)</p>
                        <p className="whitespace-pre-wrap text-xs text-ink">{item.notes}</p>
                      </div>
                    )}

                    {notizOffen && (
                      <div className="mt-2 space-y-2">
                        <label htmlFor={`interne-notiz-${item.id}`} className="block text-xs font-semibold text-ink">
                          Interne Notiz (nur im Portal)
                        </label>
                        <textarea
                          id={`interne-notiz-${item.id}`}
                          autoComplete="off"
                          value={checklistNoteText}
                          onChange={(e) => setChecklistNoteText(e.target.value)}
                          rows={2}
                          autoFocus
                          className={cn(
                            "block w-full resize-y rounded-lg border px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action",
                            TEXTFELD_FARBEN.feld,
                          )}
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            variante="ghost"
                            groesse="sm"
                            onClick={() => {
                              setEditingNoteId(null);
                              setChecklistNoteText("");
                            }}
                          >
                            Abbrechen
                          </Button>
                          <Button
                            groesse="sm"
                            laedt={savingChecklistNote}
                            aria-disabled={gesperrt || undefined}
                            onClick={() => {
                              if (!gesperrt) saveChecklistNote(item.id);
                            }}
                          >
                            Speichern
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </Zeile>
            );
          })}
        </Gruppe>
      ))}
    </div>
  );
}
