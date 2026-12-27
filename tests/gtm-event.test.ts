import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildEventImport } from '../scripts/generate-gtm-event.ts';
import { tags } from '../src/data/tags.ts';
import { commonParameters, trackingPlan, type EventName } from '../src/data/tracking-plan.ts';

/**
 * Import files for Tag Manager follow the measurement plan. What is published
 * in Tag Manager is checked by hand (docs/gtm-setup.md).
 */

for (const event of Object.keys(trackingPlan) as EventName[]) {
  const { tag, trigger, variable } = buildEventImport(event).containerVersion;

  test(`${event}: the file holds one GA4 event tag and no Google tag`, () => {
    assert.deepEqual(
      tag.map(({ type }) => type),
      ['gaawe'],
    );
    const value = (key: string) => tag[0]?.parameter.find((entry) => entry.key === key)?.value;
    assert.equal(value('eventName'), event);
    assert.equal(value('measurementIdOverride'), tags.ga4MeasurementId);
  });

  test(`${event}: the tag needs analytics_storage`, () => {
    assert.equal(tag[0]?.consentSettings.consentStatus, 'NEEDED');
    assert.deepEqual(
      tag[0].consentSettings.consentType.list.map(({ value }) => value),
      ['analytics_storage'],
    );
  });

  test(`${event}: the tag fires on its event and sends exactly the planned parameters`, () => {
    assert.deepEqual(tag[0]?.firingTriggerId, [trigger[0]?.triggerId]);
    assert.equal(trigger[0]?.customEventFilter[0]?.parameter[1]?.value, event);

    const table = tag[0].parameter.find(({ key }) => key === 'eventSettingsTable');
    const sent = (table && 'list' in table ? (table.list ?? []) : []).map(
      ({ map }) => map?.[0]?.value,
    );
    assert.deepEqual(sent, [
      ...Object.keys(trackingPlan[event].parameters),
      ...Object.keys(commonParameters),
    ]);
  });

  test(`${event}: every variable the tag uses exists`, () => {
    const defined = new Set(variable.map(({ name }) => name));
    for (const [, name] of JSON.stringify(tag).matchAll(/\{\{([^}]+)\}\}/g)) {
      assert.ok(defined.has(name ?? ''), `{{${name ?? ''}}} is not defined`);
    }
  });
}
