import { createHash } from 'node:crypto'

const storefront = 'dailybasket-storefront'
const digest = value => createHash('sha256').update(value).digest()

export async function sendPurchase(order, orders) {
  const token = process.env.META_CAPI_ACCESS_TOKEN
  if (!token || process.env.VERCEL_ENV !== 'production' || order.storefront !== storefront || order.metaPurchaseSentAt) return
  // Verification, the receipt listener and retries can race. Only the lease owner sends.
  const claim = await orders.findOneAndUpdate({
    _id: order._id, storefront, status: 'paid', verifiedReceiptId: { $ne: null },
    paymentEventTime: { $gt: 0 }, metaPurchaseSentAt: { $exists: false },
    $or: [{ metaLeaseUntil: { $exists: false } }, { metaLeaseUntil: { $lte: new Date() } }],
  }, { $set: { metaLeaseUntil: new Date(Date.now() + 30000) } },
  { returnDocument: 'after', includeResultMetadata: false })
  if (!claim) return
  await deliver(claim, orders, token)
}

async function deliver(order, orders, token) {
  const event = {
    event_name: 'Purchase',
    event_id: storefront + '-' + order.txnid,
    event_time: order.paymentEventTime,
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
  await orders.updateOne({ _id: order._id }, { $set: { metaPurchaseSentAt: new Date() }, $unset: { metaLeaseUntil: '' } })
}

