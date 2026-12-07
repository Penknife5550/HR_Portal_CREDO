"use client";

/**
 * Musterseite: die Prozessleiste im Onboarding — zwei Spuren parallel,
 * Fortschritt am Schritt, „Jetzt dran" bei der Person, und die klebende
 * Kompaktzeile.
 *
 * Gespeist aus dem ECHTEN Adapter (`onboardingProzessStand`) mit festen
 * Beispieldaten, festem `JETZT` und den Rechten der Personalleitung (eine Lage
 * mit denen der Sachbearbeitung: ohne Knopf „Als geprüft markieren"). Die Knoepfe
 * sind gespielt (ein Klick zeigt nur einen Hinweis); die Texte dazu stehen hier
 * (`AKTION_TEXT`), spaeter auf der Seite.
 *
 * Die Kompaktzeile ist nur an EINER Leiste einschaltbar und standardmaessig aus:
 * Sie bleibt stehen, solange diese Leiste oben aus dem Bild ist — auf der
 * ganzen restlichen Musterseite.
 */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Prozessleiste } from "@/components/ui/prozessleiste";
import { toast } from "@/components/ui/toast";
import {
  onboardingProzessStand,
  type OnboardingAktion,
  type OnboardingRechte,
  type OnboardingStand,
} from "@/lib/prozess/onboarding";

/** Fest, damit die Tageszahlen („in 39 Tagen") stehen bleiben. */
const JETZT = new Date("2026-12-07T10:00:00Z");

const LEITUNG: OnboardingRechte = { bearbeiten: true, pruefenUndAbschliessen: true, exportieren: true };
const SACHBEARBEITUNG: OnboardingRechte = { bearbeiten: true, pruefenUndAbschliessen: false, exportieren: true };

/** Handlungsschluessel → Text des Knopfs. Was einen Dialog oeffnet, endet auf „…". */
const AKTION_TEXT: Record<OnboardingAktion, string> = {
  "modalitaeten-link-senden": "Modalitäten-Link senden …",
  "modalitaeten-link-neu-senden": "Neuen Modalitäten-Link senden …",
  "fragebogen-link-neu-senden": "Neuen Fragebogen-Link senden …",
  "fragebogen-link-kopieren": "Fragebogen-Link kopieren",
  "modalitaeten-link-kopieren": "Modalitäten-Link kopieren",
  pruefen: "Als geprüft markieren …",
  "abteilungen-informieren": "Abteilungen informieren …",
  "zur-checkliste": "Zur Checkliste",
  abschliessen: "Vorgang abschließen …",
  "csv-export": "CSV für LOGA",
  absagen: "Vorgang als abgesagt markieren …",
};

function vorgang(teil: Partial<OnboardingStand>): OnboardingStand {
  return {
    status: "INVITED",
    invitedAt: "2026-11-25T09:00:00.000Z",
    tokenExpiresAt: "2026-12-25T09:00:00.000Z",
    submittedAt: null,
    supervisorSubmittedAt: null,
    supervisorToken: null,
    supervisorEmail: null,
    supervisorTokenExpiresAt: null,
    supervisorLinkSentAt: null,
    reviewedAt: null,
    completedAt: null,
    lastEmployeeReminderAt: null,
    fragebogenFortschritt: { position: 0, total: 10 },
    personalData: null,
    supervisorData: null,
    checklistItems: [],
    ...teil,
  };
}

const LINK = {
  supervisorToken: "muster",
  supervisorEmail: "schulleitung@beispiel.invalid",
  supervisorTokenExpiresAt: "2026-12-20T09:00:00.000Z",
  supervisorLinkSentAt: "2026-11-25T09:05:00.000Z",
};
const FRAGEBOGEN_AB = {
  submittedAt: "2026-12-03T12:00:00.000Z",
  personalData: { isComplete: true, currentStep: 9 },
  fragebogenFortschritt: { position: 10, total: 10 },
};
const MODALITAETEN_AB = {
  supervisorSubmittedAt: "2026-12-04T12:00:00.000Z",
  supervisorData: { isComplete: true, currentStep: 4, vertragsbeginn: "2027-01-15" },
};

const BEISPIELE: { name: string; vorgang: OnboardingStand; rechte: OnboardingRechte }[] = [
  {
    name: "Beide Spuren laufen parallel – Fragebogen 7/10, Modalitäten begonnen",
    vorgang: vorgang({
      status: "IN_PROGRESS",
      ...LINK,
      fragebogenFortschritt: { position: 7, total: 10 },
      personalData: { isComplete: false, currentStep: 6 },
      supervisorData: { isComplete: false, currentStep: 2, vertragsbeginn: "2027-01-15" },
    }),
    rechte: LEITUNG,
  },
  { name: "Neu angelegt – der Modalitäten-Link fehlt noch", vorgang: vorgang({}), rechte: LEITUNG },
  {
    name: "Fragebogen eingereicht – wartet auf die Führungskraft",
    vorgang: vorgang({ status: "SUPERVISOR_PENDING", ...LINK, ...FRAGEBOGEN_AB }),
    rechte: LEITUNG,
  },
  {
    name: "Bereit zur Prüfung – Sachbearbeitung (prüfen darf nur die Personalleitung)",
    vorgang: vorgang({ status: "SUPERVISOR_SUBMITTED", ...LINK, ...FRAGEBOGEN_AB, ...MODALITAETEN_AB }),
    rechte: SACHBEARBEITUNG,
  },
  {
    name: "Geprüft – Checkliste 3/5",
    vorgang: vorgang({
      status: "REVIEWED",
      ...LINK,
      ...FRAGEBOGEN_AB,
      ...MODALITAETEN_AB,
      reviewedAt: "2026-12-05T08:00:00.000Z",
      checklistItems: [
        { isCompleted: true },
        { isCompleted: true },
        { isCompleted: true },
        { isCompleted: false },
        { isCompleted: false },
      ],
    }),
    rechte: LEITUNG,
  },
  {
    name: "Abgesagt",
    vorgang: vorgang({ status: "EXPIRED", ...LINK, ...FRAGEBOGEN_AB }),
    rechte: LEITUNG,
  },
];

/** EINMAL beim Laden gerechnet: Die Lagen haengen nur am festen `JETZT`. */
const LAGEN = BEISPIELE.map((b) => ({ name: b.name, stand: onboardingProzessStand(b.vorgang, b.rechte, JETZT) }));

export function OnboardingLeisteMuster() {
  const [klebend, setKlebend] = useState(false);
  const gewaehlt = (aktion: OnboardingAktion) => toast.hinweis(`Handlung „${AKTION_TEXT[aktion]}“ gewählt.`);

  return (
    <div className="space-y-6">
      {LAGEN.map(({ name, stand }, index) => {
        const haupt = stand.jetztDran?.aktion;
        const neben = stand.jetztDran?.nebenAktion;
        return (
          <div key={name} className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-xs font-semibold text-ink-2">{name}</p>
              {index === 0 && (
                <Button groesse="sm" variante="secondary" onClick={() => setKlebend((an) => !an)} aria-pressed={klebend}>
                  {klebend ? "Kompaktzeile ausschalten" : "Kompaktzeile beim Rollen zeigen"}
                </Button>
              )}
            </div>
            <Prozessleiste
              stand={stand}
              label={`Ablauf: ${name}`}
              klebend={index === 0 && klebend}
              onReiter={(reiter) => toast.hinweis(`Reiter „${reiter}“ würde geöffnet.`)}
              aktion={
                haupt && (
                  <Button variante="primary" onClick={() => gewaehlt(haupt)}>
                    {AKTION_TEXT[haupt]}
                  </Button>
                )
              }
              nebenAktion={neben && <Button onClick={() => gewaehlt(neben)}>{AKTION_TEXT[neben]}</Button>}
            />
          </div>
        );
      })}
    </div>
  );
}
