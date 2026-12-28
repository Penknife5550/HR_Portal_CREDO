"use client";

/**
 * Oeffentliche Seite „BEM: Einwilligung" (Link aus der Einladung).
 *
 * UX-Umbau U5d.3 (Feinplan U5, Abschnitt 4.8): Felder mit `Feld` und
 * `FELD_KLASSE` (Hilfe und Fehler am Feld), der Hinweis zum Namen am Feld,
 * ein Fehler der Schnittstelle als angesagter `Hinweis` bis zum naechsten
 * Absenden, der gewaehlte Knopf mit Ladezustand. Laden, Pruefung und
 * Absenden sind unveraendert (Charakterisierungstest
 * `bem-einwilligung-seite.test.tsx`). Text der Einwilligung (aus der
 * Vorlage), Knoepfe und Datenschutzhinweis bleiben Wort fuer Wort.
 */

import { useState, useEffect, useCallback } from "react";
import { flushSync } from "react-dom";
import { Feld } from "@/components/oeffentlich/feld";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { Button } from "@/components/ui/button";
import { Hinweis } from "@/components/ui/hinweis";
import { FELD_KLASSE } from "@/components/ui/textfeld";
import { ZeilenHinweis } from "@/components/ui/zeilen-hinweis";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { grundAusAntwort, type LinkGrund } from "@/lib/oeffentliche-links";

interface Ansprechpartner {
  id: string;
  name: string;
  funktion: string | null;
}

interface Info {
  employeeName: string;
  organizationName: string | null;
  art: string;
  artLabel: string;
  text: { titel: string; koerper: string };
  status: string;
  expired: boolean;
  erledigt: boolean;
  ansprechpartner: Ansprechpartner[];
}

type View = "laden" | "formular" | "fehler" | "fertig";
type Entscheidung = "ERTEILT" | "ABGELEHNT";

const TITEL = "BEM: Einwilligung";
const NAME_FEHLT = "Bitte geben Sie Ihren Namen an.";

export function BemEinwilligungContent({ token }: { token: string }) {
  const [info, setInfo] = useState<Info | null>(null);
  const [view, setView] = useState<View>("laden");
  const [grund, setGrund] = useState<LinkGrund>("UNBEKANNT");
  // Fehler der Schnittstelle — bis zum naechsten Absenden.
  const [message, setMessage] = useState("");
  // Hinweis zum Namen — am Feld; ebenso bis zum naechsten Absenden.
  const [nameFehler, setNameFehler] = useState("");
  const [name, setName] = useState("");
  const [ansprechpartnerId, setAnsprechpartnerId] = useState("");
  const [vpWunsch, setVpWunsch] = useState(false);
  const [vpText, setVpText] = useState("");
  const [ergebnis, setErgebnis] = useState<Entscheidung | null>(null);
  // Welche Entscheidung gerade hinausgeht (Ladezustand am gewaehlten Knopf).
  const [busy, setBusy] = useState<Entscheidung | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/bem/einwilligung/${token}`);
      if (!res.ok) {
        setGrund(await grundAusAntwort(res));
        setView("fehler");
        return;
      }
      const json = await res.json().catch(() => ({}));
      const data: Info = json.data;
      setInfo(data);
      if (data.expired) {
        setGrund("ABGELAUFEN");
        setView("fehler");
      } else if (data.erledigt) {
        setGrund("BEREITS_ABGEGEBEN");
        setView("fehler");
      } else {
        setView("formular");
      }
    } catch {
      setGrund("NETZ");
      setView("fehler");
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function submit(entscheidung: Entscheidung) {
    // Erst leeren UND zeichnen: Derselbe Hinweis noch einmal waere sonst keine
    // Aenderung — das Element bliebe stehen, und wer erneut absendet, hoerte nichts.
    flushSync(() => {
      setMessage("");
      setNameFehler("");
    });
    if (name.trim().length < 2) {
      setNameFehler(NAME_FEHLT);
      return;
    }
    setBusy(entscheidung);
    try {
      const res = await fetch(`/api/bem/einwilligung/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entscheidung,
          name: name.trim(),
          ansprechpartnerId:
            entscheidung === "ERTEILT" && ansprechpartnerId
              ? ansprechpartnerId
              : null,
          vertrauenspersonWunsch: entscheidung === "ERTEILT" ? vpWunsch : false,
          vertrauenspersonText:
            entscheidung === "ERTEILT" && vpWunsch ? vpText.trim() || null : null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error || "Die Antwort konnte nicht gespeichert werden.");
        return;
      }
      setErgebnis(entscheidung);
      setView("fertig");
    } catch {
      setMessage("Verbindungsfehler. Bitte später erneut versuchen.");
    } finally {
      setBusy(null);
    }
  }

  const erneut = () => {
    setView("laden");
    load();
  };

  if (view === "laden") return <LinkZustand titel={TITEL} art="laedt" />;

  if (view === "fehler") return <LinkZustand titel={TITEL} art="grund" grund={grund} onErneut={erneut} />;

  if (view === "fertig") {
    return (
      <LinkZustand titel={TITEL} unterzeile={info?.organizationName} art="fertig" ueberschrift="Vielen Dank">
        {ergebnis === "ERTEILT"
          ? "Ihre Zustimmung wurde gespeichert. Die Personalabteilung wird sich mit Ihnen in Verbindung setzen."
          : "Ihre Ablehnung wurde gespeichert. Ihnen entstehen dadurch keine Nachteile."}
      </LinkZustand>
    );
  }

  return (
    <FormularRahmen titel={TITEL} unterzeile={info?.organizationName} breite="schmal">
      <div className="rounded-xl bg-card px-6 py-7 ring-1 ring-hairline sm:px-8">
        {view === "formular" && info && (
          <div>
            <h1 className="mb-2 text-lg font-bold text-ink">
              {info.text.titel}
            </h1>
            <p className="text-sm text-ink">
              Guten Tag {info.employeeName}
              {info.organizationName ? ` (${info.organizationName})` : ""},
            </p>
            {info.text.koerper.split("\n").map((abs, i) =>
              abs.trim() === "" ? null : (
                <p key={i} className="mt-3 text-sm leading-relaxed text-ink">
                  {abs}
                </p>
              ),
            )}
            <p className="mt-3 text-sm text-ink">
              Bitte bestätigen Sie Ihre Entscheidung:
            </p>

            <Feld label="Ihr Name" pflicht fehler={nameFehler} className="mt-4">
              {(p) => (
                <input
                  {...p}
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={FELD_KLASSE}
                  placeholder="Vor- und Nachname"
                />
              )}
            </Feld>

            {info.art === "DURCHFUEHRUNG" && info.ansprechpartner.length > 0 && (
              <Feld
                label="Wunsch-Ansprechpartner:in (optional)"
                hilfe="Die ausgewählte Person wird informiert und kann sich mit Ihnen in Verbindung setzen."
                className="mt-4"
              >
                {(p) => (
                  <select
                    {...p}
                    value={ansprechpartnerId}
                    onChange={(e) => setAnsprechpartnerId(e.target.value)}
                    className={FELD_KLASSE}
                  >
                    <option value="">Keine Auswahl</option>
                    {info.ansprechpartner.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                        {a.funktion ? ` — ${a.funktion}` : ""}
                      </option>
                    ))}
                  </select>
                )}
              </Feld>
            )}

            {info.art === "DURCHFUEHRUNG" && (
              <div className="mt-4">
                {/* Ganze Zeile klickbar, 44 px hoch (wie die Ankreuzfelder der Elternzeit). */}
                <label className="flex min-h-11 items-start gap-3 py-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={vpWunsch}
                    onChange={(e) => setVpWunsch(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-action"
                  />
                  <span>
                    Ich wünsche die Begleitung durch eine Vertrauensperson
                    (z.&nbsp;B. Betriebsrat oder Schwerbehindertenvertretung).
                  </span>
                </label>
                {vpWunsch && (
                  <Feld label="Wunsch zur Vertrauensperson" className="mt-2">
                    {(p) => (
                      <textarea
                        {...p}
                        value={vpText}
                        onChange={(e) => setVpText(e.target.value)}
                        rows={2}
                        placeholder="Optional: Wen oder was wünschen Sie? (z. B. konkrete Person)"
                        className={FELD_KLASSE}
                      />
                    )}
                  </Feld>
                )}
              </div>
            )}

            {info.art === "DURCHFUEHRUNG" && (
              <ZeilenHinweis ton="info" className="mt-4">
                Nach Ihrer Zustimmung erhalten Sie automatisch weitere kurze
                Online-Formulare (u.&nbsp;a. zum Datenschutz), die Sie bitte
                ebenfalls bestätigen.
              </ZeilenHinweis>
            )}

            {/* Fehler der Schnittstelle — angesagt; er bleibt bis zum
                naechsten Absenden (wie vorher). */}
            {message && (
              <Hinweis ton="critical" titel="Das hat nicht geklappt" ansagen className="mt-4">
                {message}
              </Hinweis>
            )}

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              {/* Der gewaehlte Knopf zeigt den Ladezustand, der andere ist so
                  lange gesperrt (`aria-disabled`) — kein zweiter Klick.
                  `sm:flex-1`, nicht `flex-1`: Der Button hat eine feste Hoehe,
                  die Basis 0 drueckte ihn in der Spalte (Handy) zusammen. */}
              <Button
                variante="primary"
                className="sm:flex-1"
                laedt={busy === "ERTEILT"}
                aria-disabled={busy === "ABGELEHNT" || undefined}
                onClick={() => submit("ERTEILT")}
              >
                Ich stimme dem BEM zu
              </Button>
              <Button
                className="sm:flex-1"
                laedt={busy === "ABGELEHNT"}
                aria-disabled={busy === "ERTEILT" || undefined}
                onClick={() => submit("ABGELEHNT")}
              >
                Ich lehne ab
              </Button>
            </div>

            {/* Datenschutzhinweis + Kontakt (Rechtstext, Wort fuer Wort) */}
            <section
              aria-labelledby="bem-datenschutz"
              className="mt-6 border-t border-hairline pt-4 text-xs leading-relaxed text-ink-2"
            >
              <h2 id="bem-datenschutz" className="font-semibold text-ink-2">
                Datenschutzhinweis
              </h2>
              <p className="mt-1">
                Ihre Angaben werden ausschließlich zur Durchführung des BEM
                verarbeitet (§ 167 Abs. 2 SGB IX, Art. 9 DSGVO), streng vertraulich
                und getrennt von Ihrer Personalakte behandelt und nur den dafür
                freigegebenen Personen zugänglich gemacht. Die Teilnahme ist
                freiwillig; Sie können eine erteilte Einwilligung jederzeit ohne
                Nachteile widerrufen. Nach Ablauf der Aufbewahrungsfrist werden die
                BEM-Daten gelöscht. Bei Fragen wenden Sie sich bitte an Ihre
                Personalabteilung
                {info.organizationName ? ` (${info.organizationName})` : ""}.
              </p>
            </section>
          </div>
        )}
      </div>
    </FormularRahmen>
  );
}
