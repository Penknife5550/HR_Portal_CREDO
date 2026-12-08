"use client";

/**
 * Detailseite eines Onboarding-Vorgangs (UX-Umbau „Klarer Weg“, Feinplan
 * Onboarding 3.3; Muster: Vertragsende, `vorgaenge/vertragsende/[id]/detail.tsx`).
 *
 * Von oben nach unten: Seitenkopf (Name, Einrichtung · Arbeitsort · Nummer ·
 * Dienstbeginn, eine Statuspille, Menü „…“), Prozessleiste mit „Jetzt dran“
 * (klebend, F4), die Hinweise und die Reiter Übersicht · Fragebogen ·
 * Modalitäten · Dokumente · Checkliste · E-Mails.
 *
 * Regeln:
 *   - Die Seite RECHNET nichts selbst. Schritte, „Jetzt dran“, Pille, Menü
 *     kommen aus dem Adapter (`src/lib/prozess/onboarding.ts`), die Hinweise
 *     aus `onboarding-hinweise.ts`, die Aufrufe aus `aufrufe.ts`. Hier wird
 *     nur aus Schlüsseln ein Knopf, ein Menüpunkt oder ein Dialog.
 *   - Die Rechte rechnet `page.tsx` auf dem Server (`permissions.ts` zieht
 *     Prisma mit); der Adapter bietet nur an, was die Rolle darf.
 *   - Jede Handlung hat GENAU einen Ort: Knopf in „Jetzt dran“, Punkt im Menü
 *     oder — nur „An andere Adresse senden …“ — Knopf der Gruppe
 *     „Führungskraft“. Die Karten der Reiter behalten ihre eigenen Knöpfe.
 *   - Nach einer Handlung ist die Seite `beschaeftigt`, bis der neue Stand da
 *     ist: Knöpfe und Menüpunkte gesperrt (fokussierbar, `aria-disabled`),
 *     kein Dialog geht auf. Frei bleiben nur reine Verweise („Zur
 *     Checkliste“, CSV/JSON). Scheitert das Neuladen, bleibt der alte Stand
 *     lesbar, aber gesperrt, mit „Die Ansicht ist nicht aktuell“ und „Neu
 *     laden“ (`handlungenFrei`).
 *   - Laden: beim ersten Mal ein Skelett, danach still; eine veraltete
 *     Antwort wird verworfen (`ladeNr`). Verschwindet der Auslöser mit dem
 *     neuen Stand, bekommt der Seitentitel den Fokus (`ladeStand`).
 *   - Genau EINE `h1`. Beim Laden und nach einem Fehler „Onboarding“ nur für
 *     Screenreader.
 *   - Der Reiter steht in der Adresse (`?tab=`, deutsche Namen; frühere Namen
 *     gelten weiter, `reiterAusSuche`); den Startwert liest die Ansicht aus
 *     `useSearchParams`.
 *   - „Jetzt“ ist je Zeichnen `new Date()`: Pille, Leiste und Dialoge rechnen
 *     mit demselben Zeitpunkt.
 *
 * Noch alt (Tag 4/5 des Feinplans): die Reiter Fragebogen, Dokumente und
 * Checkliste samt ihrer Karten und die beiden Nachweis-Kästen über den
 * Reitern; sie bekommen ihren Zustand wie bisher von hier.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button, type ButtonVariante } from "@/components/ui/button";
import { Hinweis } from "@/components/ui/hinweis";
import { Prozessleiste } from "@/components/ui/prozessleiste";
import { Reiter, ReiterInhalt, type ReiterEintrag } from "@/components/ui/reiter";
import { SEITENTITEL_ID, Seitenkopf, type MenuePunkt } from "@/components/ui/seitenkopf";
import { Skelett } from "@/components/ui/skelett";
import { Statuspille } from "@/components/ui/statuspille";
import { toast } from "@/components/ui/toast";
import {
  abteilungsAktionSenden,
  abteilungsMeldungMelden,
  type AktionsMeldung,
} from "@/components/abteilungsaufgaben/abteilungen-karte";
import { AbschlussDialog, abschlussSenden } from "@/components/ausstattung/abschluss-dialog";
import { ausgabenAktionSenden, ausstattungAktionSenden, type AusstattungAktionsAusgang } from "@/components/ausstattung/ausstattung-karte";
import type { AusstattungAktionBody } from "@/components/ausstattung/ausstattung-dialoge";
import type { AusgabenAktionBody } from "@/components/ausgaben/ausgaben-dialoge";
import type { UnterlagenMeldung } from "@/components/unterlagen/aktionen";
import { MailProtokoll } from "@/components/vorgangs-mails/mail-protokoll";
import type { AbteilungsAktion } from "@/lib/abteilungsaufgaben";
import { vorgangPfad, vorgangslistePfad } from "@/lib/adressen";
import type { AbschlussOffeneAufgabe } from "@/lib/ausstattung";
import { formatDatumDE } from "@/lib/format";
import { mitarbeiterName } from "@/lib/onboarding-spuren";
import {
  onboardingMenue,
  onboardingPille,
  onboardingProzessStand,
  type OnboardingAktion,
  type OnboardingRechte,
} from "@/lib/prozess/onboarding";
import { onboardingHinweise } from "@/lib/prozess/onboarding-hinweise";
import type { NachforderungDialogAnfrage } from "@/lib/unterlagen";
import type { Meldung } from "./aufrufe";
import { OnboardingDialog, type DialogArt } from "./dialoge";
import { NachweisFristenWarnung, OffeneNachweiseKasten, offenePflichtnachweise } from "./nachweise";
import { ReiterCheckliste } from "./reiter-checkliste";
import { TabDocuments } from "./reiter-dokumente";
import { ReiterFragebogen } from "./reiter-fragebogen";
import { ReiterModalitaeten } from "./reiter-modalitaeten";
import { ReiterUebersicht } from "./reiter-uebersicht";
import {
  AKTION_TEXT,
  TABS,
  fristAenderungUebernehmen,
  reiterAusSuche,
  type ChecklistItemData,
  type DetailData,
  type FristAenderung,
  type SeitenRechte,
  type TabId,
} from "./typen";

/** Text, wenn die Route keinen eigenen Fehler nennt oder gar nicht antwortet. */
const LADEFEHLER_ERSATZ = "Verbindungsfehler.";

/** Laedt eine Adresse als Datei herunter, ohne die Seite zu verlassen (wie `<a download>` der alten Seite). */
function alsDateiLaden(url: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = "";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Meldung, wenn eine Karte handeln will, während die Seite noch den neuen Stand lädt. */
const BITTE_WARTEN = "Bitte kurz warten – der neue Stand wird geladen.";

/** Handlungen, die nichts ändern — sie bleiben auch `beschaeftigt` frei. */
const NUR_VERWEIS: readonly OnboardingAktion[] = ["zur-checkliste", "csv-export"];

/**
 * Kopieren aendert nichts und steht jeder Rolle offen, die den Vorgang sieht
 * (`AKTION_RECHT` null) — aber nur auf einem aktuellen Stand: Nach einer
 * Handlung oder einem gescheiterten Neuladen koennte der Link schon tot sein.
 */
const KOPIEREN: readonly OnboardingAktion[] = ["fragebogen-link-kopieren", "modalitaeten-link-kopieren"];

/** Handlungen mit eigenem Dialog in `dialoge.tsx`. */
const DIALOG_AKTIONEN: readonly DialogArt[] = [
  "modalitaeten-link-senden",
  "modalitaeten-link-neu-senden",
  "fragebogen-link-neu-senden",
  "pruefen",
  "absagen",
];

function istDialogAktion(aktion: OnboardingAktion): aktion is DialogArt {
  return (DIALOG_AKTIONEN as readonly string[]).includes(aktion);
}

type LadeErgebnis = { ok: true; vorgang: DetailData } | { ok: false; fehler: string };

async function vorgangLaden(vorgangId: string): Promise<LadeErgebnis> {
  try {
    const res = await fetch(`/api/onboarding/${encodeURIComponent(vorgangId)}`, { cache: "no-store" });
    const daten: unknown = await res.json().catch(() => null);
    if (res.ok && daten && typeof daten === "object") return { ok: true, vorgang: daten as DetailData };
    const fehler =
      daten && typeof daten === "object" && typeof (daten as { error?: unknown }).error === "string"
        ? (daten as { error: string }).error.trim()
        : "";
    return { ok: false, fehler: fehler || LADEFEHLER_ERSATZ };
  } catch {
    return { ok: false, fehler: LADEFEHLER_ERSATZ };
  }
}

/** Der offene Dialog. `nr` hängt ihn je Öffnen neu ein (frischer Zustand). */
interface DialogZustand {
  art: DialogArt;
  offen: boolean;
  nr: number;
}

export interface OnboardingDetailAnsichtProps {
  vorgangId: string;
  /** Rechnet `page.tsx` aus `permissions.ts`. */
  rechte: SeitenRechte;
}

export function OnboardingDetailAnsicht({ vorgangId, rechte }: OnboardingDetailAnsichtProps) {
  const suche = useSearchParams();
  const darfBearbeiten = rechte.bearbeiten;
  const [data, setData] = useState<DetailData | null>(null);
  const [ladeFehler, setLadeFehler] = useState<string | null>(null);
  const [reiter, setReiter] = useState<TabId>(
    () => reiterAusSuche(suche.toString(), darfBearbeiten) ?? "uebersicht",
  );
  const [dialog, setDialog] = useState<DialogZustand | null>(null);
  const [wartetAufStand, setWartetAufStand] = useState(0);
  const beschaeftigt = wartetAufStand > 0;
  const [neuLaedt, setNeuLaedt] = useState(false);
  const [ladeStand, setLadeStand] = useState(0);
  const ladeNr = useRef(0);
  const juengstesLaden = useRef<{ nr: number; fertig: Promise<void> } | null>(null);
  const fokusPruefen = useRef(false);

  // Rueckfrage „Vorgang abschließen?“ (E-A19): `offen` = Liste aus der 409.
  const [abschluss, setAbschluss] = useState<{ offen: AbschlussOffeneAufgabe[] | null; fehler: string | null } | null>(
    null,
  );
  const [schliesstAb, setSchliesstAb] = useState(false);

  // Zustand der noch alten Reiter (Tag 4/5): Checkliste, Abteilungs- und
  // Ausstattungskarte, Dokumente, Nachforderung — wie bisher hier gefuehrt.
  const [checklistItems, setChecklistItems] = useState<ChecklistItemData[]>([]);
  const [togglingItems, setTogglingItems] = useState<Set<string>>(new Set());
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [checklistNoteText, setChecklistNoteText] = useState("");
  const [savingChecklistNote, setSavingChecklistNote] = useState(false);
  const [checklistFehler, setChecklistFehler] = useState<string | null>(null);
  const [abteilungsMeldung, setAbteilungsMeldung] = useState<AktionsMeldung | null>(null);
  const [abteilungenDialogOffen, setAbteilungenDialogOffen] = useState(false);
  const [paketDialogOffen, setPaketDialogOffen] = useState(false);
  const [nachforderungDialog, setNachforderungDialog] = useState<NachforderungDialogAnfrage | null>(null);
  const [unterlagenMeldung, setUnterlagenMeldung] = useState<UnterlagenMeldung | null>(null);
  const [karteSprung, setKarteSprung] = useState(0);
  const karteSprungErledigt = useCallback(() => setKarteSprung(0), []);

  const handlungenFrei = darfBearbeiten && !ladeFehler;
  // Waechter der Handler: der zuletzt GEZEICHNETE Stand (siehe Vertragsende).
  const handelnGesperrt = useRef(true);
  const kopierenGesperrt = useRef(true);
  useLayoutEffect(() => {
    handelnGesperrt.current = !handlungenFrei || beschaeftigt;
    kopierenGesperrt.current = Boolean(ladeFehler) || beschaeftigt;
  });

  const laden = useCallback(() => {
    const nr = ++ladeNr.current;
    const dieses: Promise<void> = (async () => {
      const ergebnis = await vorgangLaden(vorgangId);
      if (nr !== ladeNr.current) {
        // Verworfen: Erfuellt wird erst mit dem juengeren Laden — sonst gaebe
        // `bisZumStand` die Knoepfe auf dem alten Stand frei (Durchsicht Tag 10).
        const neuer = juengstesLaden.current;
        if (neuer && neuer.nr !== nr) await neuer.fertig;
        return;
      }
      anwenden(ergebnis);
    })();
    juengstesLaden.current = { nr, fertig: dieses };
    return dieses;
  }, [vorgangId]);

  function anwenden(ergebnis: Awaited<ReturnType<typeof vorgangLaden>>) {
    setLadeStand((n) => n + 1);
    if (ergebnis.ok) {
      setData(ergebnis.vorgang);
      setChecklistItems(ergebnis.vorgang.checklistItems ?? []);
      setLadeFehler(null);
      return;
    }
    setLadeFehler(ergebnis.fehler);
  }

  useEffect(() => {
    void laden();
    return () => {
      ladeNr.current += 1;
    };
  }, [laden]);

  const neuLaden = useCallback(async () => {
    fokusPruefen.current = true;
    await laden();
  }, [laden]);

  useEffect(() => {
    if (!fokusPruefen.current) return;
    fokusPruefen.current = false;
    const aktiv = document.activeElement;
    if (!aktiv || aktiv === document.body) document.getElementById(SEITENTITEL_ID)?.focus();
  }, [ladeStand]);

  async function neuLadenGeklickt() {
    if (neuLaedt) return;
    setNeuLaedt(true);
    await neuLaden();
    setNeuLaedt(false);
  }

  const reiterWechseln = useCallback(
    (wert: TabId) => {
      setReiter(wert);
      // Ein offener Notizeditor schliesst mit dem Reiter: Beim Zurueckkehren
      // haengt der Reiter neu ein, und das Feld (`autoFocus`) zoege den Fokus
      // aus der Reiterleiste (Pfeiltasten landeten im Feld).
      setEditingNoteId(null);
      setChecklistNoteText("");
      window.history.replaceState(
        null,
        "",
        vorgangPfad("onboarding", vorgangId, wert === "uebersicht" ? undefined : wert),
      );
    },
    [vorgangId],
  );

  /** Bis `laden` fertig ist, ist die Seite `beschaeftigt` (sofort, auch fuer den Waechter). */
  const bisZumStand = (ladenFertig: Promise<void>) => {
    handelnGesperrt.current = true;
    setWartetAufStand((n) => n + 1);
    void ladenFertig.finally(() => setWartetAufStand((n) => n - 1));
  };

  const dialogOeffnen = (art: DialogArt) => {
    if (handelnGesperrt.current) return;
    setDialog((d) => ({ art, offen: true, nr: (d?.nr ?? 0) + 1 }));
  };
  const dialogSchliessen = () => setDialog((d) => (d ? { ...d, offen: false } : d));
  const dialogErledigt = (meldung: Meldung) => {
    dialogSchliessen();
    toast[meldung.ton](meldung.text);
    bisZumStand(neuLaden());
  };

  // ---- Abschluss (bestehender AbschlussDialog, E-A19) ----
  const abschlussOeffnen = () => {
    if (handelnGesperrt.current) return;
    setAbschluss({ offen: null, fehler: null });
  };
  const abschliessen = async (bestaetigt: boolean) => {
    if (schliesstAb) return;
    setSchliesstAb(true);
    try {
      const ausgang = await abschlussSenden(vorgangId, bestaetigt);
      if (ausgang.art === "ok") {
        setAbschluss(null);
        toast.ok("Vorgang abgeschlossen.");
        bisZumStand(neuLaden());
      } else if (ausgang.art === "offen") {
        setAbschluss({ offen: ausgang.offen, fehler: ausgang.meldung });
      } else {
        setAbschluss((bisher) => ({ offen: bisher?.offen ?? null, fehler: ausgang.meldung }));
      }
    } finally {
      setSchliesstAb(false);
    }
  };

  // ---- Kopieren in die Zwischenablage ----
  async function kopieren(was: "Fragebogen-Link" | "Modalitäten-Link", pfad: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${pfad}`);
      toast.ok(`${was} kopiert.`);
    } catch {
      toast.fehler(`${was} konnte nicht kopiert werden.`);
    }
  }

  // ---- Checkliste (noch alt, Tag 4) ----
  const checklistPatch = async (itemId: string, body: Record<string, unknown>): Promise<boolean> => {
    setChecklistFehler(null);
    try {
      const res = await fetch(`/api/onboarding/${vorgangId}/checklist/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const antwort = (await res.json().catch(() => null)) as { item?: ChecklistItemData; error?: string } | null;
      if (!res.ok || !antwort?.item) {
        setChecklistFehler(antwort?.error || "Die Aufgabe konnte nicht gespeichert werden.");
        return false;
      }
      const item = antwort.item;
      setChecklistItems((prev) => prev.map((alt) => (alt.id === itemId ? { ...alt, ...item } : alt)));
      return true;
    } catch {
      setChecklistFehler("Verbindungsfehler. Bitte erneut versuchen.");
      return false;
    }
  };

  const toggleChecklistItem = async (itemId: string, currentState: boolean) => {
    setTogglingItems((prev) => new Set(prev).add(itemId));
    try {
      // Der Abteilungsstand und die Leiste haengen am Abhaken: still neu laden.
      if (await checklistPatch(itemId, { isCompleted: !currentState })) await laden();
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

  // Die Karten sind geteilt (auch Offboarding) und kennen die Sperre der Seite
  // nicht: Ihre Aktionen pruefen sie hier, wie `dialogOeffnen` (Durchsicht Tag 10).
  const kartenAktionGesperrt = () => {
    if (!handelnGesperrt.current) return false;
    toast.hinweis(BITTE_WARTEN);
    return true;
  };

  // `false` = nichts gesendet: Die Karte laesst ihren Dialog dann offen.
  const abteilungsAktion = async (aktion: AbteilungsAktion, departmentKey?: string): Promise<boolean> => {
    if (kartenAktionGesperrt()) return false;
    setAbteilungsMeldung(null);
    const meldung = await abteilungsAktionSenden(`/api/onboarding/${vorgangId}/abteilungen`, aktion, departmentKey);
    // Erfolg und Fehler als Toast; den Hinweis („Nicht informiert: …“) zeigt die Karte.
    abteilungsMeldungMelden(meldung);
    setAbteilungsMeldung(meldung.hinweis ? meldung : null);
    await laden();
    return true;
  };

  const ausstattungAktion = async (body: AusstattungAktionBody): Promise<AusstattungAktionsAusgang> => {
    if (kartenAktionGesperrt()) return { ok: false, status: null, meldung: BITTE_WARTEN, gesperrt: true };
    const ausgang = await ausstattungAktionSenden(vorgangId, body);
    if (ausgang.status !== null) await laden();
    return ausgang;
  };

  const ausgabenAktion = async (body: AusgabenAktionBody): Promise<AusstattungAktionsAusgang> => {
    if (kartenAktionGesperrt()) return { ok: false, status: null, meldung: BITTE_WARTEN, gesperrt: true };
    const ausgang = await ausgabenAktionSenden(vorgangId, body);
    if (ausgang.status !== null) await laden();
    return ausgang;
  };

  // ---- Dokumente und Nachforderung ----
  const setzeDokumentFrist = useCallback((docId: string, aenderung: FristAenderung) => {
    setData((bisher) =>
      bisher ? { ...bisher, documents: fristAenderungUebernehmen(bisher.documents, docId, aenderung) } : bisher,
    );
  }, []);

  // Aus dem Hinweis UND aus der Karte im Reiter Dokumente: dieselbe Sperre wie
  // jeder andere Dialog (Stand nicht aktuell oder noch nicht da).
  const nachfordern = (anfrage: NachforderungDialogAnfrage) => {
    if (handelnGesperrt.current) return;
    reiterWechseln("dokumente");
    setUnterlagenMeldung(null);
    setNachforderungDialog(anfrage);
  };

  const zurNachforderung = () => {
    reiterWechseln("dokumente");
    setKarteSprung((n) => n + 1);
  };

  const nachforderungErfolg = async (m: { art: "erfolg" | "warnung" | "fehler"; text: string }) => {
    try {
      await laden();
    } finally {
      setNachforderungDialog(null);
      setUnterlagenMeldung({ art: m.art, meldung: m.text, hinweis: null });
    }
  };

  // =============================================
  // Laden und Fehler
  // =============================================

  if (!data) {
    return (
      <main className="bg-surface">
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          <h1 className="sr-only">Onboarding</h1>
          {ladeFehler ? (
            <Hinweis
              ton="critical"
              ansagen
              titel="Vorgang konnte nicht geladen werden"
              aktion={
                <Button asChild groesse="sm">
                  <Link href={vorgangslistePfad("onboarding")}>Zur Liste</Link>
                </Button>
              }
            >
              {ladeFehler}
            </Hinweis>
          ) : (
            <>
              <Skelett art="gruppe" zeilen={2} label="Vorgang wird geladen" />
              <Skelett art="gruppe" zeilen={6} mitTitel aria-hidden="true" />
            </>
          )}
        </div>
      </main>
    );
  }

  // =============================================
  // Geladen
  // =============================================

  const vorgang = data;
  const jetzt = new Date();
  const name = mitarbeiterName(vorgang) ?? vorgang.email;
  const offeneNachweise = offenePflichtnachweise(vorgang).length;
  const adapterStand = { ...vorgang, offeneNachweise };
  const pille = onboardingPille(adapterStand, jetzt);
  const stand = onboardingProzessStand(adapterStand, rechte, jetzt);
  const hinweise = onboardingHinweise(vorgang);
  const dienstbeginn = formatDatumDE(vorgang.supervisorData?.vertragsbeginn);
  const unterzeile = [
    vorgang.organization.name,
    vorgang.arbeitsort ? `Arbeitsort ${vorgang.arbeitsort.name}` : "",
    vorgang.displayId ?? "",
    dienstbeginn ? `Dienstbeginn ${dienstbeginn}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const reiterListe: ReiterEintrag<TabId>[] = TABS.filter((t) => t.id !== "e-mails" || darfBearbeiten).map((t) => ({
    wert: t.id,
    text: t.label,
    ...(t.id === "dokumente" && vorgang.documents.length > 0 ? { zahl: vorgang.documents.length } : {}),
  }));

  /** Eine Handlung aus „Jetzt dran“ oder dem Menü ausführen. */
  function handlung(aktion: OnboardingAktion) {
    if (KOPIEREN.includes(aktion) ? kopierenGesperrt.current : !NUR_VERWEIS.includes(aktion) && handelnGesperrt.current) {
      return;
    }
    if (istDialogAktion(aktion)) {
      dialogOeffnen(aktion);
      return;
    }
    switch (aktion) {
      case "abschliessen":
        abschlussOeffnen();
        return;
      case "abteilungen-informieren":
        reiterWechseln("checkliste");
        setAbteilungenDialogOffen(true);
        return;
      case "zur-checkliste":
        reiterWechseln("checkliste");
        return;
      case "fragebogen-link-kopieren":
        void kopieren("Fragebogen-Link", `/fragebogen/${vorgang.token}`);
        return;
      case "modalitaeten-link-kopieren":
        if (vorgang.supervisorToken) void kopieren("Modalitäten-Link", `/modalitaeten/${vorgang.supervisorToken}`);
        return;
      case "csv-export":
        window.location.href = `/api/onboarding/${encodeURIComponent(vorgangId)}/export?format=csv`;
        return;
    }
  }

  /**
   * Knopf zu einer Handlung in „Jetzt dran“. `key` = Handlung: Wechselt sie mit
   * dem neuen Stand, entsteht ein NEUER Knopf, und der Fokus fällt nicht auf
   * die nächste Handlung (siehe Vertragsende).
   */
  function knopf(aktion: OnboardingAktion | undefined, variante: ButtonVariante) {
    if (!aktion) return undefined;
    const gesperrt = beschaeftigt && !NUR_VERWEIS.includes(aktion);
    return (
      <Button key={aktion} variante={variante} aria-disabled={gesperrt || undefined} onClick={() => handlung(aktion)}>
        {AKTION_TEXT[aktion]}
      </Button>
    );
  }

  // Ohne `handlungenFrei` nur, was nichts aendert: Export immer, kopieren nur
  // auf einem aktuellen Stand (auch ohne Bearbeitungsrecht, wie die alte Seite).
  const menuePunkte = onboardingMenue(adapterStand, rechte, jetzt).filter(
    (aktion) => handlungenFrei || NUR_VERWEIS.includes(aktion) || (KOPIEREN.includes(aktion) && !ladeFehler),
  );
  const menue: MenuePunkt[] = menuePunkte.map((aktion) => ({
    text: AKTION_TEXT[aktion],
    onWaehlen: () => handlung(aktion),
    kritisch: aktion === "absagen",
    gesperrt: beschaeftigt && !NUR_VERWEIS.includes(aktion),
  }));
  if (rechte.exportieren) {
    // JSON wie der Knopf der alten Seite (`<a download>`): als Datei, nie als
    // Verweis — `next/link` holte die Antwort ohne `Content-Disposition` und
    // zeigte das JSON samt IBAN, SV-Nummer und Steuer-ID als Seite an
    // (Durchsicht Tag 10). Neben „CSV für LOGA“, vor dem Absagen.
    const json: MenuePunkt = {
      text: "JSON exportieren",
      onWaehlen: () => alsDateiLaden(`/api/onboarding/${encodeURIComponent(vorgangId)}/export?format=json`),
    };
    const absagen = menue.findIndex((p) => p.kritisch);
    menue.splice(absagen === -1 ? menue.length : absagen, 0, json);
  }

  const jetztDranAktion = handlungenFrei ? knopf(stand.jetztDran?.aktion, "primary") : undefined;
  const jetztDranNeben = handlungenFrei ? knopf(stand.jetztDran?.nebenAktion, "secondary") : undefined;

  return (
    <main className="bg-surface">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <Seitenkopf
          pfad={[
            { text: "Vorgänge", href: vorgangslistePfad() },
            { text: "Onboarding", href: vorgangslistePfad("onboarding") },
            { text: name },
          ]}
          titel={name}
          unterzeile={unterzeile}
          status={<Statuspille ton={pille.ton}>{pille.text}</Statuspille>}
          menue={menue.length > 0 ? menue : undefined}
        />

        {ladeFehler && (
          <Hinweis
            ton="critical"
            ansagen
            titel="Die Ansicht ist nicht aktuell"
            aktion={
              <Button groesse="sm" laedt={neuLaedt} onClick={() => void neuLadenGeklickt()}>
                {neuLaedt ? "Wird neu geladen …" : "Neu laden"}
              </Button>
            }
          >
            {`Der neue Stand konnte nicht geladen werden (${ladeFehler.replace(/[.\s]+$/, "")}). Bis dahin sind die Handlungen gesperrt.`}
          </Hinweis>
        )}

        <Prozessleiste
          stand={stand}
          klebend
          aktion={jetztDranAktion}
          nebenAktion={jetztDranNeben}
          onReiter={(wert) => {
            const ziel = reiterListe.find((r) => r.wert === wert);
            if (ziel) reiterWechseln(ziel.wert);
          }}
        />

        {/* Ueber allen Reitern: Sie gelten fuer den ganzen Vorgang. Nicht
            angesagt — sie stehen schon beim Oeffnen der Seite da. Zuerst die
            Nachweise (ein abgelaufener Titel oder ein fehlender Masernschutz-
            Nachweis ist kein Thema nur des Reiters Dokumente); jeder zeichnet
            sich nur, wenn er zutrifft. Der Satz zum Weg haengt am Recht, der
            Knopf zum Nachfordern ist zusaetzlich gesperrt, solange der Stand
            nicht aktuell oder noch nicht da ist. */}
        <div className="space-y-3 empty:hidden">
          <NachweisFristenWarnung
            documents={vorgang.documents}
            onZuDenDokumenten={() => reiterWechseln("dokumente")}
            unterlagen={vorgang.unterlagen}
            onNachfordern={darfBearbeiten ? nachfordern : null}
            onZurNachforderung={zurNachforderung}
            gesperrt={beschaeftigt || !handlungenFrei}
          />
          <OffeneNachweiseKasten
            data={vorgang}
            onZuDenDokumenten={() => reiterWechseln("dokumente")}
            onNachfordern={darfBearbeiten ? nachfordern : null}
            onZurNachforderung={zurNachforderung}
            gesperrt={beschaeftigt || !handlungenFrei}
          />
          {hinweise.map((hinweis) => (
            <Hinweis
              key={hinweis.schluessel}
              ton={hinweis.ton}
              titel={hinweis.titel}
              aktion={
                // Bleibt auch im Ziel-Reiter stehen: Verschwaende der Knopf
                // mit dem Klick, fiele der Fokus auf <body> (WCAG 2.4.3).
                <Button groesse="sm" variante="secondary" onClick={() => reiterWechseln(hinweis.reiter)}>
                  {hinweis.reiter === "dokumente" ? "Zu den Dokumenten" : "Zur Checkliste"}
                </Button>
              }
            >
              {hinweis.text}
            </Hinweis>
          ))}
        </div>

        <Reiter label="Bereiche des Vorgangs" wert={reiter} onWechsel={reiterWechseln} reiter={reiterListe}>
          <ReiterInhalt wert="uebersicht">
            <ReiterUebersicht
              data={vorgang}
              jetzt={jetzt}
              darfBearbeiten={handlungenFrei}
              gesperrt={beschaeftigt}
              offeneNachweise={offeneNachweise}
              onModalitaetenLinkNeu={() => dialogOeffnen("modalitaeten-link-neu-senden")}
              onGeaendert={() => laden()}
            />
          </ReiterInhalt>
          <ReiterInhalt wert="fragebogen">
            <ReiterFragebogen
              data={vorgang}
              darfBearbeiten={handlungenFrei}
              gesperrt={beschaeftigt}
              onGespeichert={() => void laden()}
            />
          </ReiterInhalt>
          <ReiterInhalt wert="modalitaeten">
            <ReiterModalitaeten data={vorgang} onZurCheckliste={() => reiterWechseln("checkliste")} />
          </ReiterInhalt>
          <ReiterInhalt wert="dokumente">
            {/* Wie bei Checkliste und E-Mails: Die Karten bringen h3 mit (Durchsicht Tag 10). */}
            <h2 className="sr-only">Dokumente</h2>
            <TabDocuments
              data={vorgang}
              onboardingId={vorgangId}
              canEdit={darfBearbeiten}
              onFristGeaendert={setzeDokumentFrist}
              paketDialogOffen={paketDialogOffen}
              setPaketDialogOffen={setPaketDialogOffen}
              onAktualisiert={() => laden()}
              nachforderungDialog={nachforderungDialog}
              onNachfordern={nachfordern}
              onNachforderungSchliessen={() => setNachforderungDialog(null)}
              onNachforderungErfolg={nachforderungErfolg}
              unterlagenMeldung={unterlagenMeldung}
              onUnterlagenMeldungSchliessen={() => setUnterlagenMeldung(null)}
              karteSprung={karteSprung}
              onKarteSprungErledigt={karteSprungErledigt}
            />
          </ReiterInhalt>
          <ReiterInhalt wert="checkliste">
            <ReiterCheckliste
              checklistItems={checklistItems}
              darfAbhaken={rechte.abhaken && !ladeFehler}
              gesperrt={beschaeftigt}
              vorgangAbgesagt={vorgang.status === "EXPIRED"}
              togglingItems={togglingItems}
              toggleChecklistItem={toggleChecklistItem}
              editingNoteId={editingNoteId}
              setEditingNoteId={setEditingNoteId}
              checklistNoteText={checklistNoteText}
              setChecklistNoteText={setChecklistNoteText}
              savingChecklistNote={savingChecklistNote}
              saveChecklistNote={saveChecklistNote}
              checklistFehler={checklistFehler}
              abteilungen={vorgang.abteilungen}
              fuehrungskraft={vorgang.fuehrungskraft}
              darfAbteilungsAktionen={handlungenFrei}
              istAdmin={rechte.pruefenUndAbschliessen}
              onAbteilungsAktion={abteilungsAktion}
              abteilungsMeldung={abteilungsMeldung}
              onAbteilungsMeldungSchliessen={() => setAbteilungsMeldung(null)}
              abteilungenDialogOffen={abteilungenDialogOffen}
              setAbteilungenDialogOffen={setAbteilungenDialogOffen}
              ausstattung={vorgang.ausstattung}
              darfAusstattungBearbeiten={handlungenFrei}
              onAusstattungAktion={ausstattungAktion}
              onAusgabenAktion={ausgabenAktion}
            />
          </ReiterInhalt>
          {darfBearbeiten && (
            <ReiterInhalt wert="e-mails">
              {/* Die Karte bringt eine h3 mit; ohne diese h2 spraengen die
                  Ueberschriften von der h1 des Kopfs direkt auf h3. */}
              <h2 className="sr-only">E-Mails</h2>
              <MailProtokoll modul="onboarding" vorgangId={vorgangId} />
            </ReiterInhalt>
          )}
        </Reiter>
      </div>

      {/* Eingehaengt am Recht, nicht an `handlungenFrei` (siehe Vertragsende). */}
      {dialog && darfBearbeiten && (
        <OnboardingDialog
          key={dialog.nr}
          art={dialog.art}
          offen={dialog.offen}
          vorgang={vorgang}
          jetzt={jetzt}
          offeneNachweise={offeneNachweise}
          onSchliessen={dialogSchliessen}
          onErledigt={dialogErledigt}
        />
      )}

      {/* Rueckfrage „Vorgang abschließen?“ (E-A19) — Fehler und die Liste
          offener Ausstattungsaufgaben stehen im Dialog. */}
      {abschluss && (
        <AbschlussDialog
          offen={abschluss.offen}
          fehler={abschluss.fehler}
          sendet={schliesstAb}
          untertitel={[vorgang.displayId, name].filter(Boolean).join(" · ") || null}
          onAbbrechen={() => setAbschluss(null)}
          onAbschliessen={(bestaetigt) => void abschliessen(bestaetigt)}
        />
      )}
    </main>
  );
}
