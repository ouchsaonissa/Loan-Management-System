# Feature review and next steps

Reviewed against the current Spring Boot services, API permissions, React pages, and browser workflows on 2026-12-06. The target is a small educational project with a complete, understandable demonstration.

Source anchors: [loan model](../backend/src/main/java/com/group6/loanmanagement/entity/Loan.java), [payment rules](../backend/src/main/java/com/group6/loanmanagement/service/PaymentService.java), [API permissions](../backend/src/main/java/com/group6/loanmanagement/config/SecurityConfig.java), and [account endpoints](../backend/src/main/java/com/group6/loanmanagement/controller/AuthController.java).

## What is working

- Customer registration/login, refresh-token rotation and logout.
- Customer dashboard demo account credits after approval, plus total repaid and outstanding principal. See [demo account behavior](demo-account.md).
- Backend role checks and customer-owned loan submission/history.
- Customer CRUD for administrators, including guarded deletion.
- Pending loan editing, approval/rejection, and guarded deletion of loan history.
- Payment recording/correction/deletion, principal balances, overpayment rejection, and automatic completion/reopening.
- Database locking around loan decisions and payment changes, including concurrent-write checks.
- A separate temporary domain-demo configuration that can be started/stopped without a rented server. Public tunnel activation still requires the Cloudflare route and local token.

## Improvements made during this review

- Shared blue/teal workspace layout for admin and customer portals.
- Mobile navigation drawer with Escape, keyboard focus handling, and a skip-to-content link.
- Search, status filters and pagination for record lists. Pagination currently runs in the browser after loading the permitted records.
- Consistent status badges, including COMPLETED; currency/date formatting; customer names instead of raw IDs in the admin overview.
- Actual API-derived overview metrics and application distribution; no invented trends or financial predictions.
- Customer application details, mobile application cards, term shortcuts and a request summary.
- Keyboard-accessible detail/edit dialogs, clearer empty/error states and more readable form typography.
- Signup now handles passwords beyond the encoder's byte limit as a validation error; login rejects unsupported lengths instead of reaching the password encoder. The 72-byte boundary and multibyte input have regression coverage.
- Administrator edits to a registered customer's full name now update the linked account name, so subsequent logins and token refreshes show the same name.

## Follow-up implementation

The six requested additions are now implemented: customer payment history/per-loan balances, public decision reasons with private admin notes, payment audit history and retry protection, account settings/password change, principal-only monthly schedules, and date/status-filtered CSV reports. The [feature guide](feature-guide.md) documents their behavior, APIs and compatibility limits. Remaining recommendations include login throttling and server-side pagination; the original assessment below records the gaps that motivated this work.

## Original recommended feature order

| Priority | Feature | Current gap | Useful first version |
| --- | --- | --- | --- |
| 1 | Customer payment history and per-loan balances | The dashboard now shows demo credit, repaid and outstanding totals; customers still cannot inspect individual payment records. | A read-only customer page with own-loan principal, paid amount, outstanding amount, and payment dates/statuses. Ownership must be checked on the server. |
| 1 | Decision reasons and decision history | A loan stores status and creation time, without reviewer, decision time or rejection explanation. | Record reviewer and timestamp; allow a customer-visible decision reason and keep private admin notes separate. Preserve the decision history. |
| 1 | Payment references, duplicate-request protection and audit history | Payment create requests have no idempotency key/reference; corrections/deletions have no persistent actor/reason history. | Give each create request an idempotency key and preserve who corrected a payment, when, why, and its previous values. Replaying the same request must not reduce the balance twice. |
| 2 | Principal-only instalment schedule | The term is stored, but no actual schedule or automatic overdue calculation exists. UNPAID/LATE are manually classified records. | Define a start date, due-date rules and rounding; generate instalments whose total equals principal, then calculate overdue amounts from unpaid due instalments. Keep the schedule distinct from received-payment records. |
| 2 | Account settings and password change | Customers cannot update their own contact details or change their password in the app. | Authenticated profile editing with existing field validation; require the current password for a password change and revoke refresh sessions afterwards. |
| 2 | Login throttling | The login endpoint does not limit repeated failed attempts. | A short, bounded cooldown with a clear retry response and tests; sufficient for the single-instance educational demo without adding Redis. |
| 2 | Server-side search/pagination and summary endpoints | Lists currently load all records and dashboards calculate summaries in the browser. | Pageable API queries with stable sorting, permitted filters and small summary responses. Keep UI filtering semantics consistent with the backend. |
| 3 | Date-filtered reports and CSV export | There is no reporting period or downloadable report. | Basic loan/payment summaries by date and status, with an export matching the selected filters. An administrator-only CSV is enough for the course demo. |

## Start with customer payments

This closes the largest gap between the admin and customer experience and reuses the existing payment calculation rules.

Suggested acceptance checks:

1. A customer sees only their own loans and payment records, even when requesting another customer's loan ID directly.
2. Paid principal plus outstanding principal equals the loan principal. UNPAID/LATE records do not count as received money.
3. Admin payment corrections are reflected after refreshing the customer view.
4. A newly approved loan with no payments shows zero paid and the full principal outstanding.
5. A fully paid loan shows COMPLETED and zero outstanding, including on mobile.

## Business rules to settle before larger additions

The current app is principal-only: no interest or fees are calculated. Loan approval credits a demo account; it does not execute a real money transfer. Before adding interest or a repayment engine, define the calculation method, start date, payment allocation and rounding rules. Adding a rate field alone would make the displayed balances misleading.

An editable payment register is suitable for this learning exercise. An immutable financial ledger, formal disbursement workflow and jurisdiction-specific lending requirements are outside this review's implementation scope.

No email delivery, PDF export, additional staff role, or new infrastructure is required to complete the recommended first feature.

## Verification for these changes

- Backend clean verification: 28 tests passed, including the new password-boundary and linked-account-name regressions.
- Frontend session tests: 7 passed. Production build passed.
- Browser checks: 5 passed, covering the original customer CRUD, loan/payment lifecycle and customer application workflow, plus admin search/pagination/filtering, reference searches, mobile navigation, keyboard focus and customer request summaries.
- UI screenshots use fictional test fixtures. The workflow tests exercise the actual API against the isolated test database.
