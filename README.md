# Loan Management System - Group 6

Spring Boot REST API, React/Vite frontend, and MySQL. Administrators manage customers, loan applications, and payment records. Customers register, apply for loans, and see only their own applications.

## Run locally with Docker

Requirements: Docker Desktop with its Linux engine running, and Docker Compose.

1. From the project root, run PowerShell: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/setup-local.ps1`. It creates a git-ignored `.env` containing unique credentials and preserves an existing file. Alternatively copy `.env.example` to `.env` and replace all placeholders.
2. Run `docker compose up --build`.
3. Open http://localhost:5173. Sign in using `ADMIN_USERNAME` and `ADMIN_PASSWORD` from your local `.env`. Login fields start empty.
4. To stop containers while retaining records, run `docker compose down`.

There is no built-in admin password. Bootstrap credentials create an administrator when that username is absent and preserve secure existing passwords. An existing legacy `admin/admin123` account blocks startup until `ADMIN_USERNAME=admin` and a new `ADMIN_PASSWORD` of at least 12 characters are provided; only that known demo password is rotated. Remove `ADMIN_PASSWORD` and `ADMIN_USERNAME` from the runtime environment after initial setup. Store production secrets outside source control.

Existing MySQL volumes retain their old users and passwords. Changing `.env` does not change credentials inside a previously initialized database. Back up existing data and provision the `loan_app` database user to match your environment before switching an existing installation. Do not delete a volume to resolve an authentication error.

## Run backend and frontend separately

For a temporary public demo from your laptop, see [Temporary domain demo](docs/temporary-domain-demo.md). It uses Cloudflare Tunnel and includes explicit start/stop commands.

For the portal improvements and recommended next features, see [Feature review](docs/feature-review.md).

The customer dashboard includes a [demo account balance](docs/demo-account.md) credited by approved loans, with separate repayment and outstanding-loan totals.

See the [feature guide](docs/feature-guide.md) for customer payment history, repayment schedules, account settings, decision reasons, payment audit/retry protection, and administrator CSV reports.

Requirements: JDK 21, Node.js 24, MySQL 8, and an application database user with access to `loan_management`.

Set these environment variables in the terminal that starts the backend:

- `DB_URL`: e.g. `jdbc:mysql://localhost:3306/loan_management?serverTimezone=UTC` (use port 3307 when connecting to the Compose MySQL container from the host).
- `DB_USERNAME`: `loan_app`.
- `DB_PASSWORD`: your database user's password.
- `JWT_SECRET`: a random secret of at least 32 bytes.
- `ADMIN_USERNAME` and `ADMIN_PASSWORD`: optional first-run administrator; password must contain at least 12 characters.
- `CORS_ALLOWED_ORIGINS`: optional comma-separated frontend origins; defaults to http://localhost:5174 and http://localhost:5173.

A root `.env` is read by Docker Compose, not automatically by Java or PowerShell. Set the environment variables explicitly for separate processes.

Backend: `cd backend`, then `.\mvnw.cmd spring-boot:run` (Linux/macOS: `./mvnw spring-boot:run`).

Frontend in another terminal: `cd frontend`, `npm ci`, `npm run dev`. Open http://localhost:5174. PowerShell users with script execution restrictions can use `npm.cmd`. Vite proxies `/api` to port 8080; `API_PROXY_TARGET` overrides that development target. `VITE_API_BASE_URL` is an optional build-time override; same-origin `/api` is the default.

## Workflows and rules

- Public signup creates CUSTOMER accounts only. ADMIN privileges cannot be requested through signup. The legacy STAFF enum is retained for existing data, but STAFF has no management permissions in this version.
- Administrators can create/edit customers. Registered customer profiles and customers with loan history cannot be deleted through customer management.
- Administrators can create loans and edit pending loans. Only pending loans can be approved or rejected. Pending/rejected loans can be deleted; approved/completed loan history is retained.
- Amounts require at most two decimal places; loan principal must be at least USD 1.00. Terms are whole months from 1 through 600.
- Payments can be recorded/corrected/deleted for approved or completed loans. Only PAID records reduce the USD principal. UNPAID/LATE are manually classified records, not an automatically generated repayment schedule.
- Customers can inspect their own payment history and principal-only monthly schedule. New approvals set the first due date one month later; instalments allocate paid principal oldest first. Older loans require an explicit first due date from an administrator.
- Payment corrections/deletions require a reason and preserve an audit history. The payment form uses an idempotency key to prevent duplicate recording on retries. Loan decision reasons are public to the customer; private admin notes remain administrator-only.
- Paid records cannot use a future UTC date. Overpayments are rejected. Full payment marks a loan COMPLETED; corrections can reopen it as APPROVED. Interest and fees are not calculated because this version has no defined interest policy.
- Payment changes and loan decisions lock the loan row to prevent conflicting concurrent writes. Foreign keys protect customer/loan/payment links.
- Access tokens expire after 15 minutes by default. The frontend refreshes and retries once. Logout revokes the current refresh token and clears local authentication. Already-issued access tokens remain valid until expiry; other device sessions are independent.
- Customer password changes require the current password and revoke both access and refresh sessions across devices. Customers can also update their own profile in Account Settings.

## API

| Access | Method | Endpoint | Purpose |
| --- | --- | --- | --- |
| Public | POST | /api/auth/register, /api/auth/login | Customer signup / login |
| Token holder | POST | /api/auth/refresh, /api/auth/logout | Rotate / revoke refresh token |
| Customer | GET, POST | /api/loans/me | List own applications / apply; ownership comes from authentication |
| Customer | GET | /api/loans/me/account | Demo credit, repaid and outstanding totals |
| Customer | GET | /api/loans/me/{id}/details | Own payments, balances, schedule and public decision history |
| Customer | GET, PUT | /api/account/profile | Read / update own profile |
| Customer | PUT | /api/account/password | Change password and revoke sessions |
| Admin | GET, POST | /api/customers | List / create customers |
| Admin | GET, PUT, DELETE | /api/customers/{id} | Read / edit / guarded deletion |
| Admin | GET, POST | /api/loans | List / create loans |
| Admin | GET, PUT, DELETE | /api/loans/{id} | Read / edit pending / guarded deletion |
| Admin | GET | /api/loans/customer/{customerId} | Customer loan history |
| Admin | PUT | /api/loans/{id}/approve, /api/loans/{id}/reject | Decide pending application |
| Admin | GET, POST | /api/payments | List / record payments |
| Admin | GET, PUT, DELETE | /api/payments/{id} | Read / correct / delete payment |
| Admin | GET | /api/payments/balance/{loanId} | Principal, paid, outstanding |
| Admin | GET | /api/loans/{id}/details | Loan payments, balances and schedule |
| Admin | PUT | /api/loans/{id}/schedule | Initialize a missing legacy schedule once |
| Admin | GET | /api/audit, /api/audit/{id} | Audit records, including deleted payment history |
| Admin | GET | /api/reports/{loans\|payments}, /api/reports/{loans\|payments}/csv | Date/status-filtered reports and CSV |
| Public | GET | /actuator/health | Health check |

Anonymous protected requests return 401; authenticated requests without the required role return 403. API validation errors include a message and field errors.

## Verification and CI

- Backend: `cd backend`, `.\mvnw.cmd clean verify`. Tests use an isolated H2 database in MySQL mode and test-only bootstrap credentials, without external MySQL or production secrets.
- Frontend: `cd frontend`, `npm ci`, `npm test`, `npm run build`.
- Browser workflows: see `frontend/e2e/README.md` for setup and execution.
- GitHub Actions checks backend and frontend before building images. Pull requests build without registry login/push. Main-branch pushes publish images tagged with the commit SHA; set `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` as repository secrets. An optional `DOCKERHUB_USERNAME` repository variable can override the image namespace.
- GitLab CI also runs backend and frontend checks before image publishing.

## Existing data and deployment limits

`loan_management.sql` is a schema-only reference for new MySQL databases. It contains no user records, password hashes, or refresh tokens. Do not use it as a migration over an existing database. The old export may still exist in Git history; rotate any credentials that were reused outside this project and remove sensitive historical exports before sharing the repository publicly.

Hibernate `ddl-auto=update` supports local development. Before upgrading existing data, back it up, check for loans whose customer no longer exists, repair those links deliberately, then verify the new foreign key, version column, payment table and COMPLETED status. Historical repair notes are under `docs/`; they are manual procedures, not automatic startup migrations. A versioned migration/recovery process is required before production use.

The production Compose file requires explicit credentials and image references. Configure HTTPS at the deployment proxy before exposing it. Existing Kubernetes manifests are retained as an optional deployment example. No cloud infrastructure is created by local setup.

This remains a small project: tokens are stored in browser localStorage and payments are editable corrections with application audit history. It has no tamper-proof external ledger, interest engine, real disbursements, or forgotten-password recovery workflow. These need separate design before handling real lending operations.

## Team

| Member | Role |
| --- | --- |
| Ly Bunchheang | Backend |
| Ouch Saonisa | Frontend |
| Bun Piseth | CI/CD |
| Hiem Rika | QA |
| Samoeun Sophanukk | Documentation / Git support |
| Ork Solychomnith | Database / documentation |

Implementation plan: [docs/implementation-plan.md](docs/implementation-plan.md).
