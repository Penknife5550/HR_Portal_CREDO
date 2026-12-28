"use client";

/**
 * Fehler beim Laden der Pruefseite (U5d.4, Entscheidung F13), etwa wenn die
 * Datenbank nicht erreichbar ist: Zustand „Seite nicht erreichbar“ im Rahmen
 * der Link-Seiten statt der allgemeinen Fehlerseite, mit der Antwortadresse der
 * Personalabteilung (Layout des Segments) und „Erneut versuchen“.
 *
 * „Erneut versuchen“ holt die Seite neu vom Server (`router.refresh()`) und
 * setzt die Fehlergrenze zurueck (`reset()`), beides in EINEM Uebergang:
 * `reset()` allein zeichnete nur die zwischengespeicherte, gescheiterte
 * Server-Antwort neu — der Fehler kaeme sofort wieder.
 *
 * In die Konsole schreibt die Seite nichts; der Server hat den Fehler schon.
 */
import { startTransition } from "react";
import { useRouter } from "next/navigation";
import { LinkZustand } from "@/components/oeffentlich/link-zustand";
import { PRUEFSEITE_TITEL } from "./texte";

export default function PruefseiteFehler({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();

  function erneut() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return <LinkZustand titel={PRUEFSEITE_TITEL} art="grund" grund="NETZ" onErneut={erneut} />;
}
