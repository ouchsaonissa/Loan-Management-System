# Loan workflow features

Implemented for the educational demo on 2026-12-06.

## Customer payments and schedules

Open **My Payments**, select a loan, and inspect its principal, paid amount, outstanding amount, overdue amount, payment records and monthly schedule. Application details also include this activity. The server resolves the customer identity and rejects requests for other customers' loans with 404; changing a loan ID in the URL does not grant access.

`GET /api/loans/me/{id}/details` returns the customer's loan activity. `GET /api/loans/{id}/details` is the administrator equivalent. Customers have read-only payment access; administrators continue recording actual payments.

The agreed schedule is principal-only. The first payment is due one calendar month after approval, using UTC dates. Later due dates are monthly anniversaries of that first due date, clipped to the last valid day of shorter months. Each regular payment is principal divided by the term, rounded down to cents; the final payment contains the remainder. Very small amounts over long terms can produce zero-dollar regular instalments; these count as settled. Instalments always sum to the exact principal, with no interest or fees.

PAID records are allocated to the earliest instalments first, including early repayments. UNPAID/LATE records do not count as money received. An unpaid amount is overdue only after its due date; today's due amount is DUE. Corrections and deletions recalculate the schedule from the current paid records.

Older approved loans have no reliable approval date in the previous schema. Their balances and payment records remain available, but their schedule is marked unavailable. An administrator may set the first due date once in Loan details, using `PUT /api/loans/{id}/schedule` with `{"firstDueDate":"YYYY-MM-DD"}`. This date must be today or later. Existing schedules cannot be overwritten through this endpoint.

## Loan decisions

The admin Approve/Reject dialog requires a customer-visible reason and accepts optional private notes. The loan records the decision time and public reason. The audit history preserves the reviewer identity, reason, private notes and before/after values. Customer responses include only public reasons and times.

`PUT /api/loans/{id}/approve` and `/reject` accept `{"reason":"…","privateNotes":"…"}`. Existing clients may omit the body; the API then stores an explicit default decision message. New clients should provide a useful explanation. Only pending loans may receive a decision, under the existing loan lock.

## Payment audit and duplicate protection

Every new payment receives a stable UUID, displayed as a short PM reference. New records, corrections and deletions produce audit entries with actor, time and snapshots. Corrections and deletions require a nonblank reason of at most 1,000 characters in the `reason` query parameter. **Audit History** remains available after a payment is deleted; there is no audit edit/delete API. Historical actions from before this feature cannot be reconstructed.

The payment form sends a UUID `Idempotency-Key` header when creating a payment. It preserves that key if a response is lost and the user retries. The server serializes writes under the loan lock and stores the original receipt in the same transaction. The same key and payload return the original response without another payment. A different payload with the same key conflicts. Even after correction/deletion, replaying the original request returns its original receipt without recreating the payment. Start a new payment form for a distinct transaction. Older clients without the optional header remain compatible but do not receive retry protection.

`GET /api/audit` and `/api/audit/{recordId}` are administrator-only. These are application audit records for a learning project, not a tamper-proof external accounting ledger.

## Account settings

Customers can update their own profile through **Account Settings**. The form reuses the existing customer field validation, including unique email and decimal income validation. The server chooses the profile from the authenticated account, not from submitted IDs. Full-name changes update both the customer and linked account.

Changing a password requires the current password, a different new password of 6–72 characters, and at most 72 UTF-8 bytes. The server revokes refresh sessions and increments a credential version checked on access tokens; existing sessions must sign in again. The browser clears its session after success. No password or token is written to the audit records.

Endpoints: `GET/PUT /api/account/profile`, `PUT /api/account/password` with `currentPassword` and `newPassword`.

## Reports and CSV

Administrators can select Loans or Payments, an inclusive date range and a status in **Reports**. Loan dates use submission dates in UTC; payment dates use the recorded payment/due date. Status is the current status, not a historical snapshot. Requested-principal/recorded-amount totals include all matching rows; payments received includes only PAID payment rows.

`GET /api/reports/{loans|payments}?from=YYYY-MM-DD&to=YYYY-MM-DD&status=ALL` produces the report. Append `/csv` before the query to download it. The export uses the last successfully run report's date/status filters. Local table search affects the screen only, and CSV includes all rows matching the report filters. Cells are quoted and formula-leading customer names are neutralized for spreadsheet use.

Reports and audit lists currently load the permitted dataset into memory. Server-side pagination and larger-volume reporting remain future improvements.

## Updating an existing demo

The default development schema update adds nullable loan decision/schedule fields, credential-version columns defaulted to zero, and new audit/receipt tables. Existing loans, accounts and payment records are retained. Existing access/refresh tokens remain compatible at version zero until a password is changed. Do not delete the MySQL volume to install these features.

Use `scripts/demo.ps1 start` to rebuild the local educational demo. Public domain/tunnel activation is a separate setup step.

Verification: 39 backend tests, 7 session tests, 9 browser workflows, the frontend production build, Docker builds and an isolated real-MySQL workflow check passed. The final browser feature checks also passed after the mobile/audit presentation refinements. Existing local demo record counts were checked before and after the schema update.
