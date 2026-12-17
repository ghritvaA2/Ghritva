import React, { useState, useEffect } from 'react'
import {
  Check,
  ArrowRight,
  RefreshCw,
  LogOut,
  Package,
  LayoutDashboard,
  Download,
} from 'lucide-react'
import { saveOrders } from './reports'
import { bySku, calculate, money, whatsapp } from './catalog'
import { api, supa, settings, loadRazorpay, write, read } from './client'
const short = (o) => 'GH-' + o.id.slice(0, 8).toUpperCase()
const date = (o) =>
  new Date(o.created_at).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })
const clean = (s) => s.replaceAll('_', ' ')
const address = (a) =>
  [a.street, a.area, a.city, a.state, a.pin, 'India'].filter(Boolean).join(', ')
const fields = [
  ['name', 'Full name', 'name', 2, 90],
  ['phone', 'Mobile number', 'tel', 10, 10],
  ['street', 'Flat, building and street', 'address-line1', 5, 200],
  ['area', 'Area or landmark (optional)', 'address-line2', 0, 120],
  ['city', 'City', 'address-level2', 2, 80],
  ['state', 'State or union territory', 'address-level1', 2, 80],
  ['pin', 'PIN code', 'postal-code', 6, 6],
]
export function Checkout({ items, user, onOrder, open }) {
  const [method, choose] = useState('cod'),
    [busy, set] = useState(false),
    [error, warn] = useState('')
  const amount = calculate(items, settings.fee)
  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    const data = Object.fromEntries(new FormData(e.target))
    set(true)
    warn('')
    try {
      if (method === 'razorpay') await loadRazorpay()
      const fingerprint = JSON.stringify([user.id, items, method, data])
      const hash = Array.from(
        new Uint8Array(
          await crypto.subtle.digest('SHA-256', new TextEncoder().encode(fingerprint)),
        ),
      ).join('-')
      let request = read('request', {})
      if (request.hash !== hash) {
        request = { hash, id: crypto.randomUUID() }
        write('request', request)
      }
      const result = await api('orders', { address: data, method, items, requestId: request.id })
      onOrder(result)
    } catch (err) {
      warn(err.message)
    } finally {
      set(false)
    }
  }
  return (
    <>
      <h2>Checkout</h2>
      <p className="account-id">{user.email}</p>
      <form onSubmit={submit}>
        <h4>Delivery address · India</h4>
        <div className="form-grid">
          {fields.map(([key, label, autoComplete, min, max]) => (
            <label key={key} className={['name', 'street', 'area'].includes(key) ? 'wide' : ''}>
              {label}
              <input
                name={key}
                minLength={min}
                maxLength={max}
                required={!!min}
                autoComplete={autoComplete}
                inputMode={max <= 10 ? 'numeric' : 'text'}
                pattern={
                  key === 'pin' ? '[1-9][0-9]{5}' : key === 'phone' ? '[6-9][0-9]{9}' : undefined
                }
              />
            </label>
          ))}
        </div>
        <h4>Payment</h4>
        <label className="radio">
          <input type="radio" checked={method === 'cod'} onChange={() => choose('cod')} />
          Cash on delivery
        </label>
        <label className={'radio ' + (!settings.online ? 'disabled' : '')}>
          <input
            type="radio"
            checked={method === 'razorpay'}
            disabled={!settings.online}
            onChange={() => choose('razorpay')}
          />
          <span>
            Pay online with Razorpay
            <small>
              {settings.online
                ? 'Cards or UPI · Google Pay, PhonePe and Paytm where available'
                : 'Online payments are currently unavailable'}
            </small>
          </span>
        </label>
        <div className="totals">
          {items.map(({ sku, qty }) => (
            <div key={sku}>
              {qty} × {bySku[sku].name} · {bySku[sku].size}
              <b>{money(bySku[sku].price * qty)}</b>
            </div>
          ))}
          <div>
            Shipping<b>{amount.shipping ? money(amount.shipping) : 'Free'}</b>
          </div>
          <div>
            Total<b>{money(amount.total)}</b>
          </div>
        </div>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button disabled={busy} className="btn full">
          {busy ? 'Please wait…' : method === 'cod' ? 'Place order' : 'Pay securely'} <ArrowRight />
        </button>
      </form>
      <button className="text-btn" onClick={() => open('bag')}>
        Edit bag
      </button>
    </>
  )
}
export function Receipt({ order, open }) {
  return (
    <div className="empty">
      <Check size={44} />
      <h2>Order received</h2>
      <p>
        Thank you, {order.address.name}. Your order number is <b>{short(order)}</b>.
      </p>
      <p>
        {order.method === 'cod'
          ? 'Pay ' + money(order.total) + ' on delivery.'
          : 'Payment received · ' + money(order.total)}
      </p>
      <button className="btn full" onClick={() => open('account')}>
        My orders
      </button>
    </div>
  )
}
export function summary(rows) {
  const active = rows.filter((o) => !['cancelled', 'awaiting_payment'].includes(o.status))
  const sum = (os) => os.reduce((n, o) => n + o.total, 0)
  const online = active.filter((o) => o.payment === 'paid'),
    cash = active.filter((o) => o.payment === 'collected'),
    due = active.filter((o) => o.payment === 'due')
  const packs = {}
  for (const order of active)
    for (const i of order.items)
      packs[i.name + ' · ' + i.size] = (packs[i.name + ' · ' + i.size] || 0) + i.qty
  return {
    stats: [
      ['Orders', active.length],
      ['Payments received', money(sum(online) + sum(cash))],
      ['Online paid · ' + online.length, money(sum(online))],
      ['COD collected · ' + cash.length, money(sum(cash))],
      ['COD due · ' + due.length, money(sum(due))],
      ['Delivered', active.filter((o) => o.status === 'delivered').length],
      ['Shipped', active.filter((o) => o.status === 'shipped').length],
      ['Awaiting payment', rows.filter((o) => o.payment === 'pending').length],
      ['Cancelled', rows.filter((o) => o.status === 'cancelled').length],
    ],
    packs,
  }
}
function AdminAction({ o, refresh }) {
  const [tracking, change] = useState(''),
    [busy, lock] = useState(false),
    [error, warn] = useState(''),
    [cancel, confirm] = useState(false)
  const next = { placed: 'confirmed', confirmed: 'shipped', shipped: 'delivered' }[o.status]
  if (!next) return null
  const cod = o.method === 'cod'
  const update = async (status) => {
    lock(true)
    warn('')
    try {
      await api(
        'admin/orders/' + o.id,
        { status, tracking, collect: cod && status === 'delivered' },
        'PATCH',
      )
      confirm(false)
      await refresh()
    } catch (e) {
      warn(e.message)
    } finally {
      lock(false)
    }
  }
  return (
    <div className="admin-actions">
      {next === 'shipped' && (
        <input
          aria-label="Courier and tracking number"
          value={tracking}
          maxLength="100"
          onChange={(e) => change(e.target.value)}
          placeholder="Courier and tracking number"
        />
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button className="btn small" disabled={busy} onClick={() => update(next)}>
        {next === 'confirmed'
          ? 'Confirm order'
          : next === 'shipped'
            ? 'Mark shipped'
            : cod
              ? 'Confirm ' + money(o.total) + ' collected & delivered'
              : 'Mark delivered'}
      </button>
      {cod ? (
        <button
          className="minor"
          disabled={busy}
          onClick={() => (cancel ? update('cancelled') : confirm(true))}
        >
          {cancel ? 'Confirm cancellation' : 'Cancel order'}
        </button>
      ) : (
        <small>For a cancellation, issue a full refund in Razorpay first.</small>
      )}
    </div>
  )
}
export function Account({ user, admin, open, go, onOrder, notice }) {
  const [orders, set] = useState(null),
    [error, warn] = useState(''),
    [filter, choose] = useState('all'),
    [q, search] = useState(''),
    [range, period] = useState(0),
    [busy, lock] = useState(false)
  const refresh = async () => {
    warn('')
    try {
      set(await api(admin ? 'admin/orders' : 'orders'))
    } catch (e) {
      warn(e.message)
    }
  }
  useEffect(() => {
    refresh()
  }, [admin, user.id])
  const retry = async (o) => {
    lock(true)
    try {
      await loadRazorpay()
      onOrder(await api('orders/' + o.id + '/retry', {}), true)
    } catch (e) {
      warn(e.message)
    } finally {
      lock(false)
    }
  }
  const rows = (orders || []).filter(
    (o) => !range || Date.now() - Date.parse(o.created_at) <= range * 86400000,
  )
  const { stats, packs } = summary(rows)
  const list = rows.filter(
    (o) =>
      (filter === 'all' || [o.status, o.method, o.payment].includes(filter)) &&
      [
        short(o),
        o.id,
        o.email,
        o.address.name,
        o.address.phone,
        o.address.city,
        o.address.pin,
        o.tracking,
        o.payment_id,
        ...o.items.map((i) => i.name + ' ' + i.size),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  )
  return (
    <div className="account">
      <div className="eyebrow">{admin ? 'Store administration' : 'My account'}</div>
      <h2>{admin ? 'Order dashboard' : 'My orders'}</h2>
      <div className="account-id">{user.email}</div>
      <div className="tools">
        {user.admin && (
          <button onClick={() => open(admin ? 'account' : 'admin')}>
            <LayoutDashboard size={17} />
            {admin ? 'My orders' : 'Admin dashboard'}
          </button>
        )}
        <button onClick={refresh}>
          <RefreshCw size={16} />
          Refresh
        </button>
        {admin && (
          <button
            disabled={!list.length}
            onClick={() => saveOrders(list)}
            title="Download the matching orders, including customer contact and delivery details"
          >
            <Download size={16} />
            Export CSV ({list.length})
          </button>
        )}
        <button
          onClick={async () => {
            await supa.auth.signOut()
            go('home')
          }}
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>
      {notice && <p role="status">{notice}</p>}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {orders === null && !error && <p>Loading orders…</p>}
      {admin && orders && (
        <>
          <select
            aria-label="Reporting period"
            value={range}
            onChange={(e) => period(Number(e.target.value))}
          >
            <option value="0">All time</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
          </select>
          <div className="stats">
            {stats.map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          <details className="sales">
            <summary>
              Products ordered <Package size={18} />
            </summary>
            {Object.entries(packs).map(([k, v]) => (
              <p key={k}>
                {k} × {v}
              </p>
            ))}
            {!Object.keys(packs).length && <p>No active orders in this period.</p>}
          </details>
          <div className="row filters">
            <input
              aria-label="Search orders"
              placeholder="Order, customer, phone, city or product"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            <select
              value={filter}
              aria-label="Filter orders"
              onChange={(e) => choose(e.target.value)}
            >
              {[
                'all',
                'cod',
                'razorpay',
                'placed',
                'confirmed',
                'shipped',
                'delivered',
                'cancelled',
                'paid',
                'pending',
                'due',
                'collected',
                'refunded',
              ].map((s) => (
                <option value={s} key={s}>
                  {clean(s).toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        </>
      )}
      {orders && !list.length && (
        <div className="empty">
          <Package />
          <p>{admin ? 'No orders match this view.' : 'No orders yet.'}</p>
          {!admin && (
            <button className="btn" onClick={() => go('shop')}>
              Shop Ghee
            </button>
          )}
        </div>
      )}
      {list.map((o) => (
        <details className="order" key={o.id}>
          <summary>
            <span>
              {short(o)} · {money(o.total)}
              <small>
                {date(o)} · {admin ? o.address.name + ' · ' : ''}
                {clean(o.status)}
              </small>
            </span>
            <span className="status">
              {o.method === 'cod' ? 'COD ' : ''}
              {o.payment}
            </span>
          </summary>
          {o.items.map((i) => (
            <p key={i.sku}>
              {i.qty} × {i.name} ({i.size}) · {money(i.price * i.qty)}
            </p>
          ))}
          <p>Shipping · {money(o.shipping)}</p>
          <p>
            <b>{o.address.name}</b>
            <br />
            {address(o.address)}
            <br />
            {o.email}
            <br />
            <a href={'tel:+91' + o.address.phone}>{o.address.phone}</a>
          </p>
          {o.tracking && <p>Tracking · {o.tracking}</p>}
          {o.payment_id && <p>Payment · {o.payment_id}</p>}
          {admin ? (
            <>
              <small>Customer ID · {o.user_id}</small>
              <AdminAction {...{ o, refresh }} />
            </>
          ) : (
            <>
              {o.payment === 'pending' && (
                <button
                  className="btn small"
                  disabled={busy || !settings.online}
                  onClick={() => retry(o)}
                >
                  Resume payment
                </button>
              )}
              <a
                className="text-btn"
                href={whatsapp('Hello, I have a question about order ' + short(o))}
                target="_blank"
                rel="noreferrer"
              >
                Contact us about this order
              </a>
            </>
          )}
        </details>
      ))}
    </div>
  )
}
