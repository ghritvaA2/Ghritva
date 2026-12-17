import { config } from '../server/config.js'
import { withPayments } from '../server/vault.js'
const cfg = await withPayments(config())
if (!cfg.configured) throw Error('Supabase settings are missing')
const res = await fetch(cfg.url + '/auth/v1/settings', { headers: { apikey: cfg.key } })
if (!res.ok) throw Error('Supabase Auth unavailable')
const settings = await res.json()
const blocked = await fetch(cfg.url + '/rest/v1/ghritva_orders?select=id&limit=0', {
  headers: { apikey: cfg.key },
})
if (![401, 403].includes(blocked.status)) throw Error('Check anonymous permissions')
const vaultTest = await fetch(cfg.url + '/rest/v1/rpc/ghritva_payment_config', {
  method: 'POST',
  headers: { apikey: cfg.key, 'Content-Type': 'application/json' },
  body: '{}',
})
if (![401, 403].includes(vaultTest.status))
  throw Error('Check the Vault migration and anonymous permissions')
const vaultServer = await fetch(cfg.url + '/rest/v1/rpc/ghritva_payment_config', {
  method: 'POST',
  headers: { apikey: cfg.secret, 'Content-Type': 'application/json' },
  body: '{}',
})
if (!vaultServer.ok) throw Error('Server cannot read the payment settings')
await vaultServer.body.cancel()
if (settings.external.google) {
  const redirect = await fetch(
    cfg.url +
      '/auth/v1/authorize?provider=google&redirect_to=' +
      encodeURIComponent(cfg.origin + '/'),
    { redirect: 'manual', headers: { apikey: cfg.key } },
  )
  const destination = new URL(redirect.headers.get('location') || cfg.origin)
  if (
    destination.origin !== 'https://accounts.google.com' ||
    destination.searchParams.get('redirect_uri') !== cfg.url + '/auth/v1/callback'
  )
    throw Error('Unexpected Google OAuth redirect')
}
const server = await fetch(cfg.url + '/rest/v1/ghritva_orders?select=id&limit=0', {
  headers: { apikey: cfg.secret },
})
if (!server.ok) throw Error('Server cannot query the order table')
console.log({
  ordersReadableByServer: true,
  anonymousAccessDenied: true,
  vaultReadableByServer: true,
  vaultAnonStatus: vaultTest.status,
  emailEnabled: settings.external.email,
  emailConfirmation: !settings.mailer_autoconfirm,
  googleProvider: settings.external.google,
  razorpayConfigured: cfg.online,
})
