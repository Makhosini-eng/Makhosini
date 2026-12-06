import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const BASE = 'http://127.0.0.1:4173';
let browser;

test.before(async () => {
  browser = await chromium.launch({ headless: true });
});

test.after(async () => {
  await browser?.close();
});

async function openPage(path, viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({ viewport, acceptDownloads: true });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto(BASE + path, { waitUntil: 'load' });
  return { context, page, pageErrors };
}

async function assertNoHorizontalOverflow(page) {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth
  }));
  assert.ok(
    dimensions.content <= dimensions.viewport + 1,
    `Horizontal overflow: content ${dimensions.content}px > viewport ${dimensions.viewport}px`
  );
}

test('World Engine: responsive layout at desktop and mobile widths', async () => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const { context, page, pageErrors } = await openPage('/world-engine/index.html', viewport);
    await assertNoHorizontalOverflow(page);
    assert.match(await page.title(), /World Engine/);
    assert.equal(await page.locator('.view.active').count(), 1);
    assert.deepEqual(pageErrors, []);
    await context.close();
  }
});

test('World Engine: validation gate, initiative approval and local persistence', async () => {
  const { context, page, pageErrors } = await openPage('/world-engine/index.html');
  await page.locator('[data-tab="opportunities"]').click();
  await page.locator('#oppTitle').fill('QA opportunity');
  await page.locator('#oppBeneficiary').fill('Fictional service business');
  await page.locator('#oppProblem').fill('Fictional evidence of repeated quotation delays.');
  await page.locator('#oppSolution').fill('Test a standardised quotation workflow.');
  await page.locator('#oppForm button[type="submit"]').click();

  await page.locator('[data-tab="initiatives"]').click();
  await page.locator('#initName').fill('QA initiative');
  await page.locator('#initDeliverable').fill('A test quotation workflow.');
  await page.locator('#initOwner').fill('QA operator');
  await page.locator('#initMeasure').fill('Complete one fictional quote');
  await page.locator('#initForm button[type="submit"]').click();
  await page.waitForFunction(() => document.querySelector('#initOpp').options.length === 1);
  assert.match(await page.locator('#initOpp option').first().textContent(), /No validated opportunities/);

  await page.locator('[data-tab="opportunities"]').click();
  await page.locator('[data-oppstatus]').selectOption('Validated');
  await page.locator('[data-tab="initiatives"]').click();
  await page.locator('#initOpp').selectOption({ index: 1 });
  await page.locator('#initForm button[type="submit"]').click();
  await page.locator('[data-init]').click();

  await page.locator('[data-tab="governance"]').click();
  await page.locator('[data-approve]').click();
  await page.locator('[data-tab="initiatives"]').click();
  await page.reload();
  assert.equal(await page.locator('#initList .item').count(), 1);
  assert.match(await page.locator('#initList').textContent(), /Approved/);
  assert.deepEqual(pageErrors, []);
  await context.close();
});

test('Service Desk: responsive layout at desktop and mobile widths', async () => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const { context, page, pageErrors } = await openPage('/app/index.html', viewport);
    await assertNoHorizontalOverflow(page);
    assert.match(await page.title(), /Service Desk/);
    assert.equal(await page.locator('.view.active').count(), 1);
    assert.deepEqual(pageErrors, []);
    await context.close();
  }
});

test('Service Desk: enquiry to accepted quotation to job; prevent duplicate job', async () => {
  const { context, page, pageErrors } = await openPage('/app/index.html');
  await page.locator('[data-tab="enquiries"]').click();
  await page.locator('#customer').fill('QA Fictional Customer');
  await page.locator('#phone').fill('0000000000');
  await page.locator('#details').fill('Fictional garden maintenance test request.');
  await page.locator('#enquiryForm button[type="submit"]').click();

  await page.locator('[data-tab="quotes"]').click();
  await page.locator('#quoteTitle').fill('QA Garden Maintenance');
  await page.locator('.line-desc').first().fill('Mowing');
  await page.locator('.line-amount').first().fill('450');
  await page.locator('#quoteForm button[type="submit"]').click();
  assert.match(await page.locator('#quoteList').textContent(), /Prepared/);

  // One dialog listener handles the confirm and the two prompts in sequence.
  // Registering multiple page.once('dialog') listeners handles the same first
  // dialog more than once in Playwright, leaving the acceptance prompts open.
  const acceptancePrompts = ['QA-ACCEPTANCE-001', 'QA operator'];
  let promptIndex = 0;
  const handleAcceptanceDialog = async dialog => {
    if (dialog.type() === 'confirm') {
      await dialog.accept();
      return;
    }
    if (dialog.type() === 'prompt') {
      const answer = acceptancePrompts[promptIndex++];
      assert.ok(answer, 'Unexpected additional acceptance prompt');
      await dialog.accept(answer);
      return;
    }
    await dialog.dismiss();
    assert.fail(`Unexpected dialog type during quote acceptance: ${dialog.type()}`);
  };
  page.on('dialog', handleAcceptanceDialog);
  await page.locator('[data-quote-accept]').click();
  page.off('dialog', handleAcceptanceDialog);
  assert.equal(promptIndex, 2, 'Both acceptance evidence prompts should be handled');
  assert.match(await page.locator('#quoteList').textContent(), /Accepted/);

  await page.locator('[data-tab="jobs"]').click();
  assert.equal(await page.locator('#jobQuote option').count(), 1);
  await page.locator('#jobForm button[type="submit"]').click();
  assert.equal(await page.locator('#jobList .item').count(), 1);
  assert.equal(await page.locator('#jobQuote option').count(), 0);

  await page.locator('#paymentAmount').fill('600');
  await page.locator('#paymentDate').fill(new Date().toISOString().slice(0, 10));
  await page.locator('#paymentReference').fill('QA-PAYMENT-OVERPAY');
  await page.locator('#paymentVerifier').fill('QA operator');
  page.once('dialog', async dialog => {
    assert.match(dialog.message(), /outstanding balance/i);
    await dialog.accept();
  });
  await page.locator('#paymentForm button[type="submit"]').click();
  assert.equal(await page.locator('#jobList .item').count(), 1);

  // The fictional quotation total is R450; record no more than that balance.
  await page.locator('#paymentAmount').fill('450');
  await page.locator('#paymentReference').fill('QA-PAYMENT-001');
  page.once('dialog', async dialog => { await dialog.accept(); });
  await page.locator('#paymentForm button[type="submit"]').click();
  assert.match(await page.locator('#jobList').textContent(), /Paid · operator-verified/);
  assert.match(await page.locator('#jobList').textContent(), /QA-PAYMENT-001/);

  await page.reload();
  await page.locator('[data-tab="jobs"]').click();
  assert.equal(await page.locator('#jobList .item').count(), 1);
  assert.match(await page.locator('#jobList').textContent(), /QA-PAYMENT-001/);
  assert.deepEqual(pageErrors, []);
  await context.close();
});
