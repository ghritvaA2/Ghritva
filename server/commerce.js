import { z } from 'zod'
import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto'
import { bySku, calculate } from '../src/catalog.js'
export const adminEmail = 'ghritvaa2@gmail.com'
export function fail(status, message) {
  throw Object.assign(new Error(message), { status })
}
export function identity(user) {
  if (!user?.email_confirmed_at || !user.email || !user.id)
    fail(401, 'Sign in with a verified email to continue.')
  return { id: user.id, email: user.email, admin: user.email.toLowerCase() === adminEmail }
}
const line = (min, max) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .regex(/^[^\x00-\x1f<>]+$/)
export const addressSchema = z
  .object({
    name: line(2, 90),
    phone: z.string().regex(/^[6-9]\d{9}$/),
    street: line(5, 200),
    area: line(0, 120).or(z.literal('')).default(''),
    city: line(2, 80),
    state: line(2, 80),
    pin: z.string().regex(/^[1-9]\d{5}$/),
  })
  .strict()
const checkout = z
  .object({
    requestId: z.uuid(),
    address: addressSchema,
    method: z.enum(['cod', 'razorpay']),
    items: z
      .array(
        z
          .object({
            sku: z.string().refine((k) => Object.hasOwn(bySku, k)),
            qty: z.number().int().min(1).max(30),
          })
          .strict(),
      )
      .min(1)
      .max(8),
  })
  .strict()
export function buildOrder(user, input, config) {
  const { items, address, method, requestId } = checkout.parse(input)
  if (new Set(items.map((i) => i.sku)).size !== items.length)
    fail(400, 'Combine duplicate packs in your bag.')
  const online = method === 'razorpay'
  if (online && !config.online)
    fail(503, 'Online payment is unavailable. Please use cash on delivery.')
  const amount = calculate(items, config.fee)
  return {
    id: randomUUID(),
    user_id: user.id,
    email: user.email,
    request_id: requestId,
    address,
    method,
    ...amount,
    items: items.map(({ sku, qty }) => {
      const { price, name, size } = bySku[sku]
      return { sku, name, size, price, qty }
    }),
    payment: online ? 'pending' : 'due',
    status: online ? 'awaiting_payment' : 'placed',
  }
}
export function transition(order, input) {
  const { status, tracking, collect } = z
    .object({
      status: z.enum(['confirmed', 'shipped', 'delivered', 'cancelled']),
      tracking: line(1, 100).or(z.literal('')).optional(),
      collect: z.boolean().optional(),
    })
    .strict()
    .parse(input)
  const allowed = {
    placed: ['confirmed', 'cancelled'],
    confirmed: ['shipped', 'cancelled'],
    shipped: ['delivered', 'cancelled'],
  }
  if (!allowed[order.status]?.includes(status))
    fail(409, 'This status change is unavailable. Refresh the order.')
  if (order.method === 'razorpay' && order.payment !== 'paid')
    fail(409, 'Wait for a captured payment.')
  const patch = { status }
  if (status === 'shipped') patch.tracking = tracking || ''
  if (status === 'cancelled') {
    if (order.method !== 'cod')
      fail(409, 'Refund the payment in Razorpay first. The refund webhook updates the order.')
    patch.payment = 'void'
  }
  if (status === 'delivered' && order.method === 'cod') {
    if (!collect) fail(409, 'Confirm receipt of cash before marking delivered.')
    patch.payment = 'collected'
    patch.paid_at = new Date().toISOString()
  }
  return patch
}
export function validSignature(message, signature, secret) {
  if (!secret || typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)) return false
  return timingSafeEqual(
    createHmac('sha256', secret).update(message).digest(),
    Buffer.from(signature, 'hex'),
  )
}
export function settle(order, payment) {
  if (
    !payment ||
    !order.razorpay_order_id ||
    order.method !== 'razorpay' ||
    payment.order_id !== order.razorpay_order_id ||
    payment.currency !== 'INR' ||
    payment.amount !== order.total * 100 ||
    !/^pay_[a-zA-Z0-9]+$/.test(payment.id) ||
    (order.payment_id && payment.id !== order.payment_id)
  )
    fail(409, 'Payment details do not match this order.')
  if (payment.status === 'refunded' && payment.amount_refunded === payment.amount) {
    return { status: 'cancelled', payment: 'refunded', payment_id: payment.id }
  }
  if (payment.status !== 'captured' || !payment.captured)
    fail(409, 'Payment is awaiting confirmation. Check My orders before retrying.')
  if (order.payment !== 'pending') return null
  return {
    status: 'placed',
    payment: 'paid',
    payment_id: payment.id,
    paid_at: new Date().toISOString(),
  }
}
export function gateway({ key, secret }) {
  async function request(path, body) {
    const response = await fetch('https://api.razorpay.com/v1/' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: 'Basic ' + Buffer.from(key + ':' + secret).toString('base64'),
        'Content-Type': 'application/json',
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(12000),
    })
    if (!response.ok) fail(502, 'Razorpay could not confirm this request. Check My orders.')
    return response.json()
  }
  return {
    create: (order) =>
      request('orders', { amount: order.total * 100, currency: 'INR', receipt: order.id }),
    get: (id) => request('payments/' + encodeURIComponent(id)),
  }
}
