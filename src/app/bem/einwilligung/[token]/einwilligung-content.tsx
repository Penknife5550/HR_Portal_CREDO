"use client";

import { useState, useEffect, useCallback } from "react";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { Button } from "@/components/ui/button";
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

const TITEL = "BEM: Einwilligung";

export function BemEinwilligungContent({ token }: { token: string }) {
  const [info, setInfo] = useState<Info | null>(null);
  const [view, setView] = useState<View>("laden");
  const [grund, setGrund] = useState<LinkGrund>("UNBEKANNT");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [ansprechpartnerId, setAnsprechpartnerId] = useState("");
  const [vpWunsch, setVpWunsch] = useState(false);
  const [vpText, setVpText] = useState("");
  const [ergebnis, setErgebnis] = useState<"ERTEILT" | "ABGELEHNT" | null>(null);
  const [busy, setBusy] = useState(false);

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

  async function submit(entscheidung: "ERTEILT" | "ABGELEHNT") {
    if (name.trim().length < 2) {
      setMessage("Bitte geben Sie Ihren Namen an.");
      return;
    }
    setBusy(true);
    setMessage("");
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
      setBusy(false);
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

            <label className="mt-4 block text-sm font-medium text-ink">
              Ihr Name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-ink-2 bg-card px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action"
                placeholder="Vor- und Nachname"
              />
            </label>

            {info.art === "DURCHFUEHRUNG" && info.ansprechpartner.length > 0 && (
              <label className="mt-4 block text-sm font-medium text-ink">
                Wunsch-Ansprechpartner:in (optional)
                <select
                  value={ansprechpartnerId}
                  onChange={(e) => setAnsprechpartnerId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-ink-2 bg-card px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action"
                >
                  <option value="">Keine Auswahl</option>
                  {info.ansprechpartner.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                      {a.funktion ? ` — ${a.funktion}` : ""}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-xs text-ink-2">
                  Die ausgewählte Person wird informiert und kann sich mit Ihnen in
                  Verbindung setzen.
                </span>
              </label>
            )}

            {info.art === "DURCHFUEHRUNG" && (
              <div className="mt-4">
                <label className="flex items-start gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={vpWunsch}
                    onChange={(e) => setVpWunsch(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    Ich wünsche die Begleitung durch eine Vertrauensperson
                    (z.&nbsp;B. Betriebsrat oder Schwerbehindertenvertretung).
                  </span>
                </label>
                {vpWunsch && (
                  <textarea
                    value={vpText}
                    onChange={(e) => setVpText(e.target.value)}
                    rows={2}
                    placeholder="Optional: Wen oder was wünschen Sie? (z. B. konkrete Person)"
                    className="mt-2 w-full rounded-lg border border-ink-2 bg-card px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action"
                  />
                )}
              </div>
            )}

            {info.art === "DURCHFUEHRUNG" && (
              <p className="mt-4 rounded-lg bg-info-soft px-3 py-2 text-xs text-ink-2">
                Nach Ihrer Zustimmung erhalten Sie automatisch weitere kurze
                Online-Formulare (u.&nbsp;a. zum Datenschutz), die Sie bitte
                ebenfalls bestätigen.
              </p>
            )}

            {message && (
              <p className="mt-3 text-sm text-critical">{message}</p>
            )}

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              {/* Knoepfe aus dem Baustein (E1: Interaktion nur in `action`,
                  keine Markenfarbe, kein opacity). Gesperrt waehrend des
                  Sendens ueber `aria-disabled` — kein zweiter Klick. */}
              <Button
                variante="primary"
                className="flex-1"
                aria-disabled={busy || undefined}
                onClick={() => submit("ERTEILT")}
              >
                Ich stimme dem BEM zu
              </Button>
              <Button
                className="flex-1"
                aria-disabled={busy || undefined}
                onClick={() => submit("ABGELEHNT")}
              >
                Ich lehne ab
              </Button>
            </div>

            {/* Datenschutzhinweis + Kontakt */}
            <div className="mt-6 border-t border-hairline pt-4 text-xs leading-relaxed text-ink-2">
              <p className="font-medium text-ink-2">Datenschutzhinweis</p>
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
            </div>
          </div>
        )}
      </div>
    </FormularRahmen>
  );
}
