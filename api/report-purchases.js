import { sendPurchase } from '../lib/metaPurchase.js'
import { createHash, timingSafeEqual } from 'node:crypto'
import { mongoDb } from '../lib/mongo.js'
import { settleCheckoutPayment } from '../lib/checkoutPayments.js'

const storefront = 'dailybasket-storefront'
const digest = value => createHash('sha256').update(value).digest()

async function report(order, orders) {
  // Retry already verified payments without writing to the receipt stream again.
  if (order.status === 'paid' && order.verifiedReceiptId != null && order.paymentEventTime > 0) {
    return sendPurchase(order, orders)
  }
  const payment = await settleCheckoutPayment(order, { loadOrders: async () => orders })
  if (payment.status !== 'success') return
  await sendPurchase(order, orders)
}

// Each minute's worker overlaps the next one briefly. The sweep covers gaps.
export async function watchReceipts(db, orders, duration = 70000) {
  const stream = db.collection('transactions').watch([
    { $match: {
      operationType: { $in: ['insert', 'replace', 'update'] },
      'fullDocument.source': 'paytm_listener',
      'fullDocument.status': /^SUCCESS$/i,
      'updateDescription.updatedFields.verifiedAt': { $exists: false },
    } },
  ], { fullDocument: 'updateLookup', maxAwaitTimeMS: 1000 })
  const deadline = Date.now() + duration
  let ready = false
  try {
    // Let the outstanding read finish before closing the cursor.
    while (Date.now() < deadline && !stream.closed) {
      const change = await stream.tryNext()
      if (!ready) {
        console.info('Receipt stream connected')
        ready = true
      }
      if (!change) continue
      const receipt = change.fullDocument
      const txnid = String(receipt.comment || receipt.remark || '')
      if (!/^\d{5}$/.test(txnid)) continue
      try {
        const order = await orders.findOne({ storefront, txnid, metaPurchaseSentAt: { $exists: false } })
        if (order) await report(order, orders)
      } catch { console.error('Receipt will retry', txnid) }
    }
  } finally {
    await stream.close()
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') return res.status(405).end()
  const secret = process.env.CRON_SECRET
  if (!secret || !timingSafeEqual(digest(req.headers.authorization || ''), digest('Bearer ' + secret))) return res.status(401).end()
  const token = process.env.META_CAPI_ACCESS_TOKEN
  if (!token || process.env.VERCEL_ENV !== 'production') return res.status(503).json({ error: 'Purchase reporting is not configured' })
  const db = await mongoDb()
  const orders = db.collection('store_orders')
  await Promise.all([
    watchReceipts(db, orders).catch(error => console.error('Receipt stream unavailable; using scheduled checks', error.name, error.code)),
    sweep(orders),
  ])
  return res.status(200).json({ success: true })
}

async function sweep(orders) {
  const deadline = Date.now() + 45000
  while (Date.now() < deadline) {
    const now = new Date()
    const order = await orders.findOneAndUpdate({
      storefront, status: { $in: ['pending', 'paid'] }, metaPurchaseSentAt: { $exists: false },
      createdAt: { $gte: new Date(Date.now() - 7 * 86400000) },
      $or: [{ metaNextCheck: { $exists: false } }, { metaNextCheck: { $lte: now } }],
    }, { $set: { metaNextCheck: new Date(Date.now() + 120000) } }, {
      sort: { status: 1, metaNextCheck: 1, createdAt: 1 }, returnDocument: 'after', includeResultMetadata: false,
    })
    if (!order) break
    try { await report(order, orders) }
    catch { console.error('Purchase reporting will retry', order.txnid) }
  }
}
