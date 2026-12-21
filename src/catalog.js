export const contact = {
  phone: '919016377350',
  display: '+91 90163 77350',
  instagram: 'https://www.instagram.com/ghritva/',
  address: 'Radheshyam Dairy, Dhokadva, Gir Gadhada, Gir Somnath, Gujarat 362565, India',
}
export const money = (rupees) =>
  '₹' + Number(rupees).toLocaleString('en-IN', { maximumFractionDigits: 2 })
export const whatsapp = (message = 'Hello Ghritva, I’d like to know more about your ghee.') =>
  'https://wa.me/' + contact.phone + '?text=' + encodeURIComponent(message)
export const products = [
  {
    id: 'cow',
    name: 'A2 Gir Cow Ghee',
    tag: 'Golden & nutty',
    source: 'Gir cow milk',
    desc: 'Golden, grainy ghee with a warm, nutty aroma. Spoon it over hot dal, fold it into khichdi or brush it onto a fresh roti.',
    main: 'cow500',
    variants: [
      [
        'cow130',
        130,
        268,
        'B0HW87DDJN',
        117,
        'Pure A2 Desi Cow Ghee, 130 ml (Glass Jar) · Traditional Bilona Ghee',
      ],
      [
        'cow500',
        500,
        995,
        'B0H8CJFV2J',
        452,
        'A2 Desi Cow Ghee 500 ml · Grass-fed · Traditional Bilona · Glass Jar',
      ],
      [
        'cow1000',
        1000,
        1975,
        'B0H8CGSDL8',
        905,
        'A2 Desi Cow Ghee 1000 ml · Grass-fed · Traditional Bilona · Glass Jar',
      ],
      [
        'cow2000',
        2000,
        3800,
        'B0HJZ1KDBW',
        1810,
        'Traditional Bilona Cow Ghee · Pack of 2 × 1000 ml · Glass Jars',
      ],
    ],
  },
  {
    id: 'buffalo',
    name: 'Desi Buffalo Ghee',
    tag: 'Creamy & rich',
    source: 'Buffalo milk',
    main: 'buffalo500',
    desc: 'Pale in colour with a smooth, creamy finish. A rich choice for flaky parathas, slow-roasted halwa and homemade mithai.',
    variants: [
      [
        'buffalo130',
        130,
        209,
        'B0HW86H469',
        117,
        'Desi Buffalo Ghee 130 ml · Traditional Bilona · Mini Glass Jar',
      ],
      [
        'buffalo500',
        500,
        599,
        'B0HJQSKGKC',
        452,
        'Desi Buffalo Ghee 500 ml · Grass-fed, cultured · Traditional Bilona · Glass Jar',
      ],
      [
        'buffalo1000',
        1000,
        990,
        'B0HJQWCNL3',
        905,
        'Desi Buffalo Ghee 1000 ml · Grass-fed, cultured · Traditional Bilona · Glass Jar',
      ],
    ],
  },
  {
    id: 'pair',
    name: 'Cow & Buffalo Ghee Duo',
    tag: 'Two glass jars',
    source: 'Cow milk and buffalo milk in separate jars',
    main: 'combo',
    desc: 'One litre of A2 Gir Cow Ghee and 500 ml of Desi Buffalo Ghee. Keep both on hand for everyday cooking and festive recipes.',
    variants: [
      [
        'combo',
        1500,
        2449,
        'B0HJZCQ8XG',
        1360,
        'Desi Cow and Buffalo Ghee · 1000 ml Cow + 500 ml Buffalo · Traditional Bilona',
      ],
    ],
  },
]
export const imageUrl = (key) => '/images/' + key + '.webp'
export const thumbnailUrl = (key) => imageUrl('thumbs/' + key)
export const variants = products.flatMap((p) =>
  p.variants.map(([sku, ml, price, asin, weight, title]) => ({
    sku,
    ml,
    price,
    asin,
    weight,
    title: 'Ghritva ' + title,
    name: p.name,
    id: p.id,
    size:
      sku === 'combo' ? '1 L + 500 ml' : ml === 2000 ? '2 × 1 L' : ml === 1000 ? '1 L' : ml + ' ml',
    dimensions:
      ml === 130 ? '6.2 × 6.2 × 6.4' : ml === 500 ? '8.6 × 8.6 × 11' : '10.2 × 10.2 × 17.8',
    amazon: 'https://www.amazon.in/dp/' + asin + '?th=1',
  })),
)
export const bySku = Object.fromEntries(variants.map((v) => [v.sku, v]))

// The educational artwork also shows the printed pack size.
export function photosFor(sku) {
  const { name, size, id, ml } = bySku[sku]
  const front = { key: sku, alt: name + ', ' + size }
  if (ml === 130) return [front]
  if (sku === 'combo') {
    return [
      front,
      { key: 'cow1000', alt: 'A2 Gir Cow Ghee, 1 L' },
      { key: 'buffalo500', alt: 'Desi Buffalo Ghee, 500 ml' },
      { key: 'cow1000Info', alt: 'Cow ghee back label' },
      { key: 'buffaloInfo', alt: 'Buffalo ghee back label' },
    ]
  }
  const jar = sku === 'cow2000' ? 'cow1000' : sku
  const cow = id === 'cow'
  return [
    front,
    { key: cow ? jar + 'Info' : 'buffaloInfo', alt: name + ' back label and nutrition facts' },
    { key: jar + 'Making', alt: 'How we make ' + name + ' using the Bilona method' },
    { key: jar + 'Compare', alt: name + ' comparison' },
    ...(cow
      ? [
          { key: jar + 'Report', alt: 'Cow ghee lab report' },
          { key: jar + 'Taste', alt: 'Cow ghee with traditional sweets' },
        ]
      : [{ key: jar + 'Pack', alt: 'Buffalo ghee product information' }]),
  ]
}
export const shippingThreshold = 999
export const calculate = (items, shippingFee = 0) => {
  const subtotal = items.reduce((sum, { sku, qty }) => sum + bySku[sku].price * qty, 0)
  const shipping = subtotal > shippingThreshold ? 0 : shippingFee
  return { subtotal, shipping, total: subtotal + shipping }
}
export const orderMessage = (items) =>
  'Hello Ghritva, I’d like to order\n' +
  items
    .map(({ sku, qty }) => {
      const v = bySku[sku]
      return qty + ' × ' + v.name + ' (' + v.size + ') · ' + money(v.price * qty)
    })
    .join('\n') +
  '\nPlease confirm delivery and the total.'
