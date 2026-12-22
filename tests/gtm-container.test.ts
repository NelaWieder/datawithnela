import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildContainer, CONTAINER_FILE } from '../scripts/generate-gtm-container.ts';
import { tags } from '../src/data/tags.ts';
import { commonParameters, trackingPlan } from '../src/data/tracking-plan.ts';

/**
 * The GTM container in docs/gtm-container.json follows the measurement plan.
 * What is published in Tag Manager is checked by hand (docs/gtm-setup.md).
 */

const { containerVersion } = buildContainer();

test('the container file is up to date with the measurement plan', () => {
  assert.deepEqual(
    JSON.parse(readFileSync(CONTAINER_FILE, 'utf8')),
    JSON.parse(JSON.stringify(buildContainer())),
    'Run `npm run gtm:container`, commit the file and import it in Tag Manager.',
  );
});

test('it holds only the Google tag and one GA4 tag per event of the plan', () => {
  const [googleTag, ...eventTags] = containerVersion.tag;
  assert.equal(googleTag?.type, 'googtag');
  assert.equal(googleTag.parameter[0]?.value, tags.ga4MeasurementId);
  assert.deepEqual(
    eventTags.map((tag) => tag.parameter.find(({ key }) => key === 'eventName')?.value),
    Object.keys(trackingPlan),
  );
  assert.ok(eventTags.every((tag) => tag.type === 'gaawe'));
});

test('every tag needs analytics_storage, and advertising features are off', () => {
  for (const tag of containerVersion.tag) {
    assert.equal(tag.consentSettings.consentStatus, 'NEEDED');
    assert.deepEqual(
      tag.consentSettings.consentType.list.map(({ value }) => value),
      ['analytics_storage'],
    );
  }
  const settings = JSON.stringify(containerVersion.tag[0]?.parameter);
  assert.match(settings, /"allow_google_signals"\},\{[^}]*"value":"false"/);
  assert.match(settings, /"allow_ad_personalization_signals"\},\{[^}]*"value":"false"/);
});

test('each event tag fires on its own event and sends exactly the planned parameters', () => {
  for (const tag of containerVersion.tag.slice(1)) {
    const event = tag.parameter.find(({ key }) => key === 'eventName')?.value ?? '';
    const trigger = containerVersion.trigger.find(({ triggerId }) =>
      tag.firingTriggerId.includes(triggerId),
    );
    assert.equal(trigger?.customEventFilter[0]?.parameter[1]?.value, event);

    const table = tag.parameter.find(({ key }) => key === 'eventSettingsTable');
    const sent = (table && 'list' in table ? (table.list ?? []) : []).map(
      ({ map }) => map?.[0]?.value,
    );
    const planned = trackingPlan[event as keyof typeof trackingPlan].parameters;
    assert.deepEqual(sent, [...Object.keys(planned), ...Object.keys(commonParameters)]);
  }
});

test('every variable a tag uses exists', () => {
  const defined = new Set(containerVersion.variable.map(({ name }) => name));
  for (const [, name] of JSON.stringify(containerVersion.tag).matchAll(/\{\{([^}]+)\}\}/g)) {
    assert.ok(defined.has(name ?? ''), `{{${name ?? ''}}} is not defined`);
  }
});
