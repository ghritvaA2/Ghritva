# Ghritva Store

## ગુજરાતી માર્ગદર્શિકા

1. લેપટોપ પર [સ્ટોર ખોલો](http://localhost:4173/). ફરી શરૂ કરવા `Start-Ghritva.cmd` પર ડબલ ક્લિક કરો. સર્વરની વિન્ડો ખુલ્લી રાખો.
2. પ્રોફાઇલ આઇકન પર ક્લિક કરો. એડમિન માટે ફક્ત `ghritvaa2@gmail.com` વાપરો. **Continue with Google** પસંદ કરો અથવા **Sign up** કરીને ઇમેઇલનો છ અંકનો કોડ નાખો. બીજી વખત પાસવર્ડથી લૉગિન કરી શકશો.
3. **My orders → Admin dashboard** માં ઓર્ડર ખોલો. અહીં નામ, ફોન, સરનામું, પ્રોડક્ટ, રકમ અને પેમેન્ટની સ્થિતિ મળશે. કુરિયરની વિગતો નાખ્યા પછી ઓર્ડર મોકલ્યો હોવાનું નોંધો. રોકડ મળી જાય પછી જ COD ઓર્ડર ડિલિવર થયો હોવાનું નોંધો.
4. Razorpay માટે નીચે આપેલી ત્રણ સેટિંગ્સ Vaultમાં નાખવી પડશે. કી, OTP કે પાસવર્ડ ચેટમાં મોકલશો નહીં. હાલ ઑનલાઇન ચુકવણી બંધ છે. સીધા સ્ટોરમાં કરેલા ઓર્ડર જ ડેશબોર્ડમાં દેખાશે.

React, Express, Supabase Auth and Postgres, Brevo SMTP and Razorpay Standard Checkout. The existing ghritva.com shop has not been changed.

## Open the store

On the configured laptop open [localhost:4173](http://localhost:4173/). If the server has stopped, double-click `Start-Ghritva.cmd` in this folder and keep its window open. Use the localhost name for password reset and Google callbacks.

For development with Node.js 22.13 or later, use these commands in PowerShell.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run check
npm.cmd run build
npm.cmd start
```

Use `npm.cmd run dev` for hot reload instead of starting the built app. Both use port 4173. The React app and Express API share an origin. Hosting only the dist folder will break sign-in and checkout.

## Manage the store

- **Administrator** — Sign up and verify `ghritvaa2@gmail.com` or use Continue with Google for that account. Open the account icon, then **Admin dashboard**. Only the confirmed email returned by the Supabase server can match. Browser storage, user metadata and form inputs cannot grant admin rights.
- **Sign-up** — Email and password users receive a six-digit code. Reopen the store in the same browser profile to resume verification. Resend a code if needed. Only the pending email is remembered for verification. Later sign-ins use the password. Open password reset links in the same browser that requested them.
- **Orders** — The dashboard shows active orders, payments, COD due and collected, shipped and delivered counts, cancellations, pending payments and products ordered. Reporting periods apply to the order date. Text and status filters narrow the list and CSV. The download contains private customer details. Keep it secure.
- **Fulfilment** — Review the address and phone. Confirm the order, enter courier and tracking details when shipping, then mark delivery. For COD, confirm receipt of the full amount on delivery. Cancel an unpaid COD order from the dashboard. For paid online cancellations, issue a full refund through Razorpay. Partial refunds need reconciliation against Razorpay. A full processed refund updates the order through the webhook.
- **Catalogue** — Update `src/catalog.js` for packs, prices, links, WhatsApp and the dairy address. The server calculates totals from this file. Rebuild the frontend and restart Express after changes. Prices are a snapshot of [cow](https://www.amazon.in/dp/B0H8CJFV2J), [buffalo](https://www.amazon.in/dp/B0HJQSKGKC) and [duo](https://www.amazon.in/dp/B0HJZCQ8XG) listings. Two litres is a pair of one-litre cow jars. No separate two-litre buffalo listing was verified. Amazon purchases and WhatsApp messages stay on those services.
- **Shipping** — The initial shipping charge is ₹0. To charge a flat fee on orders up to ₹999, set `SHIPPING_FEE_INR` to the approved whole rupee amount and restart. Orders above ₹999 remain free. Review this and the policy text before launch.

## Connected services

The Mumbai [Ghritva Store project](https://supabase.com/dashboard/project/klgjfzkzeuancflddfga) already has migrations 001 and 002. No SQL is needed again on this project. The laptop reads the Supabase URL, publishable key and server secret from `%LOCALAPPDATA%\Ghritva\store.env` outside the project. Keep it private. Never put a secret in a Vite variable, the browser bundle, Git, chat, or SQL history.

For a different environment use the variable names in .env.example. Environment variables override local files. The loader checks .env.local, .env and then the operating system's Ghritva folder. On a fresh database run both SQL files in numeric order. Supabase Vault must be available. The order table has row level security and no direct browser access. Express verifies the bearer token with Supabase and applies order ownership.

- [Google Cloud](https://console.cloud.google.com/auth/audience?project=ghritva-store) uses an External OAuth web client. The redirect URI is `https://klgjfzkzeuancflddfga.supabase.co/auth/v1/callback`. The provider is enabled in Supabase. The initial setup secret was disabled after rotation. Google remains in Testing with the owner as a tester. The redirect requests only email and profile, which [Google exempts from the usual test-user restriction](https://support.google.com/cloud/answer/15549945?hl=en). Complete consent screen branding with the final public home and privacy URLs before production publication.
- [Email settings](https://supabase.com/dashboard/project/klgjfzkzeuancflddfga/auth/smtp) use the verified Ghritva sender through Brevo on port 587. Signup confirmation uses the token template in `supabase/confirmation.html`. The [SMTP key](https://app.brevo.com/settings/keys/smtp) named Ghritva Supabase OTP expires on 17 December 2027 or after 90 inactive days. If rotated, update the Supabase SMTP password. An authenticated sender domain is preferable for production delivery. Check Brevo transactional logs and Supabase Auth logs for delivery failures.
- Current Supabase site URL and redirects target localhost. On deployment set `SITE_URL` and Supabase's Site URL to the final HTTPS origin and allow its exact `/` and `/reset` redirects. Avoid broad wildcard redirects.

## Enable Razorpay

Until all three settings are present, the shop offers COD and external purchases. Start in test mode. Use [Razorpay Dashboard](https://dashboard.razorpay.com/) and the Ghritva project's [Supabase Vault](https://supabase.com/dashboard/project/klgjfzkzeuancflddfga/integrations/vault/secrets).

| Vault name | Value |
| --- | --- |
| `RAZORPAY_KEY_ID` | The Razorpay key ID from the selected mode |
| `RAZORPAY_KEY_SECRET` | Its matching key secret |
| `RAZORPAY_WEBHOOK_SECRET` | An independent random secret shared with the Razorpay webhook |

1. Serve Express on a public HTTPS origin. Localhost cannot receive a Razorpay webhook.
2. Enable automatic capture in Razorpay. Configure a webhook on the same origin at `/api/razorpay/webhook`. Subscribe to `payment.captured`, `order.paid` and `refund.processed`. Set the same independent webhook secret in both places.
3. Store all three values in Vault. Alternatively supply all three through the hosting provider's server-only secret store. Leave all three environment variables absent or empty when using Vault. Sources are never mixed. Restart Express after changing credentials. Run `npm.cmd run check` to verify configuration and permissions. A configured flag alone does not establish that a gateway accepts a key.
4. Verify a test payment, dismiss and resume, repeated webhook and full refund. Card and UPI choices depend on merchant activation, device and installed apps. Checkout verifies the signature, payment ID, order ID, amount, currency and capture before fulfilment. The webhook verifies its raw request body. Payment data never needs to be pasted into this chat.
5. Replace the test set with the live set only after confirming the merchant, site and webhook. Recheck the live endpoint in the live dashboard.

See [Razorpay Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) and [webhook setup](https://razorpay.com/docs/webhooks/setup-edit-payments/).

## Launch checks

Run the build and tests. Use a Node web service with `npm ci && npm run build` followed by `npm start`. Set `HOST=0.0.0.0` only on a hosting service that requires it. Set PORT per host. Use HTTPS and keep the Supabase server secret in the host's protected configuration. The health endpoint is `/api/health`. Verify OTP delivery, subsequent password sign-in, the Google account return, admin access, a customer COD order and the Razorpay test flow before switching domains. The existing live store must continue serving until an approved cutover.

[PROGRESS.md](PROGRESS.md) tracks completed work and the resume prompt.
#   G h r i t v a  
 