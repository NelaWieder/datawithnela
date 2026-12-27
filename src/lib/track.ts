import { isCountedFirstParty, type EventName, type EventParameters } from '../data/tracking-plan';
import { sendFirstPartyEvent, sendFirstPartyPageView } from './first-party';
import { pushToDataLayer } from './gtm';

/** Parameters added to every event, from commonParameters in the tracking plan. */
function commonValues(): { page_language: 'pl' | 'en'; theme_mode: 'light' | 'dark' } {
  const root = document.documentElement;
  const chosen = root.dataset.theme;
  const theme =
    chosen === 'light' || chosen === 'dark'
      ? chosen
      : matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
  return { page_language: root.lang === 'pl' ? 'pl' : 'en', theme_mode: theme };
}

/**
 * The only way site code sends an analytics event (CLAUDE.md, section 5). The
 * event name and parameters are typed from src/data/tracking-plan.ts, so an
 * event outside the data contract does not compile. Without consent to
 * Statistics GTM is not loaded and the call does nothing. The same event also
 * goes to the first-party statistics (src/lib/first-party.ts), unless the plan
 * marks it as GA4 only.
 */
export function track<Name extends EventName>(
  event: Name,
  parameters: EventParameters<Name>,
): void {
  const message = { ...parameters, ...commonValues() };
  pushToDataLayer({ event, ...message });
  if (isCountedFirstParty(event)) sendFirstPartyEvent(event, message);
}

/**
 * Counts the page view in the first-party statistics. GA4 counts it on its own
 * (Enhanced Measurement), so it is not pushed to the dataLayer.
 */
export function trackPageView(): void {
  sendFirstPartyPageView(commonValues());
}
