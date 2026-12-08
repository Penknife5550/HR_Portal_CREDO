/**
 * Onboarding: die Hinweise über der Arbeit (UX-Umbau, Feinplan Onboarding 3.3)
 *
 * Rein und client-sicher, ohne Uhr. Die neue Detailseite zeigt sie über ALLEN
 * Reitern. Ob ein Hinweis greift, entscheiden die bestehenden Regeln — hier
 * wird nichts neu gerechnet:
 *   - Wächter der Abteilungen (`waechterHinweis`, Ausstattung Regel 12): Die
 *     Abteilungsübersicht der Route trägt ihn als roten Hinweis an der Zeile
 *     (`anzeige.hinweisTon === "rot"`) — dieselbe Lesart wie die Dringlichkeit
 *     in „Jetzt dran“ (`prozess/onboarding.ts`).
 *   - Nachtrag offen (Ausstattung Regel 11): `zeile.nachtrag` der Übersicht.
 *     Eine Stelle, für die schon der Wächter warnt, steht nur dort.
 *   - Absage an die Stellen offen (E-A20): `abteilungen.absage.moeglich`.
 *   - Nachforderung (Paket 4) mit Arbeit für HR: die Pille der laufenden
 *     Nachforderung (`unterlagenPille`) ist gelb („1 zu prüfen“) oder rot
 *     („Frist verstrichen“). Sie stand bis Tag 3 am Reiter Dokumente; der
 *     Baustein `Reiter` kennt nur eine Zahl. Ihr übriger Stand („1/3“) steht
 *     in der Gruppe „Stand“ der Übersicht.
 *
 * Die Hinweise zu Nachweisen (Fristen, offene Pflichtnachweise) zeichnet die
 * Seite bis Tag 5 mit den bestehenden Kästen (`nachweise.tsx`); ihre Regeln
 * (`nachweisLagen`) bleiben dort.
 *
 * Texte ohne Anrede, ohne Großschreibung als Betonung, ohne Emojis.
 */

/** Was die Hinweise über den Vorgang wissen müssen — eng, wie `OnboardingStand`. */
export interface OnboardingHinweisStand {
  status: string;
  abteilungen?: {
    zeilen: ReadonlyArray<{
      /** Anzeigename der Stelle (Link, sonst Empfaenger, sonst Label). */
      departmentName: string;
      anzeige: { hinweis: string | null; hinweisTon?: "rot" | "gelb" };
      nachtrag?: { anzahl: number; text: string } | null;
    }>;
    absage?: { moeglich: boolean; stellen: readonly string[] } | null;
  } | null;
  /** Nachforderung von Unterlagen — nur Pille und Kurzstand der laufenden. */
  unterlagen?: {
    pille: { text: string; farbe: string } | null;
    kurzstand: string | null;
  } | null;
}

export type OnboardingHinweisSchluessel = "nachforderung" | "abteilungen-frist" | "nachtrag" | "absage";

export interface OnboardingHinweisAngabe {
  /** Stabil, für `key` und Tests. */
  schluessel: OnboardingHinweisSchluessel;
  ton: "critical" | "wait" | "info";
  titel: string;
  text: string;
  /** Wo die Arbeit dazu steht: Abteilungskarte bzw. Karte der Nachforderung. */
  reiter: "checkliste" | "dokumente";
}

/** „IT“, „IT und Verwaltung“, „IT, Facility und Verwaltung“. */
export function aufzaehlung(namen: readonly string[]): string {
  if (namen.length <= 1) return namen[0] ?? "";
  return `${namen.slice(0, -1).join(", ")} und ${namen[namen.length - 1]}`;
}


/** Der Wächter-Text endet auf diesen Satz, wenn die Stelle informiert ist und nur der Nachtrag fehlt (`waechterHinweis`). */
const NACHTRAG_OFFEN = "Nachtrag noch nicht gesendet";

/**
 * Der Wächter steht VOR einem weiteren Hinweis der Zeile
 * (`abteilungsZeilenBauen`: „<Wächter> · <Hinweis>“, etwa „Letzte E-Mail nicht
 * zugestellt …“) — gezählt wird deshalb nur der Teil vor dem ersten „ · “.
 */
function nurWaechter(text: string): string {
  return text.split(" · ")[0];
}

/** Ein Satz mit genau einem Schlusspunkt (manche Hinweise der Zeile enden schon auf einen). */
function alsSatz(text: string): string {
  return /[.!?…]$/.test(text) ? text : `${text}.`;
}

function waechterTitel(texte: string[]): string {
  const nachtrag = texte.filter((t) => nurWaechter(t).endsWith(NACHTRAG_OFFEN)).length;
  const n = texte.length;
  if (nachtrag === 0) {
    return n === 1
      ? "Aufgaben bald fällig – eine Stelle weiß noch nicht Bescheid"
      : `Aufgaben bald fällig – ${n} Stellen wissen noch nicht Bescheid`;
  }
  if (nachtrag === n) {
    return n === 1
      ? "Aufgaben bald fällig – ein Nachtrag ist noch nicht gesendet"
      : `Aufgaben bald fällig – ${n} Nachträge sind noch nicht gesendet`;
  }
  return "Aufgaben bald fällig – Stellen noch nicht informiert oder Nachtrag offen";
}

/** Die zutreffenden Hinweise, in der Reihenfolge der Anzeige (kritisch zuerst). */
export function onboardingHinweise(stand: OnboardingHinweisStand): OnboardingHinweisAngabe[] {
  const hinweise: OnboardingHinweisAngabe[] = [];
  const zeilen = stand.abteilungen?.zeilen ?? [];
  const laeuft = stand.status !== "COMPLETED" && stand.status !== "EXPIRED";

  // Nur mit laufender Nachforderung gibt es einen Kurzstand; die Pille einer
  // erledigten oder zurueckgezogenen ist gruen bzw. grau.
  const pille = stand.unterlagen?.kurzstand ? stand.unterlagen.pille : null;
  if (pille && (pille.farbe === "gelb" || pille.farbe === "rot")) {
    hinweise.push({
      schluessel: "nachforderung",
      ton: pille.farbe === "rot" ? "wait" : "info",
      titel: `Nachforderung: ${pille.text}`,
      text: stand.unterlagen!.kurzstand!,
      reiter: "dokumente",
    });
  }

  // Der Wächter selbst rechnet nur bei laufendem Vorgang (`abgeschlossen`); die
  // Prüfung hier hält das auch für eine ältere Antwort fest.
  const waechter = laeuft ? zeilen.filter((z) => z.anzeige.hinweisTon === "rot" && z.anzeige.hinweis) : [];
  if (waechter.length > 0) {
    hinweise.push({
      schluessel: "abteilungen-frist",
      ton: "critical",
      // Der Wächter meldet beides: nicht informiert und Nachtrag offen — der
      // Titel sagt nur, was für ALLE Zeilen stimmt; der Text je Stelle, welches.
      titel: waechterTitel(waechter.map((z) => z.anzeige.hinweis ?? "")),
      text: waechter.map((z) => alsSatz(`${z.departmentName}: ${z.anzeige.hinweis}`)).join(" "),
      reiter: "checkliste",
    });
  }

  const nachtrag = laeuft
    ? zeilen.filter((z) => z.nachtrag && z.nachtrag.anzahl > 0 && !waechter.includes(z))
    : [];
  if (nachtrag.length > 0) {
    hinweise.push({
      schluessel: "nachtrag",
      ton: "info",
      titel: "Ausstattung nach der Information geändert",
      text: `Nachtrag noch nicht gesendet an ${aufzaehlung(nachtrag.map((z) => z.departmentName))}.`,
      reiter: "checkliste",
    });
  }

  const absage = stand.abteilungen?.absage;
  if (stand.status === "EXPIRED" && absage?.moeglich && absage.stellen.length > 0) {
    hinweise.push({
      schluessel: "absage",
      ton: "wait",
      titel: "Vorgang abgesagt – informierte Stellen wissen es noch nicht",
      text: `Noch ohne Absage: ${aufzaehlung(absage.stellen)}.`,
      reiter: "checkliste",
    });
  }

  return hinweise;
}
