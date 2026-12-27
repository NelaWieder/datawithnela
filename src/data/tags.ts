/**
 * IDs of the tag containers the site loads after consent. They are public by
 * nature: every visitor's browser sees them in the request URL.
 *
 * The placeholder lets the code, the policy and the tests be finished before
 * the accounts exist. scripts/check-release-config.ts stops a deployment while
 * it is still here, so a placeholder can never go live.
 */
export const GTM_PLACEHOLDER = 'GTM-XXXXXXX';
export const MOUSEFLOW_PLACEHOLDER = '00000000-0000-0000-0000-000000000000';

export const tags = {
  /** Google Tag Manager web container; it holds the GA4 tags (docs/gtm-setup.md). */
  gtmContainerId: 'GTM-PKWPN25W' as string,
  /** GA4 web data stream; GTM sends to it, and the site uses it to stop GA4 after a withdrawal. */
  ga4MeasurementId: 'G-GG09Z8NY0X' as string,
  /** Mouseflow project (website) ID for session recordings (ADR-0006, docs/mouseflow-setup.md). */
  mouseflowProjectId: '10ee159d-70dc-433b-b534-02891fc90feb' as string,
};
