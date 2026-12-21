import React, { useEffect, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Header,
  MobileNav,
  Hero,
  Collection,
  Product,
  SearchPanel,
  Bag,
  Story,
  Footer,
} from './storefront'
import { Overlay, WhatsApp } from './ui'
import { bySku, contact, whatsapp } from './catalog'
import { supa, settings, api, read, write } from './client'
import { Auth } from './auth'
import { Checkout, Account, Receipt } from './orders'
import '@fontsource-variable/dm-sans'
import '@fontsource/eb-garamond/latin-400.css'
import '@fontsource/eb-garamond/latin-500.css'
import '@fontsource/eb-garamond/latin-400-italic.css'
import './style.css'
import './products.css'

function App() {
  const [bag, setBag] = useState(() => read('bag', {})),
    [user, setUser] = useState(null)
  const [panel, setPanel] = useState(() => ({ name: read('pending', null) ? 'auth' : '' }))
  const [notice, message] = useState('')
  const checkoutIntent = useRef(read('intent', '') === 'checkout')
  const items = Object.entries(bag)
    .filter(
      ([sku, qty]) => Object.hasOwn(bySku, sku) && Number.isInteger(qty) && qty > 0 && qty <= 30,
    )
    .map(([sku, qty]) => ({ sku, qty }))
  const open = (name = '', data) => {
    message('')
    setPanel({ name, data })
  }
  const close = () => {
    checkoutIntent.current = false
    write('intent', null)
    open()
  }
  const go = (id) => {
    close()
    requestAnimationFrame(() =>
      document.getElementById(id)?.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      }),
    )
  }
  useEffect(() => {
    write('bag', bag)
  }, [bag])
  useEffect(() => {
    if (!supa) return
    let sequence = 0
    const {
      data: { subscription },
    } = supa.auth.onAuthStateChange((event, session) => {
      const n = ++sequence
      if (!session) {
        setUser(null)
        if (event === 'SIGNED_OUT') close()
        return
      }
      setTimeout(async () => {
        try {
          const who = await api('me')
          if (sequence !== n) return
          setUser(who)
          write('pending', null)
          if (event === 'PASSWORD_RECOVERY' || location.pathname === '/reset') {
            open('recovery')
            return
          }
          if (checkoutIntent.current && Object.keys(read('bag', {})).length) {
            checkoutIntent.current = false
            write('intent', null)
            open('checkout')
          } else {
            const returning = read('authReturn', false)
            setPanel((cur) => (cur.name === 'auth' || returning ? { name: 'account' } : cur))
          }
          write('authReturn', null)
        } catch (e) {
          if (sequence === n) {
            setUser(null)
            message(e.message)
          }
        }
      }, 0)
    })
    return () => {
      sequence++
      subscription.unsubscribe()
    }
  }, [])
  function update(sku, qty) {
    setBag((old) => {
      const next = { ...old }
      if (!qty) delete next[sku]
      else next[sku] = Math.min(qty, 30)
      return next
    })
  }
  const add = (sku, n) => {
    update(sku, n + (bag[sku] || 0))
    open('bag')
  }
  const checkout = () => {
    if (!user) {
      write('intent', 'checkout')
      checkoutIntent.current = true
      open('auth')
    } else open('checkout')
  }
  function onOrder({ order, checkout: options }, retry = false) {
    const complete = (o) => {
      if (o.status === 'cancelled' || (o.method === 'razorpay' && o.payment !== 'paid')) {
        if (read('request', {}).id === o.request_id) write('request', null)
        open('account')
        message('This order is ' + o.payment + '. See the current order details below.')
        return
      }
      if (!retry || read('request', {}).id === o.request_id) {
        write('request', null)
        setBag({})
      }
      open('receipt', o)
    }
    if (!options) {
      complete(order)
      return
    }
    close()
    const pending = (text) => {
      open('account')
      message(text)
    }
    try {
      const gateway = new window.Razorpay({
        ...options,
        name: 'Ghritva',
        description: 'Bilona ghee',
        theme: { color: '#123f2b' },
        prefill: {
          contact: '+91' + order.address.phone,
          email: order.email,
          name: order.address.name,
        },
        handler: async (result) => {
          try {
            complete(await api('orders/' + order.id + '/verify', result))
          } catch (e) {
            pending(e.message)
          }
        },
        modal: {
          ondismiss: () =>
            pending('Payment window closed. Check the current status here before retrying.'),
        },
      })
      gateway.open()
    } catch {
      pending('Unable to open Razorpay. Resume payment from My orders.')
    }
  }
  const { name, data } = panel
  const props = { open, go, add, items, update, checkout, user, fee: settings.fee, onOrder, notice }
  const views = {
    menu: <MobileNav {...props} />,
    search: <SearchPanel open={open} />,
    product: <Product sku={data} add={add} />,
    bag: <Bag {...props} />,
    auth: <Auth open={open} />,
    recovery: <Auth recovery open={open} />,
    account: user && <Account {...props} />,
    admin: user?.admin && <Account {...props} admin />,
    checkout: user && <Checkout {...props} />,
    receipt: <Receipt order={data} open={open} />,
    policies: (
      <>
        <h2>Store policies</h2>
        <h4>Shipping</h4>
        <p>
          We ship within India. Shipping charges are shown before you place your order. For a
          delivery estimate, contact us with your PIN code.
        </p>
        <h4>Order help & returns</h4>
        <p>
          If your jar is damaged or incorrect, keep the packaging and contact us with your order
          number and a photo. For Amazon purchases, request help through Amazon.
        </p>
        <h4>Privacy</h4>
        <p>
          We use your email, phone number and address for account verification, payment and
          delivery. Supabase stores accounts and orders. Brevo handles verification email. Razorpay
          processes online payments. Your bag and pending verification email stay in this browser
          until cleared or completed.
        </p>
        <a href={whatsapp()} className="story-link">
          {contact.display}
        </a>
      </>
    ),
  }
  return (
    <div id="home">
      <Header {...props} count={items.reduce((n, i) => n + i.qty, 0)} />
      <main>
        <Hero />
        <Collection {...props} />
        <Story covered={!!views[name]} />
      </main>
      <Footer open={open} />
      <a
        className="wa"
        href={whatsapp()}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat with Ghritva on WhatsApp"
      >
        <WhatsApp size={29} />
      </a>
      {views[name] && (
        <Overlay
          key={name}
          label={name}
          close={close}
          kind={
            ['product', 'auth', 'recovery', 'admin', 'receipt'].includes(name)
              ? 'center ' + name + '-modal'
              : 'drawer'
          }
        >
          {views[name]}
          {notice && !user && <p className="error">{notice}</p>}
        </Overlay>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
