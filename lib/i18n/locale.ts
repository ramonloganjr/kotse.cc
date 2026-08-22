/**
 * Display locale resolution.
 *
 * Formatting must be identical on the server and on the first client render, so every
 * formatter defaults to a fixed locale. The UI upgrades to the visitor's own locale after
 * hydration through `useDisplayLocale`, which avoids a hydration mismatch while still giving
 * an Indian visitor lakh/crore grouping and a German visitor dot separators.
 */
export const DEFAULT_DISPLAY_LOCALE = "en-AE";

export function resolveBrowserLocale(): string {
  if (typeof navigator === "undefined") return DEFAULT_DISPLAY_LOCALE;
  const candidate = navigator.languages?.[0] ?? navigator.language;
  if (!candidate) return DEFAULT_DISPLAY_LOCALE;
  try {
    // Reject anything Intl cannot canonicalize rather than letting it throw during a render.
    return Intl.NumberFormat.supportedLocalesOf([candidate]).length > 0
      ? candidate
      : DEFAULT_DISPLAY_LOCALE;
  } catch {
    return DEFAULT_DISPLAY_LOCALE;
  }
}
