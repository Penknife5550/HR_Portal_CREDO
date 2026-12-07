/**
 * Detailseite Onboarding: die Aufrufe der Handlungen aus „Jetzt dran" und dem
 * Menue — Methode, Adresse, Koerper (Feinplan Onboarding 3.3, „Dialoge").
 *
 * Dieselben Routen wie die alte Seite: `PATCH /api/onboarding/[id]` (Status
 * REVIEWED), `POST …/supervisor-link`. Neu sind „absagen" (PATCH EXPIRED, F3 —
 * die Route konnte es immer, die Oberflaeche bot es nie an) und der neue
 * Fragebogen-Link (`POST …/fragebogen-link`, F11). Den Abschluss schickt der
 * bestehende `abschlussSenden` (`abschluss-dialog.tsx`, mit 409
 * `AUSSTATTUNG_OFFEN`).
 *
 * `aufrufen` wirft nie: Es liefert die Antwort oder den Fehlertext der Route
 * (sonst einen festen Ersatztext), damit der Dialog ihn zeigen kann.
 *
 * Versandergebnis: Beide Link-Routen nennen `mailVersand` (SENT, FAILED,
 * SKIPPED) — `/supervisor-link` im Koerper, `/fragebogen-link` in der
 * `data`-Huelle. Beide speichern den neuen Link, auch wenn die Mail nicht
 * hinausging (201); der fruehere Link ist dann schon tot. Die Meldung sagt das
 * und nennt den Ausweg: Link kopieren und selbst weitergeben.
 */

export type AufrufArt = "pruefen" | "absagen" | "modalitaeten-link" | "fragebogen-link";

export interface Aufruf {
  url: string;
  method: "POST" | "PATCH";
  body?: Record<string, string>;
  /** Text, wenn die Route keinen eigenen Fehler nennt. */
  ersatzFehler: string;
}

export function onboardingAufruf(art: AufrufArt, id: string, werte: { supervisorEmail?: string } = {}): Aufruf {
  const basis = `/api/onboarding/${encodeURIComponent(id)}`;
  switch (art) {
    case "pruefen":
      return {
        url: basis,
        method: "PATCH",
        body: { status: "REVIEWED" },
        ersatzFehler: "Der Vorgang konnte nicht als geprüft markiert werden.",
      };
    case "absagen":
      return {
        url: basis,
        method: "PATCH",
        body: { status: "EXPIRED" },
        ersatzFehler: "Der Vorgang konnte nicht als abgesagt markiert werden.",
      };
    case "modalitaeten-link":
      return {
        url: `${basis}/supervisor-link`,
        method: "POST",
        body: { supervisorEmail: werte.supervisorEmail ?? "" },
        ersatzFehler: "Der Modalitäten-Link konnte nicht erstellt werden.",
      };
    case "fragebogen-link":
      return { url: `${basis}/fragebogen-link`, method: "POST", ersatzFehler: "Der neue Fragebogen-Link konnte nicht erstellt werden." };
  }
}

export type AufrufErgebnis = { ok: true; daten: unknown } | { ok: false; fehler: string };

export const VERBINDUNGSFEHLER = "Verbindungsfehler. Bitte erneut versuchen.";

/** Ein Feld einer Antwort als nicht leerer Text, sonst `null` — die Antworten sind `unknown`. */
export function textFeld(daten: unknown, ...pfad: string[]): string | null {
  let wert: unknown = daten;
  for (const schluessel of pfad) {
    if (!wert || typeof wert !== "object" || Array.isArray(wert)) return null;
    wert = (wert as Record<string, unknown>)[schluessel];
  }
  return typeof wert === "string" && wert.trim() !== "" ? wert.trim() : null;
}

export async function aufrufen(aufruf: Aufruf): Promise<AufrufErgebnis> {
  try {
    const res = await fetch(aufruf.url, {
      method: aufruf.method,
      ...(aufruf.body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(aufruf.body) } : {}),
    });
    const daten: unknown = await res.json().catch(() => null);
    if (!res.ok) return { ok: false, fehler: textFeld(daten, "error") ?? aufruf.ersatzFehler };
    return { ok: true, daten };
  } catch {
    return { ok: false, fehler: VERBINDUNGSFEHLER };
  }
}

// =============================================
// Meldungen nach einem gelungenen Aufruf
// =============================================

/** Die Meldung nach einer Handlung: `ok` als gruene, sonst als Fehler-Meldung (bleibt stehen). */
export interface Meldung {
  ton: "ok" | "fehler" | "hinweis";
  text: string;
}

/** Ausweg, wenn ein neuer Link gespeichert ist, die Mail aber nicht hinausging. */
const SELBST_WEITERGEBEN = "Bitte den Link über das Menü „…“ kopieren und selbst weitergeben.";

/**
 * Nach `POST …/supervisor-link`. Mit gueltigem Link und derselben Adresse
 * verwendet die Route ihn wieder (keine Mail). Ohne `mailVersand` (aeltere
 * Antwort) gilt die Mail als versendet, wie in der alten Seite.
 */
export function modalitaetenLinkMeldung(daten: unknown, adresse: string): Meldung {
  const an = textFeld(daten, "supervisorEmail") ?? adresse;
  if (daten && typeof daten === "object" && (daten as { wiederverwendet?: unknown }).wiederverwendet === true) {
    return { ton: "hinweis", text: "Der bestehende Link gilt weiter. Es wurde keine neue E-Mail versendet." };
  }
  const versand = textFeld(daten, "mailVersand");
  if (versand && versand !== "SENT") {
    return { ton: "fehler", text: `Modalitäten-Link für ${an} erstellt, aber die E-Mail wurde nicht versendet. ${SELBST_WEITERGEBEN}` };
  }
  return { ton: "ok", text: `Modalitäten-Link an ${an} gesendet.` };
}

/** Nach `POST …/fragebogen-link` (Antwort `{ data: { tokenExpiresAt, mailVersand } }`). */
export function fragebogenLinkMeldung(daten: unknown): Meldung {
  const versand = textFeld(daten, "data", "mailVersand");
  if (versand !== "SENT") {
    return { ton: "fehler", text: `Neuer Fragebogen-Link erstellt, aber die E-Mail wurde nicht versendet. ${SELBST_WEITERGEBEN}` };
  }
  return { ton: "ok", text: "Neuer Fragebogen-Link an die Person gesendet." };
}
