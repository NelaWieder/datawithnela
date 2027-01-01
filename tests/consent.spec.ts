import { expect, test, type Page, type Request } from '@playwright/test';
import { recordFields } from '../worker/consent';
import { tags } from '../src/data/tags';
import {
  commonParameters,
  isCountedFirstParty,
  systemMessages,
  trackingPlan,
  type EventName,
  type ParameterSpec,
} from '../src/data/tracking-plan';

/**
 * The consent banner and what it allows (ADR-0002, ADR-0003). Google Tag
 * Manager and /api/consent are replaced with stubs, so the tests check what
 * the site asks for without contacting Google or needing the Worker.
 */

const GTM = 'https://www.googletagmanager.com/**';
const MOUSEFLOW = 'https://cdn.mouseflow.com/**';

interface Stubs {
  gtmRequests: string[];
  googleRequests: string[];
  mouseflowRequests: string[];
  /** Downloads of the web-vitals library from the site itself (ADR-0013). */
  webVitalsRequests: string[];
  consentBodies: Record<string, unknown>[];
  /** Bodies sent to the first-party statistics endpoint (ADR-0009). */
  eventBodies: { event: string; path: string; parameters: Record<string, string> }[];
}

async function stub(page: Page, apiStatus = 204): Promise<Stubs> {
  const stubs: Stubs = {
    gtmRequests: [],
    googleRequests: [],
    mouseflowRequests: [],
    webVitalsRequests: [],
    consentBodies: [],
    eventBodies: [],
  };
  page.on('request', (request: Request) => {
    const { hostname, pathname } = new URL(request.url());
    if (pathname.includes('/web-vitals')) stubs.webVitalsRequests.push(request.url());
    if (/google|doubleclick/.test(hostname)) stubs.googleRequests.push(request.url());
    if (hostname.endsWith('mouseflow.com')) stubs.mouseflowRequests.push(request.url());
  });
  // Stands in for the Mouseflow script: sets the cookies the real one would.
  await page.route(MOUSEFLOW, (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: 'document.cookie = "mf_user=1; path=/"; document.cookie = "mf_test=abc; path=/";',
    }),
  );
  await page.route(GTM, async (route) => {
    stubs.gtmRequests.push(route.request().url());
    await route.fulfill({ contentType: 'text/javascript', body: '/* GTM stub */' });
  });
  await page.route('**/api/consent', async (route) => {
    stubs.consentBodies.push(route.request().postDataJSON() as Record<string, unknown>);
    await route.fulfill({ status: apiStatus });
  });
  await page.route('**/api/events', async (route) => {
    stubs.eventBodies.push(route.request().postDataJSON() as Stubs['eventBodies'][number]);
    await route.fulfill({ status: 204 });
  });
  return stubs;
}

const banner = (page: Page) => page.locator('[data-consent-banner]');

async function storedConsent(page: Page): Promise<Record<string, unknown> | null> {
  return page.evaluate(() => {
    const raw = localStorage.getItem('consent');
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
  });
}

async function dataLayer(page: Page): Promise<unknown[]> {
  return page.evaluate(() =>
    // Consent commands are `arguments` objects; turn them into arrays to compare.
    (window.dataLayer ?? []).map((item) =>
      Object.prototype.toString.call(item) === '[object Arguments]'
        ? Array.from(item as ArrayLike<unknown>)
        : item,
    ),
  );
}

async function dataLayerEvents(page: Page): Promise<Record<string, unknown>[]> {
  return (await dataLayer(page)).filter(
    (item): item is Record<string, unknown> =>
      typeof item === 'object' && item !== null && !Array.isArray(item) && 'event' in item,
  );
}

/** Switches to another tab, which is when the browser reports INP and CLS. */
async function hidePage(page: Page): Promise<void> {
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
  });
}

/** What a visitor sees of a banner button: its size, colours and label. */
async function look(page: Page, choice: string) {
  return banner(page)
    .locator(`[data-consent-choice="${choice}"]`)
    .evaluate((button) => {
      const box = button.getBoundingClientRect();
      const label = document.createRange();
      label.selectNodeContents(button);
      const text = label.getBoundingClientRect();
      const card = button.closest('[data-consent-banner]')?.getBoundingClientRect();
      const { color, backgroundColor, borderColor, fontSize, fontWeight } =
        getComputedStyle(button);
      return {
        size: { width: Math.round(box.width), height: Math.round(box.height) },
        style: { color, backgroundColor, borderColor, fontSize, fontWeight },
        labelFits:
          text.left >= box.left &&
          text.right <= box.right &&
          text.top >= box.top &&
          text.bottom <= box.bottom,
        insideBanner: card !== undefined && box.left >= card.left && box.right <= card.right,
      };
    });
}

test('the banner asks first, before any request to Google', async ({ page }) => {
  const stubs = await stub(page);
  await page.goto('/pl/', { waitUntil: 'networkidle' });

  await expect(banner(page)).toBeVisible();
  expect(stubs.googleRequests).toEqual([]);
});

// Measured on screen: equal classes do not make equal buttons when the grid
// around them gives one more space (EDPB 03/2022).
for (const path of ['/pl/', '/en/']) {
  for (const width of [320, 360, 390, 768, 1280]) {
    test(`${path} offers accept and reject with equal weight at ${String(width)} px`, async ({
      page,
    }) => {
      await stub(page);
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      await expect(banner(page)).toBeVisible();
      await page.evaluate(() => document.fonts.ready);

      for (const layer of ['summary', 'settings'] as const) {
        await banner(page).locator(`[data-consent-tab="${layer}"]`).click();
        const reject = await look(page, 'reject');
        const accept = await look(page, 'accept');
        const third = await look(page, layer === 'summary' ? 'settings' : 'save');
        expect(accept, `the ${layer} tab`).toEqual(reject);
        for (const button of [reject, accept, third]) {
          expect(button).toMatchObject({ labelFits: true, insideBanner: true });
        }
      }
    });
  }
}

test('on a phone held sideways the choices are in view without scrolling', async ({ page }) => {
  await stub(page);
  await page.setViewportSize({ width: 667, height: 375 });
  await page.goto('/pl/');
  await expect(banner(page)).toBeVisible();
  expect((await look(page, 'accept')).size).toEqual((await look(page, 'reject')).size);
  for (const choice of ['reject', 'accept', 'settings']) {
    await expect(banner(page).locator(`[data-consent-choice="${choice}"]`)).toBeInViewport({
      ratio: 1,
    });
  }
});

test('the banner appears with the page, without waiting for the site scripts', async ({ page }) => {
  await stub(page);
  // On a slow phone the scripts arrive late; the banner is the largest element
  // there, so waiting for them would delay LCP.
  await page.route('**/_astro/*.js', (route) => route.abort());
  await page.goto('/pl/');
  await expect(banner(page)).toBeVisible();
});

test('a visitor who has decided never sees the banner flash', async ({ page }) => {
  await stub(page);
  await page.goto('/pl/');
  await banner(page).locator('[data-consent-choice="reject"]').click();
  await expect(banner(page)).toBeHidden();

  await page.route('**/_astro/*.js', (route) => route.abort());
  await page.reload();
  await expect(banner(page)).toBeHidden();
});

test('a keyboard reaches the banner first and continues with the content', async ({ page }) => {
  await stub(page);
  await page.goto('/pl/');
  await expect(banner(page)).toBeVisible();

  // The skip link, then the banner, before the header.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(banner(page).locator('[data-consent-tab="summary"]')).toBeFocused();

  await banner(page).locator('[data-consent-choice="reject"]').press('Enter');
  await expect(banner(page)).toBeHidden();
  await expect(page.locator('main')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('main :focus')).toHaveCount(1);
});

test('a screen reader hears that the choice is saved', async ({ page }) => {
  await stub(page);
  await page.goto('/en/');
  const status = page.locator('[data-consent-announcement]');
  await expect(status).toBeEmpty();

  await banner(page).locator('[data-consent-choice="reject"]').click();
  await expect(status).toHaveText(/Your choice is saved/);
  await expect(page.locator('main')).toBeFocused();

  await page.locator('[data-consent-open]').first().click();
  await expect(status).toBeEmpty();
});

test('rejecting stores only the decision and never contacts Google', async ({ page }) => {
  const stubs = await stub(page);
  await page.goto('/en/');
  await banner(page).locator('[data-consent-choice="reject"]').click();

  await expect(banner(page)).toBeHidden();
  await expect.poll(() => stubs.consentBodies.length).toBe(1);
  const [record] = stubs.consentBodies;
  expect(Object.keys(record ?? {}).sort()).toEqual([...recordFields].sort());
  expect(record).toMatchObject({
    preferences: 'denied',
    statistics: 'denied',
    recordings: 'denied',
    lang: 'en',
    action: 'first_choice',
    method: 'reject_all',
  });
  expect(record?.site_version).toMatch(/^[0-9a-f]{7,40}$/);

  const keys = await page.evaluate(() => Object.keys(localStorage));
  expect(keys).toEqual(['consent']);

  await page.reload({ waitUntil: 'networkidle' });
  await expect(banner(page)).toBeHidden();
  expect(stubs.gtmRequests).toEqual([]);
  expect(stubs.googleRequests).toEqual([]);
  expect(stubs.webVitalsRequests).toEqual([]);
  expect(stubs.eventBodies).toEqual([]);
});

test('accepting loads GTM with statistics granted and advertising denied', async ({ page }) => {
  const stubs = await stub(page);
  await page.goto('/pl/');
  await banner(page).locator('[data-consent-choice="accept"]').click();

  await expect.poll(() => stubs.gtmRequests.length).toBe(1);
  expect(stubs.gtmRequests[0]).toMatch(/gtm\.js\?id=GTM-/);

  const layer = await dataLayer(page);
  const firstConsent = layer.find((item) => Array.isArray(item) && item[0] === 'consent');
  expect(firstConsent).toEqual([
    'consent',
    'default',
    {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    },
  ]);
  // Google tag settings are in place before GTM starts, so every tag uses them.
  const settings = layer.findIndex((item) => Array.isArray(item) && item[0] === 'set');
  const start = layer.findIndex((item) => (item as { event?: string }).event === 'gtm.js');
  expect(settings).toBeGreaterThan(-1);
  expect(settings).toBeLessThan(start);
  expect(layer[settings]).toEqual([
    'set',
    // 395 days: the 13 months stated for the _ga cookies in vendors.ts.
    {
      cookie_expires: 34_128_000,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    },
  ]);
  expect(stubs.consentBodies[0]).toMatchObject({
    preferences: 'granted',
    statistics: 'granted',
    recordings: 'granted',
    action: 'first_choice',
    method: 'accept_all',
  });

  // The first-party statistics count the page on which consent was given.
  await expect.poll(() => stubs.eventBodies.length).toBe(1);
  expect(stubs.eventBodies[0]).toEqual({
    event: 'page_view',
    path: '/pl/',
    parameters: { page_language: 'pl', theme_mode: expect.stringMatching(/^(light|dark)$/) },
  });

  // The next page loads GTM straight away, without asking again.
  await page.goto('/pl/lab/');
  await expect(banner(page)).toBeHidden();
  await expect.poll(() => stubs.gtmRequests.length).toBe(2);
  await expect.poll(() => stubs.eventBodies.map((body) => body.path)).toEqual(['/pl/', '/pl/lab/']);
});

test('every dataLayer event follows the tracking plan', async ({ page, context, browserName }) => {
  // Only Chromium asks for this; the others allow copying after a click.
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-write']);
  const stubs = await stub(page);
  await page.goto('/en/');
  await banner(page).locator('[data-consent-choice="accept"]').click();

  await page.locator('[data-theme-toggle]').click();
  await page.locator('details[data-track-content] summary').first().click();
  await page.locator('[data-copy-email]').click();
  // The gallery sits inside the Power BI case study, which opens first.
  await page.locator('details:has([data-gallery-item]) summary').click();
  await page.locator('[data-gallery-item]').first().click();
  await page.locator('[data-gallery-close]').click();
  await expect.poll(() => stubs.webVitalsRequests.length).toBe(1);
  // The library reports once it has loaded, so hide the page until it has.
  // Only Chromium measures layout shifts, so the others send LCP and INP.
  await expect
    .poll(async () => {
      await hidePage(page);
      const sent = await dataLayerEvents(page);
      return new Set(sent.map((item) => item.metric_name).filter(Boolean)).size;
    })
    .toBe(browserName === 'chromium' ? 3 : 2);

  const events = await dataLayerEvents(page);
  const sent = new Set(events.map((item) => item.event));
  for (const name of Object.keys(trackingPlan)) {
    expect(sent, `${name} was not sent`).toContain(name);
  }

  for (const message of events) {
    const name = String(message.event);
    if (name.startsWith('gtm.') || (systemMessages as readonly string[]).includes(name)) continue;
    const spec = (trackingPlan as Record<string, { parameters: Record<string, ParameterSpec> }>)[
      name
    ];
    expect(spec, `event "${name}" is not in src/data/tracking-plan.ts`).toBeDefined();
    const allowed: Record<string, ParameterSpec> = { ...spec?.parameters, ...commonParameters };
    for (const [key, value] of Object.entries(message)) {
      if (key === 'event' || key === 'gtm.uniqueEventId') continue;
      const parameter = allowed[key];
      expect(parameter, `"${name}" sends "${key}", which is not in the plan`).toBeDefined();
      if (parameter?.values) expect(parameter.values).toContain(value);
      expect(typeof value).toBe(parameter?.type ?? 'string');
    }
  }

  // The first-party statistics receive the same events, except those for GA4 only.
  const planned = events
    .map((item) => String(item.event))
    .filter((name) => name in trackingPlan && isCountedFirstParty(name as EventName));
  await expect
    .poll(() => stubs.eventBodies.map((body) => body.event).filter((name) => name !== 'page_view'))
    .toEqual(planned);
});

test('if the API fails, the choice still applies and is retried once', async ({ page }) => {
  const stubs = await stub(page, 503);
  await page.goto('/en/');
  await banner(page).locator('[data-consent-choice="accept"]').click();

  await expect(banner(page)).toBeHidden();
  await expect.poll(() => stubs.gtmRequests.length).toBe(1);
  await expect.poll(async () => (await storedConsent(page))?.sync).toBe('pending');

  // Next page view: one retry, which fails again.
  await page.goto('/en/lab/', { waitUntil: 'networkidle' });
  await expect.poll(async () => (await storedConsent(page))?.sync).toBe('failed');
  expect(stubs.consentBodies).toHaveLength(2);

  // No further retries after that.
  await page.goto('/en/', { waitUntil: 'networkidle' });
  expect(stubs.consentBodies).toHaveLength(2);
});

test('a pending record is sent on the next page view', async ({ page }) => {
  let status = 503;
  const bodies: unknown[] = [];
  await page.route(GTM, (route) => route.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.route('**/api/consent', async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ status });
  });

  await page.goto('/pl/');
  await banner(page).locator('[data-consent-choice="reject"]').click();
  await expect.poll(async () => (await storedConsent(page))?.sync).toBe('pending');

  status = 204;
  await page.goto('/pl/lab/');
  await expect.poll(async () => (await storedConsent(page))?.sync).toBe('sent');
  expect(bodies[1]).toEqual(bodies[0]);
});

test('withdrawing in the footer removes GA cookies and stops GTM', async ({ page, context }) => {
  const stubs = await stub(page);
  await page.goto('/en/');
  await banner(page).locator('[data-consent-choice="accept"]').click();
  await expect.poll(() => stubs.gtmRequests.length).toBe(1);
  // GA4 itself is stubbed, so set the cookies it would create.
  await page.evaluate(() => {
    document.cookie = '_ga=GA1.1.123.456; path=/';
    document.cookie = '_ga_TEST123=GS1.1.789; path=/';
  });

  await page.locator('[data-consent-open]').click();
  await expect(banner(page)).toBeVisible();
  await expect(banner(page).locator('[data-consent-id]')).toHaveText(
    String((await storedConsent(page))?.consentId),
  );
  const statistics = banner(page).locator('input[name="statistics"]');
  await expect(statistics).toBeChecked();
  await statistics.uncheck();
  await banner(page).locator('[data-consent-choice="save"]').click();

  await expect(banner(page)).toBeHidden();
  await expect(page.locator('[data-consent-open]')).toBeFocused();
  // Recordings stay granted, so only Mouseflow's cookies remain.
  expect((await context.cookies()).map((cookie) => cookie.name).sort()).toEqual([
    'mf_test',
    'mf_user',
  ]);
  await expect.poll(() => stubs.consentBodies.length).toBe(2);
  expect(stubs.consentBodies[1]).toMatchObject({
    statistics: 'denied',
    action: 'withdraw',
    method: 'save_settings',
  });
  expect(stubs.consentBodies[1]?.consent_id).toBe(stubs.consentBodies[0]?.consent_id);

  // After withdrawal, an interaction on the same page sends nothing.
  const counted = stubs.eventBodies.length;
  const pushed = (await dataLayerEvents(page)).length;
  await page.locator('[data-theme-toggle]').click();
  await hidePage(page);
  expect(await dataLayerEvents(page)).toHaveLength(pushed);
  // Google's own switch stops the GA4 tag that is already running on this page.
  const gaDisable = `ga-disable-${tags.ga4MeasurementId}` as const;
  expect(await page.evaluate((key) => window[key], gaDisable)).toBe(true);
  await page.reload({ waitUntil: 'networkidle' });
  expect(stubs.gtmRequests).toHaveLength(1);
  expect(stubs.eventBodies).toHaveLength(counted);
});

test('a new major policy version asks again and loads nothing until then', async ({ page }) => {
  const stubs = await stub(page);
  await page.goto('/en/');
  const current = (await banner(page).getAttribute('data-policy-version')) ?? '1.0';
  const previousMajor = `${String(Number(current.split('.')[0]) - 1)}.0`;
  await page.evaluate((policyVersion) => {
    localStorage.setItem(
      'consent',
      JSON.stringify({
        consentId: '3f0c8e9a-6b1d-4c2e-9a7f-1b2c3d4e5f60',
        decidedAt: new Date().toISOString(),
        policyVersion,
        bannerHash: '0123456789abcdef',
        preferences: false,
        statistics: true,
        recordings: true,
        lang: 'en',
        action: 'first_choice',
        method: 'accept_all',
        siteVersion: '0000000',
        sync: 'sent',
      }),
    );
  }, previousMajor);
  await page.reload({ waitUntil: 'networkidle' });

  await expect(banner(page)).toBeVisible();
  expect(stubs.gtmRequests).toEqual([]);
  expect(stubs.mouseflowRequests).toEqual([]);
});

test('a decision older than 6 months asks again', async ({ page }) => {
  const stubs = await stub(page);
  await page.goto('/en/');
  const version = await banner(page).getAttribute('data-policy-version');
  await page.evaluate((policyVersion) => {
    const decidedAt = new Date(Date.now() - 183 * 24 * 60 * 60 * 1000).toISOString();
    localStorage.setItem(
      'consent',
      JSON.stringify({
        consentId: '3f0c8e9a-6b1d-4c2e-9a7f-1b2c3d4e5f60',
        decidedAt,
        policyVersion,
        bannerHash: '0123456789abcdef',
        preferences: false,
        statistics: true,
        recordings: true,
        lang: 'en',
        action: 'first_choice',
        method: 'accept_all',
        siteVersion: '0000000',
        sync: 'sent',
      }),
    );
  }, version);
  await page.reload({ waitUntil: 'networkidle' });

  await expect(banner(page)).toBeVisible();
  expect(stubs.gtmRequests).toEqual([]);
  expect(stubs.mouseflowRequests).toEqual([]);
});

test('consent to Statistics alone never loads Mouseflow', async ({ page }) => {
  const stubs = await stub(page);
  await page.goto('/pl/');
  await banner(page).locator('[data-consent-choice="settings"]').click();
  await banner(page).locator('input[name="statistics"]').check();
  await banner(page).locator('[data-consent-choice="save"]').click();

  await expect.poll(() => stubs.gtmRequests.length).toBe(1);
  await page.goto('/pl/lab/', { waitUntil: 'networkidle' });
  expect(stubs.mouseflowRequests).toEqual([]);
  expect(stubs.consentBodies[0]).toMatchObject({ statistics: 'granted', recordings: 'denied' });
});

test('the consent ID and time on a page are always marked as excluded from recordings', async ({
  page,
  request,
}) => {
  await stub(page);
  const sitemap = await (await request.get('/sitemap-0.xml')).text();
  const paths = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(
    ([, url]) => new URL(url ?? '').pathname,
  );
  expect(paths.length).toBeGreaterThan(0);
  await page.goto('/en/');
  await banner(page).locator('[data-consent-choice="accept"]').click();
  const consent = await storedConsent(page);
  const id = String(consent?.consentId);

  for (const path of paths) {
    await page.goto(path);
    await page.locator('footer [data-consent-open]').click();
    await expect(banner(page).locator('[data-consent-id]')).toHaveText(id);
    // What is left once the elements Mouseflow excludes are gone, attributes included.
    const recordable = await page.evaluate((decidedAt) => {
      const copy = document.documentElement.cloneNode(true) as HTMLElement;
      for (const element of copy.querySelectorAll('.mf-excluded')) element.remove();
      const time = new Date(decidedAt).toLocaleString(document.documentElement.lang);
      return { url: location.href, html: copy.outerHTML, time };
    }, String(consent?.decidedAt));
    expect(recordable.url, path).not.toContain(id);
    expect(recordable.html.includes(id), `${path} shows the consent ID`).toBe(false);
    expect(recordable.html.includes(recordable.time), `${path} shows the time`).toBe(false);
  }
});

test('consent to recordings loads Mouseflow and withdrawing it stops it', async ({
  page,
  context,
}) => {
  const stubs = await stub(page);
  await page.goto('/en/');
  await banner(page).locator('[data-consent-choice="settings"]').click();
  await banner(page).locator('input[name="recordings"]').check();
  await banner(page).locator('[data-consent-choice="save"]').click();

  await expect.poll(() => stubs.mouseflowRequests.length).toBe(1);
  expect(stubs.mouseflowRequests[0]).toMatch(
    /^https:\/\/cdn\.mouseflow\.com\/projects\/[0-9a-f-]{36}\.js$/,
  );
  expect(stubs.gtmRequests).toEqual([]);
  await expect
    .poll(async () => (await context.cookies()).map((c) => c.name).sort())
    .toEqual(['mf_test', 'mf_user']);

  await page.locator('[data-consent-open]').click();
  await banner(page).locator('input[name="recordings"]').uncheck();
  await banner(page).locator('[data-consent-choice="save"]').click();

  expect(await context.cookies()).toEqual([]);
  await expect.poll(() => stubs.consentBodies.length).toBe(2);
  expect(stubs.consentBodies[1]).toMatchObject({ recordings: 'denied', action: 'withdraw' });
  await page.reload({ waitUntil: 'networkidle' });
  expect(stubs.mouseflowRequests).toHaveLength(1);
});

test('the theme lasts for the visit without consent and between visits only with it', async ({
  page,
}) => {
  await stub(page);
  await page.goto('/en/');
  await banner(page).locator('[data-consent-choice="reject"]').click();
  await page.locator('[data-theme-toggle]').click();
  const theme = await page.evaluate(() => document.documentElement.dataset.theme);
  expect(await page.evaluate(() => sessionStorage.getItem('theme'))).toBe(theme);
  expect(await page.evaluate(() => localStorage.getItem('theme'))).toBeNull();

  // Consent to Preferences keeps the current choice across visits.
  await page.locator('[data-consent-open]').click();
  await banner(page).locator('input[name="preferences"]').check();
  await banner(page).locator('[data-consent-choice="save"]').click();
  expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe(theme);

  // Withdrawing it removes the stored theme at once.
  await page.locator('[data-consent-open]').click();
  await banner(page).locator('input[name="preferences"]').uncheck();
  await banner(page).locator('[data-consent-choice="save"]').click();
  expect(await page.evaluate(() => localStorage.getItem('theme'))).toBeNull();
});
