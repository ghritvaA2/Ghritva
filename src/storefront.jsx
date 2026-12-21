import React, { useEffect, useState } from 'react'
import {
  ChevronDown,
  Menu,
  Search,
  UserRound,
  ShoppingBag,
  ArrowRight,
  Play,
  Truck,
  Phone,
  Plus,
  Trash2,
  ExternalLink,
  ArrowUpRight,
  ChevronRight,
} from 'lucide-react'
import {
  products,
  bySku,
  variants,
  money,
  imageUrl,
  thumbnailUrl,
  contact,
  whatsapp,
  orderMessage,
  calculate,
} from './catalog'
import { WhatsApp, Quantity, Flourish, CraftIcon } from './ui'
import { StoryVideo } from './StoryVideo'
import { ProductGallery } from './ProductGallery'
const sections = [
  ['Home', 'home'],
  ['Shop Ghee', 'shop'],
  ['Our Story', 'story'],
  ['FAQs', 'faq'],
  ['Contact', 'contact'],
]
export function Header({ open, count, user, go, fee }) {
  const [menu, setMenu] = useState(false)
  const [section, setSection] = useState('home')
  useEffect(() => {
    // A direct collection link can load before React mounts the section.
    if (location.hash && !window.scrollY) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
    }
    const view = () => {
      const bottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3
      const current = sections
        .filter(
          ([, id]) =>
            document.getElementById(id)?.getBoundingClientRect().top <=
            Math.max(114, window.innerHeight * 0.28),
        )
        .at(-1)
      setSection(bottom ? 'contact' : current?.[1] || 'home')
    }
    view()
    window.addEventListener('scroll', view, { passive: true })
    window.addEventListener('resize', view)
    return () => {
      window.removeEventListener('scroll', view)
      window.removeEventListener('resize', view)
    }
  }, [])
  return (
    <>
      <div className="announcement">
        <Truck size={17} />
        <span>
          {fee > 0 ? (
            <>
              Free shipping above <b>₹999</b>
            </>
          ) : (
            'Free shipping across India'
          )}
        </span>
        <span className="star" aria-hidden="true">
          ✦
        </span>
        <span>Cash on Delivery</span>
      </div>
      <header onKeyDown={(e) => e.key === 'Escape' && setMenu(false)}>
        <div className="nav wrap">
          <button className="mobile icon" aria-label="Open navigation" onClick={() => open('menu')}>
            <Menu />
          </button>
          <a className="brand" href="#home" aria-label="Ghritva home">
            <img src={imageUrl('brand')} alt="Ghritva" />
          </a>
          <nav aria-label="Main">
            {sections.map(([name, id]) =>
              id === 'shop' ? (
                <div
                  key={id}
                  className="dropdown"
                  onMouseLeave={() => setMenu(false)}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false)
                  }}
                >
                  <button
                    aria-current={section === id ? 'location' : undefined}
                    aria-expanded={menu}
                    onClick={() => setMenu(!menu)}
                  >
                    Shop Ghee <ChevronDown size={15} />
                  </button>
                  {menu && (
                    <div className="popup">
                      {products.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => {
                            setMenu(false)
                            open('product', p.main)
                          }}
                        >
                          <img src={thumbnailUrl(p.main)} alt="" />
                          {p.name}
                        </button>
                      ))}
                      <button
                        onClick={() => {
                          setMenu(false)
                          go('shop')
                        }}
                      >
                        Shop all <ArrowRight size={18} />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <a key={id} aria-current={section === id ? 'location' : undefined} href={'#' + id}>
                  {name}
                </a>
              ),
            )}
          </nav>
          <div className="icons">
            <button
              aria-label="Search products"
              className="icon search"
              onClick={() => open('search')}
            >
              <Search />
            </button>
            <button
              className={'icon ' + (user ? 'signed' : '')}
              aria-label={user ? 'My account' : 'Sign in'}
              onClick={() => open(user ? 'account' : 'auth')}
            >
              <UserRound />
            </button>
            <button
              className="icon bag"
              aria-label={'Shopping bag, ' + count + (count === 1 ? ' item' : ' items')}
              onClick={() => open('bag')}
            >
              <ShoppingBag />
              {count > 0 && <span>{count}</span>}
            </button>
          </div>
        </div>
      </header>
    </>
  )
}
export function MobileNav({ go, open }) {
  return (
    <div className="mobile-nav">
      <img src={imageUrl('brand')} alt="Ghritva" />
      {sections.map(([name, id]) => (
        <button key={id} onClick={() => go(id)}>
          {name}
          <ArrowUpRight size={22} />
        </button>
      ))}
      <button onClick={() => open('search')}>
        Search <Search size={22} />
      </button>
    </div>
  )
}
export function Hero() {
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="wrap hero-inner">
          <div className="intro">
            <div className="eyebrow">From the heart of Gir</div>
            <h1 id="hero-title">
              Pure Ghee.
              <br />
              <em>Timeless Taste.</em>
            </h1>
            <p>Traditional Bilona ghee, hand-churned from curd and slow-cooked in Gujarat.</p>
            <div className="hero-actions">
              <a href="#shop" className="btn">
                Shop Ghee <ArrowRight size={20} />
              </a>
              <a className="hero-story" href="#story">
                <span>
                  <Play size={13} fill="currentColor" />
                </span>
                Our Story
              </a>
            </div>
          </div>
        </div>
        <div className="hero-photo">
          <img
            className="landscape"
            src={imageUrl('gir')}
            alt="Ghritva A2 Cow Ghee with a spoon of golden ghee overlooking a pasture"
            fetchPriority="high"
            width="1962"
            height="801"
          />
        </div>
      </section>
      <div className="ribbon">
        <ul className="wrap assurances" aria-label="What makes our ghee special">
          {[
            ['Traditional Bilona', 'Curd churned by hand'],
            ['100% Natural', 'No additives or preservatives'],
            ['Rich Aroma', 'Slow-cooked for flavour'],
            ['Quality Checked', 'NABL lab tested'],
          ].map(([name, detail], i) => (
            <li key={name}>
              <span className="craft-mark">
                <CraftIcon type={i} />
              </span>
              <div>
                <strong>{name}</strong>
                <small>{detail}</small>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
export function Sizes({ p, sku, select }) {
  if (p.id === 'pair') {
    return (
      <div className="duo-size">
        <span>1 L Cow</span> <Plus size={15} /> <span>500 ml Buffalo</span>
      </div>
    )
  }
  return (
    <div className="sizes" role="group" aria-label={p.name + ' pack size'}>
      {p.variants.map(([id]) => (
        <button key={id} aria-pressed={sku === id} onClick={() => select(id)}>
          {bySku[id].size}
        </button>
      ))}
    </div>
  )
}
function TastingNote({ product }) {
  return (
    <div className="sub">
      <Flourish />
      {product.tag}
    </div>
  )
}
function Price({ value }) {
  return (
    <div className="product-price" aria-live="polite">
      <strong className="price">{money(value)}</strong>
      <small>Incl. of all taxes</small>
    </div>
  )
}
function Card({ p, open, add }) {
  const [sku, select] = useState(p.main),
    v = bySku[sku]
  return (
    <article className={'card ' + p.id}>
      <button
        className="card-image pasture"
        onClick={() => open('product', sku)}
        aria-label={'View ' + p.name}
      >
        <img key={sku} src={imageUrl(sku)} loading="lazy" alt={v.title} />
        <span>
          <ArrowUpRight />
        </span>
      </button>
      <div className="card-text">
        <TastingNote product={p} />
        <h3>
          <button onClick={() => open('product', sku)}>{p.name}</button>
        </h3>
        <Sizes {...{ p, sku, select }} />
        <div className="row">
          <Price value={v.price} />
          <button className="btn" onClick={() => add(sku, 1)}>
            <ShoppingBag size={18} /> Add to bag
          </button>
        </div>
        <a href={v.amazon} className="alt-buy" target="_blank" rel="noreferrer">
          Buy on Amazon <ExternalLink size={14} />
        </a>
      </div>
    </article>
  )
}
export function Collection(props) {
  return (
    <section id="shop" className="wrap block">
      <div className="section-head">
        <div className="eyebrow">The collection</div>
        <h2>
          Our Bilona <em>Ghee</em>
        </h2>
      </div>
      <div className="cards">
        {products.map((p) => (
          <Card {...props} key={p.id} p={p} />
        ))}
      </div>
    </section>
  )
}
export function Product({ sku: start, add }) {
  const [sku, change] = useState(start),
    [qty, setQty] = useState(1)
  const v = bySku[sku],
    p = products.find((p) => p.id === v.id)
  return (
    <div className={'product ' + p.id}>
      <TastingNote product={p} />
      <ProductGallery key={sku} sku={sku} />
      <div className="product-info">
        <h2>{p.name}</h2>
        <Price value={v.price} />
        <p>{p.desc}</p>
        <h4>{p.id === 'pair' ? 'In this duo' : 'Choose your pack'}</h4>
        <Sizes p={p} sku={sku} select={change} />
        <div className="row buying">
          <Quantity value={qty} change={setQty} />
          <button className="btn" onClick={() => add(sku, qty)}>
            <ShoppingBag size={17} /> Add to bag · {money(v.price * qty)}
          </button>
        </div>
        <div className="row other">
          <a
            className="btn outline"
            href={whatsapp(orderMessage([{ sku, qty }]))}
            target="_blank"
            rel="noreferrer"
          >
            <WhatsApp size={18} />
            WhatsApp
          </a>
          <a className="btn outline" href={v.amazon} target="_blank" rel="noreferrer">
            Buy on Amazon <ExternalLink size={15} />
          </a>
        </div>
        <details>
          <summary>
            Item details <Plus />
          </summary>
          <p>{v.title}</p>
          <dl>
            {[
              ['Brand', 'Ghritva'],
              ['Source', p.source],
              ['Allergen', 'Contains milk · Vegetarian'],
              ['Method', 'Bilona · Cultured, clarified butter'],
              ['Pack', v.ml + ' ml · ' + (v.ml >= 1500 ? '2 glass jars' : '1 glass jar')],
              ['Net weight', v.weight + ' g'],
              ['Dimensions', v.dimensions + ' cm'],
              ['Origin', 'Gujarat, India'],
              ['Made & packed by', contact.address],
              ['Amazon ASIN', v.asin],
            ].map(([a, b]) => (
              <div key={a}>
                <dt>{a}</dt>
                <dd>{b}</dd>
              </div>
            ))}
          </dl>
        </details>
        <details>
          <summary>
            Ingredients & storage <Plus />
          </summary>
          <p>
            Pure ghee from {p.source.toLowerCase()}. No added preservatives or artificial colours.
            Store in a cool, dry place away from sunlight. Use a clean, dry spoon. Ghee naturally
            softens in warmth and firms up as it cools.
          </p>
        </details>
      </div>
    </div>
  )
}
export function SearchPanel({ open }) {
  const [q, set] = useState('')
  const found = variants.filter((v) =>
    q
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((w) =>
        (v.name + ' ' + v.title + ' ' + v.ml + 'ml ' + v.size + ' ' + v.sku)
          .toLowerCase()
          .includes(w),
      ),
  )
  return (
    <>
      <h2>Find your ghee</h2>
      <input
        type="search"
        autoFocus
        value={q}
        onChange={(e) => set(e.target.value)}
        aria-label="Search products"
        placeholder="Try cow, buffalo or 500 ml"
      />
      {!found.length && <p>No matches. Try another name or size.</p>}
      {found.map((v) => (
        <button key={v.sku} className="search-result" onClick={() => open('product', v.sku)}>
          <img src={thumbnailUrl(v.sku)} alt="" />
          <span>
            {v.name}
            <small>
              {v.size} · {money(v.price)}
            </small>
          </span>
          <ChevronRight />
        </button>
      ))}
    </>
  )
}
export function Bag({ items, update, go, checkout, fee }) {
  const { subtotal, shipping, total } = calculate(items, fee)
  return (
    <>
      <h2>Your bag</h2>
      {!items.length ? (
        <div className="empty">
          <ShoppingBag size={44} />
          <h3>Your bag is empty</h3>
          <button className="btn" onClick={() => go('shop')}>
            Shop Ghee <ArrowRight />
          </button>
        </div>
      ) : (
        <>
          <div className="ship">
            <Truck size={19} />{' '}
            {shipping === 0
              ? 'Your order qualifies for free shipping.'
              : 'Add ' + money(1000 - subtotal) + ' for free shipping.'}
          </div>
          {items.map(({ sku, qty }) => {
            const v = bySku[sku]
            return (
              <div key={sku} className="item">
                <img src={thumbnailUrl(sku)} alt="" />
                <div>
                  <b>{v.name}</b>
                  <small>{v.size}</small>
                  <Quantity value={qty} change={(n) => update(sku, n)} />
                </div>
                <div>
                  <b>{money(v.price * qty)}</b>
                  <button aria-label={'Remove ' + v.name} onClick={() => update(sku, 0)}>
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            )
          })}
          <div className="totals">
            <div>
              Subtotal <b>{money(subtotal)}</b>
            </div>
            <div>
              Shipping <b>{shipping ? money(shipping) : 'Free'}</b>
            </div>
            <div>
              Total <b>{money(total)}</b>
            </div>
          </div>
          <button className="btn full" onClick={checkout}>
            Checkout <ArrowRight size={19} />
          </button>
          <a
            className="btn full outline"
            target="_blank"
            rel="noreferrer"
            href={whatsapp(orderMessage(items))}
          >
            <WhatsApp /> Order on WhatsApp
          </a>
          <button className="text-btn" onClick={() => go('shop')}>
            Continue shopping
          </button>
        </>
      )}
    </>
  )
}
const faqs = [
  [
    'What makes Bilona ghee different?',
    'We set milk into curd and churn the curd to separate the butter. Slow heating then draws out the moisture and gives the ghee its characteristic aroma.',
  ],
  [
    'Should I choose cow or buffalo ghee?',
    'Cow ghee is golden and nutty. Try it on rice, dal or roti. Buffalo ghee has a creamier finish that works especially well in sweets and parathas. Both contain milk.',
  ],
  [
    'Why does the texture change?',
    'Ghee softens in warm weather and becomes firm when cool. Store the jar away from sunlight, keep the lid closed and always use a dry spoon.',
  ],
  [
    'How do I order and track delivery?',
    'Choose a pack and add it to your bag. Sign in at checkout to save your order. You can see its current status in My orders. For Amazon orders, use your Amazon account.',
  ],
  [
    'Can I order on WhatsApp?',
    'Yes. Choose the pack and quantity, then select WhatsApp. Your order details will be ready to send to the dairy. You can also send your whole bag.',
  ],
]
export function Story({ covered }) {
  return (
    <>
      <section id="story" className="story">
        <div className="wrap">
          <StoryVideo covered={covered} />
          <div>
            <div className="eyebrow">Our story</div>
            <h2>
              From Dhokadva,
              <br />
              <em>with love.</em>
            </h2>
            <p>
              In our corner of Gir Somnath, the work starts with a pot of curd. At Radheshyam Dairy,
              we churn it for butter, then let a slow flame bring out the familiar aroma of homemade
              ghee.
            </p>
            <p>That’s the Bilona method behind every jar of Ghritva.</p>
            <a href="#shop" className="story-link">
              Explore the collection <ArrowRight size={18} />
            </a>
          </div>
        </div>
      </section>
      <section id="faq" className="wrap block faq">
        <div>
          <div className="eyebrow">FAQs</div>
          <h2>Good to know</h2>
        </div>
        <div>
          {faqs.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={18} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  )
}
export function Footer({ open }) {
  return (
    <footer id="contact">
      <div className="wrap">
        <div className="foot-cols">
          <div>
            <h3>Ghritva</h3>
            <p>{contact.address}</p>
          </div>
          <div>
            <h4>Explore</h4>
            {sections.slice(1, 4).map(([n, id]) => (
              <a key={id} href={'#' + id}>
                {n}
              </a>
            ))}
          </div>
          <div>
            <h4>Get in touch</h4>
            <a href={'tel:+' + contact.phone}>
              <Phone size={17} />
              {contact.display}
            </a>
            <a target="_blank" rel="noreferrer" href={whatsapp()}>
              <WhatsApp size={17} />
              Order on WhatsApp
            </a>
            <a target="_blank" rel="noreferrer" href={contact.instagram}>
              Instagram <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
        <div className="foot-tail">
          © {new Date().getFullYear()} Ghritva{' '}
          <button onClick={() => open('policies')}>Shipping, returns & privacy</button>
        </div>
      </div>
    </footer>
  )
}
