import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
const password = 'customer-password-123';
async function seed(request, amount = '100.00', termMonths = 3) {
  const username =
    'feature-' + Date.now() + '-' + Math.floor(Math.random() * 10000);
  const response = await request.post('/api/auth/register', {
    data: {
      username,
      password,
      fullName: username,
      email: username + '@example.com',
      gender: 'Other',
      phoneNumber: '012345678',
      address: 'Phnom Penh',
      job: 'Teacher',
      monthlyIncome: '800.00',
    },
  });
  expect(response.ok()).toBeTruthy();
  const customer = await response.json();
  const adminResponse = await request.post('/api/auth/login', {
    data: { username: 'test-admin', password: 'test-admin-password-123' },
  });
  expect(adminResponse.ok()).toBeTruthy();
  const admin = await adminResponse.json(),
    headers = { Authorization: 'Bearer ' + admin.accessToken };
  const loanResponse = await request.post('/api/loans/me', {
    headers: { Authorization: 'Bearer ' + customer.accessToken },
    data: { amount, termMonths },
  });
  expect(loanResponse.ok()).toBeTruthy();
  return { username, customer, headers, loan: await loanResponse.json() };
}
async function login(
  page,
  username = 'test-admin',
  pass = 'test-admin-password-123',
) {
  await page.goto('/login');
  await page.getByLabel('Username', { exact: true }).fill(username);
  await page.getByLabel('Password', { exact: true }).fill(pass);
  await page.getByRole('button', { name: 'Login', exact: true }).click();
}
test('admin records reason, retries a lost payment response safely, and audits correction and deletion', async ({
  page,
  request,
}) => {
  const { username, loan, headers } = await seed(request);
  await login(page);
  await page.getByRole('button', { name: 'Loans', exact: true }).click();
  await page
    .getByRole('searchbox', { name: 'Search loans or customers' })
    .fill(username);
  const loanRow = page.getByRole('row').filter({ hasText: username });
  await loanRow.getByRole('button', { name: 'Approve', exact: true }).click();
  await page
    .getByLabel('Customer-visible reason', { exact: true })
    .fill('Income and customer details verified.');
  await page
    .getByLabel('Private admin notes (optional)', { exact: true })
    .fill('Internal assessment only.');
  await page
    .getByRole('button', { name: 'Confirm approval', exact: true })
    .click();
  await expect(loanRow).toContainText('APPROVED');
  await page.getByRole('button', { name: 'Payments', exact: true }).click();
  await page
    .getByRole('button', { name: 'Record payment', exact: true })
    .click();
  await page.getByLabel('Loan', { exact: true }).selectOption(loan.id);
  await page.getByLabel('Amount (USD)', { exact: true }).fill('12.34');
  await page
    .getByLabel('Payment / due date', { exact: true })
    .fill('2026-01-01');
  let savedId;
  await page.route('**/api/payments', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    const response = await route.fetch();
    expect(response.ok()).toBeTruthy();
    savedId = (await response.json()).id;
    await route.abort();
  });
  await page.getByRole('button', { name: 'Save payment', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Cannot reach');
  await page.unroute('**/api/payments');
  await page.getByRole('button', { name: 'Save payment', exact: true }).click();
  await expect(
    page.getByRole('dialog', { name: 'Record payment', exact: true }),
  ).toHaveCount(0);
  const all = await request.get('/api/payments', { headers });
  expect((await all.json()).filter((p) => p.loanId === loan.id)).toHaveLength(
    1,
  );
  await page
    .getByRole('searchbox', { name: 'Search payments or customers' })
    .fill(username);
  const paymentRow = page.getByRole('row').filter({ hasText: username });
  await paymentRow
    .getByRole('button', { name: 'Correct', exact: true })
    .click();
  await page.getByLabel('Amount (USD)', { exact: true }).fill('10.34');
  await page
    .getByLabel('Correction reason', { exact: true })
    .fill('Receipt amount corrected.');
  await page.getByRole('button', { name: 'Save payment', exact: true }).click();
  await expect(paymentRow).toContainText('$10.34');
  await paymentRow.getByRole('button', { name: 'Delete', exact: true }).click();
  await page
    .getByLabel('Deletion reason', { exact: true })
    .fill('Duplicate external receipt cancelled.');
  await page
    .getByRole('button', { name: 'Confirm deletion', exact: true })
    .click();
  await expect(paymentRow).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Audit History', exact: true })
    .click();
  await page
    .getByRole('searchbox', { name: 'Search actor, reference or reason' })
    .fill(savedId);
  await expect(page.getByRole('row')).toHaveCount(4);
  await expect(page.getByRole('table')).toContainText('PAYMENT DELETED');
  await expect(page.getByRole('table')).toContainText(
    'Receipt amount corrected.',
  );
  await page
    .getByRole('button', { name: 'View changes', exact: true })
    .first()
    .click();
  const changes = page.getByRole('dialog', {
    name: 'Recorded changes',
    exact: true,
  });
  await expect(changes).toContainText('$10.34');
  await expect(changes).toContainText('No record');
  await changes.getByRole('button', { name: 'Close', exact: true }).click();
  await page.screenshot({
    path: 'test-results/admin-audit.png',
    fullPage: true,
    animations: 'disabled',
  });
});

test('customer reads own history and schedule, edits profile and changes password', async ({
  page,
  request,
}) => {
  const { username, loan, headers } = await seed(request);
  expect(
    (
      await request.put('/api/loans/' + loan.id + '/approve', {
        headers,
        data: {
          reason: 'Approved for the requested principal.',
          privateNotes: 'Private reviewer assessment.',
        },
      })
    ).ok(),
  ).toBeTruthy();
  expect(
    (
      await request.post('/api/payments', {
        headers,
        data: {
          loanId: loan.id,
          amount: '20.00',
          paymentDate: '2026-01-01',
          status: 'PAID',
        },
      })
    ).ok(),
  ).toBeTruthy();
  await login(page, username, password);
  await page.getByRole('button', { name: 'My Payments', exact: true }).click();
  await expect(
    page.getByText('Approved for the requested principal.', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Private reviewer assessment.')).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Payment history', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('$80.00', { exact: true })).toBeVisible();
  await expect(page.getByRole('table').last()).toContainText('$33.34');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBeTruthy();
  await page.screenshot({
    path: 'test-results/customer-payments-mobile.png',
    fullPage: true,
    animations: 'disabled',
  });
  await page.setViewportSize({ width: 1366, height: 900 });
  await page
    .getByRole('button', { name: 'Account Settings', exact: true })
    .click();
  await page
    .getByLabel('Full name', { exact: true })
    .fill('Updated Feature Customer');
  await page.getByLabel('Phone number', { exact: true }).fill('098765432');
  await page.getByRole('button', { name: 'Save profile', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Profile updated');
  await page.getByLabel('Current password', { exact: true }).fill(password);
  await page
    .getByLabel('New password', { exact: true })
    .fill('changed-password-123');
  await page
    .getByLabel('Confirm new password', { exact: true })
    .fill('changed-password-123');
  await page
    .getByRole('button', { name: 'Change password and sign out', exact: true })
    .click();
  await expect(page).toHaveURL(/login/);
  await login(page, username, 'changed-password-123');
  await expect(page).toHaveURL(/customer\/dashboard/);
  await expect(page.locator('.sidebar-account')).toContainText(
    'Updated Feature Customer',
  );
});

test('admin filters reports and downloads matching CSV', async ({
  page,
  request,
}) => {
  const { username, loan, headers } = await seed(request);
  expect(
    (await request.put('/api/loans/' + loan.id + '/approve', { headers })).ok(),
  ).toBeTruthy();
  expect(
    (
      await request.post('/api/payments', {
        headers,
        data: {
          loanId: loan.id,
          amount: '17.23',
          paymentDate: '2026-01-01',
          status: 'PAID',
        },
      })
    ).ok(),
  ).toBeTruthy();
  await login(page);
  await page.getByRole('button', { name: 'Reports', exact: true }).click();
  await page
    .getByRole('combobox', { name: 'Report type', exact: true })
    .selectOption('payments');
  await page.getByLabel('From', { exact: true }).fill('2026-01-01');
  await page.getByLabel('To', { exact: true }).fill('2026-01-01');
  await page
    .getByRole('combobox', { name: 'Status', exact: true })
    .selectOption('PAID');
  await page.getByRole('button', { name: 'Run report', exact: true }).click();
  await page
    .getByRole('searchbox', { name: 'Search report references or customers' })
    .fill(username);
  await expect(page.getByRole('row').last()).toContainText('$17.23');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download CSV', exact: true }).click(),
  ]);
  const csv = await fs.readFile(await download.path(), 'utf8');
  expect(csv).toContain(username);
  expect(csv).toContain('17.23');
  expect(csv).toContain('2026-01-01');
  await page.screenshot({
    path: 'test-results/admin-reports.png',
    fullPage: true,
    animations: 'disabled',
  });
});
