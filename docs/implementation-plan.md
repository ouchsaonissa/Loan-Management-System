# Implementation plan

1. [x] Secure public registration, backend roles and customer ownership; remove sensitive logging and default production credentials.
2. [x] Add guarded customer/loan CRUD and payment records. Count only PAID records against principal; reject overpayment and complete fully paid loans. Keep interest outside this version because no interest calculation policy exists.
3. [x] Connect all forms and tables, add visible errors and submission states, and handle token refresh/logout.
4. [x] Align Java 21, Docker ports and CI checks; document local setup and sanitize the database export.
5. [x] Verify authorization, record ownership, payment balances, deletion rules, token rotation and frontend builds. Preserve existing user edits. Publish the Git branch only when requested; do not deploy production infrastructure.

Payments use the loan's existing USD principal only. Administrative edits/deletes are corrections, not an immutable accounting ledger. Production accounting/audit requirements remain a separate project.

## Verification completed on 2026-12-06

| Check | Result |
| --- | --- |
| Backend `mvnw.cmd clean verify` on Java 21 | 26 tests passed, including legacy admin password rotation and concurrent payment writes |
| Frontend `npm test` on Node 24 | 7 session tests passed |
| Frontend `npm run build` | Production build passed |
| Playwright `npm run test:e2e` | 3 browser workflows passed, including request failure/retry and a mobile view |
| `npm audit --audit-level=high` | Zero reported vulnerabilities |
| Development and production Compose configurations | Validated |
| Backend and frontend Docker images | Built successfully; both run their automated tests during the build |
| Isolated Nginx / Spring Boot / MySQL 8.0.46 stack | Login, customer CRUD, role restrictions, customer loan submission, approval, payment balances, completion/reopening, deletion guards, refresh rotation and logout passed |
| Concurrent writes against MySQL | Simultaneous overpayments and simultaneous payment corrections each allowed one valid write and rejected the conflicting write |
| Browser origin handling through Nginx | Same-origin requests on an alternate frontend port passed; an untrusted origin remained blocked |

The container check identified and fixed Nginx dropping the frontend port from the forwarded Host header. The proxy now preserves the full header. CI image tags also accept the existing Docker Hub username secret, with an optional repository-variable override.

Docker verification used a separate project, database volume and loopback ports with synthetic records. Existing project databases were not modified. This verifies fresh-database startup and workflows; it does not validate migration of historical data or a production deployment.

## Portal and feature follow-up on 2026-12-06

The admin and customer portals now share a blue-and-teal dashboard design with responsive navigation, searchable and paginated lists, status filters, accessible dialogs, and clearer application forms. The [feature review](feature-review.md) records the remaining gaps and prioritizes customer payment history and outstanding balances next.

The follow-up also fixes oversized-password validation and keeps linked customer/account names consistent. Final verification passed 28 backend tests, 7 frontend session tests, 5 browser workflows and the production frontend build. The local Docker demo was rebuilt with these changes; the public Cloudflare connection remains pending.

## Customer demo balance follow-up

The customer dashboard now shows demo account credit after loan approval, total repaid and outstanding principal. Existing approved and completed loans are included automatically. Credits are derived from immutable approved loan history, so retries cannot double-credit the account. Repayments reduce the loan debt; this version has no withdrawals or transfers from the demo account. See [account rules and API](demo-account.md).

Verification passed 31 backend tests, 7 session tests, 6 browser workflows and the production build. The Docker demo was rebuilt, its frontend/backend responded successfully, and the customer account layout was visually checked at mobile width.

## Six-feature follow-up

- [x] Customer-owned payment history and per-loan principal balances.
- [x] Customer-visible decision reasons, reviewer/time audit and separate private admin notes.
- [x] Payment creation/correction/deletion audit, required correction reasons, stable references and idempotent creation retries.
- [x] Customer profile editing and password changes that revoke access and refresh sessions.
- [x] Principal-only monthly schedules, oldest-instalment allocation, exact-cent final rounding and calculated overdue principal.
- [x] Administrator date/status-filtered loan/payment reports and CSV downloads.

The [feature guide](feature-guide.md) documents rules, endpoints and compatibility. Verification passed 39 backend tests, 7 session tests and all 9 browser workflows; the final 3 feature workflows were repeated after presentation refinements. Production frontend and Docker builds passed. Real MySQL checks cover ownership, schedule rounding, concurrent retry protection, corrections/completion, retained audit, CSV filtering and session revocation. Existing local demo record counts were preserved during the schema update. Screenshots were reviewed on desktop and mobile. Public Cloudflare hosting remains a separate pending step.
