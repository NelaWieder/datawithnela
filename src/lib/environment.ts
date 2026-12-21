/**
 * Pull request previews run on *.workers.dev (ADR-0011). They must never send
 * data to the production GA4 property or Mouseflow project, so the loaders
 * check the host before adding a third-party script.
 */
export function isPreviewHost(hostname: string): boolean {
  return hostname === 'workers.dev' || hostname.endsWith('.workers.dev');
}
