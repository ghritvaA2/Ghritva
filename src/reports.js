// Keep customer-controlled fields as plain text, including when opened in Excel.
function cell(value) {
  const raw = String(value ?? '').replace(/[\r\n\t]/g, ' ')
  const text = /^[\s\uFEFF]*[=+@-]/u.test(raw) ? "'" + raw : raw
  return '"' + text.replaceAll('"', '""') + '"'
}

const dateIST = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
})

export function ordersCsv(orders) {
  const columns = [
    'Order ID',
    'Created (IST)',
    'Customer',
    'Phone',
    'Email',
    'Street',
    'Area',
    'City',
    'State',
    'PIN',
    'Products',
    'Subtotal INR',
    'Shipping INR',
    'Total INR',
    'Payment method',
    'Payment status',
    'Payment reference',
    'Paid (IST)',
    'Order status',
    'Tracking',
  ]
  const rows = orders.map((o) => {
    const a = o.address
    return [
      o.id,
      dateIST.format(new Date(o.created_at)),
      a.name,
      a.phone,
      o.email,
      a.street,
      a.area,
      a.city,
      a.state,
      a.pin,
      o.items.map((i) => i.qty + ' × ' + i.name + ' (' + i.size + ')').join(' | '),
      o.subtotal,
      o.shipping,
      o.total,
      o.method,
      o.payment,
      o.payment_id,
      o.paid_at ? dateIST.format(new Date(o.paid_at)) : '',
      o.status,
      o.tracking,
    ]
  })
  return '\uFEFF' + [columns, ...rows].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n'
}

export function saveOrders(orders) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([ordersCsv(orders)], { type: 'text/csv;charset=utf-8' }))
  link.download = 'ghritva-orders-' + new Date().toISOString().slice(0, 10) + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
