# Implementation plan

1. Secure public registration, backend roles and customer ownership; remove sensitive logging and default production credentials.
2. Add guarded customer/loan CRUD and a payment ledger. Count only PAID records against principal; reject overpayment and complete fully paid loans. Keep interest outside this version because no interest calculation policy exists.
3. Connect all forms and tables, add visible errors and submission states, and handle token refresh/logout.
4. Align Java 21, Docker ports and CI checks; document local setup and sanitize the database export.
5. Verify authorization, record ownership, payment balances, deletion rules, token rotation and frontend builds. Preserve existing user edits and do not deploy or publish.

Payments use the loan's existing USD principal only. Administrative edits/deletes are corrections, not an immutable accounting ledger. Production accounting/audit requirements remain a separate project.
