/**
 * API: /api/onboarding/:id/fragebogen-link
 *
 * POST – Neuen Fragebogen-Link erzeugen und die Einladung erneut an die Person
 *        senden (Ereignis `onboarding-created` mit Merker `neuer_link`).
 *
 * Entscheidung F11 (07.12.2026, Feinplan Onboarding, Abschnitt 11): HR darf
 * einen neuen Link senden — bei abgelaufenem Link („Jetzt dran") und bei
 * gueltigem (Menue, etwa nach einer verlorenen Mail). Vorher blieb nur
 * „Vorgang absagen und neu anlegen".
 *
 *   - NUR HR_EDIT_ROLES (403), Mandant per `canAccessProcess` — unbekannt und
 *     fremd bekommen dieselbe 404.
 *   - NUR SOLANGE DIE PERSON SCHREIBEN DARF (`darfMitarbeiterSchreiben`):
 *     Fragebogen nicht abgesendet, kein HR-Status — sonst 409. Ein Link zu
 *     einem abgesendeten Fragebogen oeffnete nur noch die Lesesicht.
 *   - IMMER AN DIE HINTERLEGTE ADRESSE (Entscheidung F11): kein Body, keine
 *     Adressaenderung, also auch keine Freigabeliste.
 *   - NEUER TOKEN, DER ALTE IST TOT. Bedingtes `updateMany` auf den gelesenen
 *     Token und die offene Spur — ein gleichzeitiger zweiter Klick oder eine
 *     Abgabe dazwischen trifft nichts (409). Gespeicherte Angaben haengen am
 *     Vorgang, nicht am Token, und bleiben.
 *   - ERINNERUNG: `lastEmployeeReminderAt` = jetzt, aber erst NACH dem Versand
 *     und nur bei SENT/SKIPPED — dieselbe Regel wie der Lauf (`merkerSetzen`).
 *     Die zugestellte Einladung zaehlt als Kontakt; der Lauf erinnert wieder
 *     nach seinem ueblichen Abstand, nicht schon am naechsten Morgen (sein
 *     Anker `invitedAt` ist laengst alt). Bei FAILED bleibt der Merker — sonst
 *     stuende eine Woche lang „erinnert“ im Vorgang, ohne dass etwas ankam.
 *     Den neuen Link stellt der Lauf aber nur zu, wenn der Vorgang ohnehin
 *     faellig ist (eingeladen vor mehr als 7 Tagen, letzte Erinnerung aelter
 *     als 7 Tage); verlassen darf sich HR darauf nicht. Bedingt auf den neuen
 *     Token: Ein noch neuerer Link gewinnt (der Lauf setzt seinen Merker
 *     ebenso bedingt auf den gelesenen Token). Scheitert der Merker, wird das
 *     nur geloggt; die Antwort bleibt 201 (Mail und neuer Link sind schon da).
 *   - Status bleibt unberuehrt (die Spur aendert sich nicht), Protokoll im
 *     selben Commit, ohne Token.
 *   - MAIL NACH DEM COMMIT ueber `triggerWebhooks` — derselbe Weg wie beim
 *     Anlegen. Ein Fehlschlag rollt nichts zurueck (Entscheidung 07.12.2026
 *     nach dem Code-Review): Ein SMTP-Timeout meldet FAILED auch bei
 *     angenommener Mail, ein Rueckbau machte dann den zugestellten Link tot.
 *     Die Antwort meldet `mailVersand`; bei FAILED/SKIPPED gibt HR den Link
 *     selbst weiter (Menue „kopieren“). Der alte Link ist sofort tot, auch
 *     fuer eine Person, die gerade ausfuellt — das sagt die Rueckfrage der
 *     Seite vorher.
 *   - WEBHOOKS: `onboarding-created` feuert ein zweites Mal (wie beim Anlegen).
 *     Vor dem Deploy prueft der Ablaufplan lesend, ob dort ein Webhook aktiv
 *     ist (Feinplan, Abschnitt 8).
 */

import { NextResponse } from "next/server";
import { apiHandler } from "@/lib/api-handler";
import { generateToken, getTokenExpiryDate } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canAccessProcess, HR_EDIT_ROLES } from "@/lib/permissions";
import { triggerWebhooks } from "@/lib/webhooks";
import { fehlerKennung } from "@/lib/fehler-kennung";
import { darfMitarbeiterSchreiben, HR_STATUS } from "@/lib/onboarding-spuren";
import {
  einladungMailFelder,
  LinkGeaendert,
  MELDUNG_FRAGEBOGEN_LINK_GESPERRT,
  MELDUNG_GERADE_GEAENDERT,
} from "@/lib/onboarding-einladung";

export const POST = apiHandler(
  { roles: HR_EDIT_ROLES, logLabel: "Fragebogen-Link" },
  async ({ params, session }) => {
    if (!session) {
      return NextResponse.json({ error: "Nicht authentifiziert" }, { status: 401 });
    }
    const { id } = params;

    const onboarding = await prisma.onboardingProcess.findUnique({
      where: { id },
      include: {
        organization: true,
        personalData: { select: { firstName: true, lastName: true, isComplete: true } },
      },
    });
    if (!onboarding || !(await canAccessProcess(session, onboarding.organizationId))) {
      return NextResponse.json({ error: "Vorgang nicht gefunden" }, { status: 404 });
    }
    if (!darfMitarbeiterSchreiben(onboarding)) {
      return NextResponse.json({ error: MELDUNG_FRAGEBOGEN_LINK_GESPERRT }, { status: 409 });
    }

    const jetzt = new Date();
    const token = generateToken();
    const tokenExpiresAt = getTokenExpiryDate();
    const warAbgelaufen = onboarding.tokenExpiresAt.getTime() < jetzt.getTime();

    try {
      await prisma.$transaction(async (tx) => {
        // Dieselben Bedingungen wie `darfMitarbeiterSchreiben`, dazu der
        // gelesene Token — nach dem Lesen kann jemand abgesendet, abgesagt
        // oder schon einen neuen Link erzeugt haben.
        const { count } = await tx.onboardingProcess.updateMany({
          where: {
            id,
            token: onboarding.token,
            submittedAt: null,
            status: { notIn: [...HR_STATUS] },
            NOT: { personalData: { is: { isComplete: true } } },
          },
          data: { token, tokenExpiresAt },
        });
        if (count === 0) throw new LinkGeaendert();

        await tx.auditLog.create({
          data: {
            onboardingId: id,
            userId: session.userId,
            action: "FRAGEBOGEN_LINK_NEU",
            details: {
              warAbgelaufen,
              gueltigBis: tokenExpiresAt.toISOString(),
            },
          },
        });
      });
    } catch (error) {
      if (!(error instanceof LinkGeaendert)) throw error;
      return NextResponse.json({ error: MELDUNG_GERADE_GEAENDERT }, { status: 409 });
    }

    // Name wie im Erinnerungslauf: korrigierter Name aus dem Fragebogen zuerst.
    const mail = await triggerWebhooks(
      "onboarding-created",
      einladungMailFelder(
        {
          ...onboarding,
          firstName: onboarding.personalData?.firstName || onboarding.firstName,
          lastName: onboarding.personalData?.lastName || onboarding.lastName,
          token,
          tokenExpiresAt,
        },
        { neuerLink: true },
      ),
    );

    // Der Merker hilft nur dem Erinnerungslauf. Scheitert er, ist der Link
    // trotzdem neu und die Mail hinaus: kein 500 (HR klickte sonst erneut und
    // entwertete den Link der angekommenen Mail) — nur die Kennung loggen.
    if (mail?.status === "SENT" || mail?.status === "SKIPPED") {
      try {
        await prisma.onboardingProcess.updateMany({
          where: { id, token },
          data: { lastEmployeeReminderAt: jetzt },
        });
      } catch (error) {
        console.error("[fragebogen-link] Merker nach dem Versand nicht gesetzt:", id, fehlerKennung(error));
      }
    }

    return NextResponse.json(
      { data: { tokenExpiresAt, mailVersand: mail?.status ?? null } },
      { status: 201 },
    );
  },
);
