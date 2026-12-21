/**
 * Mouseflow session recordings and heatmaps (ADR-0001, ADR-0006). The script is
 * loaded only after consent to the Recordings category: consent to Statistics
 * alone never loads it. Withdrawing consent ends the recording at once, removes
 * Mouseflow's cookies, and the next page loads nothing.
 */

import { isPreviewHost } from './environment';

declare global {
  interface Window {
    _mfq?: unknown[];
    mouseflow?: { stopSession?: () => void };
  }
}

export const MOUSEFLOW_ORIGIN = 'https://cdn.mouseflow.com';

export function isMouseflowLoaded(): boolean {
  return document.querySelector(`script[src^="${MOUSEFLOW_ORIGIN}/"]`) !== null;
}

export function loadMouseflow(projectId: string): void {
  if (isMouseflowLoaded() || isPreviewHost(location.hostname)) return;
  window._mfq ??= [];
  const script = document.createElement('script');
  script.defer = true;
  script.src = `${MOUSEFLOW_ORIGIN}/projects/${encodeURIComponent(projectId)}.js`;
  document.head.append(script);
}

/** Ends the recording on this page and removes Mouseflow's cookies (mf_*). */
export function stopMouseflow(): void {
  window.mouseflow?.stopSession?.();
  const names = document.cookie
    .split(';')
    .map((cookie) => cookie.split('=')[0]?.trim() ?? '')
    .filter((name) => name.startsWith('mf_'));
  const domain = location.hostname.split('.').slice(-2).join('.');
  for (const name of names) {
    document.cookie = `${name}=; Max-Age=0; path=/`;
    document.cookie = `${name}=; Max-Age=0; path=/; domain=.${domain}`;
  }
}
