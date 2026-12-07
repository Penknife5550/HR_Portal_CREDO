"use client";

/**
 * Detail-Ansicht eines Onboarding-Vorgangs: Kopf, Reiterleiste, Laden und Handlungen.
 * Die Reiter stehen je in einer eigenen Datei daneben.
 *
 * Aus `dashboard/[id]/detail-content.tsx` herausgeloest (UX-Umbau, Tag 0 des
 * Feinplans Onboarding, docs/module/ux-ui/onboarding-feinplan.md) — ohne
 * inhaltliche Aenderung.
 */

import { vorgangslistePfad } from "@/lib/adressen";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { STATUS_LABELS } from "@/lib/constants";
import type { AbteilungsAktion } from "@/lib/abteilungsaufgaben";
import { abteilungsAktionSenden, PILL_FARBEN, type AktionsMeldung } from "@/components/abteilungsaufgaben/abteilungen-karte";
import type { UnterlagenMeldung } from "@/components/unterlagen/aktionen";
import type { NachforderungDialogAnfrage } from "@/lib/unterlagen";
import { HR_EDIT_ROLES } from "@/lib/permissions";
import { MailProtokoll } from "@/components/vorgangs-mails/mail-protokoll";
import { bereitZurPruefung, istHrStatus, mitarbeiterAbgesendet, mitarbeiterName, pruefungNichtMoeglichGrund } from "@/lib/onboarding-spuren";
import { spurenChips } from "./uebersicht-schritte";
import { ArbeitsortKopf } from "@/components/ausstattung/arbeitsort-feld";
import { ausgabenAktionSenden, ausstattungAktionSenden, type AusstattungAktionsAusgang } from "@/components/ausstattung/ausstattung-karte";
import type { AusstattungAktionBody } from "@/components/ausstattung/ausstattung-dialoge";
import type { AusgabenAktionBody } from "@/components/ausgaben/ausgaben-dialoge";
import { AbschlussDialog, abschlussSenden } from "@/components/ausstattung/abschluss-dialog";
import { checklistFortschritt, type AbschlussOffeneAufgabe } from "@/lib/ausstattung";
import { SpurenChips } from "./bausteine";
import { formatDate } from "./formate";
import { NachweisFristenWarnung, OffeneNachweiseKasten } from "./nachweise";
import { TabChecklist } from "./reiter-checkliste";
import { TabDocuments } from "./reiter-dokumente";
import { TabFragebogenDaten } from "./reiter-fragebogen";
import { TabSupervisor } from "./reiter-modalitaeten";
import { TabOverview } from "./reiter-uebersicht";
import { ArrowLeftIcon, CheckIcon } from "./symbole";
import { type ChecklistItemData, type DetailData, type FristAenderung, type LinkMeldung, type NoteData, TABS, type TabId, type User, fristAenderungUebernehmen, reiterAusSuche } from "./typen";

// =============================================
// Main Component
// =============================================

export function DetailContent({
  onboardingId,
  user,
}: {
  onboardingId: string;
  user: User;
}) {
  const router = useRouter();
  const [data, setData] = useState<DetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("overview");

  // Notes state
  const [notes, setNotes] = useState<NoteData[]>([]);
  const [newNote, setNewNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  // Supervisor link state
  const [supervisorEmail, setSupervisorEmail] = useState("");
  const [generatingLink, setGeneratingLink] = useState(false);
  const [linkResult, setLinkResult] = useState<string | null>(null);
  // Fehler bzw. Hinweis zum Vorgesetzten-Link. Frueher schluckte die Seite
  // jede Ablehnung still („// silent"); seit die Route 409 kennt (Modalitaeten
  // schon eingereicht, Vorgang geprueft) muss HR den Grund sehen.
  const [linkMeldung, setLinkMeldung] = useState<LinkMeldung | null>(null);

  // Checklist state
  const [checklistItems, setChecklistItems] = useState<ChecklistItemData[]>([]);
  const [togglingItems, setTogglingItems] = useState<Set<string>>(new Set());
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [checklistNoteText, setChecklistNoteText] = useState("");
  const [savingChecklistNote, setSavingChecklistNote] = useState(false);
  const [completingProcess, setCompletingProcess] = useState(false);
  // Rueckfrage „Vorgang abschließen?“ (E-A19): `offen` = Liste aus der 409.
  const [abschluss, setAbschluss] = useState<{
    offen: AbschlussOffeneAufgabe[] | null;
    fehler: string | null;
  } | null>(null);
  const [reviewingProcess, setReviewingProcess] = useState(false);
  // Ablehnung von „Als geprüft markieren" / „Vorgang abschließen". Der Server
  // prueft die Uebergaenge selbst (409 mit deutschem Grund) — ohne Anzeige
  // saehe HR nur einen Knopf, der nichts tut.
  const [statusFehler, setStatusFehler] = useState<string | null>(null);

  // Dokumentenpaket-Versand: Der Dialog gehoert der Karte im Dokumente-Tab,
  // der Knopf im Abschluss-Schritt oeffnet denselben.
  const [paketDialogOffen, setPaketDialogOffen] = useState(false);

  // Karte „Aufgaben für Abteilungen" (Paket 5): Ergebnis der letzten Aktion
  // und der Dialog „Abteilungen informieren" — beide hier, weil auch der
  // Stepper-Schritt „Checkliste abarbeiten" den Dialog oeffnet.
  const [abteilungsMeldung, setAbteilungsMeldung] = useState<AktionsMeldung | null>(null);
  const [abteilungenDialogOffen, setAbteilungenDialogOffen] = useState(false);
  // Fehler beim Abhaken oder Notieren in der Checkliste. Frueher verschluckte
  // die Seite jede Ablehnung („// silent") — ein abgelaufener Vorgang sah
  // dann aus wie ein Knopf, der nichts tut.
  const [checklistFehler, setChecklistFehler] = useState<string | null>(null);

  // „Unterlagen nachfordern" (Paket 4): Der Dialog gehoert der Karte im
  // Dokumente-Tab — der Kasten „Offene Nachweise" und der Warnbalken oeffnen
  // denselben und wechseln dafuer dorthin (wie „Dokumente versenden…").
  // `vorauswahl` legt fest, was der Dialog ankreuzt; `null` (Karte) heisst die
  // Vorschlaege ohne frueher als entfallen vermerkte Arten
  // (`NachforderungDialogAnfrage`). Die Meldung des Dialogs steht ueber der
  // Karte: gruen nur, wenn auch die Mail an die Person hinausging.
  const [nachforderungDialog, setNachforderungDialog] = useState<NachforderungDialogAnfrage | null>(null);
  const [unterlagenMeldung, setUnterlagenMeldung] = useState<UnterlagenMeldung | null>(null);
  // „Zur Nachforderung": zaehlt hoch, der Dokumente-Tab rollt dann zur Karte
  // und meldet den Sprung als erledigt (zurueck auf 0).
  const [karteSprung, setKarteSprung] = useState(0);
  const karteSprungErledigt = useCallback(() => setKarteSprung(0), []);

  // `?tab=dokumente` oeffnet gleich einen Reiter (`reiterAusSuche`; so kommen
  // die HR-Mails der Nachforderung an). Einmal beim Oeffnen — danach gilt,
  // was HR klickt. Im Effekt, nicht im Anfangszustand: Die Seite wird auch auf
  // dem Server gerendert, und dort gibt es kein `window`. Der Effekt laeuft,
  // waehrend die Seite noch laedt — die „Übersicht" blitzt also nicht auf.
  useEffect(() => {
    const reiter = reiterAusSuche(window.location.search);
    if (reiter) setActiveTab(reiter);
  }, []);

  const appUrl = typeof window !== "undefined" ? window.location.origin : "";

  // ---- Status-Aktionen ----
  const isAdmin = user.role === "SUPER_ADMIN" || user.role === "HR_LEITUNG";

  // "Als geprüft markieren" – wenn der Fragebogen eingereicht ist und, falls ein
  // Vorgesetzten-Link besteht, auch die Modalitaeten (Entscheidung 21.09.2026).
  // Dieselbe Funktion wie im PATCH. Frueher hing der Knopf am Status und
  // erschien im festhaengenden Fall („Vorgesetzter fertig", Fragebogen offen),
  // obwohl der Fragebogen fehlte.
  const canReview = data && isAdmin && bereitZurPruefung(data);

  // "Vorgang abschließen" – wenn geprueft
  const canComplete = data &&
    data.status === "REVIEWED" &&
    isAdmin;

  // Starterpaket an den Mitarbeiter versenden (manuell, im Abschluss/Dokumente-Hub)
  const handleReviewProcess = async () => {
    if (!data || !canReview) return;
    setReviewingProcess(true);
    setStatusFehler(null);
    try {
      const res = await fetch(`/api/onboarding/${data.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "REVIEWED" }),
      });
      if (res.ok) {
        await loadData();
      } else {
        const err = await res.json().catch(() => ({}));
        setStatusFehler(
          err.error || "Der Vorgang konnte nicht als geprüft markiert werden."
        );
      }
    } catch {
      setStatusFehler("Verbindungsfehler. Bitte versuchen Sie es erneut.");
    } finally {
      setReviewingProcess(false);
    }
  };

  // „Vorgang abschließen“ (Paket A3, E-A19): eigener Dialog statt
  // `window.confirm`. Der erste Klick im Dialog schickt den Abschluss ohne
  // Bestaetigung; sind noch Ausstattungs- oder Hinweis-Aufgaben offen,
  // antwortet der Server 409 mit der Liste (nichts geaendert), der Dialog
  // zeigt sie, und erst „Trotzdem abschließen“ schickt `bestaetigt: true`.
  // Fehler bleiben im Dialog, nicht unter dem Kopf.
  const handleCompleteProcess = () => {
    if (!data || !canComplete) return;
    setStatusFehler(null);
    setAbschluss({ offen: null, fehler: null });
  };

  const abschliessen = async (bestaetigt: boolean) => {
    if (!data || completingProcess) return;
    setCompletingProcess(true);
    try {
      const ausgang = await abschlussSenden(data.id, bestaetigt);
      if (ausgang.art === "ok") {
        setAbschluss(null);
        await loadData();
      } else if (ausgang.art === "offen") {
        setAbschluss({ offen: ausgang.offen, fehler: ausgang.meldung });
      } else {
        setAbschluss((bisher) => ({ offen: bisher?.offen ?? null, fehler: ausgang.meldung }));
      }
    } finally {
      setCompletingProcess(false);
    }
  };

  // ---- Data Loading ----
  //
  // `leise` laedt nach, ohne die Seite gegen „Lade Vorgangsdaten…" zu
  // tauschen: Beim Abhaken einer Checklisten-Aufgabe und nach einer
  // Abteilungs-Aktion verschwaende das Vollneuladen die halbe Sekunde
  // sichtbar — der Scrollstand spraenge nach oben, und die Anzeige „Wird
  // gesendet…" des Dialogs waere nie zu sehen. Das Offboarding macht es
  // ebenso (`loadData(true)`).
  const loadData = useCallback(async (leise = false) => {
    if (!leise) setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/onboarding/${onboardingId}`);
      if (!res.ok) throw new Error("Vorgang konnte nicht geladen werden");
      const result: DetailData = await res.json();
      setData(result);
      setNotes(result.notes || []);
      setChecklistItems(result.checklistItems || []);
      setSupervisorEmail(result.supervisorEmail || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler");
    } finally {
      if (!leise) setLoading(false);
    }
  }, [onboardingId]);

  /**
   * Eine geaenderte Dokumentenfrist in den geladenen Vorgang zurueckschreiben.
   *
   * Bewusst punktuell statt `loadData()`: Das Neuladen setzt `loading` und
   * blendet die ganze Seite fuer einen Moment aus — fuer ein Datumsfeld, das
   * die Route bereits bestaetigt hat, ist das die groessere Stoerung. Der
   * Warnbalken und der Kasten „Offene Nachweise" rechnen live aus
   * `data.documents` und stimmen mit diesem einen Feld sofort wieder.
   *
   * Den Status gleich mit (`fristAenderungUebernehmen`): Eine korrigierte Frist
   * nimmt EXPIRED zurueck — ohne ihn stuende bis zum Neuladen „Abgelaufen"
   * neben der gruenen Ampel.
   */
  const setzeDokumentFrist = useCallback(
    (docId: string, aenderung: FristAenderung) => {
      setData((bisher) =>
        bisher
          ? {
              ...bisher,
              documents: fristAenderungUebernehmen(bisher.documents, docId, aenderung),
            }
          : bisher
      );
    },
    []
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ---- Note actions ----
  const addNote = async () => {
    if (!newNote.trim()) return;
    setSavingNote(true);
    try {
      const res = await fetch(`/api/onboarding/${onboardingId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newNote.trim() }),
      });
      if (res.ok) {
        const result = await res.json();
        setNotes((prev) => [result.data, ...prev]);
        setNewNote("");
      }
    } catch {
      // silent
    } finally {
      setSavingNote(false);
    }
  };

  // ---- Supervisor link ----
  const generateSupervisorLink = async () => {
    if (!supervisorEmail.trim()) return;
    setGeneratingLink(true);
    setLinkMeldung(null);
    try {
      const res = await fetch(`/api/onboarding/${onboardingId}/supervisor-link`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ supervisorEmail: supervisorEmail.trim() }),
      });
      const result = await res.json().catch(() => ({}));
      if (res.ok) {
        setLinkResult(result.modalitaetenLink);
        // Der Link ist da, aber ist die Mail auch raus? Die Route meldet den
        // Versandstatus mit — FAILED/SKIPPED heisst: HR muss den Link selbst
        // weitergeben. Bei einem wiederverwendeten Link geht bewusst keine
        // zweite Mail hinaus.
        if (result.wiederverwendet) {
          setLinkMeldung({
            art: "hinweis",
            text: "Der bestehende Link gilt weiter. Es wurde keine neue E-Mail versendet.",
          });
        } else if (result.mailVersand && result.mailVersand !== "SENT") {
          setLinkMeldung({
            art: "fehler",
            text: "Link erstellt, aber die E-Mail an die Führungskraft wurde nicht versendet. Bitte geben Sie den Link selbst weiter.",
          });
        } else if (result.mailVersand === "SENT") {
          // Beim Ersetzen (abgelaufener Link, andere Adresse) aendert sich in
          // der Karte sonst nur die Zeichenkette im Linkfeld — HR soll sehen,
          // dass der neue Link auch unterwegs ist.
          setLinkMeldung({
            art: "hinweis",
            text: `Link erstellt und per E-Mail an ${result.supervisorEmail ?? "die Führungskraft"} versendet.`,
          });
        }
        loadData();
      } else {
        setLinkMeldung({
          art: "fehler",
          text: result.error || "Der Vorgesetzten-Link konnte nicht erstellt werden.",
        });
      }
    } catch {
      setLinkMeldung({ art: "fehler", text: "Verbindungsfehler. Bitte versuchen Sie es erneut." });
    } finally {
      setGeneratingLink(false);
    }
  };

  // ---- Checklist actions ----
  //
  // Die Route antwortet seit Paket 5 mit `{ item, progress }` statt mit dem
  // nackten Datensatz. Wer hier weiter das ganze JSON in die Liste schriebe,
  // ersetzte die Aufgabe durch ein Objekt ohne `title` — die Zeile waere leer.
  const checklistPatch = async (
    itemId: string,
    body: Record<string, unknown>,
  ): Promise<boolean> => {
    setChecklistFehler(null);
    try {
      const res = await fetch(`/api/onboarding/${onboardingId}/checklist/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const antwort = (await res.json().catch(() => null)) as
        | { item?: ChecklistItemData; error?: string }
        | null;
      if (!res.ok || !antwort?.item) {
        setChecklistFehler(antwort?.error || "Die Aufgabe konnte nicht gespeichert werden.");
        return false;
      }
      const item = antwort.item;
      setChecklistItems((prev) => prev.map((alt) => (alt.id === itemId ? { ...alt, ...item } : alt)));
      return true;
    } catch {
      setChecklistFehler("Verbindungsfehler. Bitte versuchen Sie es erneut.");
      return false;
    }
  };

  const toggleChecklistItem = async (itemId: string, currentState: boolean) => {
    setTogglingItems((prev) => new Set(prev).add(itemId));
    try {
      const ok = await checklistPatch(itemId, { isCompleted: !currentState });
      // Der Abteilungsstand haengt am Abhaken (letzte Aufgabe erledigt →
      // Zeile „Erledigt", Knopf verschwindet). Deshalb neu laden, nicht nur
      // die eine Zeile ersetzen — aber leise, sonst verschwindet die Seite
      // bei jedem Klick auf eine Checkbox.
      if (ok) await loadData(true);
    } finally {
      setTogglingItems((prev) => {
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });
    }
  };

  const saveChecklistNote = async (itemId: string) => {
    setSavingChecklistNote(true);
    try {
      if (await checklistPatch(itemId, { notes: checklistNoteText })) {
        setEditingNoteId(null);
        setChecklistNoteText("");
      }
    } finally {
      setSavingChecklistNote(false);
    }
  };

  // ---- Abteilungs-Aktionen (Karte „Aufgaben für Abteilungen") ----
  //
  // Eine Route fuer alle Aktionen: Informieren (`{}`), Erinnern, Erneut
  // senden, Link erneuern und (Paket A3) Nachtrag senden
  // (`{ aktion, departmentKey }`). Die Antwort traegt
  // den Versandbericht als fertige Meldung (201 gruen, 409/502 rot) samt
  // Hinweis (gelb). Danach IMMER neu laden — auch ein 409/502 kann den Stand
  // aendern (etwa „Versand fehlgeschlagen" an der Zeile).
  const abteilungsAktion = async (aktion: AbteilungsAktion, departmentKey?: string) => {
    setAbteilungsMeldung(null);
    const meldung = await abteilungsAktionSenden(
      `/api/onboarding/${onboardingId}/abteilungen`,
      aktion,
      departmentKey,
    );
    setAbteilungsMeldung(meldung);
    await loadData(true);
  };

  // ---- Ausstattung & Zugaenge (Karte im Reiter Checkliste, Paket A3) ----
  //
  // Eine Route fuer alle sechs Aktionen der Karte. Danach neu laden, sobald
  // der Server geantwortet hat — auch nach einer Ablehnung (409): Die
  // Checkliste aendert sich mit (neue, entfallene, wieder geoeffnete
  // Aufgaben), und ein 409 heisst oft „inzwischen anders“. Leise, damit der
  // offene Dialog nicht verschwindet. Die Meldung zeigt die Karte selbst.
  const ausstattungAktion = async (body: AusstattungAktionBody): Promise<AusstattungAktionsAusgang> => {
    const ausgang = await ausstattungAktionSenden(onboardingId, body);
    if (ausgang.status !== null) await loadData(true);
    return ausgang;
  };

  // Ausgaben an den Ausstattungsaufgaben (A4, G7): eigene Route, auch nach
  // Abschluss und Absage; danach ebenso leise neu laden.
  const ausgabenAktion = async (body: AusgabenAktionBody): Promise<AusstattungAktionsAusgang> => {
    const ausgang = await ausgabenAktionSenden(onboardingId, body);
    if (ausgang.status !== null) await loadData(true);
    return ausgang;
  };

  // ---- Unterlagen nachfordern (Paket 4) ----
  const darfBearbeiten = HR_EDIT_ROLES.includes(user.role);

  const nachfordern = (anfrage: NachforderungDialogAnfrage) => {
    setActiveTab("documents");
    setUnterlagenMeldung(null);
    setNachforderungDialog(anfrage);
  };

  const zurNachforderung = () => {
    setActiveTab("documents");
    setKarteSprung((n) => n + 1);
  };

  // Erst neu laden, dann schliessen: So steht der neue Stand (Karte, Kasten,
  // Reiter-Pille) schon da, wenn der Dialog verschwindet. Die Meldung kommt
  // fertig vom Dialog, in denselben Farben wie die Aktionen der Karte: gruen
  // nur, wenn die Mail hinausging, rot bei nicht zugestellter Mail (FAILED —
  // gespeichert ist die Nachforderung trotzdem, der Text nennt „Link erneut
  // senden"), gelb bei uebersprungener (SKIPPED) bzw. N2.
  const nachforderungErfolg = async (m: { art: "erfolg" | "warnung" | "fehler"; text: string }) => {
    try {
      await loadData(true);
    } finally {
      setNachforderungDialog(null);
      setUnterlagenMeldung({ art: m.art, meldung: m.text, hinweis: null });
    }
  };

  // ---- Computed values ----
  const statusInfo = data ? STATUS_LABELS[data.status] || STATUS_LABELS.INVITED : STATUS_LABELS.INVITED;
  const checklisteStand = checklistFortschritt(checklistItems);
  // mitarbeiterName: erst der Name aus dem Fragebogen, dann der beim Anlegen
  // eingetragene — und ohne „Anna null", wenn nur ein Teil bekannt ist.
  const displayName = (data ? mitarbeiterName(data) : null) ?? data?.email ?? "";

  // ---- Render ----
  if (loading) {
    return (
      <div className="min-h-screen bg-muted">
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-border border-t-credo-gruen" />
            <p className="text-sm text-muted-foreground">Lade Vorgangsdaten...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-muted">
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="text-center">
            <p className="mb-2 text-lg font-semibold text-foreground">Fehler</p>
            <p className="mb-4 text-sm text-muted-foreground">{error || "Vorgang nicht gefunden"}</p>
            <button
              onClick={() => router.push(vorgangslistePfad("onboarding"))}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Zurück zum Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted">

      {/* ============================================= */}
      {/* Top Bar: Back + ID + Status + Type            */}
      {/* ============================================= */}
      <div className="border-b bg-card">
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
          {/* Row 1: Back + ID + Status + Type */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => router.push(vorgangslistePfad("onboarding"))}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ArrowLeftIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Zurück</span>
            </button>

            <div className="h-5 w-px bg-border" />

            {data.displayId && (
              <span className="inline-flex rounded-md bg-muted px-3 py-1 font-mono text-sm font-bold text-foreground">
                {data.displayId}
              </span>
            )}

            <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusInfo.color}`}>
              {statusInfo.label}
            </span>

            <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
              {data.questionnaireType}
            </span>

            {/* Je ein Chip pro Spur. Der Vorgangsstatus fasst seit Paket 1 nur
                noch zusammen; welche Seite wie weit ist, steht hier. */}
            <SpurenChips chips={spurenChips(data)} />

            {/* Status-Aktionen: Nur für SUPER_ADMIN / HR_LEITUNG */}
            {canReview && (
              <button
                onClick={handleReviewProcess}
                disabled={reviewingProcess}
                className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
              >
                <CheckIcon className="h-3.5 w-3.5" />
                {reviewingProcess ? "Wird markiert..." : "Als geprüft markieren"}
              </button>
            )}
            {canComplete && (
              <button
                onClick={handleCompleteProcess}
                disabled={completingProcess}
                className={`${canReview ? "" : "ml-auto "}inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-50`}
              >
                <CheckIcon className="h-3.5 w-3.5" />
                {completingProcess ? "Wird abgeschlossen..." : "Vorgang abschließen"}
              </button>
            )}

            {/* Fehlt der Knopf „Als geprüft markieren", stand bisher NICHTS da
                — HR sah nur eine Leerstelle. `pruefungNichtMoeglichGrund` ist
                dieselbe Quelle wie die Ablehnung im PATCH und deckt auch den
                abgelaufenen Vorgesetzten-Link samt Ausweg ab. Bei bereits
                geprueften Vorgaengen bleibt der Satz weg (Dauerrauschen). */}
            {isAdmin && !canReview && !istHrStatus(data.status) && (
              <p data-hinweis="pruefung-nicht-moeglich" className="ml-auto text-xs text-muted-foreground">
                {"ⓘ"} {pruefungNichtMoeglichGrund(data)}
              </p>
            )}
          </div>

          {/* Ablehnung einer Statusaktion — der Server nennt den Grund. */}
          {statusFehler && (
            <p role="alert" className="mt-2 text-xs font-medium text-destructive">
              {statusFehler}
            </p>
          )}

          {/* Rückfrage „Vorgang abschließen?“ (E-A19) — Fehler und die Liste
              offener Ausstattungsaufgaben stehen im Dialog. */}
          {abschluss && (
            <AbschlussDialog
              offen={abschluss.offen}
              fehler={abschluss.fehler}
              sendet={completingProcess}
              untertitel={[data.displayId, displayName].filter(Boolean).join(" · ") || null}
              onAbbrechen={() => setAbschluss(null)}
              onAbschliessen={(bestaetigt) => void abschliessen(bestaetigt)}
            />
          )}

          {/* Row 2: Person info */}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{displayName}</span>
            {displayName !== data.email && (
              <>
                <span className="text-border">&middot;</span>
                <span>{data.email}</span>
              </>
            )}
            <span className="text-border">&middot;</span>
            <span>
              {data.organization.name} ({data.organization.mandantNumber})
            </span>
            <ArbeitsortKopf arbeitsort={data.arbeitsort} />
            <span className="text-border">&middot;</span>
            <span>Eingeladen am {formatDate(data.invitedAt)}</span>
          </div>
        </div>
      </div>

      {/* ============================================= */}
      {/* Tab Navigation                                */}
      {/* ============================================= */}
      <div className="border-b bg-card">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <nav className="-mb-px flex gap-1 overflow-x-auto" aria-label="Tabs">
            {TABS.filter((tab) => tab.id !== "mails" || darfBearbeiten).map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  data-reiter={tab.id}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setActiveTab(tab.id)}
                  className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                    isActive
                      ? "border-credo-gruen text-credo-gruen"
                      : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
                  }`}
                >
                  {tab.label}
                  {/* Die Spur, nicht `isComplete`: Im Altfall „Zeitstempel ohne
                      isComplete" stand neben dem Kopf-Chip „✓ Fragebogen:
                      eingereicht" ein Reiter-Zaehler „4/9". */}
                  {tab.id === "questionnaire" && data.personalData && (
                    <span className={`ml-1.5 inline-flex h-5 w-auto min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
                      mitarbeiterAbgesendet(data)
                        ? "bg-green-100 text-green-800"
                        : "bg-amber-100 text-amber-800"
                    }`}>
                      {mitarbeiterAbgesendet(data) ? "Komplett" : `${data.fragebogenFortschritt.position}/${data.fragebogenFortschritt.total}`}
                    </span>
                  )}
                  {tab.id === "documents" && data.documents.length > 0 && (
                    <span className="ml-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground">
                      {data.documents.length}
                    </span>
                  )}
                  {/* Stand der laufenden Nachforderung: „1 zu prüfen" vor
                      „Frist verstrichen" vor „x/y" (`unterlagenPille`, fertig
                      aus der Uebersicht). Ohne laufende keine Pille. Neben der
                      Anzahl der Dokumente waere „1/3" ohne Namen mehrdeutig —
                      deshalb „Nachforderung:" fuer Screenreader und im Tooltip
                      der Kurzstand. */}
                  {tab.id === "documents" && data.unterlagen?.pille && (
                    <span
                      data-pille="reiter"
                      data-farbe={data.unterlagen.pille.farbe}
                      title={`Nachforderung: ${data.unterlagen.kurzstand ?? data.unterlagen.pille.text}`}
                      className={`ml-1.5 inline-flex h-5 items-center rounded-full px-1.5 text-[10px] font-bold ${PILL_FARBEN[data.unterlagen.pille.farbe]}`}
                    >
                      <span className="sr-only">Nachforderung: </span>
                      {data.unterlagen.pille.text}
                    </span>
                  )}
                  {/* Ohne entfallene Aufgaben (F2) — dieselbe Rechnung wie
                      Kopfzeile, Balken, Stepper und Link-Seite. */}
                  {tab.id === "checklist" && checklisteStand.gesamt > 0 && (
                    <span
                      data-pille="checkliste"
                      className="ml-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground"
                    >
                      {checklisteStand.erledigt}/{checklisteStand.gesamt}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* ============================================= */}
      {/* Tab Content                                   */}
      {/* ============================================= */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* Ablauf-Warnbalken: bewusst VOR dem Tab-Inhalt und damit auf JEDEM
            Tab. Ein abgelaufener Aufenthaltstitel ist kein Dokumententhema,
            das sich wegklicken laesst, indem man auf den Reiter Uebersicht
            wechselt. */}
        <NachweisFristenWarnung
          documents={data.documents}
          onZuDenDokumenten={
            activeTab === "documents" ? null : () => setActiveTab("documents")
          }
          unterlagen={data.unterlagen}
          onNachfordern={darfBearbeiten ? nachfordern : null}
          onZurNachforderung={zurNachforderung}
        />

        {/* Ebenfalls auf JEDEM Tab und aus demselben Grund: Ein fehlender
            Masernschutz-Nachweis ist eine Meldepflicht des Arbeitgebers, keine
            Randnotiz des Dokumente-Reiters. Unter dem Fristenbalken, weil ein
            abgelaufener Titel die dringendere Lage ist als ein noch nicht
            eingetroffenes Papier. */}
        <OffeneNachweiseKasten
          data={data}
          onZuDenDokumenten={
            activeTab === "documents" ? null : () => setActiveTab("documents")
          }
          onNachfordern={darfBearbeiten ? nachfordern : null}
          onZurNachforderung={zurNachforderung}
        />

        {activeTab === "overview" && (
          <TabOverview
            data={data}
            appUrl={appUrl}
            supervisorEmail={supervisorEmail}
            setSupervisorEmail={setSupervisorEmail}
            generatingLink={generatingLink}
            generateSupervisorLink={generateSupervisorLink}
            linkResult={linkResult}
            linkMeldung={linkMeldung}
            notes={notes}
            newNote={newNote}
            setNewNote={setNewNote}
            savingNote={savingNote}
            addNote={addNote}
            setActiveTab={setActiveTab}
            oeffnePaketDialog={() => setPaketDialogOffen(true)}
            oeffneAbteilungenDialog={() => {
              setActiveTab("checklist");
              setAbteilungenDialogOffen(true);
            }}
            onboardingId={onboardingId}
            darfBearbeiten={HR_EDIT_ROLES.includes(user.role)}
            onArbeitsortGeaendert={() => loadData(true)}
          />
        )}
        {activeTab === "questionnaire" && (
          <TabFragebogenDaten
            data={data}
            onboardingId={onboardingId}
            canEdit={HR_EDIT_ROLES.includes(user.role)}
            onSaved={() => loadData()}
          />
        )}
        {activeTab === "documents" && (
          <TabDocuments
            data={data}
            onboardingId={onboardingId}
            canEdit={darfBearbeiten}
            onFristGeaendert={setzeDokumentFrist}
            paketDialogOffen={paketDialogOffen}
            setPaketDialogOffen={setPaketDialogOffen}
            onAktualisiert={() => loadData(true)}
            nachforderungDialog={nachforderungDialog}
            onNachfordern={nachfordern}
            onNachforderungSchliessen={() => setNachforderungDialog(null)}
            onNachforderungErfolg={nachforderungErfolg}
            unterlagenMeldung={unterlagenMeldung}
            onUnterlagenMeldungSchliessen={() => setUnterlagenMeldung(null)}
            karteSprung={karteSprung}
            onKarteSprungErledigt={karteSprungErledigt}
          />
        )}
        {activeTab === "checklist" && (
          <TabChecklist
            checklistItems={checklistItems}
            togglingItems={togglingItems}
            toggleChecklistItem={toggleChecklistItem}
            editingNoteId={editingNoteId}
            setEditingNoteId={setEditingNoteId}
            checklistNoteText={checklistNoteText}
            setChecklistNoteText={setChecklistNoteText}
            savingChecklistNote={savingChecklistNote}
            saveChecklistNote={saveChecklistNote}
            checklistFehler={checklistFehler}
            abteilungen={data.abteilungen}
            fuehrungskraft={data.fuehrungskraft}
            darfAbteilungsAktionen={HR_EDIT_ROLES.includes(user.role)}
            istAdmin={isAdmin}
            onAbteilungsAktion={abteilungsAktion}
            abteilungsMeldung={abteilungsMeldung}
            onAbteilungsMeldungSchliessen={() => setAbteilungsMeldung(null)}
            abteilungenDialogOffen={abteilungenDialogOffen}
            setAbteilungenDialogOffen={setAbteilungenDialogOffen}
            ausstattung={data.ausstattung}
            darfAusstattungBearbeiten={darfBearbeiten}
            onAusstattungAktion={ausstattungAktion}
            onAusgabenAktion={ausgabenAktion}
          />
        )}
        {activeTab === "supervisor" && (
          <TabSupervisor data={data} appUrl={appUrl} onZurCheckliste={() => setActiveTab("checklist")} />
        )}
        {activeTab === "mails" && darfBearbeiten && <MailProtokoll modul="onboarding" vorgangId={onboardingId} />}
      </main>
    </div>
  );
}
