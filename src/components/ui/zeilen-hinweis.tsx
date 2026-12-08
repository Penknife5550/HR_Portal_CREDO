/**
 * Zeilenhinweis (UX-Umbau „Klarer Weg", Feinplan Onboarding Tag 7)
 *
 * EINE kurze Aussage in einer Listenzeile, unter einer Stelle oder ueber den
 * Zeilen einer `Gruppe`: Symbol + ein Satz, optional ein kleiner Knopf dahinter.
 *
 *   <ZeilenHinweis ton="critical">Früheste Fälligkeit 24.07.2027 – Stelle noch nicht informiert</ZeilenHinweis>
 *
 * Abgrenzung zum `Hinweis`: Der ist ein Kasten mit Titel ueber der Arbeit einer
 * Seite; der Zeilenhinweis steht IN einer Zeile, ohne Titel und ohne getoente
 * Flaeche. Mehrere getoente Flaechen uebereinander (Zeile, Sonderzeile,
 * Hinweis) drueckten den Kontrast unter 4,5:1 (Durchsicht 15.10.2026).
 *
 * Regeln:
 *   - Text immer in `ink` auf der Flaeche der Zeile; den Ton traegt das Symbol,
 *     mit eigener Form je Ton (nicht nur Farbe). Die Aussage steht im Text.
 *   - `ton` nur `critical`/`wait`/`info` — Erledigtes braucht keinen Hinweis.
 *   - Der Hinweis wird nicht angesagt. Was nach einer Aktion erscheint, sagt eine
 *     Live-Region an, die schon vorher dasteht (siehe Abteilungskarte).
 *   - `ZEILEN_HINWEIS_TOENE` ist die EINE Quelle der Farben; der Kontrasttest
 *     liest sie von hier.
 */
import type { HTMLAttributes, ReactNode } from "react";
import { AlertCircle, Clock, Info, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type ZeilenHinweisTon = "critical" | "wait" | "info";

/** Symbol und Farben je Ton (auf `card` bzw. `surface`). */
export const ZEILEN_HINWEIS_TOENE: Record<ZeilenHinweisTon, { symbol: LucideIcon; farbe: string; text: string }> = {
  critical: { symbol: AlertCircle, farbe: "text-critical", text: "text-ink" },
  wait: { symbol: Clock, farbe: "text-wait", text: "text-ink" },
  info: { symbol: Info, farbe: "text-info", text: "text-ink" },
};

export interface ZeilenHinweisProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  ton: ZeilenHinweisTon;
  children: ReactNode;
  /** Hoechstens ein kleiner Knopf oder Verweis hinter dem Text. */
  aktion?: ReactNode;
}

export function ZeilenHinweis({ ton, children, aktion, className, ...rest }: ZeilenHinweisProps) {
  const { symbol: Symbol, farbe, text } = ZEILEN_HINWEIS_TOENE[ton];
  return (
    <div className={cn("flex items-start gap-2 text-xs", text, className)} data-ton={ton} {...rest}>
      <Symbol aria-hidden="true" className={cn("mt-px h-3.5 w-3.5 shrink-0", farbe)} />
      <p className="min-w-0 flex-1 wrap-break-word">
        {children}
        {aktion && <> {aktion}</>}
      </p>
    </div>
  );
}
