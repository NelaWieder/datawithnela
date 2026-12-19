import { readConsent } from './consent';
import { isGtmLoaded } from './gtm';

/**
 * First-party statistics (ADR-0009): the same events as GA4, sent to this
 * site's own Worker, which keeps only daily counts. Like GA4, they are sent
 * only with consent to Statistics: GTM runs only after that consent, and the
 * stored decision is read again before each event, so a withdrawal on this
 * page stops them at once.
 */

const ENDPOINT = '/api/events';

let pageViewSent = false;

function allowed(): boolean {
  return isGtmLoaded() && readConsent()?.statistics === true;
}

export function sendFirstPartyEvent(event: string, parameters: Record<string, string>): void {
  if (!allowed()) return;
  // keepalive lets the request finish when the visitor leaves the page.
  // Failures are ignored: statistics never get in the visitor's way.
  void fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event, path: location.pathname, parameters }),
    keepalive: true,
  }).catch(() => undefined);
}

/** Counts the current page once, when Statistics are allowed on it. */
export function sendFirstPartyPageView(parameters: Record<string, string>): void {
  if (pageViewSent || !allowed()) return;
  pageViewSent = true;
  sendFirstPartyEvent('page_view', parameters);
}
