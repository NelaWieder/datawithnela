import { expect, test, type Page } from '@playwright/test';

/** The card in the Lab that shows the visitor's own consent decision. */

async function open(page: Page, path: string, apiStatus = 204): Promise<string[]> {
  const sent: string[] = [];
  await page.route('**/api/**', async (route) => {
    sent.push(new URL(route.request().url()).pathname);
    await route.fulfill({ status: apiStatus });
  });
  for (const host of ['www.googletagmanager.com', 'cdn.mouseflow.com'])
    await page.route(`https://${host}/**`, (route) =>
      route.fulfill({ contentType: 'text/javascript', body: '' }),
    );
  await page.goto(path);
  return sent;
}

const card = (page: Page) => page.locator('[data-consent-status]');
const statuses = (page: Page) =>
  card(page)
    .locator('[data-category]')
    .evaluateAll((items) => items.map((item) => (item as HTMLElement).dataset.status));

test('before a decision the card says that nothing runs', async ({ page }) => {
  const sent = await open(page, '/pl/lab/zgoda/');
  expect(await statuses(page)).toEqual(['granted', 'undecided', 'undecided', 'undecided']);
  await expect(card(page).getByText('brak decyzji, nic nie działa')).toHaveCount(3);
  await expect(card(page).locator('[data-status-record]')).toBeHidden();
  // Reading the card leaves no trace.
  expect(sent).toEqual([]);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('without JavaScript the card shows the same state and no dead button', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/en/lab/consent/');
  await expect(card(page).getByText('no decision yet, nothing runs')).toHaveCount(3);
  await expect(card(page).locator('button')).toBeHidden();
  await context.close();
});

test('the card follows a refusal, a change and the next visit', async ({ page }) => {
  const sent = await open(page, '/en/lab/consent/');
  const proofs: { consent_id: string; decided_at: string }[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('/api/consent'))
      proofs.push(request.postDataJSON() as (typeof proofs)[number]);
  });
  await page.locator('[data-consent-choice="reject"]').click();
  expect(await statuses(page)).toEqual(['granted', 'denied', 'denied', 'denied']);
  await expect(card(page).locator('[data-status-sync]')).toHaveText('saved');

  const button = card(page).getByRole('button', { name: 'Change settings' });
  await button.click();
  await page.locator('[data-consent-banner] input[name="recordings"]').check();
  await page.locator('[data-consent-choice="save"]').click();
  await expect(button).toBeFocused();
  expect(await statuses(page)).toEqual(['granted', 'denied', 'denied', 'granted']);
  // One proof per decision; the card itself sends nothing.
  expect(sent).toEqual(['/api/consent', '/api/consent']);
  // As the card says: the same ID, and a new record for the change.
  await expect(card(page).getByText('every change is saved as a separate record')).toBeVisible();
  expect(new Set(proofs.map((proof) => proof.consent_id)).size).toBe(1);
  expect(new Set(proofs.map((proof) => proof.decided_at)).size).toBe(2);

  await page.reload();
  expect(await statuses(page)).toEqual(['granted', 'denied', 'denied', 'granted']);
  const id = await page.evaluate(
    () => (JSON.parse(localStorage.getItem('consent') ?? '{}') as { consentId?: string }).consentId,
  );
  await expect(card(page).locator('[data-status-id]')).toHaveText(String(id));
});

test('the card admits that the server did not save the proof', async ({ page }) => {
  await open(page, '/pl/lab/zgoda/', 503);
  await page.locator('[data-consent-choice="reject"]').click();
  const sync = card(page).locator('[data-status-sync]');
  await expect(sync).toHaveText('oczekuje, ponowię przy następnej wizycie');
  await page.reload();
  await expect(sync).toHaveText('nie udał się; Twój wybór i tak obowiązuje');
});

test('an expired decision counts as no decision', async ({ page }) => {
  await open(page, '/pl/lab/zgoda/');
  await page.locator('[data-consent-choice="accept"]').click();
  expect(await statuses(page)).toEqual(['granted', 'granted', 'granted', 'granted']);
  await page.evaluate(() => {
    const consent = JSON.parse(localStorage.getItem('consent') ?? '{}') as Record<string, unknown>;
    consent.decidedAt = new Date(Date.now() - 200 * 24 * 60 * 60 * 1000).toISOString();
    localStorage.setItem('consent', JSON.stringify(consent));
  });
  await page.reload();
  expect(await statuses(page)).toEqual(['granted', 'undecided', 'undecided', 'undecided']);
  await expect(card(page).locator('[data-status-record]')).toBeHidden();
});

test('the card is right even when the browser refuses to store the decision', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Blocked', 'SecurityError');
    };
  });
  await open(page, '/en/lab/consent/');
  await page.locator('[data-consent-choice="reject"]').click();
  expect(await statuses(page)).toEqual(['granted', 'denied', 'denied', 'denied']);
});
