/**
 * Where a theme the visitor chose is kept (ADR-0008).
 *
 * Without any choice the site follows the system setting through CSS and
 * stores nothing. A manual choice lasts for the visit in sessionStorage, which
 * needs no consent (WP29 Opinion 04/2012, section 3.6). It is kept between
 * visits in localStorage only with consent to Preferences.
 */
export type Theme = 'light' | 'dark';

/** The storage key, in both sessionStorage and localStorage (listed in vendors.ts). */
export const THEME_KEY = 'theme';

function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark';
}

/** Stores a manual choice for this visit and, with consent, across visits. */
export function storeTheme(theme: Theme, persist: boolean): void {
  try {
    sessionStorage.setItem(THEME_KEY, theme);
    if (persist) localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage unavailable: the theme still changes for this page view.
  }
}

/**
 * Applies a consent decision to the stored theme: a granted Preferences
 * consent keeps the current manual choice across visits, a refusal or
 * withdrawal removes it from localStorage at once.
 */
export function applyThemeConsent(preferences: boolean): void {
  try {
    if (!preferences) {
      localStorage.removeItem(THEME_KEY);
      return;
    }
    const chosen = document.documentElement.dataset.theme;
    if (isTheme(chosen) && sessionStorage.getItem(THEME_KEY) === chosen) {
      localStorage.setItem(THEME_KEY, chosen);
    }
  } catch {
    // Storage unavailable: nothing to keep or remove.
  }
}
