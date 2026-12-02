/**
 * Oeffentliche Link-Seiten: warum ein Link nichts (mehr) anzeigt (UX-Umbau U5a)
 *
 * Rein und client-sicher. EINE Quelle fuer Titel und Satz der Ganzseiten-
 * Zustaende aller oeffentlichen Seiten (Fragebogen, Modalitaeten,
 * Abteilungslinks, Unterlagen, Verbeamtung, Elternzeit, BEM, Vertrag …) —
 * frueher stand „Link nicht gültig" neunmal, „Link nicht gueltig" fuenfmal
 * und darunter der rohe Text der Schnittstelle („Token abgelaufen").
 *
 * Die Schnittstellen bleiben, wie sie sind (Leitplanke des Umbaus). Die Seiten
 * bilden deren Antwort mit `linkGrund` auf einen Grund ab; die Texte stehen
 * nur hier. Bewusst ohne Wortlaut der Schnittstelle in der Anzeige: der war
 * fuer Menschen ohne Portal-Kenntnis nicht gedacht („Ungueltiger Request-Body").
 *
 * Anrede „Sie" (E6): die Seiten erreichen Menschen ausserhalb des Portals.
 */

export const LINK_GRUENDE = [
  "UNBEKANNT",
  "ABGELAUFEN",
  "ERSETZT",
  "ZURUECKGEZOGEN",
  "VORGANG_BEENDET",
  "BEREITS_ABGEGEBEN",
  "NOCH_NICHT_FREI",
  "ZU_VIELE",
  "NETZ",
] as const;

export type LinkGrund = (typeof LINK_GRUENDE)[number];

export interface LinkText {
  titel: string;
  satz: string;
  /** Kann ein erneuter Versuch helfen? Dann zeigt die Seite „Erneut versuchen". */
  erneut: boolean;
  /** Steht die Antwortadresse der Personalabteilung darunter? */
  kontakt: boolean;
}

export const LINK_TEXTE: Record<LinkGrund, LinkText> = {
  UNBEKANNT: {
    titel: "Dieser Link ist nicht gültig",
    satz: "Bitte öffnen Sie den vollständigen Link aus Ihrer E-Mail. Hilft das nicht, wenden Sie sich an die Personalabteilung.",
    erneut: false,
    kontakt: true,
  },
  ABGELAUFEN: {
    titel: "Dieser Link ist abgelaufen",
    satz: "Wenn Sie noch etwas einreichen möchten, wenden Sie sich bitte an die Personalabteilung. Sie bekommen dann einen neuen Link.",
    erneut: false,
    kontakt: true,
  },
  ERSETZT: {
    titel: "Dieser Link wurde ersetzt",
    satz: "Bitte verwenden Sie den Link aus der letzten E-Mail der Personalabteilung.",
    erneut: false,
    kontakt: true,
  },
  ZURUECKGEZOGEN: {
    titel: "Die Anforderung wurde zurückgezogen",
    satz: "Die Personalabteilung hat diese Anforderung zurückgezogen. Sie müssen nichts mehr tun.",
    erneut: false,
    kontakt: false,
  },
  VORGANG_BEENDET: {
    titel: "Dieser Vorgang ist beendet",
    satz: "Über diesen Link ist nichts mehr zu tun. Bei Fragen wenden Sie sich bitte an die Personalabteilung.",
    erneut: false,
    kontakt: true,
  },
  BEREITS_ABGEGEBEN: {
    titel: "Bereits abgesendet",
    satz: "Ihre Angaben sind bei der Personalabteilung eingegangen. Sie müssen nichts mehr tun.",
    erneut: false,
    kontakt: false,
  },
  NOCH_NICHT_FREI: {
    titel: "Noch nicht freigeschaltet",
    satz: "Die Personalabteilung schaltet dieses Formular noch frei. Bitte versuchen Sie es später noch einmal.",
    erneut: true,
    kontakt: true,
  },
  ZU_VIELE: {
    titel: "Zu viele Anfragen",
    satz: "Bitte warten Sie einen Moment und versuchen Sie es dann noch einmal.",
    erneut: true,
    kontakt: false,
  },
  NETZ: {
    titel: "Seite nicht erreichbar",
    satz: "Die Verbindung zum Portal ist gestört. Bitte versuchen Sie es gleich noch einmal.",
    erneut: true,
    kontakt: true,
  },
};

/** Ist der Grund eine Erfolgsmeldung (Haken statt Warnzeichen)? */
export function istFertigGrund(grund: LinkGrund): boolean {
  return grund === "BEREITS_ABGEGEBEN" || grund === "ZURUECKGEZOGEN";
}

/** Kleinschreibung, „ue" usw. wie Umlaute — die Schnittstellen schreiben beides. */
function normalisieren(text: string): string {
  return text
    .toLowerCase()
    .replace(/ue/g, "ü")
    .replace(/ae/g, "ä")
    .replace(/oe/g, "ö");
}

/**
 * Bildet die Antwort einer oeffentlichen Schnittstelle auf einen Grund ab.
 *
 * `status` ist der HTTP-Status (0 = keine Antwort, etwa Netzfehler), `text`
 * der Fehlertext (`error` bzw. `reason`) der Schnittstelle. Reihenfolge der
 * Regeln ist bewusst: „Vorgang abgelaufen" (Onboarding EXPIRED) ist ein
 * beendeter Vorgang, kein abgelaufener Link; „Exit-Interview wurde bereits
 * abgeschlossen" ist die eigene Abgabe, „Vorgang bereits abgeschlossen" nicht.
 */
export function linkGrund(status: number, text?: string | null): LinkGrund {
  const t = normalisieren(text ?? "");
  if (status === 429 || t.includes("zu viele")) return "ZU_VIELE";
  if (status === 0 || status >= 500) return "NETZ";
  // 404 heisst bei allen oeffentlichen Schnittstellen „Token unbekannt“ — auch wo der Text
  // „ungültig oder abgelaufen“ sagt (Elternzeit).
  if (status === 404) return "UNBEKANNT";
  if (t.includes("vorgang") || t.includes("verfahren") || t.includes("abgebrochen")) return "VORGANG_BEENDET";
  if (t.includes("ersetzt")) return "ERSETZT";
  if (t.includes("zurückgezogen")) return "ZURUECKGEZOGEN";
  if (t.includes("noch nicht freigeschaltet")) return "NOCH_NICHT_FREI";
  if (t.includes("bereits") || t.includes("nicht mehr bearbeitet")) return "BEREITS_ABGEGEBEN";
  if (t.includes("abgelaufen")) return "ABGELAUFEN";
  if (t.includes("nicht mehr gültig")) return "VORGANG_BEENDET";
  return "UNBEKANNT";
}

/**
 * Grund aus einer gescheiterten `fetch`-Antwort: liest `error` bzw. `reason`
 * aus dem JSON-Koerper (ein kaputter Koerper zaehlt als leer).
 */
export async function grundAusAntwort(res: { status: number; json: () => Promise<unknown> }): Promise<LinkGrund> {
  let text = "";
  try {
    const koerper = (await res.json()) as { error?: unknown; reason?: unknown } | null;
    const wert = koerper?.error ?? koerper?.reason;
    if (typeof wert === "string") text = wert;
  } catch {
    // kein JSON — nur der Status zaehlt
  }
  return linkGrund(res.status, text);
}
