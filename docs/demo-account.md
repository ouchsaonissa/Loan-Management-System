# Customer demo account

The customer Overview now shows a USD demo account balance, total repaid, and loan balance owed. An administrator's approval adds the loan principal to that customer's demo credit. Pending and rejected applications contribute nothing.

For example, approving a $1,500 loan shows $1,500 account balance and $1,500 owed. Recording a $500 PAID repayment leaves $1,500 demo account credit, shows $500 repaid and $1,000 owed. Payments are recorded externally; they do not withdraw from the demo account. UNPAID and LATE records do not count as repayments. Completing the loan preserves its original credit.

This version has no withdrawals, spending, transfers, interest or fees. The balance represents all approved demo credit, including existing approved/completed loans. A future spending feature requires a persistent account transaction ledger and its own balance/locking rules.

## API and consistency

`GET /api/loans/me/account` is customer-only. The server resolves the customer from the authenticated identity; it accepts no owner or balance from the browser. Example response:

```json
{
  "currency": "USD",
  "accountBalance": 1500.00,
  "totalRepaid": 500.00,
  "outstandingBalance": 1000.00
}
```

The account credit is derived from APPROVED and COMPLETED loan principal. These loan amounts are already immutable and their history cannot be deleted through the API. Repeated approval attempts are rejected under the existing loan lock, so there is no additional credit operation that could run twice. No schema migration or backfill is needed. Decimal sums run on the server in one repeatable-read transaction; paid amounts are scoped to the same customer and credited loan statuses.

The customer dashboard reloads on entry, every 15 seconds while visible, when the window regains focus, and through Refresh balances. Failed requests show an error and unavailable amounts instead of an invented zero.

## Verification

Backend regression coverage checks zero/pending/rejected balances, approval, repeat-approval rejection, customer isolation, forbidden writes, multiple loans/payments, exact cents, completion and payment corrections/deletion. A browser workflow checks the automatic update after admin approval, repayment figures, failure/retry and mobile layout against the actual test API.

Verified on 2026-12-06: 31 backend tests, 7 frontend session tests and 6 browser workflows passed; the production frontend build and local Docker rebuild passed.
