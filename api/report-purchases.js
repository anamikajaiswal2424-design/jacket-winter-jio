import { createHash, timingSafeEqual } from 'node:crypto'
import { mongoDb } from '../lib/mongo.js'
import { settleCheckoutPayment } from '../lib/checkoutPayments.js'

const storefront = 'dailybasket-storefront'
const digest = value => createHash('sha256').update(value).digest()

async function report(order, orders, token) {
  const payment = await settleCheckoutPayment(order, { loadOrders: async () => orders })
  if (payment.status !== 'success') return
  const event = {
    event_name: 'Purchase',
    event_id: storefront + '-' + order.txnid,
    event_time: payment.eventTime,
    action_source: 'website',
    event_source_url: 'https://dailybasket-storefront-liart.vercel.app/mart/payment.php',
    user_data: { ph: [digest('91' + order.address.phone).toString('hex')] },
    custom_data: { currency: 'INR', value: order.amount, order_id: order.txnid },
  }
  const response = await fetch('https://graph.facebook.com/v25.0/1063264713385866/events', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: [event] }),
    signal: AbortSignal.timeout(5000),
  })
  if (!response.ok || (await response.json()).events_received !== 1) throw new Error('Purchase event not accepted')
  await orders.updateOne({ _id: order._id }, { $set: { metaPurchaseSentAt: new Date() } })
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') return res.status(405).end()
  const secret = process.env.CRON_SECRET
  if (!secret || !timingSafeEqual(digest(req.headers.authorization || ''), digest('Bearer ' + secret))) return res.status(401).end()
  const token = process.env.META_CAPI_ACCESS_TOKEN
  if (!token || process.env.VERCEL_ENV !== 'production') return res.status(503).json({ error: 'Purchase reporting is not configured' })
  const orders = (await mongoDb()).collection('store_orders')
  const deadline = Date.now() + 45000
  while (Date.now() < deadline) {
    const now = new Date()
    const order = await orders.findOneAndUpdate({
      storefront, status: { $in: ['pending', 'paid'] }, metaPurchaseSentAt: { $exists: false },
      createdAt: { $gte: new Date(Date.now() - 7 * 86400000) },
      $or: [{ metaNextCheck: { $exists: false } }, { metaNextCheck: { $lte: now } }],
    }, { $set: { metaNextCheck: new Date(Date.now() + 120000) } }, {
      sort: { metaNextCheck: 1, createdAt: 1 }, returnDocument: 'after', includeResultMetadata: false,
    })
    if (!order) break
    try { await report(order, orders, token) }
    catch { console.error('Purchase reporting will retry', order.txnid) }
  }
  return res.status(200).json({ success: true })
}
