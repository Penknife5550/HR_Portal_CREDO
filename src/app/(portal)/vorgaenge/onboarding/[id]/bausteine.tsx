
/**
 * Kleine gemeinsame Bausteine der Onboarding-Detailseite (Altbestand).
 *
 * Aus `dashboard/[id]/detail-content.tsx` herausgeloest (UX-Umbau, Tag 0 des
 * Feinplans Onboarding, docs/module/ux-ui/onboarding-feinplan.md) — ohne
 * inhaltliche Aenderung.
 */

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

export function FieldRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <span className="shrink-0 text-xs text-muted-foreground">{label}</span>
      <span className="text-right text-sm font-medium text-foreground">{value || "\u2014"}</span>
    </div>
  );
}
