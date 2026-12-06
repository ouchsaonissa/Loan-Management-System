import { test, expect } from '@playwright/test';

test('approval credits customer demo account, repayment changes debt, errors never show a fake zero', async ({
  page,
  request,
}) => {
  const username = 'account-' + Date.now();
  const password = 'customer-password-123';
  const registration = await request.post('/api/auth/register', {
    data: {
      username,
      password,
      fullName: 'Account Demo',
      email: username + '@example.com',
      gender: 'Other',
      phoneNumber: '012345678',
      address: 'Phnom Penh',
      job: 'Teacher',
      monthlyIncome: '800.00',
    },
  });
  expect(registration.ok()).toBeTruthy();
  const customer = await registration.json();
  const adminResponse = await request.post('/api/auth/login', {
    data: { username: 'test-admin', password: 'test-admin-password-123' },
  });
  expect(adminResponse.ok()).toBeTruthy();
  const admin = await adminResponse.json();
  const headers = { Authorization: 'Bearer ' + admin.accessToken };
  const loanResponse = await request.post('/api/loans/me', {
    headers: { Authorization: 'Bearer ' + customer.accessToken },
    data: { amount: '425.75', termMonths: 12 },
  });
  expect(loanResponse.ok()).toBeTruthy();
  const loan = await loanResponse.json();
  await page.goto('/login');
  await page.getByLabel('Username', { exact: true }).fill(username);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  const summary = page.getByRole('region', { name: 'Demo account summary' });
  await expect(summary.locator('.account-balance-value')).toHaveText('$0.00');
  expect(
    (await request.put('/api/loans/' + loan.id + '/approve', { headers })).ok(),
  ).toBeTruthy();
  // Exercise the automatic refresh interval, without a page reload or manual button.
  await expect(summary.locator('.account-balance-value')).toHaveText(
    '$425.75',
    { timeout: 22000 },
  );
  expect(
    (
      await request.post('/api/payments', {
        headers,
        data: {
          loanId: loan.id,
          amount: '125.25',
          paymentDate: '2026-01-01',
          status: 'PAID',
        },
      })
    ).ok(),
  ).toBeTruthy();
  await page
    .getByRole('button', { name: 'Refresh balances', exact: true })
    .click();
  await expect(summary.locator('.account-summary-amounts')).toContainText(
    '$125.25',
  );
  await expect(summary.locator('.account-summary-amounts')).toContainText(
    '$300.50',
  );
  await expect(summary.locator('.account-balance-value')).toHaveText('$425.75');
  await page.route('**/api/loans/me/account', (route) => route.abort());
  await page
    .getByRole('button', { name: 'Refresh balances', exact: true })
    .click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(summary.locator('.account-balance-value')).toHaveText('-');
  await page.unroute('**/api/loans/me/account');
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(summary.locator('.account-balance-value')).toHaveText('$425.75');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBeTruthy();
  await page.screenshot({
    path: 'test-results/customer-account-mobile.png',
    fullPage: true,
    animations: 'disabled',
  });
});
