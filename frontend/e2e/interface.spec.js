import { test, expect } from '@playwright/test';
const adminPassword = 'test-admin-password-123';
const names = [
  'Sok Dara',
  'Srey Nang',
  'Chan Vuthy',
  'Lim Sophea',
  'Men Rina',
  'Jon Vichea',
  'Malis Chen',
  'Rathana Sok',
  'Piseth Lim',
  'Nita Chan',
  'Sophal Ly',
  'Srey Mom',
];
const id = (n, type = 1) =>
  (type * 10000000 + n).toString() + '-1111-4111-8111-111111111111';
const customers = names.map((name, i) => ({
  id: id(i),
  fullName: name,
  email: 'profile' + i + '@demo.example',
  gender: 'Other',
  phoneNumber: '012 345 ' + String(i).padStart(3, '0'),
  address: 'Phnom Penh',
  job: i % 2 ? 'Designer' : 'Teacher',
  monthlyIncome: 750 + i * 150,
  createdAt: '2026-12-' + String(i + 1).padStart(2, '0') + 'T09:00:00Z',
}));
const statuses = [
  'PENDING',
  'APPROVED',
  'PENDING',
  'COMPLETED',
  'REJECTED',
  'APPROVED',
  'PENDING',
  'APPROVED',
];
const loans = statuses.map((status, i) => ({
  id: id(i, 2),
  customerId: customers[i].id,
  amount: [2500, 5000, 1800, 1200, 3500, 8000, 4200, 3000][i],
  termMonths: [12, 24, 12, 12, 24, 36, 24, 18][i],
  status,
  createdAt: '2026-12-0' + (i + 1) + 'T10:00:00Z',
}));
const payments = [
  {
    id: id(1, 3),
    loanId: loans[3].id,
    amount: 1200,
    paymentDate: '2026-12-01',
    status: 'PAID',
    createdAt: '2026-12-01T10:00:00Z',
  },
  {
    id: id(2, 3),
    loanId: loans[1].id,
    amount: 500,
    paymentDate: '2026-12-01',
    status: 'PAID',
    createdAt: '2026-12-01T10:00:00Z',
  },
];
async function fixture(page, endpoint, data) {
  await page.route('**/api/' + endpoint, (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({ json: data })
      : route.continue(),
  );
}
async function signIn(page, username = 'test-admin', password = adminPassword) {
  await page.goto('/login');
  await page.getByLabel('Username', { exact: true }).fill(username);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Login', exact: true }).click();
}
async function navigateMobile(page, label) {
  await page
    .getByRole('button', { name: 'Open navigation', exact: true })
    .click();
  await page
    .locator('aside')
    .getByRole('button', { name: label, exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Open navigation', exact: true }),
  ).toHaveAttribute('aria-expanded', 'false');
}

test('admin interface supports search, pagination, status filters and a mobile drawer', async ({
  page,
}) => {
  await fixture(page, 'customers', customers);
  await fixture(page, 'loans', loans);
  await fixture(page, 'payments', payments);
  await signIn(page);
  await expect(page).toHaveURL(/admin\/dashboard/);
  await expect(page.getByText('$1,700.00', { exact: true })).toBeVisible();
  await page.screenshot({
    path: 'test-results/admin-dashboard.png',
    fullPage: true,
    animations: 'disabled',
  });
  await page.getByRole('button', { name: 'Customers', exact: true }).click();
  await expect(page.getByRole('row')).toHaveCount(9);
  await page.getByRole('button', { name: 'Next page', exact: true }).click();
  await expect(
    page.getByText('Showing 9-12 of 12', { exact: true }),
  ).toBeVisible();
  await page
    .getByRole('searchbox', { name: 'Search customers', exact: true })
    .fill('profile11@demo.example');
  await expect(page.getByRole('row')).toHaveCount(2);
  const view = page
    .getByRole('row')
    .last()
    .getByRole('button', { name: 'View', exact: true });
  await view.click();
  await expect(
    page.getByRole('dialog', { name: 'Srey Mom', exact: true }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(view).toBeFocused();
  await page
    .getByRole('searchbox', { name: 'Search customers', exact: true })
    .fill('nothing-matches');
  await expect(
    page.getByRole('heading', { name: 'No matching customers', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Loans', exact: true }).click();
  await page
    .getByRole('combobox', { name: 'Filter by status', exact: true })
    .selectOption('COMPLETED');
  await expect(page.getByRole('row')).toHaveCount(2);
  await expect(page.getByRole('row').last()).toContainText('COMPLETED');
  await page
    .getByRole('combobox', { name: 'Filter by status', exact: true })
    .selectOption('ALL');
  await page.screenshot({
    path: 'test-results/admin-loans.png',
    fullPage: true,
    animations: 'disabled',
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.sidebar')).toBeHidden();
  const trigger = page.getByRole('button', {
    name: 'Open navigation',
    exact: true,
  });
  await trigger.click();
  await expect(
    page.getByRole('dialog', { name: 'Admin navigation', exact: true }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await navigateMobile(page, 'Payments');
  await expect(
    page.getByRole('heading', { name: 'Payments', exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({
    path: 'test-results/admin-mobile.png',
    fullPage: true,
    animations: 'disabled',
  });
});

test('customer interface shows completed status, usable mobile cards and an application summary', async ({
  page,
  request,
}) => {
  const username = 'ui-customer-' + Date.now();
  const password = 'customer-password-123';
  const response = await request.post('/api/auth/register', {
    data: {
      username,
      password,
      fullName: 'Malis Chen',
      email: username + '@example.com',
      gender: 'Female',
      phoneNumber: '012345678',
      address: 'Phnom Penh',
      job: 'Designer',
      monthlyIncome: '900.00',
    },
  });
  expect(response.ok()).toBeTruthy();
  await fixture(page, 'loans/me', [loans[0], loans[1], loans[3]]);
  await fixture(page, 'loans/me/account', {
    currency: 'USD',
    accountBalance: 6200,
    totalRepaid: 1700,
    outstandingBalance: 4500,
  });
  for (const l of [loans[0], loans[1], loans[3]])
    await fixture(page, 'loans/me/' + l.id + '/details', {
      loan: l,
      paid: 0,
      outstanding: l.amount,
      overdue: 0,
      payments: [],
      schedule: [],
      decisions: [],
      scheduleAvailable: false,
    });
  await signIn(page, username, password);
  await expect(page).toHaveURL(/customer\/dashboard/);
  await expect(page.getByText('Completed', { exact: true })).toBeVisible();
  await page.screenshot({
    path: 'test-results/customer-dashboard.png',
    fullPage: true,
    animations: 'disabled',
  });
  await page
    .locator('aside')
    .getByRole('button', { name: 'My Applications', exact: true })
    .click();
  await page
    .getByRole('searchbox', { name: 'Search applications', exact: true })
    .fill('LN-20000003');
  await expect(page.getByRole('row')).toHaveCount(2);
  await expect(page.getByRole('row').last()).toContainText('COMPLETED');
  await page
    .getByRole('searchbox', { name: 'Search applications', exact: true })
    .fill('');
  await page
    .getByRole('combobox', { name: 'Filter by status', exact: true })
    .selectOption('COMPLETED');
  await page.getByRole('button', { name: 'View details', exact: true }).click();
  const dialog = page.getByRole('dialog', {
    name: 'Application details',
    exact: true,
  });
  await expect(dialog).toContainText('fully paid');
  await expect(
    page.getByRole('button', { name: 'Close details', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(
    dialog.getByRole('button', { name: 'Close', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('button', { name: 'Close details', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await page
    .getByRole('combobox', { name: 'Filter by status', exact: true })
    .selectOption('ALL');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.sidebar')).toBeHidden();
  await expect(
    page.locator('.applications-mobile .application-card'),
  ).toHaveCount(3);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({
    path: 'test-results/customer-applications-mobile.png',
    fullPage: true,
    animations: 'disabled',
  });
  await navigateMobile(page, 'Apply for Loan');
  await page.getByLabel('Amount (USD)', { exact: true }).fill('2500');
  await page.getByRole('button', { name: '24 months', exact: true }).click();
  await expect(page.getByLabel('Term (months)', { exact: true })).toHaveValue(
    '24',
  );
  await expect(page.locator('.application-summary')).toContainText('$2,500.00');
  await expect(page.locator('.application-summary')).toContainText('24 months');
  await page.getByLabel('Amount (USD)', { exact: true }).fill('-1');
  await page
    .getByRole('button', { name: 'Submit application', exact: true })
    .click();
  expect(
    await page
      .getByLabel('Amount (USD)', { exact: true })
      .evaluate((input) => input.validity.rangeUnderflow),
  ).toBeTruthy();
  await page.getByLabel('Amount (USD)', { exact: true }).fill('2500');
  await page
    .getByRole('heading', { name: 'Apply for a loan', exact: true })
    .click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: 'test-results/customer-application-mobile.png',
    fullPage: true,
    animations: 'disabled',
  });
});
