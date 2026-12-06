import { test, expect } from '@playwright/test';
const password = 'test-admin-password-123';
const unique = () =>
  'Browser-' + Date.now() + '-' + Math.floor(Math.random() * 100000);
async function login(page) {
  await page.goto('/login');
  await page.getByLabel('Username', { exact: true }).fill('test-admin');
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await expect(page).toHaveURL(/admin\/dashboard/);
}
async function fillCustomer(page, name) {
  for (const [label, value] of [
    ['Full name', name],
    ['Gender', 'Female'],
    ['Email', name + '@example.com'],
    ['Phone number', '012345678'],
    ['Address', 'Phnom Penh'],
    ['Occupation', 'Teacher'],
    ['Monthly income (USD)', '700.50'],
  ])
    await page.getByLabel(label, { exact: true }).fill(value);
}

test('administrator creates, edits and deletes an unlinked customer', async ({
  page,
}) => {
  const name = unique();
  await login(page);
  await page.getByRole('button', { name: 'Customers', exact: true }).click();
  await page.getByRole('button', { name: 'Add customer', exact: true }).click();
  await fillCustomer(page, name);
  await page
    .getByRole('button', { name: 'Save customer', exact: true })
    .click();
  let row = page.getByRole('row').filter({ hasText: name });
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByLabel('Full name', { exact: true }).fill(name + ' Updated');
  await page
    .getByRole('button', { name: 'Save customer', exact: true })
    .click();
  row = page.getByRole('row').filter({ hasText: name + ' Updated' });
  await expect(row).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await row.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(row).toHaveCount(0);
});

test('administrator creates a loan, approves it, records payments and corrects a payment', async ({
  page,
  request,
}) => {
  const auth = await request.post('/api/auth/login', {
    data: { username: 'test-admin', password },
  });
  expect(auth.ok()).toBeTruthy();
  const session = await auth.json();
  const headers = { Authorization: 'Bearer ' + session.accessToken };
  const name = unique();
  const customerResponse = await request.post('/api/customers', {
    headers,
    data: {
      fullName: name,
      gender: 'Female',
      email: name + '@example.com',
      phoneNumber: '012345678',
      address: 'Phnom Penh',
      job: 'Teacher',
      monthlyIncome: '700.50',
    },
  });
  expect(customerResponse.ok()).toBeTruthy();
  const customer = await customerResponse.json();
  await login(page);
  await page.getByRole('button', { name: 'Loans', exact: true }).click();
  await page.getByRole('button', { name: 'Create loan', exact: true }).click();
  await page.getByLabel('Customer', { exact: true }).selectOption(customer.id);
  await page.getByLabel('Principal (USD)', { exact: true }).fill('1500.00');
  await page.getByLabel('Term (months)', { exact: true }).fill('12');
  await page.getByRole('button', { name: 'Save loan', exact: true }).click();
  const row = page.getByRole('row').filter({ hasText: name });
  await expect(row).toContainText('PENDING');
  await row.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByLabel('Term (months)', { exact: true }).fill('24');
  await page.getByRole('button', { name: 'Save loan', exact: true }).click();
  await expect(row).toContainText('24 months');
  await row.getByRole('button', { name: 'Approve', exact: true }).click();
  await page
    .getByLabel('Customer-visible reason', { exact: true })
    .fill('Approved after reviewing the customer profile.');
  await page
    .getByRole('button', { name: 'Confirm approval', exact: true })
    .click();
  await expect(row).toContainText('APPROVED');
  const all = await request.get('/api/loans', { headers });
  const loan = (await all.json()).find((l) => l.customerId === customer.id);
  await page.getByRole('button', { name: 'Payments', exact: true }).click();
  for (const amount of ['500.00', '1000.00']) {
    await page
      .getByRole('button', { name: 'Record payment', exact: true })
      .click();
    await page.getByLabel('Loan', { exact: true }).selectOption(loan.id);
    await page.getByLabel('Amount (USD)', { exact: true }).fill(amount);
    await page
      .getByLabel('Payment / due date', { exact: true })
      .fill('2026-01-01');
    await page
      .getByRole('button', { name: 'Save payment', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Record payment', exact: true }),
    ).toHaveCount(0);
  }
  const status = await request.get('/api/loans/' + loan.id, { headers });
  expect((await status.json()).status).toBe('COMPLETED');
  const paymentRow = page
    .getByRole('row')
    .filter({ hasText: name })
    .filter({ hasText: '$1,000.00' });
  await paymentRow
    .getByRole('button', { name: 'Correct', exact: true })
    .click();
  await page.getByLabel('Amount (USD)', { exact: true }).fill('900.00');
  await page
    .getByLabel('Correction reason', { exact: true })
    .fill('Corrected the recorded amount against the receipt.');
  await page.getByRole('button', { name: 'Save payment', exact: true }).click();
  await expect(
    page
      .getByRole('row')
      .filter({ hasText: name })
      .filter({ hasText: '$900.00' }),
  ).toBeVisible();
  const balance = await request.get('/api/payments/balance/' + loan.id, {
    headers,
  });
  expect((await balance.json()).outstanding).toBe(100);
  await page.screenshot({
    path: 'test-results/payment-workflow.png',
    fullPage: true,
  });
});

test('customer registers, applies and sees only their application', async ({
  page,
}) => {
  const name = unique();
  await page.goto('/register');
  for (const [label, value] of [
    ['Full Name', name],
    ['Username', name],
    ['Email', name + '@example.com'],
    ['Phone Number', '012345678'],
    ['Address', 'Phnom Penh'],
    ['Job', 'Teacher'],
    ['Monthly Income', '700.50'],
    ['Password', 'customer-password-123'],
    ['Confirm Password', 'customer-password-123'],
  ])
    await page.getByLabel(label, { exact: true }).fill(value);
  await page.getByLabel('Gender', { exact: true }).selectOption('Female');
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await expect(page).toHaveURL(/customer\/dashboard/);
  await page
    .locator('aside')
    .getByRole('button', { name: 'Apply for Loan', exact: true })
    .click();
  await page.getByLabel('Amount (USD)', { exact: true }).fill('345.67');
  await page.getByLabel('Term (months)', { exact: true }).fill('12');
  await page
    .getByRole('button', { name: 'Submit application', exact: true })
    .click();
  await expect(page.getByRole('alert')).toContainText('submitted');
  await page
    .getByRole('button', { name: 'My Applications', exact: true })
    .click();
  await expect(page.getByRole('row')).toHaveCount(2);
  await expect(page.getByRole('row').last()).toContainText('345.67');
  await page.route('**/api/loans/me', (route) => route.abort());
  await page.reload();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByText('No loan applications found')).toHaveCount(0);
  await page.unroute('**/api/loans/me');
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(page.getByRole('row')).toHaveCount(2);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: 'test-results/customer-mobile.png',
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Logout', exact: true }).click();
  await expect(page).toHaveURL(/login/);
});
