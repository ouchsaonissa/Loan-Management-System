# Browser workflows

Run from frontend/: npm run test:e2e.

Requires JDK 21 and Node 24. On Windows, Microsoft Edge is used headlessly. On Linux, run npx playwright install --with-deps chromium first. PLAYWRIGHT_CHANNEL can select another installed Chromium channel.

Playwright starts a separate backend on loopback port 18080 using the test-only H2 profile and Vite on port 15174. Tests create disposable records and use test-only admin credentials. MySQL is not required. Close unrelated services on these ports first; local running servers are reused.

Screenshots and failure traces are saved under test-results/ and are ignored by Git. Both automatically started servers stop after the run.
