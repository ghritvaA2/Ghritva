# Ghritva · Resume here
Workspace Ghritva. Only ghritvaa2@gmail.com (screenshot Ghritva Work), including sole admin after email verification. Never use older account. Do not replace existing storefront or charge funds. Keep secrets out of Git, chat and browser bundle.

Resume prompt
> Ghritva ચાલુ રાખો. PROGRESS.md વાંચો, હાલની ફાઇલો અને સર્વિસની સ્થિતિ તપાસો અને છેલ્લે જ્યાં અટક્યા હતા ત્યાંથી મુખ્ય કામ અને બાકી સબ-એજન્ટનાં કામ પૂરાં કરો. ફક્ત ghritvaa2@gmail.com વાપરો.

## Checkpoint 1
- Fresh git project. Live Shopify catalog and logo located, temporary source snapshots under ignored .work. Verify Amazon ASINs B0H8CJFV2J and B0HJQSKGKC, Instagram ghritva, official contact and pricing.
- Planned work: responsive React shop, Express, Supabase SQL/Auth Google and persistent six-digit signup OTP via Brevo, Razorpay server verification and COD, admin analytics/fulfilment, QA. No subagent work yet.
- No cloud changes yet. No secrets provisioned. Update this document after milestones. Check Git and actual files before retrying external actions.


## Checkpoint 2
- Approved by user via explicit confirmation to finish free cloud setup. Ghritva org and Ghritva Store project klgjfzkzeuancflddfga created in Mumbai. SQL 001 executed successfully and store reads verified with 0 orders. URL, publishable and secret in %LOCALAPPDATA%/Ghritva/store.env outside OneDrive, never display it. Do not create duplicates.
- Amazon prices, photos, dimensions, ASINs verified for cow 130/500/1000/2000 (two jars), buffalo 130/500/1000 and mixed combo (second listing B0HJZ59RKM). IG confirms 9016377350. Sources in src/catalog.js.
- Backend, catalog, components present. Complete login, checkout, dashboard, styles, tests. Brevo Ghritva sender verified in UI but no SMTP key generated yet. Need SMTP before modifying confirmation template. Check existing dashboard state, configure SMTP, length 6, redirects, Google Cloud OAuth. Stop temporary local helper .work/setup.mjs at end. Razorpay keys, webhook and deployment not set. Never push or alter existing live site.

## Checkpoint 3
- Website, auth, cart, order dashboard, checkout and Razorpay code built. First 8 tests pass, npm run check confirms server access, email confirmation, no anonymous access. 1440, 768, 390, 360 preview tested. Need final rebuild. npm start on localhost:4173.
- Brevo settings and Supabase SMTP tab open. Sender ghritvaa2@gmail.com verified. SMTP form incomplete. Google disabled. Continue using Ghritva Work Chrome only. Do not print keys.

## Checkpoint 4
- Created Google Cloud project ghritva-store. Google Auth branding drafted (Ghritva, external, only basic identity). User Data Policy checkbox pending. Brevo requires account holder step-up verification in Chrome. SMTP host and verified sender plus port and login drafted, no key saved. Supabase OTP length saved as 6. Local redirect URLs for http://localhost:4173/ and /reset saved. All 13 tests passed. Server and admin auth code present.
- User returned with Continue previous work. Preserve existing work. Vault SQL 002 and loader added, execution and tests pending. Check running processes and project state before resuming.

## Checkpoint 5
- Google OAuth web client created in ghritva-store. Accepted https://developers.google.com/terms/api-services-user-data-policy after disclosure and instruction to continue. The initial setup secret was rotated and disabled. The fresh secret is saved in Supabase. External Testing audience includes ghritvaa2@gmail.com. OAuth redirect was verified including client ID, callback, email and profile. Google Cloud still requires production branding before publishing. No public release.
- Brevo account verification completed. Dedicated key Ghritva Supabase OTP generated with one-year expiry on 17 December 2027 and a 90-day inactivity limit. Supabase SMTP, sender and signup template from supabase/confirmation.html saved. No passwords in this repository. Do not recreate credentials. Stopped temporary setup utility on port 49876.
- SQL 002 applied successfully. npm run check verified live cloud order permissions, the Vault function, Google redirect and email confirmation. No Razorpay keys yet. No production payments, test orders or sign-ins performed by the agent. User can sign up personally to try OTP. New filtered CSV and UI updates require final tests and build. No pending subagents.

## Checkpoint 6 · 17 December 2026
- Local delivery ready. The complete production build is served by npm start on http://localhost:4173/. After a restart use Start-Ghritva.cmd. README.md has the Gujarati quick start and service configuration. Source snapshot Ghritva-Store.zip excludes credentials, scratch files and dependencies. It requires the server environment on another computer.
- npm test passed 12 Node and 6 React tests. Both SQL migrations tested with PGlite. COD delivery, retries, payment proof, webhooks and refunds tested with fixtures. Account and admin endpoints deny anonymous access. Export of filtered customer and delivery details is available to the admin only. npm audit reported no vulnerabilities. Checked the build and tracked files for server secrets.
- Browser redirect reached the Google Accounts sign-in page. Google remains in Testing, with basic email and profile scopes only. Initial admin registration and inbox verification are the account holder's steps. Actual OTP delivery, return from an authorized Google session and payment gateway transactions are unverified. The owner had not yet registered at the most recent check. No real customer orders were created for QA.
- Outstanding for launch are merchant key ID, key secret and webhook secret in Vault, a public HTTPS Node host and corresponding Razorpay webhook, live Supabase redirect URLs and Google production branding. Confirm shipping (currently zero), policy text, pack prices and licensing before go-live. Existing public storefront remains untouched. Do not duplicate completed setup or change the live domain without user direction.
- To resume, inspect git status, README.md and this checkpoint, then run npm.cmd run check before acting. If a service has since been configured, verify the current state before changing it. Do not print access keys. No subagents are running or pending.
