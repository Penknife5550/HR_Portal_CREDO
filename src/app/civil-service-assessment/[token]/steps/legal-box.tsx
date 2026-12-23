/**
 * LegalBox — Rechtsgrundlagen eines Schritts der Beurteilung.
 *
 * Seit U5d.4 ein `Hinweis` (Ton `info`, Symbol Waage) statt der blauen Box
 * mit eigenem Inline-Symbol. Die Texte kommen unveraendert und Wort fuer
 * Wort aus `src/lib/legal-references.ts`; nur das Aussehen steht in Tokens.
 */

import { Scale } from "lucide-react";
import { Hinweis } from "@/components/ui/hinweis";
import { getLegalReferences } from "@/lib/legal-references";

interface Props {
  /** Schlüssel-Liste aus LEGAL_REFERENCES (z.B. ["BRL_8_3", "BRL_4_10"]). */
  references: string[];
  /** Optionale Einleitung über den Verweisen. */
  intro?: string;
}

export function LegalBox({ references, intro }: Props) {
  const refs = getLegalReferences(...references);
  if (refs.length === 0) return null;

  return (
    <Hinweis ton="info" titel="Rechtsgrundlage" symbol={Scale}>
      {intro && <p className="mb-3">{intro}</p>}
      <ul className="space-y-2">
        {refs.map((ref) => (
          <li key={ref.key} className="flex items-start gap-2">
            {/* Kurzzeichen als neutrales Kaestchen — ein Verweis ist kein Zustand */}
            <span className="inline-flex shrink-0 rounded bg-card px-1.5 py-0.5 text-2xs font-semibold text-ink ring-1 ring-inset ring-hairline">
              {ref.shortLabel}
            </span>
            <span className="min-w-0">
              <strong className="font-semibold">{ref.title}</strong>
              <br />
              <span>{ref.summary}</span>
            </span>
          </li>
        ))}
      </ul>
    </Hinweis>
  );
}
