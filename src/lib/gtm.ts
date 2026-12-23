/**
 * Google Tag Manager in Consent Mode v2 Basic (ADR-0002): GTM is loaded only
 * after consent to Statistics, and the first consent command it sees already
 * carries the visitor's choice. Advertising signals are always denied.
 */

import { tags } from '../data/tags';
import { isPreviewHost } from './environment';

type DataLayerMessage = Record<string, unknown> | IArguments;

declare global {
  interface Window {
    dataLayer?: DataLayerMessage[];
    /** Google's switch: while true, the Google tag sends nothing and sets no cookies. */
    [gaDisable: `ga-disable-${string}`]: boolean | undefined;
  }
}

const GTM_ORIGIN = 'https://www.googletagmanager.com';
const ADVERTISING_DENIED = {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
} as const;

/**
 * Settings for every Google tag on the page. They are given here, before GTM
 * loads, because the container already carries the GA4 destination. In a test
 * with the live container, Google ignored a later configuration of it.
 */
const GOOGLE_TAG_SETTINGS = {
  /** 395 days in seconds: the 13 months stated in vendors.ts, not Google's default of two years. */
  cookie_expires: 395 * 24 * 60 * 60,
  allow_google_signals: false,
  allow_ad_personalization_signals: false,
};

function dataLayer(): DataLayerMessage[] {
  window.dataLayer ??= [];
  return window.dataLayer;
}

/**
 * The gtag() command format. GTM recognises consent commands only when they
 * are pushed as an `arguments` object, not as an array.
 */
function gtag(command: 'set', settings: Record<string, string | number | boolean>): void;
function gtag(
  command: 'consent',
  action: 'default' | 'update',
  state: Record<string, string>,
): void;
function gtag(): void {
  // eslint-disable-next-line prefer-rest-params -- GTM requires the arguments object itself.
  dataLayer().push(arguments);
}

export function isGtmLoaded(): boolean {
  return document.querySelector(`script[src^="${GTM_ORIGIN}/gtm.js"]`) !== null;
}

export function loadGtm(containerId: string): void {
  if (isGtmLoaded() || isPreviewHost(location.hostname)) return;
  gtag('consent', 'default', { analytics_storage: 'granted', ...ADVERTISING_DENIED });
  gtag('set', GOOGLE_TAG_SETTINGS);
  dataLayer().push({ 'gtm.start': Date.now(), event: 'gtm.js' });

  const script = document.createElement('script');
  script.async = true;
  script.src = `${GTM_ORIGIN}/gtm.js?id=${encodeURIComponent(containerId)}`;
  document.head.append(script);
}

const GA_DISABLE = `ga-disable-${tags.ga4MeasurementId}` as const;

/**
 * Tells tags already running on this page that consent changed.
 *
 * A consent update alone is not enough: with analytics_storage denied, a GA4
 * tag that is already running keeps sending pings without cookies. Google's
 * ga-disable switch stops it from collecting anything more, and it is set first
 * so the update itself sends nothing either. An event already waiting in GA4's
 * batch still goes out a few seconds later (ADR-0002).
 */
export function updateGtmConsent(statistics: boolean): void {
  if (!isGtmLoaded()) return;
  window[GA_DISABLE] = !statistics;
  gtag('consent', 'update', {
    analytics_storage: statistics ? 'granted' : 'denied',
    ...ADVERTISING_DENIED,
  });
  dataLayer().push({ event: 'consent_update', consent_statistics: statistics });
}

/** Pushes a message only while GTM runs with consent, so nothing queues up without it. */
export function pushToDataLayer(message: Record<string, unknown>): void {
  if (isGtmLoaded() && window[GA_DISABLE] !== true) dataLayer().push(message);
}

/**
 * Removes GA4's first-party cookies after consent is withdrawn. GA4 sets them
 * on the registrable domain (.datawithnela.com), so both forms are cleared.
 */
export function deleteAnalyticsCookies(): void {
  const names = document.cookie
    .split(';')
    .map((cookie) => cookie.split('=')[0]?.trim() ?? '')
    .filter((name) => name === '_ga' || name.startsWith('_ga_'));
  const domain = location.hostname.split('.').slice(-2).join('.');
  for (const name of names) {
    document.cookie = `${name}=; Max-Age=0; path=/`;
    document.cookie = `${name}=; Max-Age=0; path=/; domain=.${domain}`;
  }
}
