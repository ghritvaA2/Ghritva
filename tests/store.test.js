import test from 'node:test'
import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import { readFileSync, existsSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import request from 'supertest'
import { createApp } from '../server/api.js'
import {
  adminEmail,
  identity,
  buildOrder,
  transition,
  settle,
  validSignature,
} from '../server/commerce.js'
import { config } from '../server/config.js'
import { fromVault, withPayments } from '../server/vault.js'
import { ordersCsv } from '../src/reports.js'
import {
  bySku,
  calculate,
  variants,
  orderMessage,
  photosFor,
  imageUrl,
  thumbnailUrl,
} from '../src/catalog.js'
const cfg = config({
  RAZORPAY_KEY_ID: 'rzp_test_example',
  RAZORPAY_KEY_SECRET: 'unit-test-only',
  RAZORPAY_WEBHOOK_SECRET: 'test-webhook',
})
const buyer = { id: randomUUID(), email: 'buyer@example.org', email_confirmed_at: '2026-01-01' }
const manager = { ...buyer, id: randomUUID(), email: 'ghritvaa2@gmail.com' }
const address = {
  name: 'Test Customer',
  phone: '9000000000',
  street: 'Unit 8, Example Road',
  city: 'Dhokadva',
  state: 'Gujarat',
  pin: '362565',
}
const cart = {
  items: [
    { sku: 'cow130', qty: 2 },
    { sku: 'buffalo500', qty: 1 },
  ],
  method: 'cod',
  requestId: randomUUID(),
  address,
}
const cod = buildOrder(buyer, cart, cfg)
const online = {
  ...buildOrder(buyer, { ...cart, method: 'razorpay' }, cfg),
  razorpay_order_id: 'order_mock',
}
const captured = {
  id: 'pay_test',
  order_id: 'order_mock',
  captured: true,
  status: 'captured',
  amount: 113500,
  currency: 'INR',
}
const sign = (str, key = cfg.payment.secret) => createHmac('sha256', key).update(str).digest('hex')
test('catalog includes eight packs with local photos and distinct Amazon destinations', () => {
  assert.equal(variants.length, 8)
  assert.equal(new Set(variants.map((v) => v.asin)).size, 8)
  for (const { sku } of variants) {
    const photos = photosFor(sku)
    assert.equal(photos[0].key, sku)
    assert.equal(new Set(photos.map((photo) => photo.key)).size, photos.length)
    for (const { key } of photos) {
      assert.ok(existsSync('public' + imageUrl(key)), key)
      assert.ok(existsSync('public' + thumbnailUrl(key)), key + ' thumbnail')
    }
  }
  assert.equal(bySku.combo.price, 2449)
  assert.equal(bySku.cow2000.price, 3800)
  assert.match(orderMessage(cart.items), /2 × A2 Gir Cow Ghee \(130 ml\) · ₹536/)
  assert.equal(calculate([{ sku: 'cow500', qty: 1 }], 60).total, 1055)
  assert.equal(calculate(cart.items, 60).total, 1135)
})
test('admin export quotes customer data and guards against spreadsheet formulas', () => {
  const csv = ordersCsv([
    {
      ...cod,
      created_at: new Date(),
      address: { ...address, name: ' =1+1', street: 'One, "two"\nThree' },
    },
  ])
  assert.ok(csv.includes('"\' =1+1"'))
  assert.ok(csv.includes('"One, ""two"" Three"'))
  assert.equal(csv.trim().split('\r\n').length, 2)
  assert.ok(csv.includes('2 × A2 Gir Cow Ghee (130 ml)'))
})
test('admin comes only from the verified Supabase email', () => {
  assert.equal(identity(manager).admin, true)
  assert.equal(adminEmail, 'ghritvaa2@gmail.com')
  assert.equal(identity({ ...buyer, user_metadata: { admin: true } }).admin, false)
  assert.throws(() => identity({ ...manager, email_confirmed_at: null }))
  assert.throws(() => config({ SUPABASE_PUBLISHABLE_KEY: 'sb_secret_example' }))
})
test('server rejects tampered totals, duplicate or unknown products and invalid addresses', () => {
  assert.equal(cod.total, 1135)
  for (const a of [
    { total: 1 },
    { items: [{ sku: 'cow500', qty: 0 }] },
    { items: [{ sku: '__proto__', qty: 1 }] },
    { items: [...cart.items, ...cart.items] },
    { address: { ...address, pin: '000' } },
  ])
    assert.throws(() => buildOrder(buyer, { ...cart, ...a }, cfg))
  assert.throws(() => buildOrder(buyer, { ...cart, method: 'razorpay' }, config({})))
})
test('COD requires cash confirmation and follows fulfilment stages', () => {
  const confirmed = { ...cod, ...transition(cod, { status: 'confirmed' }) }
  const shipped = {
    ...confirmed,
    ...transition(confirmed, { status: 'shipped', tracking: 'Demo 10' }),
  }
  assert.throws(() => transition(cod, { status: 'delivered', collect: true }))
  assert.throws(() => transition(shipped, { status: 'delivered' }))
  assert.equal(transition(shipped, { status: 'delivered', collect: true }).payment, 'collected')
  assert.equal(transition(confirmed, { status: 'cancelled' }).payment, 'void')
  assert.throws(() => transition(online, { status: 'confirmed' }))
})
test('payment must be captured for the stored order and exact amount', () => {
  for (const a of [
    { amount: 1 },
    { order_id: 'order_other' },
    { currency: 'USD' },
    { status: 'authorized', captured: false },
  ])
    assert.throws(() => settle(online, { ...captured, ...a }))
  const paid = { ...online, ...settle(online, captured) }
  assert.equal(paid.payment, 'paid')
  assert.equal(settle(paid, captured), null)
  assert.equal(
    settle(paid, { ...captured, status: 'refunded', amount_refunded: captured.amount }).payment,
    'refunded',
  )
  assert.equal(validSignature('a', sign('b'), cfg.payment.secret), false)
})
function harness() {
  const list = [{ ...online }],
    store = {
      user: async (t) => (t === 'admin' ? manager : buyer),
      list: async (id) => list.filter((o) => !id || o.user_id === id),
      find: async (k, v, uid) => {
        const o = list.find((o) => o[k] === v && (!uid || o.user_id === uid))
        if (!o) throw Object.assign(Error('Not found'), { status: 404 })
        return o
      },
      insert: async (o) => {
        list.push(o)
        return { order: o, fresh: true }
      },
      patch: async (o, p) => Object.assign(o, p),
    }
  const gateway = {
    get: async () => captured,
    create: async (o) => ({ id: 'order_remote', currency: 'INR', amount: o.total * 100 }),
  }
  return { app: request(createApp(cfg, store, gateway)), list, gateway }
}
test('customers can resume a hosted payment and see a processed full refund', async () => {
  const { app, gateway } = harness()
  const { body } = await app
    .post('/api/orders')
    .set('Authorization', 'Bearer user')
    .send({ ...cart, method: 'razorpay', requestId: randomUUID() })
    .expect(201)
  const path = '/api/orders/' + body.order.id
  assert.equal(body.order.status, 'awaiting_payment')
  assert.equal(body.checkout.amount, 113500)
  assert.equal(body.checkout.order_id, 'order_remote')
  const retry = await app
    .post(path + '/retry')
    .set('Authorization', 'Bearer user')
    .send({})
    .expect(200)
  assert.deepEqual(retry.body.checkout, body.checkout)
  const paid = { ...captured, order_id: body.checkout.order_id, id: 'pay_remote' }
  gateway.get = async () => paid
  const proof = {
    razorpay_payment_id: paid.id,
    razorpay_order_id: paid.order_id,
    razorpay_signature: sign(paid.order_id + '|' + paid.id),
  }
  const receipt = await app
    .post(path + '/verify')
    .set('Authorization', 'Bearer user')
    .send(proof)
    .expect(200)
  assert.equal(receipt.body.payment, 'paid')
  await app
    .post(path + '/retry')
    .set('Authorization', 'Bearer user')
    .send({})
    .expect(409)
  gateway.get = async () => ({ ...paid, status: 'refunded', amount_refunded: paid.amount })
  const raw = JSON.stringify({
    event: 'refund.processed',
    payload: { refund: { entity: { payment_id: paid.id } } },
  })
  await app
    .post('/api/razorpay/webhook')
    .type('json')
    .set('x-razorpay-signature', sign(raw, cfg.payment.webhook))
    .send(raw)
    .expect(204)
  const history = await app.get('/api/orders').set('Authorization', 'Bearer user').expect(200)
  const refunded = history.body.find((o) => o.id === body.order.id)
  assert.equal(refunded.status, 'cancelled')
  assert.equal(refunded.payment, 'refunded')
})
test('only admin can ship and record cash, with tracking visible to the customer', async () => {
  const { app } = harness()
  const { body } = await app
    .post('/api/orders')
    .set('Authorization', 'Bearer user')
    .send(cart)
    .expect(201)
  const status = (role, patch) =>
    app
      .patch('/api/admin/orders/' + body.order.id)
      .set('Authorization', 'Bearer ' + role)
      .send(patch)
  await status('user', { status: 'confirmed' }).expect(403)
  await status('admin', { status: 'confirmed' }).expect(200)
  await status('admin', { status: 'shipped', tracking: 'Courier 800' }).expect(200)
  await status('admin', { status: 'delivered' }).expect(409)
  await status('admin', { status: 'delivered', collect: true }).expect(200)
  const history = await app.get('/api/orders').set('Authorization', 'Bearer user').expect(200)
  const delivered = history.body.find((o) => o.id === body.order.id)
  assert.equal(delivered.tracking, 'Courier 800')
  assert.equal(delivered.payment, 'collected')
  assert.equal(delivered.status, 'delivered')
})
test('Express separates user orders, administrator permissions and protected secrets', async () => {
  const { app } = harness()
  await app.get('/api/orders').expect(401)
  await app.get('/api/admin/orders').set('Authorization', 'Bearer user').expect(403)
  await app.get('/api/admin/orders').set('Authorization', 'Bearer admin').expect(200)
  const { body } = await app.get('/api/orders').set('Authorization', 'Bearer admin').expect(200)
  assert.deepEqual(body, [])
  const r = await app.get('/api/config')
  assert.ok(!r.text.includes('unit-test-only'))
  const res = await app
    .post('/api/orders')
    .set('Authorization', 'Bearer user')
    .send(cart)
    .expect(201)
  assert.equal(res.body.order.payment, 'due')
  await app
    .patch('/api/admin/orders/' + res.body.order.id)
    .set('Authorization', 'Bearer admin')
    .send({ status: 'confirmed' })
    .expect(200)
})
test('Checkout signature and raw-body webhooks reject forgery and handle duplicate delivery', async () => {
  const { app, list } = harness()
  const path = '/api/orders/' + online.id + '/verify',
    payload = {
      razorpay_payment_id: 'pay_test',
      razorpay_order_id: 'order_mock',
      razorpay_signature: sign('order_mock|pay_test'),
    }
  await app.post(path).set('Authorization', 'Bearer admin').send(payload).expect(404)
  await app
    .post(path)
    .set('Authorization', 'Bearer user')
    .send({ ...payload, razorpay_signature: 'fake' })
    .expect(400)
  await app.post(path).set('Authorization', 'Bearer user').send(payload).expect(200)
  const stamp = list[0].paid_at
  const raw = JSON.stringify({
    event: 'payment.captured',
    payload: { payment: { entity: captured } },
  })
  const webhook = (sig) =>
    app.post('/api/razorpay/webhook').type('json').set('x-razorpay-signature', sig).send(raw)
  await webhook('invalid').expect(400)
  await webhook(sign(raw, cfg.payment.webhook)).expect(204)
  assert.equal(list[0].paid_at, stamp)
})
test('Razorpay stays disabled with incomplete or inconsistent credentials', async () => {
  const base = config({})
  const complete = {
    RAZORPAY_KEY_ID: 'rzp_test_example',
    RAZORPAY_KEY_SECRET: 'unit-test-only',
    RAZORPAY_WEBHOOK_SECRET: 'test-webhook',
  }
  assert.deepEqual(fromVault(base, complete).payment, cfg.payment)
  for (const key of Object.keys(complete))
    assert.equal(fromVault(base, { ...complete, [key]: '' }).online, false)
  assert.equal(fromVault(base, { ...complete, RAZORPAY_KEY_ID: 'wrong' }).online, false)
  assert.equal(
    (await withPayments({ ...base, configured: true, payment: { webhook: 'only' } })).online,
    false,
  )
})
test('PostgreSQL migrations are repeatable, isolate payment secrets and prevent duplicate orders', async () => {
  const db = new PGlite()
  try {
    await db.exec(
      'create schema auth;create table auth.users(id uuid primary key);create role anon;create role authenticated;create role service_role bypassrls;',
    )
    const sql = readFileSync('supabase/001_store.sql', 'utf8')
    await db.exec(sql)
    await db.exec(sql)
    await db.exec(
      "create schema vault; create table vault.decrypted_secrets(name text,decrypted_secret text);insert into vault.decrypted_secrets values ('OTHER','other'),('RAZORPAY_KEY_SECRET','sample');",
    )
    const vault = readFileSync('supabase/002_razorpay_vault.sql', 'utf8')
    await db.exec(vault)
    await db.exec(vault)
    const paymentConfig = () => db.query('select public.ghritva_payment_config() as settings')
    for (const role of ['anon', 'authenticated']) {
      await db.exec('set role ' + role)
      await assert.rejects(paymentConfig(), /permission denied/)
      await db.exec('reset role')
    }
    await db.exec('set role service_role')
    assert.deepEqual((await paymentConfig()).rows[0].settings, { RAZORPAY_KEY_SECRET: 'sample' })
    await db.exec('reset role')
    await db.query('insert into auth.users values ($1)', [buyer.id])
    const save = () =>
      db.query(
        'insert into public.ghritva_orders select * from jsonb_populate_record(null::public.ghritva_orders,$1::jsonb)',
        [
          JSON.stringify({
            ...cod,
            id: randomUUID(),
            revision: 0,
            tracking: '',
            created_at: new Date(),
            updated_at: new Date(),
          }),
        ],
      )
    await save()
    await assert.rejects(save(), /duplicate key/i)
    await db.exec('set role authenticated')
    await assert.rejects(db.query('select * from public.ghritva_orders'), /permission denied/)
  } finally {
    await db.close()
  }
})
