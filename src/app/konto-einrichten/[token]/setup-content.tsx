"use client";

/**
 * Oeffentliche Seite „Portal-Zugang einrichten" (Link aus der Kontoeinladung).
 *
 * UX-Umbau U5d.3 (Feinplan U5, Abschnitt 4.8): beide Passwortfelder mit
 * `Feld` (verknuepfte Beschriftung, Pflichtstern), die Regel fuer das
 * Passwort als Hilfe am ersten Feld, Hinweise der Pruefung am betroffenen
 * Feld, ein Fehler der Schnittstelle als angesagter `Hinweis` bis zum
 * naechsten Versuch, Knopf aus dem Baustein. Laden, Pruefung und Absenden
 * sind unveraendert (Charakterisierungstest `konto-einrichten-seite.test.tsx`).
 */

import { useState, useEffect } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { Feld } from "@/components/oeffentlich/feld";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { Button } from "@/components/ui/button";
import { Hinweis } from "@/components/ui/hinweis";
import { FELD_KLASSE } from "@/components/ui/textfeld";
import { Textverweis } from "@/components/ui/textverweis";
import { grundAusAntwort, type LinkGrund } from "@/lib/oeffentliche-links";

type Phase = "pruefen" | "formular" | "ungueltig" | "fertig";

const TITEL = "Portal-Zugang einrichten";

export function SetupContent({ token }: { token: string }) {
  const [phase, setPhase] = useState<Phase>("pruefen");
  const [grund, setGrund] = useState<LinkGrund>("UNBEKANNT");
  const [versuch, setVersuch] = useState(0);
  const [email, setEmail] = useState<string>("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  // Fehler der Schnittstelle — bis zum naechsten Versuch.
  const [err, setErr] = useState("");
  // Hinweise der Pruefung — am betroffenen Feld, ebenso bis zum naechsten Versuch.
  const [pwFehler, setPwFehler] = useState("");
  const [pw2Fehler, setPw2Fehler] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let abort = false;
    (async () => {
      try {
        const r = await fetch(`/api/auth/setup?token=${encodeURIComponent(token)}`);
        if (!r.ok) {
          const g = await grundAusAntwort(r);
          if (abort) return;
          setGrund(g);
          setPhase("ungueltig");
          return;
        }
        const j = await r.json();
        if (abort) return;
        if (j.valid) {
          setEmail(j.email || "");
          setPhase("formular");
        } else {
          setGrund("UNBEKANNT");
          setPhase("ungueltig");
        }
      } catch {
        if (abort) return;
        setGrund("NETZ");
        setPhase("ungueltig");
      }
    })();
    return () => {
      abort = true;
    };
  }, [token, versuch]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Erst leeren UND zeichnen: Derselbe Hinweis noch einmal waere sonst keine
    // Aenderung — das Element bliebe stehen, und wer erneut absendet, hoerte nichts.
    flushSync(() => {
      setErr("");
      setPwFehler("");
      setPw2Fehler("");
    });
    if (pw.length < 12) {
      setPwFehler("Das Passwort muss mindestens 12 Zeichen lang sein.");
      return;
    }
    if (!/[A-Z]/.test(pw) || !/[a-z]/.test(pw) || !/[0-9]/.test(pw)) {
      setPwFehler("Das Passwort muss Groß- und Kleinbuchstaben und Ziffern enthalten.");
      return;
    }
    if (pw !== pw2) {
      setPw2Fehler("Die Passwörter stimmen nicht überein.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password: pw }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setErr(j.error || "Das Passwort konnte nicht gesetzt werden.");
        return;
      }
      setPhase("fertig");
    } catch {
      setErr("Verbindungsfehler. Bitte erneut versuchen.");
    } finally {
      setSaving(false);
    }
  }

  const erneut = () => {
    setPhase("pruefen");
    setVersuch((v) => v + 1);
  };

  if (phase === "pruefen") return <LinkZustand titel={TITEL} art="laedt" />;

  if (phase === "ungueltig") {
    // Ein ungueltiger oder abgelaufener Einrichtungs-Link (`valid: false`) hat
    // einen eigenen Satz: Konten richtet die Ansprechperson ein, nicht nur HR.
    if (grund === "UNBEKANNT") {
      return (
        <LinkZustand titel={TITEL} art="grund" grund={grund} ueberschrift="Dieser Link ist ungültig oder abgelaufen">
          <p>Bitte wenden Sie sich an Ihre Ansprechperson, um einen neuen Link zu erhalten.</p>
          <p className="mt-4">
            <Textverweis href="/login">Zur Anmeldung</Textverweis>
          </p>
        </LinkZustand>
      );
    }
    return <LinkZustand titel={TITEL} art="grund" grund={grund} onErneut={erneut} />;
  }

  if (phase === "fertig") {
    return (
      <LinkZustand titel={TITEL} art="fertig" ueberschrift="Ihr Passwort wurde gesetzt">
        <p>Sie können sich jetzt mit Ihrer E-Mail-Adresse und dem gewählten Passwort anmelden.</p>
        <div className="mt-6">
          <Button asChild>
            <Link href="/login">Zur Anmeldung</Link>
          </Button>
        </div>
      </LinkZustand>
    );
  }

  return (
    <FormularRahmen titel={TITEL} breite="schmal">
      <div className="rounded-xl bg-card px-6 py-7 ring-1 ring-hairline sm:px-8">
        <h1 className="text-xl font-bold text-ink">Passwort festlegen</h1>
        {phase === "formular" && (
          // `noValidate`: Pflicht und Regeln prueft die Seite selbst (Hinweis am Feld).
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {email && (
              <p className="text-sm text-ink-2">
                Konto: <span className="font-medium text-ink wrap-anywhere">{email}</span>
              </p>
            )}
            {/* Fehler der Schnittstelle — angesagt; er bleibt bis zum naechsten Versuch. */}
            {err && (
              <Hinweis ton="critical" titel="Das hat nicht geklappt" ansagen>
                {err}
              </Hinweis>
            )}
            <Feld
              label="Passwort"
              pflicht
              hilfe="Mindestens 12 Zeichen, mit Groß- und Kleinbuchstaben und einer Ziffer."
              fehler={pwFehler}
            >
              {(p) => (
                <input
                  {...p}
                  type="password"
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                  autoComplete="new-password"
                  className={FELD_KLASSE}
                />
              )}
            </Feld>
            <Feld label="Passwort wiederholen" pflicht fehler={pw2Fehler}>
              {(p) => (
                <input
                  {...p}
                  type="password"
                  value={pw2}
                  onChange={(e) => setPw2(e.target.value)}
                  autoComplete="new-password"
                  className={FELD_KLASSE}
                />
              )}
            </Feld>
            {/* Waehrend des Speicherns gesperrt (`aria-disabled`); auch Enter im
                Feld loest dann kein zweites Absenden aus. */}
            <Button type="submit" variante="primary" className="w-full" laedt={saving}>
              {saving ? "Wird gespeichert…" : "Passwort einrichten"}
            </Button>
          </form>
        )}
      </div>
    </FormularRahmen>
  );
}
