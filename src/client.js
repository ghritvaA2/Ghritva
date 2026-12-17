import { createClient } from '@supabase/supabase-js'
export const read = (k, defaultValue) => {
  try {
    return JSON.parse(localStorage.getItem('ghritva.' + k)) ?? defaultValue
  } catch {
    return defaultValue
  }
}
export const write = (k, v) => {
  if (v === null) localStorage.removeItem('ghritva.' + k)
  else localStorage.setItem('ghritva.' + k, JSON.stringify(v))
}
export const settings = await fetch('/api/config')
  .then((r) => r.json())
  .catch(() => ({ configured: false, fee: 0 }))
export const supa = settings.configured
  ? createClient(settings.url, settings.key, {
      auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true },
    })
  : null
export async function api(path, body, method = body ? 'POST' : 'GET') {
  const token = (await supa?.auth.getSession())?.data.session?.access_token
  if (!token) throw Error('Please sign in to continue.')
  const res = await fetch('/api/' + path, {
    method,
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({ error: 'Please try again shortly.' }))
  if (!res.ok) throw Error(data.error || 'Unable to complete your request.')
  return data
}
export async function loadRazorpay() {
  if (window.Razorpay) return
  await new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = resolve
    script.onerror = () => reject(Error('Unable to load Razorpay. Check your connection.'))
    document.head.append(script)
  })
}
