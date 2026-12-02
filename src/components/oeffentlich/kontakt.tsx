"use client";

/**
 * Antwortadresse der Personalabteilung fuer die oeffentlichen Seiten (U5a).
 *
 * Die Einstiegsseiten sind Client-Komponenten; die Adresse liest ein duennes
 * Server-Layout je Route (`kontakt-layout.tsx`) und reicht sie hierueber an
 * `LinkZustand` weiter. Ohne Anbieter (Tests, Musterseite) ist sie leer.
 */
import { createContext, useContext, type ReactNode } from "react";

const KontaktKontext = createContext("");

export function KontaktAnbieter({ kontakt, children }: { kontakt: string; children: ReactNode }) {
  return <KontaktKontext.Provider value={kontakt}>{children}</KontaktKontext.Provider>;
}

export function useKontakt(): string {
  return useContext(KontaktKontext);
}
