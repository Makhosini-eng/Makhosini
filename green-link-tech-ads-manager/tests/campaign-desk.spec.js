const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.goto('/green-link-tech-ads-manager/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('creates campaigns and leads and preserves them after reload', async ({ page }) => {
  await page.getByRole('button', { name: /new campaign/i }).first().click();
  await page.getByLabel('Campaign name').fill('Asset register pilot');
  await page.getByRole('button', { name: 'Save campaign' }).click();
  await page.getByRole('button', { name: /Campaigns/ }).click();
  await expect(page.locator('#campaignTable').getByText('Asset register pilot')).toBeVisible();

  await page.getByRole('button', { name: /Leads/ }).click();
  await page.getByRole('button', { name: /add lead/i }).click();
  await page.getByLabel('Contact / organisation').fill('Example Business');
  await page.getByLabel('Service interest').fill('QR asset register');
  await page.getByRole('button', { name: 'Save lead' }).click();
  await expect(page.locator('#recentLeads').getByText('Example Business')).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: /Campaigns/ }).click();
  await expect(page.locator('#campaignTable').getByText('Asset register pilot')).toBeVisible();
  await page.getByRole('button', { name: /Leads/ }).click();
  await expect(page.locator('#leadTable').getByText('Example Business')).toBeVisible();
});

test('search and stage filters narrow the lead list', async ({ page }) => {
  await page.getByRole('button', { name: /add lead/i }).first().click();
  await page.getByLabel('Contact / organisation').fill('Alpha Office');
  await page.getByLabel('Pipeline stage').selectOption('Qualified');
  await page.getByRole('button', { name: 'Save lead' }).click();

  await page.getByRole('button', { name: /Leads/ }).click();
  await page.locator('#leadFilter').selectOption('Qualified');
  await expect(page.locator('#leadTable').getByText('Alpha Office')).toBeVisible();
  await page.locator('#leadSearch').fill('no match');
  await expect(page.locator('#leadTable').getByText('Alpha Office')).toHaveCount(0);
});

test('renders user-supplied text as text, not executable markup', async ({ page }) => {
  await page.getByRole('button', { name: /add lead/i }).first().click();
  await page.getByLabel('Contact / organisation').fill('<img src=x onerror=alert(1)>');
  await page.getByRole('button', { name: 'Save lead' }).click();
  await expect(page.locator('#recentLeads img')).toHaveCount(0);
  await expect(page.locator('#recentLeads')).toContainText('<img src=x onerror=alert(1)>');
});

test('CSV export neutralises spreadsheet formula prefixes', async ({ page }) => {
  await page.getByRole('button', { name: /add lead/i }).first().click();
  await page.getByLabel('Contact / organisation').fill('=1+1');
  await page.getByRole('button', { name: 'Save lead' }).click();

  await page.getByRole('button', { name: /Reports & data/ }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download leads CSV' }).click();
  const download = await downloadPromise;
  const path = await download.path();
  const fs = require('node:fs/promises');
  const csv = await fs.readFile(path, 'utf8');
  expect(csv).toContain('"\'=1+1"');
});

test('JSON backup uses an application/json blob', async ({ page }) => {
  await page.evaluate(() => {
    const original = URL.createObjectURL.bind(URL);
    window.__blobTypes = [];
    URL.createObjectURL = blob => {
      window.__blobTypes.push(blob.type);
      return original(blob);
    };
  });
  await page.getByRole('button', { name: 'Export data' }).click();
  await expect.poll(() => page.evaluate(() => window.__blobTypes)).toContain('application/json;charset=utf-8');
});

test('mobile layout does not create page-level horizontal overflow', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Mobile viewport only');
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
    offenders: [...document.querySelectorAll('body *')]
      .map(el => ({tag: el.tagName, id: el.id, className: typeof el.className === 'string' ? el.className : '', right: Math.round(el.getBoundingClientRect().right), width: Math.round(el.getBoundingClientRect().width)}))
      .filter(el => el.right > document.documentElement.clientWidth + 1 && el.width > 0)
      .sort((a, b) => b.right - a.right)
      .slice(0, 12)
  }));
  expect(dimensions.content, JSON.stringify(dimensions.offenders)).toBeLessThanOrEqual(dimensions.viewport + 1);
});
