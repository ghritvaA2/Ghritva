import { createClient } from '@supabase/supabase-js'
import { fail } from './commerce.js'
import { isDeepStrictEqual } from 'node:util'
export function supabaseStore({ url, secret }) {
  const client = createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const table = () => client.from('ghritva_orders')
  const unwrap = async (query) => {
    const { data, error } = await query
    if (error) throw error
    return data
  }
  async function find(key, value, user) {
    let query = table().select('*').eq(key, value)
    if (user) query = query.eq('user_id', user)
    const order = await unwrap(query.maybeSingle())
    if (!order) fail(404, 'Order not found.')
    return order
  }
  return {
    user: async (token) => {
      const { data, error } = await client.auth.getUser(token)
      if (error) fail(401, 'Please sign in again.')
      return data.user
    },
    find,
    async insert(order) {
      const { data, error } = await table().insert(order).select().single()
      if (!error) return { order: data, fresh: true }
      if (error.code !== '23505') throw error
      const old = await find('request_id', order.request_id, order.user_id)
      if (
        !['items', 'method', 'address', 'total'].every((k) => isDeepStrictEqual(order[k], old[k]))
      )
        fail(409, 'Your bag changed. Review your order and try again.')
      return { order: old, fresh: false }
    },
    async patch(order, changes) {
      if (!changes) return order
      const data = await unwrap(
        table()
          .update({
            ...changes,
            revision: order.revision + 1,
            updated_at: new Date().toISOString(),
          })
          .eq('id', order.id)
          .eq('revision', order.revision)
          .select()
          .maybeSingle(),
      )
      if (!data) {
        const current = await find('id', order.id, order.user_id)
        if (
          changes.payment === 'paid' &&
          current.payment === 'paid' &&
          changes.payment_id === current.payment_id
        )
          return current
        fail(409, 'Another update just arrived. Please refresh the order.')
      }
      return data
    },
    async list(user) {
      const rows = []
      for (let n = 0; ; n += 500) {
        let q = table()
          .select('*')
          .order('created_at', { ascending: false })
          .order('id')
          .range(n, n + 499)
        if (user) q = q.eq('user_id', user)
        const batch = await unwrap(q)
        rows.push(...batch)
        if (batch.length < 500) return rows
      }
    },
  }
}
