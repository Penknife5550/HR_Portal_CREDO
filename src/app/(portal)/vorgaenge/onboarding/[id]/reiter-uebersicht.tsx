"use client";

/**
 * Reiter „Übersicht“ der Onboarding-Detailseite (Feinplan Onboarding 3.3).
 *
 * Vier Gruppen:
 *   - Person: Name, E-Mail, Einrichtung, Arbeitsort (mit „Ändern…“, solange
 *     der Modalitäten-Link nicht erzeugt ist — dieselbe Regel wie
 *     `PATCH …/arbeitsort`), eingeladen am.
 *   - Führungskraft: Adresse, Link gültig bis bzw. abgelaufen, Stand der
 *     Modalitäten. Der EINE Knopf hier ist „An andere Adresse senden …“ —
 *     nur bei gültigem Link: Fehlt der Link oder ist er abgelaufen, steht das
 *     Senden in „Jetzt dran“ (eine Handlung, ein Ort).
 *   - Stand: Fragebogen, Modalitäten, Nachweise, Checkliste je eine Zeile —
 *     ersetzt die Karte „Status-Übersicht“ mit vier Kacheln.
 *   - Notizen: Speichern mit Fehler als Toast (bisher verschluckt).
 *
 * Die Gruppen rechnen nichts Neues: Spuren aus `onboarding-spuren.ts`,
 * Fortschritte aus `formatProgress`/`modalitaetenFortschritt`, Checkliste aus
 * `checklistFortschritt`, Ablauf des Links wie der Adapter
 * (`modalitaetenLinkAbgelaufen`, ohne Ablaufdatum = abgelaufen).
 */

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Gruppe, Zeile } from "@/components/ui/gruppe";
import { TEXTFELD_FARBEN } from "@/components/ui/textfeld";
import { toast } from "@/components/ui/toast";
import { ArbeitsortFeld } from "@/components/ausstattung/arbeitsort-feld";
import { PERSONENGRUPPEN, arbeitsortSperrGrund, checklistFortschritt, type Personengruppe } from "@/lib/ausstattung";
import { formatDatumDE, formatZeitpunktDE } from "@/lib/format";
import { formatProgress } from "@/lib/fragebogen-steps";
import {
  darfVorgesetzteSchreiben,
  istHrStatus,
  mitarbeiterAbgesendet,
  mitarbeiterName,
  vorgesetzteAbgesendet,
} from "@/lib/onboarding-spuren";
import { modalitaetenLinkAbgelaufen } from "@/lib/prozess/onboarding";
import { cn } from "@/lib/utils";
import { formatModalitaetenFortschritt, modalitaetenFortschritt } from "@/lib/validations/supervisor-data";
import type { DetailData } from "./typen";

const NOTIZ_FEHLER = "Die Notiz konnte nicht gespeichert werden.";
const VERBINDUNGSFEHLER = "Verbindungsfehler. Bitte erneut versuchen.";

/** „Eingereicht am …“ bzw. der Fortschritt. */
function fragebogenStand(data: DetailData): string {
  if (mitarbeiterAbgesendet(data)) {
    return data.submittedAt ? `Eingereicht am ${formatDatumDE(data.submittedAt)}` : "Eingereicht";
  }
  return formatProgress(data.fragebogenFortschritt);
}

function modalitaetenStand(data: DetailData): string {
  if (vorgesetzteAbgesendet(data)) {
    return data.supervisorSubmittedAt ? `Eingereicht am ${formatDatumDE(data.supervisorSubmittedAt)}` : "Eingereicht";
  }
  if (!data.supervisorToken) return "Noch kein Link gesendet";
  return formatModalitaetenFortschritt(modalitaetenFortschritt(data.supervisorData));
}

/** „3 Dokumente“, dazu der Kurzstand einer laufenden Nachforderung und fehlende Pflichtnachweise. */
function nachweisStand(data: DetailData, offeneNachweise: number): string {
  const teile = [`${data.documents.length} ${data.documents.length === 1 ? "Dokument" : "Dokumente"}`];
  if (offeneNachweise > 0) {
    teile.push(offeneNachweise === 1 ? "1 Pflichtnachweis fehlt" : `${offeneNachweise} Pflichtnachweise fehlen`);
  }
  if (data.unterlagen?.kurzstand) teile.push(`Nachforderung: ${data.unterlagen.kurzstand}`);
  return teile.join(" · ");
}

export interface ReiterUebersichtProps {
  data: DetailData;
  jetzt: Date;
  /** Handlungen frei (Recht UND aktueller Stand). */
  darfBearbeiten: boolean;
  /** Die Seite wartet auf den neuen Stand: Knöpfe gesperrt, aber fokussierbar. */
  gesperrt: boolean;
  /** Fehlende Pflichtnachweise (`offenePflichtnachweise`), rechnet die Seite. */
  offeneNachweise: number;
  /** „An andere Adresse senden …“ — öffnet den Dialog „Neuen Modalitäten-Link senden?“. */
  onModalitaetenLinkNeu: () => void;
  /** Nach dem Speichern einer Notiz bzw. des Arbeitsorts: still neu laden. */
  onGeaendert: () => void | Promise<void>;
}

export function ReiterUebersicht({
  data,
  jetzt,
  darfBearbeiten,
  gesperrt,
  offeneNachweise,
  onModalitaetenLinkNeu,
  onGeaendert,
}: ReiterUebersichtProps) {
  const checkliste = checklistFortschritt(data.checklistItems);
  const linkAbgelaufen = Boolean(data.supervisorToken) && modalitaetenLinkAbgelaufen(data, jetzt);
  // Nur solange die Route einen Link annimmt UND der bisherige gilt — sonst
  // steht das Senden in „Jetzt dran“.
  const andereAdresseMoeglich =
    darfBearbeiten && Boolean(data.supervisorToken) && !linkAbgelaufen && darfVorgesetzteSchreiben(data);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Gruppe titel="Person">
          <Zeile label="Name">{mitarbeiterName(data)}</Zeile>
          <Zeile label="E-Mail">{data.email}</Zeile>
          {/* Der Fragebogentyp des Vorgangs (stand frueher als Rohwert im Kopf);
              daran haengen Pflichtnachweise, Checkliste und Minijob-Ablauf. */}
          <Zeile label="Personengruppe">
            {PERSONENGRUPPEN[data.questionnaireType as Personengruppe] ?? data.questionnaireType}
          </Zeile>
          <Zeile label="Einrichtung">{`${data.organization.name} (${data.organization.mandantNumber})`}</Zeile>
          <Zeile label="Arbeitsort">
            {/* Arbeitsort (E-A10): aenderbar nur mit Bearbeitungsrecht, solange
                der Modalitaeten-Link nicht erzeugt ist und kein HR-Status
                vorliegt — dieselbe Regel wie PATCH …/arbeitsort. */}
            <ArbeitsortFeld
              onboardingId={data.id}
              einrichtung={data.organization}
              arbeitsort={data.arbeitsort}
              aenderbar={
                darfBearbeiten &&
                !gesperrt &&
                !arbeitsortSperrGrund({ linkErzeugt: Boolean(data.supervisorToken), hrStatus: istHrStatus(data.status) })
              }
              onGeaendert={onGeaendert}
            />
          </Zeile>
          <Zeile label="Eingeladen am">{formatDatumDE(data.invitedAt)}</Zeile>
        </Gruppe>

        <Gruppe
          titel="Führungskraft"
          aktion={
            andereAdresseMoeglich ? (
              <Button
                variante="ghost"
                groesse="sm"
                aria-disabled={gesperrt || undefined}
                onClick={onModalitaetenLinkNeu}
              >
                An andere Adresse senden …
              </Button>
            ) : undefined
          }
        >
          <Zeile label="E-Mail">{data.supervisorEmail}</Zeile>
          {data.supervisorToken && !vorgesetzteAbgesendet(data) && (
            <Zeile label={linkAbgelaufen ? "Link abgelaufen" : "Link gültig bis"}>
              {linkAbgelaufen
                ? data.supervisorTokenExpiresAt
                  ? `am ${formatDatumDE(data.supervisorTokenExpiresAt)}`
                  : "ja"
                : formatDatumDE(data.supervisorTokenExpiresAt)}
            </Zeile>
          )}
          <Zeile label="Modalitäten">{modalitaetenStand(data)}</Zeile>
        </Gruppe>
      </div>

      <Gruppe titel="Stand">
        <Zeile label="Fragebogen">{fragebogenStand(data)}</Zeile>
        <Zeile label="Modalitäten">{modalitaetenStand(data)}</Zeile>
        <Zeile label="Nachweise">{nachweisStand(data, offeneNachweise)}</Zeile>
        <Zeile label="Checkliste">
          {checkliste.gesamt > 0 ? `${checkliste.erledigt} von ${checkliste.gesamt} erledigt` : "Keine Aufgaben"}
        </Zeile>
      </Gruppe>

      <Notizen data={data} onGeaendert={onGeaendert} />
    </div>
  );
}

// =============================================
// Notizen
// =============================================

function Notizen({ data, onGeaendert }: { data: DetailData; onGeaendert: () => void | Promise<void> }) {
  const [text, setText] = useState("");
  const [speichert, setSpeichert] = useState(false);
  const wert = text.trim();

  async function speichern(e?: FormEvent) {
    e?.preventDefault();
    if (!wert || speichert) return;
    setSpeichert(true);
    try {
      const res = await fetch(`/api/onboarding/${encodeURIComponent(data.id)}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: wert }),
      });
      if (!res.ok) {
        const daten = (await res.json().catch(() => null)) as { error?: unknown } | null;
        toast.fehler(typeof daten?.error === "string" && daten.error.trim() ? daten.error : NOTIZ_FEHLER);
        return;
      }
      setText("");
      toast.ok("Notiz gespeichert.");
      await onGeaendert();
    } catch {
      toast.fehler(VERBINDUNGSFEHLER);
    } finally {
      setSpeichert(false);
    }
  }

  return (
    <Gruppe titel="Notizen">
      <Zeile>
        <form noValidate onSubmit={speichern} className="space-y-2">
          <label htmlFor={`notiz-${data.id}`} className="block text-sm font-medium text-ink">
            Neue Notiz
          </label>
          <textarea
            id={`notiz-${data.id}`}
            value={text}
            rows={2}
            readOnly={speichert}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) void speichern();
            }}
            aria-describedby={`notiz-${data.id}-hilfe`}
            className={cn(
              "block w-full resize-y rounded-lg border px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action",
              TEXTFELD_FARBEN.feld,
            )}
          />
          <div className="flex items-center justify-between gap-3">
            <p id={`notiz-${data.id}-hilfe`} className="text-xs text-ink-2">
              Strg+Enter speichert.
            </p>
            <Button
              type="submit"
              groesse="sm"
              laedt={speichert}
              aria-disabled={!wert || undefined}
            >
              {speichert ? "Wird gespeichert …" : "Notiz speichern"}
            </Button>
          </div>
        </form>
      </Zeile>
      {data.notes.length === 0 ? (
        <Zeile className="text-ink-2">Noch keine Notizen.</Zeile>
      ) : (
        data.notes.map((notiz) => (
          <Zeile key={notiz.id}>
            <p className="whitespace-pre-wrap">{notiz.content}</p>
            <p className="mt-1 text-xs text-ink-2">
              {notiz.createdBy.firstName} {notiz.createdBy.lastName} · {formatZeitpunktDE(notiz.createdAt)}
            </p>
          </Zeile>
        ))
      )}
    </Gruppe>
  );
}
