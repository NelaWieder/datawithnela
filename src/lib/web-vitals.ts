/**
 * Core Web Vitals from real visits (ADR-0013), sent to GA4 as `web_vitals`
 * events of the tracking plan. The library is a separate file of this site,
 * downloaded only after consent to Statistics, so other visitors never load it.
 */
import type { CLSMetric, INPMetric, LCPMetric } from 'web-vitals';
import { isGtmLoaded } from './gtm';
import { track } from './track';

let started = false;

function report({ name, value, rating, id }: CLSMetric | INPMetric | LCPMetric): void {
  track('web_vitals', {
    metric_name: name,
    // CLS is a small fraction; LCP and INP are whole milliseconds.
    metric_value: name === 'CLS' ? Math.round(value * 10_000) / 10_000 : Math.round(value),
    metric_rating: rating,
    metric_id: id,
  });
}

/** Starts measuring this page, once. Without GTM (no consent, a preview) it does nothing. */
export function measureWebVitals(): void {
  if (started || !isGtmLoaded()) return;
  started = true;
  import('web-vitals')
    .then(({ onCLS, onINP, onLCP }) => {
      onLCP(report);
      onINP(report);
      onCLS(report);
    })
    // A blocked or failed download only means no speed data for this page.
    .catch(() => undefined);
}
