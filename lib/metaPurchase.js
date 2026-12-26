import { createHash } from 'node:crypto'

const storefront = 'dailybasket-storefront'
const digest = value => createHash('sha256').update(value).digest()

export async function sendPurchase(order, orders) {
  const token = process.env.META_CAPI_ACCESS_TOKEN?.trim()
  const pixelId = process.env.META_PIXEL_ID?.trim()
  if (!token || !/^\d{10,20}$/.test(pixelId) || process.env.VERCEL_ENV !== 'production' || order.storefront !== storefront || order.metaPurchaseSentAt) return
  // Verification, the receipt listener and retries can race. Only the lease owner sends.
  const claim = await orders.findOneAndUpdate({
    _id: order._id, storefront, status: 'paid', verifiedReceiptId: { $ne: null },
    paymentEventTime: { $gt: 0 }, metaPurchaseSentAt: { $exists: false },
    $or: [{ metaLeaseUntil: { $exists: false } }, { metaLeaseUntil: { $lte: new Date() } }],
  }, { $set: { metaLeaseUntil: new Date(Date.now() + 30000) } },
  { returnDocument: 'after', includeResultMetadata: false })
  if (!claim) return
  try {
    await deliver(claim, orders, token, pixelId)
  } catch (error) {
    console.error('Purchase delivery failed', error.name, error.cause?.code || '')
    throw error
  }
}

async function deliver(order, orders, token, pixelId) {
  const event = {
    event_name: 'Purchase',
    event_id: storefront + '-' + order.txnid,
    event_time: order.paymentEventTime,
    action_source: 'website',
    event_source_url: 'https://jacket-winter-jio.vercel.app/mart/order-summary.php',
    user_data: { ph: [digest('91' + order.address.phone).toString('hex')] },
    custom_data: { currency: 'INR', value: order.amount, order_id: order.txnid },
  }
  const response = await fetch(`https://graph.facebook.com/v25.0/${pixelId}/events`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: [event] }),
    signal: AbortSignal.timeout(5000),
  })
  const result = await response.json()
  if (!response.ok || result.events_received !== 1) {
    const error = result.error || {}
    const reason = String(error.message || '').replaceAll(token, '[redacted]')
      .replace(/[A-Za-z0-9_.-]{10,}/g, '[redacted]').slice(0, 180)
    console.error('Meta CAPI rejected Purchase', response.status, error.code, error.error_subcode, reason)
    throw new Error('Purchase event not accepted')
  }
  await orders.updateOne({ _id: order._id }, { $set: { metaPurchaseSentAt: new Date() }, $unset: { metaLeaseUntil: '' } })
}

