"use client";

/**
 * Reiter „Checkliste“ der Onboarding-Detailseite.
 *
 * Aus `dashboard/[id]/detail-content.tsx` herausgeloest (UX-Umbau, Tag 0 des
 * Feinplans Onboarding, docs/module/ux-ui/onboarding-feinplan.md) — ohne
 * inhaltliche Aenderung.
 */

import { abteilungLabel } from "@/lib/constants";
import type { AbteilungsAktion, AbteilungsUebersichtDaten, Fuehrungskraft } from "@/lib/abteilungsaufgaben";
import { AbteilungenKarte, erledigtText, type AktionsMeldung } from "@/components/abteilungsaufgaben/abteilungen-karte";
import { AusstattungKarte, type AusstattungAktionsAusgang } from "@/components/ausstattung/ausstattung-karte";
import type { AusstattungAktionBody } from "@/components/ausstattung/ausstattung-dialoge";
import type { AusgabenAktionBody } from "@/components/ausgaben/ausgaben-dialoge";
import { AufgabeZusatz, EntfaelltHaken, istEntfallen } from "@/components/ausstattung/aufgabe-zusatz";
import { bemerkungJeAufgabe, checklistFortschritt, type AusstattungsUebersicht } from "@/lib/ausstattung";
import { formatDate } from "./formate";
import { ChatBubbleIcon, CheckIcon, NoteIndicatorIcon } from "./symbole";
import type { ChecklistItemData } from "./typen";

// =============================================
// Tab 3: Checkliste
// =============================================

/**
 * Exportiert fuer den Komponententest (Aufgabenkarte, Karte, Dialog).
 *
 * Reihenfolge (Mockup 6.3): Fortschritt, Karte „Ausstattung & Zugänge“, Karte
 * „Aufgaben für Abteilungen“, dann die Aufgaben je Kategorie. Ohne
 * Checklistenpunkte stehen beide Karten VOR dem Leerzustand (Regel 20) — ein
 * Vorgang ohne Checklisten-Vorlage hat trotzdem Ausstattung und Abteilungen;
 * der Leerzustand ersetzt nur Fortschritt und Liste. Jede Zaehlung laeuft
 * ueber `checklistFortschritt`: Entfallene Aufgaben (F2) zaehlen weder im
 * Zaehler noch im Nenner.
 */
export function TabChecklist({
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
}: {
  checklistItems: ChecklistItemData[];
  togglingItems: Set<string>;
  toggleChecklistItem: (id: string, current: boolean) => void;
  editingNoteId: string | null;
  setEditingNoteId: (id: string | null) => void;
  checklistNoteText: string;
  setChecklistNoteText: (v: string) => void;
  savingChecklistNote: boolean;
  saveChecklistNote: (id: string) => void;
  /** Ablehnung des Servers beim Abhaken/Notieren (z. B. Vorgang abgelaufen). */
  checklistFehler: string | null;
  /** Karte „Aufgaben für Abteilungen" (fehlt, solange die API sie nicht liefert). */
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
   * Karte „Ausstattung & Zugänge“ (Paket A3) — nur fuer HR_EDIT_ROLES, sonst
   * `null`/fehlend: dann keine Karte und keine Bemerkung an den Aufgaben.
   */
  ausstattung?: AusstattungsUebersicht | null;
  /** Rolle in HR_EDIT_ROLES (Aktionen und Freitexte der Karte). */
  darfAusstattungBearbeiten?: boolean;
  /** Fuehrt eine Aktion der Karte aus (senden, neu laden). */
  onAusstattungAktion?: (body: AusstattungAktionBody) => Promise<AusstattungAktionsAusgang>;
  /** Fuehrt eine Ausgaben-Aktion der Karte aus (A4: senden, neu laden). */
  onAusgabenAktion?: (body: AusgabenAktionBody) => Promise<AusstattungAktionsAusgang>;
}) {
  const karten = (
    <>
      {/* Ausstattung & Zugaenge (Paket A3) */}
      {ausstattung && (
        <AusstattungKarte
          uebersicht={ausstattung}
          darfBearbeiten={darfAusstattungBearbeiten}
          onAktion={onAusstattungAktion}
          onAusgabenAktion={onAusgabenAktion}
        />
      )}

      {/* Aufgaben für Abteilungen (Paket 5) */}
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
    </>
  );

  // Ohne Checklistenpunkte ersetzt der Leerzustand nur Fortschritt und Liste
  // (Regel 20). Bewusst EIN Baum mit festen Plaetzen statt eines eigenen
  // `return`: Legt eine Aktion der Karte die erste Aufgabe an, wechselt die
  // Seite sonst den Zweig — die Karte wuerde neu eingehaengt und verloere
  // mitten in der Aktion ihre Meldung.
  const leer = checklistItems.length === 0;
  const { erledigt: completed, gesamt: total, prozent: pct } = checklistFortschritt(checklistItems);
  // Bemerkung zur Position je Aufgabe — nur aus der Uebersicht, die nur HR bekommt (Regel 16).
  const bemerkungen = bemerkungJeAufgabe(ausstattung);

  // Anzeigename je Zustaendigkeit: der Name aus der Karte (bei eigenen
  // Schluesseln z. B. „Empfang FES Minden" statt „EMPFANG"), sonst das Label.
  // Nie der rohe Schluessel — „VORGESETZTER" ist keine Beschriftung.
  const abteilungsName = (key: string) =>
    abteilungen?.zeilen.find((z) => z.departmentKey === key)?.departmentName ?? abteilungLabel(key);

  // Group by category
  const grouped: Record<string, ChecklistItemData[]> = {};
  checklistItems.forEach((item) => {
    if (!grouped[item.category]) grouped[item.category] = [];
    grouped[item.category].push(item);
  });

  return (
    <div className="space-y-6">
      {/* Progress Bar */}
      {!leer && (
        <div className="rounded-xl border border-border bg-card p-5" data-fortschritt="checkliste">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-foreground">Fortschritt</p>
              <p className="text-xs text-muted-foreground">
                {completed} von {total} Aufgaben erledigt
              </p>
            </div>
            <span
              className={`text-2xl font-bold ${
                pct === 100 ? "text-credo-gruen" : pct > 50 ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              {pct}%
            </span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-credo-gruen transition-all duration-500 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      {karten}

      {checklistFehler && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {checklistFehler}
        </p>
      )}

      {leer && (
        <div
          className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-card py-16"
          data-leer="checkliste"
        >
          <CheckIcon className="mb-4 h-16 w-16 text-border" />
          <p className="mb-1 text-base font-medium text-foreground">Keine Checkliste</p>
          <p className="text-sm text-muted-foreground">
            Diesem Vorgang wurde noch keine Checkliste zugeordnet.
          </p>
        </div>
      )}

      {/* Grouped Items */}
      {Object.entries(grouped).map(([category, items]) => (
        <div key={category}>
          <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            <span>{category}</span>
            <span className="h-px flex-1 bg-border" />
          </h3>
          <div className="space-y-2">
            {items
              .sort((a, b) => a.orderIndex - b.orderIndex)
              .map((item) => {
                const name = item.assignee ? abteilungsName(item.assignee) : null;
                // Eine entfallene Aufgabe (F2) ist zugleich `isCompleted` — sie
                // zeigt „Entfällt“ (AufgabeZusatz) statt „erledigt von …“, keine
                // Faelligkeit, und ihr Haken ist gesperrt (sonst liefe der Klick
                // in die 409 des Portal-PATCH).
                const entfaellt = istEntfallen(item);
                const erledigt = item.isCompleted && !entfaellt ? erledigtText(item) : "";
                // `faelligAm` ist die gespeicherte Faelligkeit ODER die aus
                // Vertragsbeginn und Tagen berechnete Vorschau — deshalb hat
                // sie Vorrang vor `dueDate`.
                const faellig = entfaellt ? null : (item.faelligAm ?? item.dueDate);
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border bg-card transition-all hover:shadow-sm"
                    data-aufgabe={item.id}
                  >
                    <div className="flex items-start gap-3 p-4">
                      {/* Checkbox */}
                      {entfaellt ? (
                        <EntfaelltHaken />
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleChecklistItem(item.id, item.isCompleted)}
                          disabled={togglingItems.has(item.id)}
                          aria-label={item.isCompleted ? "Als offen markieren" : "Als erledigt markieren"}
                          aria-pressed={item.isCompleted}
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-all ${
                            item.isCompleted
                              ? "border-credo-gruen bg-credo-gruen"
                              : "border-border hover:border-credo-gruen/50"
                          } ${togglingItems.has(item.id) ? "opacity-50" : ""}`}
                        >
                          {item.isCompleted && <CheckIcon className="h-3.5 w-3.5 text-white" />}
                        </button>
                      )}

                      {/* Content */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={`text-sm font-medium ${
                              item.isCompleted ? "text-muted-foreground line-through" : "text-foreground"
                            }`}
                          >
                            {item.title}
                          </p>

                          {/* Note button */}
                          <button
                            type="button"
                            onClick={() => {
                              if (editingNoteId === item.id) {
                                setEditingNoteId(null);
                                setChecklistNoteText("");
                              } else {
                                setEditingNoteId(item.id);
                                setChecklistNoteText(item.notes || "");
                              }
                            }}
                            className={`relative shrink-0 rounded-md p-1.5 transition-colors ${
                              editingNoteId === item.id
                                ? "bg-[#009AC6]/10 text-[#009AC6]"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                            }`}
                            title="Interne Notiz"
                            aria-label="Interne Notiz"
                          >
                            <ChatBubbleIcon className="h-4 w-4" />
                            {item.notes && (
                              <span className="absolute -right-0.5 -top-0.5">
                                <NoteIndicatorIcon className="h-2.5 w-2.5 text-[#FBC900]" />
                              </span>
                            )}
                          </button>
                        </div>

                        {/* Hinweis aus der Vorlage — steht auch auf der Link-Seite */}
                        {item.description && (
                          <p className="mt-1 whitespace-pre-wrap break-words text-xs text-muted-foreground">
                            {item.description}
                          </p>
                        )}

                        {/* Meta info */}
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          {name && (
                            <span className="inline-flex rounded-full bg-[#009AC6]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#009AC6]">
                              {name}
                            </span>
                          )}
                          {faellig && (
                            <span className="text-[11px] text-muted-foreground">
                              Fällig: {formatDate(faellig)}
                            </span>
                          )}
                          {erledigt && (
                            <span className="text-[11px] text-muted-foreground" data-urheber>
                              {erledigt}
                            </span>
                          )}
                        </div>

                        {/* Ausstattung & Zugaenge: „Entfällt“, „Eilt“, Bemerkung (nur HR) */}
                        <AufgabeZusatz item={item} bemerkung={bemerkungen[item.id] ?? null} />

                        {/* Kommentar der Abteilung (ueber ihren Link) — React maskiert */}
                        {item.abteilungKommentar && (
                          <div
                            className="mt-2 rounded-md border border-credo-blau/30 bg-credo-blau/5 px-3 py-2"
                            data-box="abteilungskommentar"
                          >
                            <p className="whitespace-pre-wrap break-words text-xs text-foreground">
                              <span className="font-semibold text-credo-blau">
                                Kommentar {name ?? "der Abteilung"}
                                {item.abteilungKommentarAm ? `, ${formatDate(item.abteilungKommentarAm)}` : ""}:
                              </span>{" "}
                              {item.abteilungKommentar}
                            </p>
                          </div>
                        )}

                        {/* Interne HR-Notiz — nur im Portal */}
                        {item.notes && editingNoteId !== item.id && (
                          <div
                            className="mt-2 rounded-md border border-[#FBC900]/30 bg-[#FBC900]/5 px-3 py-2"
                            data-box="interne-notiz"
                          >
                            <p className="text-[11px] font-semibold text-amber-800">
                              Interne Notiz (nur im Portal)
                            </p>
                            <p className="whitespace-pre-wrap break-words text-xs text-foreground">{item.notes}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Inline note editor */}
                    {editingNoteId === item.id && (
                      <div className="border-t border-border bg-muted/30 p-4">
                        <label
                          htmlFor={`interne-notiz-${item.id}`}
                          className="mb-1 block text-[11px] font-semibold text-amber-800"
                        >
                          Interne Notiz (nur im Portal)
                        </label>
                        <textarea
                          id={`interne-notiz-${item.id}`}
                          autoComplete="off"
                          value={checklistNoteText}
                          onChange={(e) => setChecklistNoteText(e.target.value)}
                          placeholder="Notiz eingeben..."
                          rows={2}
                          className="mb-2 w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-credo-blau focus:ring-1 focus:ring-credo-blau"
                          autoFocus
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNoteId(null);
                              setChecklistNoteText("");
                            }}
                            className="rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
                          >
                            Abbrechen
                          </button>
                          <button
                            type="button"
                            onClick={() => saveChecklistNote(item.id)}
                            disabled={savingChecklistNote}
                            className="rounded-md bg-credo-gruen px-4 py-1.5 text-xs font-medium text-white transition-all hover:bg-[#5a9420] active:scale-95 disabled:opacity-50"
                          >
                            {savingChecklistNote ? "..." : "Speichern"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      ))}
    </div>
  );
}
