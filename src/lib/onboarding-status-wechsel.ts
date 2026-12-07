/**
 * CREDO HR-Portal – Onboarding: welche HR-Status sich von wo aus setzen lassen
 *
 * Rein und client-sicher: kein Prisma, kein `next/*`. Die EINE Fassung der
 * Uebergaenge, die `PATCH /api/onboarding/[id]` erlaubt — die Route liest sie,
 * und der Adapter der Prozessleiste (`src/lib/prozess/onboarding.ts`) bietet
 * nur an, was sie annimmt. Ein Test haelt beides gegeneinander
 * (`prozess-onboarding.test.ts`, Gegenprobe) — wie beim Vertragsende
 * `src/lib/contract-end-status.ts`.
 *
 * Uebergaenge (Entscheidung 21.09.2026):
 *   REVIEWED  nur, wenn der Vorgang bereit zur Pruefung ist — Fragebogen
 *             eingereicht und, falls ein Vorgesetzten-Link besteht, auch die
 *             Modalitaeten (`pruefungNichtMoeglichGrund`).
 *   COMPLETED nur aus REVIEWED (offene Ausstattung fragt die Route danach
 *             in der Transaktion ab, 409 `AUSSTATTUNG_OFFEN`).
 *   EXPIRED   jederzeit, nur nicht zweimal.
 *
 * Rollen (Feinplan Onboarding F2, Vier-Augen): REVIEWED und COMPLETED nur
 * `ADMIN_ROLES`, EXPIRED `HR_EDIT_ROLES`. Die Rollenlisten selbst stehen in
 * `permissions.ts` (zieht Prisma mit, gehoert nie in Client-Code); hier steht
 * nur, WELCHE Uebergaenge der Leitung vorbehalten sind.
 */

import { HR_STATUS, pruefungNichtMoeglichGrund, type SpurenStand } from "@/lib/onboarding-spuren";

/** Die Status, die HR von Hand setzt — genau `HR_STATUS`. */
export type HrStatusWechsel = (typeof HR_STATUS)[number];

/**
 * Setzt HR diesen Status von Hand? Die uebrigen (die Link-Status) ergeben sich
 * aus den beiden Spuren und lassen sich nicht setzen (die Route antwortet 400).
 */
export function istHrStatusWechsel(status: string): status is HrStatusWechsel {
  return (HR_STATUS as readonly string[]).includes(status);
}

/** Diese Uebergaenge darf nur die Personalleitung (`ADMIN_ROLES`, F2). */
export const NUR_LEITUNG_STATUS: readonly HrStatusWechsel[] = ["REVIEWED", "COMPLETED"];

/** Antwort der Route, wenn eine andere Rolle pruefen oder abschliessen will (403). */
export const MELDUNG_NUR_LEITUNG = "Prüfen und Abschließen darf nur die Personalleitung.";

/**
 * Warum der Uebergang nach `ziel` gerade nicht geht (Text fuer die 409), oder
 * `null`, wenn die Route ihn annimmt. Ohne Rollenpruefung.
 */
export function statusWechselGesperrt(
  v: SpurenStand,
  ziel: HrStatusWechsel,
  jetzt: Date = new Date(),
): string | null {
  switch (ziel) {
    case "REVIEWED":
      return pruefungNichtMoeglichGrund(v, jetzt);
    case "COMPLETED":
      return v.status === "REVIEWED"
        ? null
        : "Ein Vorgang kann erst abgeschlossen werden, wenn er als geprüft markiert ist.";
    case "EXPIRED":
      return v.status === "EXPIRED" ? "Der Vorgang ist bereits als abgelaufen markiert." : null;
  }
}
