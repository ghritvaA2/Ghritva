import dotenv from 'dotenv'
import { join } from 'node:path'
import { homedir } from 'node:os'
export const settingsPath = join(
  process.env.LOCALAPPDATA || join(homedir(), '.config'),
  'Ghritva',
  'store.env',
)
dotenv.config({ path: ['.env.local', '.env', settingsPath], quiet: true })
export function config(env = process.env) {
  const port = Number(env.PORT || 4173)
  const url = env.SUPABASE_URL || ''
  const key = env.SUPABASE_PUBLISHABLE_KEY || ''
  const secret = env.SUPABASE_SECRET_KEY || ''
  const payment = {
    key: env.RAZORPAY_KEY_ID,
    secret: env.RAZORPAY_KEY_SECRET,
    webhook: env.RAZORPAY_WEBHOOK_SECRET,
  }
  if (key && !key.startsWith('sb_publishable_') && !isAnonKey(key))
    throw Error('A Supabase publishable or anon key is required for the browser.')
  const fee = Number(env.SHIPPING_FEE_INR || 0)
  if (!Number.isSafeInteger(fee) || fee < 0) throw Error('Invalid shipping fee')
  return {
    url,
    key,
    secret,
    port,
    fee,
    payment,
    origin: new URL(env.SITE_URL || 'http://localhost:' + port).origin,
    google: env.GOOGLE_ENABLED === 'true',
    configured: !!(url && key && secret),
    online: !!(payment.key && payment.secret && payment.webhook),
  }
}
function isAnonKey(key) {
  try {
    return JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString()).role === 'anon'
  } catch {
    return false
  }
}
