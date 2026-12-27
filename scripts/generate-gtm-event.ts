/**
 * Writes an import file for Tag Manager with one event of the measurement
 * plan: its GA4 event tag, trigger and variables, taken from
 * src/data/tracking-plan.ts so the names cannot differ from the data contract.
 *
 * The file is merged into the existing workspace (docs/gtm-setup.md). It leaves
 * out the GA4 destination and the container settings: replacing the destination
 * with an imported Google tag would switch those settings off for GA4.
 *
 * Run: `npm run gtm:event -- web_vitals`.
 */
import { writeFileSync } from 'node:fs';
import { tags } from '../src/data/tags.ts';
import { commonParameters, trackingPlan, type EventName } from '../src/data/tracking-plan.ts';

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

/** The tag also requires consent itself, on top of the site's own block (ADR-0002). */
const consentSettings = {
  consentStatus: 'NEEDED',
  consentType: { type: 'LIST', list: [{ type: 'TEMPLATE', value: 'analytics_storage' }] },
};

export function buildEventImport(event: EventName) {
  const parameterNames = [
    ...Object.keys(trackingPlan[event].parameters),
    ...Object.keys(commonParameters),
  ];
  const triggerId = '100';

  return {
    exportFormatVersion: 2,
    containerVersion: {
      ...ids,
      containerVersionId: '0',
      name: event,
      description: 'Generated from src/data/tracking-plan.ts (npm run gtm:event).',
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
          name: `GA4 event - ${event}`,
          type: 'gaawe',
          parameter: [
            { type: 'BOOLEAN', key: 'sendEcommerceData', value: 'false' },
            text('eventName', event),
            text('measurementIdOverride', tags.ga4MeasurementId),
            table(
              'eventSettingsTable',
              parameterNames.map((name) => [name, `{{${variableName(name)}}}`] as const),
            ),
          ],
          firingTriggerId: [triggerId],
          tagFiringOption: 'ONCE_PER_EVENT',
          consentSettings,
        },
      ],
      trigger: [
        {
          ...ids,
          triggerId,
          name: `Event - ${event}`,
          type: 'CUSTOM_EVENT',
          customEventFilter: [
            { type: 'EQUALS', parameter: [text('arg0', '{{_event}}'), text('arg1', event)] },
          ],
        },
      ],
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
  const event = process.argv[2] ?? '';
  if (!Object.hasOwn(trackingPlan, event)) {
    throw new Error(`Name one event of the plan: ${Object.keys(trackingPlan).join(', ')}.`);
  }
  const file = `gtm-event-${event}.json`;
  writeFileSync(file, `${JSON.stringify(buildEventImport(event as EventName), null, 2)}\n`);
  console.log(`Written ${file}. Merge it into the existing workspace (docs/gtm-setup.md).`);
}
