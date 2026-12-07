"use client";

/**
 * Detailseite Onboarding: die Dialoge der Handlungen (Feinplan Onboarding 3.3,
 * „Dialoge“; Muster: Vertragsende, `vorgaenge/vertragsende/[id]/dialoge.tsx`).
 *
 * EIN Dialog zur Zeit; welcher, entscheidet die Seite (`detail.tsx`). Sie
 * haengt ihn je Oeffnen neu ein (`key`), damit Eingabe, Fehler und Sperre
 * jedes Mal frisch beginnen, und laesst ihn beim Schliessen eingehaengt
 * (`offen = false`), damit Radix ihn ordentlich schliesst und der Fokus
 * zurueckfindet. Den Abschluss fragt der bestehende `AbschlussDialog`
 * (409 `AUSSTATTUNG_OFFEN`), nicht dieser.
 *
 * Regeln:
 *   - Jeder Dialog ruft genau EINEN Aufruf aus `aufrufe.ts`. Waehrend er
 *     laeuft, ist der Dialog gesperrt; ein Fehler der Route steht im Dialog,
 *     und der Dialog bleibt offen. Antwortet die Route mit Erfolg, schliesst er
 *     (`onErledigt` mit der Meldung) — auch wenn die Mail nicht hinausging:
 *     Der neue Link ist dann gespeichert und der fruehere tot; die Meldung
 *     sagt das und bleibt stehen (`ton: "fehler"`).
 *   - Jede Rueckfrage sagt die Folge, die die Route wirklich hat. „Der
 *     bisherige Link wird ungültig“ nur, solange er gilt (mit demselben
 *     `jetzt` wie Pille und Leiste); sonst „ist bereits abgelaufen“. Beim
 *     neuen Fragebogen-Link ausdruecklich auch fuer eine Person, die gerade
 *     ausfuellt (Entscheidung 07.12.2026 nach dem Code-Review).
 *   - Ersatzziel fuer den Fokus ist der Seitentitel: Der ausloesende Knopf
 *     verschwindet nach der Handlung oft (der Vorgang steht dann woanders).
 *   - Beim Oeffnen liegt der Fokus auf „Abbrechen“. Nur der ERSTE
 *     Modalitaeten-Link setzt ihn ins Adressfeld (dort ist die Eingabe die
 *     Arbeit); ein neuer ist zuerst eine Rueckfrage — ein schnelles Enter im
 *     vorbelegten Feld machte sonst den bisherigen Link ungueltig.
 *   - Texte ohne Anrede.
 */
import { useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { BestaetigungsDialog, Dialog } from "@/components/ui/dialog";
import { SEITENTITEL_ID } from "@/components/ui/seitenkopf";
import { Textfeld } from "@/components/ui/textfeld";
import { fragebogenLinkAbgelaufen, modalitaetenLinkAbgelaufen } from "@/lib/prozess/onboarding";
import {
  aufrufen,
  fragebogenLinkMeldung,
  modalitaetenLinkMeldung,
  onboardingAufruf,
  type Aufruf,
  type Meldung,
} from "./aufrufe";
import type { DetailData } from "./typen";

export type DialogArt =
  | "modalitaeten-link-senden"
  | "modalitaeten-link-neu-senden"
  | "fragebogen-link-neu-senden"
  | "pruefen"
  | "absagen";

export interface OnboardingDialogProps {
  art: DialogArt;
  offen: boolean;
  vorgang: DetailData;
  /** Derselbe Zeitpunkt, mit dem die Seite Pille und Leiste rechnet. */
  jetzt: Date;
  /** Fehlende Pflichtnachweise (nur „Angaben geprüft?“ nennt sie). */
  offeneNachweise: number;
  /** „Abbrechen“, Escape, Kreuz — nie waehrend ein Aufruf laeuft. */
  onSchliessen: () => void;
  /** Die Route hat gespeichert: Die Seite schliesst, meldet und laedt neu. */
  onErledigt: (meldung: Meldung) => void;
}

/** Der eine Dialog zur gewaehlten Handlung. */
export function OnboardingDialog(props: OnboardingDialogProps) {
  switch (props.art) {
    case "modalitaeten-link-senden":
    case "modalitaeten-link-neu-senden":
      return <ModalitaetenLinkDialog {...props} neu={props.art === "modalitaeten-link-neu-senden"} />;
    default:
      return <RueckfrageDialog {...props} art={props.art} />;
  }
}

// =============================================
// Gemeinsam
// =============================================

/**
 * Fuehrt einen Aufruf aus und haelt Sperre und Fehler des Dialogs. Ein zweiter
 * Aufruf, waehrend der erste laeuft, faellt still weg (der Knopf ist dann
 * ohnehin gesperrt; der Merker faengt auch ein Enter im Feld ab).
 */
function useAusfuehren(onErledigt: (meldung: Meldung) => void) {
  const [gesperrt, setGesperrt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const laeuft = useRef(false);

  async function ausfuehren(aufruf: Aufruf, meldung: (daten: unknown) => Meldung) {
    if (laeuft.current) return;
    laeuft.current = true;
    setGesperrt(true);
    // Erst leeren: Derselbe Fehler noch einmal gilt dem Dialog dann als neu
    // und bekommt wieder den Fokus.
    setFehler(null);
    const ergebnis = await aufrufen(aufruf);
    laeuft.current = false;
    setGesperrt(false);
    if (ergebnis.ok) onErledigt(meldung(ergebnis.daten));
    else setFehler(ergebnis.fehler);
  }

  const fehlerLeeren = () => setFehler(null);
  return { gesperrt, fehler, ausfuehren, fehlerLeeren };
}

/** Der Formatfehler der Adresse (nur das Offensichtliche; das Format prueft die Route). */
const ADRESS_FORMATFEHLER = "Das ist keine E-Mail-Adresse.";

// =============================================
// Modalitaeten-Link senden / neu senden
// =============================================

function ModalitaetenLinkDialog({
  offen,
  vorgang,
  jetzt,
  onSchliessen,
  onErledigt,
  neu,
}: OnboardingDialogProps & { neu: boolean }) {
  const { gesperrt, fehler, ausfuehren, fehlerLeeren } = useAusfuehren(onErledigt);
  const [adresse, setAdresse] = useState(vorgang.supervisorEmail ?? "");
  const [adressFehler, setAdressFehler] = useState("");
  const wert = adresse.trim();
  // Stand beim Oeffnen: Gilt der bisherige Link noch? Mit gueltigem Link und
  // derselben Adresse verwendet die Route ihn wieder (keine Mail, kein neuer
  // Token) — nur eine ANDERE Adresse macht ihn ungueltig.
  const [linkGilt] = useState(() => Boolean(vorgang.supervisorToken) && !modalitaetenLinkAbgelaufen(vorgang, jetzt));

  function senden(e?: FormEvent) {
    e?.preventDefault();
    if (!wert || gesperrt) return;
    if (!wert.includes("@")) {
      // Erst leeren UND zeichnen: Derselbe Text noch einmal waere fuer den
      // Dialog kein neuer Fehler — kein Fokus, keine Ansage.
      flushSync(() => {
        fehlerLeeren();
        setAdressFehler("");
      });
      setAdressFehler(ADRESS_FORMATFEHLER);
      return;
    }
    void ausfuehren(onboardingAufruf("modalitaeten-link", vorgang.id, { supervisorEmail: wert }), (daten) =>
      modalitaetenLinkMeldung(daten, wert),
    );
  }

  const beschreibung = !neu
    ? "Die Führungskraft bekommt per E-Mail einen Link zum Formular der Einstellungsmodalitäten. Fragebogen und Modalitäten laufen parallel, in beliebiger Reihenfolge."
    : linkGilt
      ? "Mit einer anderen Adresse bekommt die Führungskraft einen neuen Link; der bisherige wird ungültig. Mit derselben Adresse gilt der bisherige weiter, und es geht keine neue E-Mail hinaus. Bereits eingetragene Angaben bleiben erhalten."
      : "Die Führungskraft bekommt einen neuen Link; der bisherige ist bereits abgelaufen. Bereits eingetragene Angaben bleiben erhalten.";

  return (
    <Dialog
      offen={offen}
      onSchliessen={onSchliessen}
      name={neu ? "modalitaeten-link-neu-senden" : "modalitaeten-link-senden"}
      rolle={neu ? "alertdialog" : "dialog"}
      titel={neu ? "Neuen Modalitäten-Link senden?" : "Modalitäten-Link an die Führungskraft senden"}
      beschreibung={beschreibung}
      gesperrt={gesperrt}
      fehler={adressFehler || fehler}
      fokusZiel={SEITENTITEL_ID}
      bestaetigen={{
        text: neu ? "Neuen Link senden" : "Link senden",
        onClick: () => senden(),
        sperrGrund: wert ? null : "Bitte die E-Mail-Adresse der Führungskraft eintragen.",
        laeuftText: "Wird gesendet …",
      }}
    >
      {/* Ein Formular, damit Enter im Feld sendet; `noValidate`, weil die
          Pruefung des Browsers ihre eigene Blase zeigte. */}
      <form noValidate onSubmit={senden}>
        <Textfeld
          label="E-Mail der Führungskraft"
          type="email"
          autoComplete="off"
          {...(neu ? {} : { "data-autofokus": "" })}
          value={adresse}
          readOnly={gesperrt}
          // Der Fehler steht im Dialog (er bekommt den Fokus und wird
          // angesagt); das Feld traegt nur `aria-invalid`.
          aria-invalid={adressFehler ? true : undefined}
          onChange={(e) => {
            setAdresse(e.target.value);
            setAdressFehler("");
          }}
        />
      </form>
    </Dialog>
  );
}

// =============================================
// Rueckfragen
// =============================================

type RueckfrageArt = "fragebogen-link-neu-senden" | "pruefen" | "absagen";

function RueckfrageDialog({
  art,
  offen,
  vorgang,
  jetzt,
  offeneNachweise,
  onSchliessen,
  onErledigt,
}: OnboardingDialogProps & { art: RueckfrageArt }) {
  const { gesperrt, fehler, ausfuehren } = useAusfuehren(onErledigt);
  const gemeinsam = { offen, onAbbrechen: onSchliessen, gesperrt, fehler, fokusZiel: SEITENTITEL_ID, name: art };

  switch (art) {
    case "fragebogen-link-neu-senden": {
      const abgelaufen = fragebogenLinkAbgelaufen(vorgang, jetzt);
      return (
        <BestaetigungsDialog
          {...gemeinsam}
          titel="Neuen Fragebogen-Link senden?"
          bestaetigenText="Neuen Link senden"
          laeuftText="Wird gesendet …"
          onBestaetigen={() => void ausfuehren(onboardingAufruf("fragebogen-link", vorgang.id), fragebogenLinkMeldung)}
        >
          <p>
            Die Person bekommt per E-Mail an {vorgang.email} einen neuen Link zum Personalfragebogen.{" "}
            {abgelaufen
              ? "Der bisherige ist bereits abgelaufen."
              : "Der bisherige wird sofort ungültig – auch wenn die Person gerade ausfüllt."}{" "}
            Was schon eingetragen ist, bleibt gespeichert.
          </p>
        </BestaetigungsDialog>
      );
    }

    case "pruefen":
      return (
        <BestaetigungsDialog
          {...gemeinsam}
          titel="Angaben geprüft?"
          bestaetigenText="Als geprüft markieren"
          laeuftText="Wird gespeichert …"
          onBestaetigen={() =>
            void ausfuehren(onboardingAufruf("pruefen", vorgang.id), () => ({
              ton: "ok",
              text: "Vorgang als geprüft markiert.",
            }))
          }
        >
          <p>
            Der Vorgang steht danach auf „Geprüft“. Fragebogen und Modalitäten lassen sich über die Links nicht mehr
            ändern.
          </p>
          {/* Nennen, nicht sperren: Die Route verlangt nur beide Spuren. */}
          {offeneNachweise > 0 && (
            <p className="mt-2">
              {offeneNachweise === 1
                ? "Ein Pflichtnachweis fehlt noch."
                : `${offeneNachweise} Pflichtnachweise fehlen noch.`}
            </p>
          )}
        </BestaetigungsDialog>
      );

    case "absagen":
      return (
        <BestaetigungsDialog
          {...gemeinsam}
          variante="critical"
          titel="Vorgang als abgesagt markieren?"
          bestaetigenText="Als abgesagt markieren"
          laeuftText="Wird gespeichert …"
          onBestaetigen={() =>
            void ausfuehren(onboardingAufruf("absagen", vorgang.id), () => ({
              ton: "ok",
              text: "Vorgang als abgesagt markiert.",
            }))
          }
        >
          <p>
            Die Einstellung findet nicht statt. Die Links der Person und der Führungskraft gelten danach nicht mehr,
            und die Löschfristen beginnen. Schon informierte Stellen erfahren davon erst, wenn die Absage im Reiter
            Checkliste gesendet wird. Rückgängig machen lässt sich das nicht.
          </p>
        </BestaetigungsDialog>
      );
  }
}
