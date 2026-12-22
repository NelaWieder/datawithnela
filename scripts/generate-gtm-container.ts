/**
 * Writes docs/gtm-container.json: the whole GTM container, in the format of
 * Tag Manager's own export, ready for Admin › Import Container.
 *
 * It is generated from src/data/tracking-plan.ts, so the tags cannot drift
 * from the data contract: one Google tag, and one GA4 event tag with its
 * trigger per event of the plan. tests/gtm-container.test.ts fails when the
 * file is out of date. Import it as described in docs/gtm-setup.md.
 *
 * Run after changing the plan: `npm run gtm:container`.
 */
import { writeFileSync } from 'node:fs';
import { tags } from '../src/data/tags.ts';
import { commonParameters, trackingPlan } from '../src/data/tracking-plan.ts';

export const CONTAINER_FILE = new URL('../docs/gtm-container.json', import.meta.url);

/** Tag Manager's built-in trigger "Initialization - All Pages". */
const INITIALIZATION_TRIGGER = '2147479573';

/** 395 days in seconds: the 13 months stated in src/data/vendors.ts. */
const COOKIE_LIFETIME_SECONDS = 395 * 24 * 60 * 60;

// Import assigns the real account and container, so the file needs no IDs from Nela's account.
const ids = { accountId: '0', containerId: '0' };

interface Parameter {
  type: 'TEMPLATE' | 'BOOLEAN' | 'INTEGER' | 'LIST' | 'MAP';
  key?: string;
  value?: string;
  list?: Parameter[];
  map?: Parameter[];
}

const text = (key: string, value: string): Parameter => ({ type: 'TEMPLATE', key, value });

/** A name-value table as Tag Manager stores it. */
const table = (key: string, rows: readonly (readonly [string, string])[]): Parameter => ({
  type: 'LIST',
  key,
  list: rows.map(([name, value]) => ({
    type: 'MAP',
    map: [text('parameter', name), text('parameterValue', value)],
  })),
});

const variableName = (parameter: string): string => `DLV - ${parameter}`;

/** Every tag also requires consent itself, on top of the site's own block (ADR-0002). */
const consentSettings = {
  consentStatus: 'NEEDED',
  consentType: { type: 'LIST', list: [{ type: 'TEMPLATE', value: 'analytics_storage' }] },
};

export function buildContainer() {
  const events = Object.entries(trackingPlan).map(([name, { parameters }]) => ({
    name,
    parameters: [...Object.keys(parameters), ...Object.keys(commonParameters)],
  }));
  const parameterNames = [...new Set(events.flatMap(({ parameters }) => parameters))];
  const triggerId = (index: number): string => String(100 + index);

  return {
    exportFormatVersion: 2,
    containerVersion: {
      ...ids,
      containerVersionId: '0',
      name: 'GA4 and the measurement plan',
      description: 'Generated from src/data/tracking-plan.ts (npm run gtm:container).',
      container: {
        ...ids,
        name: 'datawithnela.com',
        publicId: tags.gtmContainerId,
        usageContext: ['WEB'],
      },
      tag: [
        {
          ...ids,
          tagId: '1',
          name: 'Google tag - GA4',
          type: 'googtag',
          parameter: [
            text('tagId', tags.ga4MeasurementId),
            table('configSettingsTable', [
              ['cookie_expires', String(COOKIE_LIFETIME_SECONDS)],
              ['allow_google_signals', 'false'],
              ['allow_ad_personalization_signals', 'false'],
            ]),
          ],
          firingTriggerId: [INITIALIZATION_TRIGGER],
          tagFiringOption: 'ONCE_PER_EVENT',
          consentSettings,
        },
        ...events.map((event, index) => ({
          ...ids,
          tagId: String(2 + index),
          name: `GA4 event - ${event.name}`,
          type: 'gaawe',
          parameter: [
            { type: 'BOOLEAN', key: 'sendEcommerceData', value: 'false' },
            text('eventName', event.name),
            text('measurementIdOverride', tags.ga4MeasurementId),
            table(
              'eventSettingsTable',
              event.parameters.map((name) => [name, `{{${variableName(name)}}}`] as const),
            ),
          ],
          firingTriggerId: [triggerId(index)],
          tagFiringOption: 'ONCE_PER_EVENT',
          consentSettings,
        })),
      ],
      trigger: events.map(({ name }, index) => ({
        ...ids,
        triggerId: triggerId(index),
        name: `Event - ${name}`,
        type: 'CUSTOM_EVENT',
        customEventFilter: [
          { type: 'EQUALS', parameter: [text('arg0', '{{_event}}'), text('arg1', name)] },
        ],
      })),
      variable: parameterNames.map((name, index) => ({
        ...ids,
        variableId: String(200 + index),
        name: variableName(name),
        type: 'v',
        parameter: [
          { type: 'INTEGER', key: 'dataLayerVersion', value: '2' },
          { type: 'BOOLEAN', key: 'setDefaultValue', value: 'false' },
          text('name', name),
        ],
      })),
    },
  };
}

if (import.meta.main) {
  writeFileSync(CONTAINER_FILE, `${JSON.stringify(buildContainer(), null, 2)}\n`);
  console.log('Written docs/gtm-container.json. Import it in Tag Manager (docs/gtm-setup.md).');
}
