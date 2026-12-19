import type { EventName, EventParameters } from '../data/tracking-plan';
import { pushToDataLayer } from './gtm';

/**
 * The only way site code sends an analytics event (CLAUDE.md, section 5). The
 * event name and parameters are typed from src/data/tracking-plan.ts, so an
 * event outside the data contract does not compile. Without consent to
 * Statistics GTM is not loaded and the call does nothing.
 */
export function track<Name extends EventName>(
  event: Name,
  parameters: EventParameters<Name>,
): void {
  const root = document.documentElement;
  const chosen = root.dataset.theme;
  const theme =
    chosen === 'light' || chosen === 'dark'
      ? chosen
      : matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
  pushToDataLayer({
    event,
    ...parameters,
    page_language: root.lang === 'pl' ? 'pl' : 'en',
    theme_mode: theme,
  });
}
