
/**
 * Kleine gemeinsame Bausteine der Onboarding-Detailseite (Altbestand).
 *
 * Aus `dashboard/[id]/detail-content.tsx` herausgeloest (UX-Umbau, Tag 0 des
 * Feinplans Onboarding, docs/module/ux-ui/onboarding-feinplan.md) — ohne
 * inhaltliche Aenderung.
 */

import type { SpurChip } from "./uebersicht-schritte";

// Helper: Sensible Daten maskieren (IBAN, SV-Nr, Steuer-ID)
function maskSensitive(value: string): string {
  if (value.length <= 4) return "****";
  return value.slice(0, 2) + "*".repeat(value.length - 4) + value.slice(-2);
}

// Helper: Section Card mit Icon und Titel
export function SectionCard({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="border-b border-border px-6 py-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
          <span dangerouslySetInnerHTML={{ __html: icon }} />
          {title}
        </h3>
      </div>
      <div className="px-6 py-4">{children}</div>
    </div>
  );
}

// =============================================
// Shared UI Components
// =============================================

export function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 transition-shadow hover:shadow-sm">
      <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-foreground">
        <span className="h-1 w-1 rounded-full bg-credo-gruen" />
        {title}
      </h3>
      {children}
    </div>
  );
}

export function FieldRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <span className="shrink-0 text-xs text-muted-foreground">{label}</span>
      <span className="text-right text-sm font-medium text-foreground">{value || "\u2014"}</span>
    </div>
  );
}

/**
 * Die beiden Spur-Chips im Kopf der Detailseite.
 *
 * Grün = abgesendet, Amber = Aufmerksamkeit (abgelaufener Link), sonst grau.
 * Die Texte kommen fertig aus `spurenChips` — die Oberflaeche formuliert
 * nichts selbst, sonst laufen Kopf und Karte „Status-Übersicht" auseinander.
 */
export function SpurenChips({ chips }: { chips: readonly SpurChip[] }) {
  return (
    <>
      {chips.map((c) => (
        <span
          key={c.key}
          data-spur={c.key}
          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
            c.ton === "fertig"
              ? "bg-credo-gruen/10 text-credo-gruen"
              : c.ton === "warnung"
                ? "bg-amber-100 text-amber-800"
                : "bg-muted text-muted-foreground"
          }`}
        >
          {c.text}
        </span>
      ))}
    </>
  );
}

export function StatusMiniCard({
  label,
  value,
  done,
  zusatz = null,
}: {
  label: string;
  value: string;
  done: boolean;
  /** Zweite, kleine Zeile — etwa der Kurzstand einer laufenden Nachforderung. */
  zusatz?: string | null;
}) {
  return (
    <div
      className={`rounded-lg border p-3 transition-colors ${done ? "border-credo-gruen/30 bg-credo-gruen/5" : "border-border bg-muted/30"}`}
      data-mini-karte={label}
    >
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className={`text-sm font-bold ${done ? "text-credo-gruen" : "text-foreground"}`}>{value}</p>
      {zusatz && (
        <p className="mt-0.5 break-words text-[11px] text-amber-800" data-zeile="kurzstand">
          {zusatz}
        </p>
      )}
    </div>
  );
}
