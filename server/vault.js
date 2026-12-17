import { createClient } from '@supabase/supabase-js'

export async function withPayments(cfg) {
  if (!cfg.configured || cfg.online || Object.values(cfg.payment).some(Boolean)) return cfg
  // The API service key stays server-side. Never merge different live/test sources.
  const client = createClient(cfg.url, cfg.secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const { data, error } = await client
    .rpc('ghritva_payment_config')
    .abortSignal(AbortSignal.timeout(6000))
  if (error) {
    console.warn('Payment configuration unavailable. Online payments are disabled.')
    return cfg
  }
  return fromVault(cfg, data)
}
export function fromVault(cfg, data) {
  const payment = {
    key: data?.RAZORPAY_KEY_ID,
    secret: data?.RAZORPAY_KEY_SECRET,
    webhook: data?.RAZORPAY_WEBHOOK_SECRET,
  }
  const valid =
    /^rzp_(test|live)_[a-zA-Z0-9]+$/.test(payment.key) &&
    Object.values(payment).every((s) => typeof s === 'string' && s.trim().length > 0)
  return valid ? { ...cfg, payment, online: true } : cfg
}
