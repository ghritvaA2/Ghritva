import express from 'express'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import {
  buildOrder,
  fail,
  identity,
  transition,
  gateway,
  validSignature,
  settle,
} from './commerce.js'
import { supabaseStore } from './store.js'
export function createApp(
  cfg,
  store = cfg.configured ? supabaseStore(cfg) : null,
  pay = gateway(cfg.payment),
) {
  const app = express()
  app.disable('x-powered-by')
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'script-src': [
            "'self'",
            'https://checkout.razorpay.com',
            ...(cfg.dev ? ["'unsafe-inline'"] : []),
          ],
          'img-src': ["'self'", 'data:', 'https://*.razorpay.com', 'https://*.rzp.io'],
          'frame-src': ['https://*.razorpay.com', 'https://*.rzp.io'],
          'connect-src': [
            "'self'",
            'https://*.supabase.co',
            'https://*.razorpay.com',
            'https://*.rzp.io',
            ...(cfg.dev ? ['ws://localhost:*'] : []),
          ],
          'upgrade-insecure-requests': cfg.origin.startsWith('https:') ? [] : null,
        },
      },
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    }),
  )
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  app.get('/api/config', (_req, res) =>
    res.json({
      url: cfg.url,
      key: cfg.key,
      configured: cfg.configured,
      google: cfg.google,
      online: cfg.online,
      fee: cfg.fee,
    }),
  )
  app.get('/api/health', (_req, res) => res.json({ ok: true, configured: cfg.configured }))
  app.post(
    '/api/razorpay/webhook',
    express.raw({ type: 'application/json', limit: '256kb' }),
    async (req, res) => {
      if (
        !cfg.online ||
        !Buffer.isBuffer(req.body) ||
        !validSignature(req.body, req.get('x-razorpay-signature'), cfg.payment.webhook)
      )
        fail(400, 'Invalid webhook signature.')
      const event = JSON.parse(req.body.toString())
      if (['payment.captured', 'order.paid', 'refund.processed'].includes(event.event)) {
        const entity = event.payload?.payment?.entity
        const id = entity?.id || event.payload?.refund?.entity?.payment_id
        if (!/^pay_[a-zA-Z0-9]+$/.test(id)) fail(400, 'Invalid payment ID.')
        const payment = await pay.get(id)
        if (!payment.order_id) return res.sendStatus(204)
        let order
        try {
          order = await store.find('razorpay_order_id', payment.order_id)
        } catch (e) {
          if (e.status === 404) return res.sendStatus(204)
          throw e
        }
        await store.patch(order, settle(order, payment))
      }
      res.sendStatus(204)
    },
  )
  app.use(
    '/api',
    express.json({ limit: '16kb' }),
    rateLimit({ windowMs: 60000, limit: 120, standardHeaders: true, legacyHeaders: false }),
    async (req, _res, next) => {
      if (!store)
        fail(503, 'Account setup is in progress. You can order through WhatsApp or Amazon.')
      const match = /^Bearer ([^ ]+)$/.exec(req.get('authorization') || '')
      if (!match) fail(401, 'Sign in to continue.')
      req.user = identity(await store.user(match[1]))
      next()
    },
  )
  app.get('/api/me', (req, res) => res.json(req.user))
  app.get('/api/orders', async (req, res) => res.json(await store.list(req.user.id)))
  const detail = (req) => store.find('id', z.uuid().parse(req.params.id), req.user.id)
  function output(order) {
    return {
      order,
      checkout:
        order.payment === 'pending' && order.razorpay_order_id
          ? {
              key: cfg.payment.key,
              order_id: order.razorpay_order_id,
              currency: 'INR',
              amount: order.total * 100,
            }
          : null,
    }
  }
  app.post(
    '/api/orders',
    rateLimit({ windowMs: 60000, limit: 12, keyGenerator: (req) => req.user.id }),
    async (req, res) => {
      const draft = buildOrder(req.user, req.body, cfg)
      let { order, fresh } = await store.insert(draft)
      if (order.method === 'razorpay' && !order.razorpay_order_id) {
        if (!fresh) fail(409, 'Payment setup is incomplete. Check My orders to retry.')
        const remote = await pay.create(order)
        if (!remote.id || remote.amount !== order.total * 100 || remote.currency !== 'INR')
          fail(502, 'Razorpay returned a different order amount.')
        order = await store.patch(order, { razorpay_order_id: remote.id })
      }
      res.status(fresh ? 201 : 200).json(output(order))
    },
  )
  app.post('/api/orders/:id/retry', async (req, res) => {
    let order = await detail(req)
    if (!cfg.online || order.payment !== 'pending')
      fail(409, 'Payment is not available for this order.')
    if (!order.razorpay_order_id) {
      const remote = await pay.create(order)
      if (!remote.id || remote.amount !== 100 * order.total || remote.currency !== 'INR')
        fail(502, 'Unexpected payment amount.')
      order = await store.patch(order, { razorpay_order_id: remote.id })
    }
    res.json(output(order))
  })
  app.post('/api/orders/:id/verify', async (req, res) => {
    const order = await detail(req)
    const {
      razorpay_payment_id: id,
      razorpay_order_id: rid,
      razorpay_signature: sig,
    } = z
      .object({
        razorpay_payment_id: z.string().regex(/^pay_[a-zA-Z0-9]+$/),
        razorpay_order_id: z.string(),
        razorpay_signature: z.string(),
      })
      .parse(req.body)
    if (
      !cfg.online ||
      !order.razorpay_order_id ||
      order.razorpay_order_id !== rid ||
      !validSignature(order.razorpay_order_id + '|' + id, sig, cfg.payment.secret)
    )
      fail(400, 'Payment signature could not be verified.')
    const payment = await pay.get(id)
    if (payment.id !== id) fail(400, 'Payment reference mismatch.')
    res.json(await store.patch(order, settle(order, payment)))
  })
  app.use('/api/admin', (req, _res, next) => {
    if (!req.user.admin) fail(403, 'Admin access required.')
    next()
  })
  app.get('/api/admin/orders', async (_req, res) => res.json(await store.list()))
  app.patch('/api/admin/orders/:id', async (req, res) => {
    const order = await store.find('id', z.uuid().parse(req.params.id))
    res.json(await store.patch(order, transition(order, req.body)))
  })
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Unknown endpoint.' }))
  app.use((err, _req, res, _next) => {
    if (err instanceof z.ZodError || err instanceof SyntaxError)
      return res.status(400).json({ error: 'Check the order details, phone number and PIN code.' })
    if (err.status && err.status < 600 && err.status >= 400)
      return res.status(err.status).json({ error: err.message })
    console.error('Store error', String(err.code || err.name))
    res.status(500).json({
      error: 'Unable to complete this request. Please check your orders before trying again.',
    })
  })
  return app
}
