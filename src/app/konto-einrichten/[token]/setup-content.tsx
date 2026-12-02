"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { Button } from "@/components/ui/button";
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
  const [err, setErr] = useState("");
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
    setErr("");
    if (pw.length < 12) {
      setErr("Das Passwort muss mindestens 12 Zeichen lang sein.");
      return;
    }
    if (!/[A-Z]/.test(pw) || !/[a-z]/.test(pw) || !/[0-9]/.test(pw)) {
      setErr("Das Passwort muss Groß- und Kleinbuchstaben und Ziffern enthalten.");
      return;
    }
    if (pw !== pw2) {
      setErr("Die Passwörter stimmen nicht überein.");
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
      <div className="rounded-xl bg-card p-8 ring-1 ring-hairline">
        <h1 className="text-xl font-bold text-foreground">Passwort festlegen</h1>
        {phase === "formular" && (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {email && (
              <p className="text-sm text-muted-foreground">
                Konto: <span className="font-medium text-foreground">{email}</span>
              </p>
            )}
            {err && (
              <div className="rounded-lg border border-credo-rot/30 bg-credo-rot/10 px-4 py-2 text-sm text-credo-rot">
                {err}
              </div>
            )}
            <div>
              <label className="text-sm font-medium text-foreground">Passwort</label>
              <input
                type="password"
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                autoComplete="new-password"
                className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">
                Passwort wiederholen
              </label>
              <input
                type="password"
                value={pw2}
                onChange={(e) => setPw2(e.target.value)}
                autoComplete="new-password"
                className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Mindestens 12 Zeichen, mit Groß- und Kleinbuchstaben und einer Ziffer.
            </p>
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-credo-blau px-5 py-2 text-sm font-semibold text-white hover:bg-credo-blau/90 disabled:opacity-50"
            >
              {saving ? "Wird gespeichert…" : "Passwort einrichten"}
            </button>
          </form>
        )}
      </div>
    </FormularRahmen>
  );
}
