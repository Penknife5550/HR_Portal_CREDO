/**
 * Anzeigeformate der Onboarding-Detailseite.
 *
 * Aus `dashboard/[id]/detail-content.tsx` herausgeloest (UX-Umbau, Tag 0 des
 * Feinplans Onboarding, docs/module/ux-ui/onboarding-feinplan.md) — ohne
 * inhaltliche Aenderung.
 */



// =============================================
// Helper Functions
// =============================================

export function formatDate(dateStr: string | null): string {
  if (!dateStr) return "\u2014";
  return new Date(dateStr).toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatBoolean(val: boolean | null): string {
  if (val === null || val === undefined) return "\u2014";
  return val ? "Ja" : "Nein";
}

export function formatCurrency(val: number | null): string {
  if (val === null || val === undefined) return "\u2014";
  return val.toLocaleString("de-DE", { style: "currency", currency: "EUR" });
}

export function formatNumber(val: number | null, suffix?: string): string {
  if (val === null || val === undefined) return "\u2014";
  return suffix ? `${val} ${suffix}` : String(val);
}
