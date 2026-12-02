/**
 * CREDO-Linie – Zentrales Gestaltungselement
 *
 * Linke Haelfte: CREDO-Grau
 * Rechte Haelfte: 4 gleichgrosse Farbsegmente Gelb → Gruen → Rot → Blau
 *
 * Farben nur aus den Marken-Tokens `--color-credo-*` (globals.css; seit U5a
 * statt fest eingetragener Hex-Werte im `style`).
 *
 * Fuer Verwaltung immer 4 Segmente.
 * Fuer einzelne Einrichtungen: 2 Segmente in deren Primaerfarbe.
 */

interface CredoLinieProps {
  /** Hoehe der Linie in Pixeln (Standard: 4) */
  height?: number;
  /** Optional: CSS-Klassen */
  className?: string;
}

export function CredoLinie({ height = 4, className = "" }: CredoLinieProps) {
  return (
    <div
      className={`flex w-full ${className}`}
      style={{ height: `${height}px` }}
      aria-hidden="true"
    >
      <div className="flex-1 bg-credo-grau" />
      <div className="flex-[0.125] bg-credo-gelb" />
      <div className="flex-[0.125] bg-credo-gruen" />
      <div className="flex-[0.125] bg-credo-rot" />
      <div className="flex-[0.125] bg-credo-blau" />
    </div>
  );
}
