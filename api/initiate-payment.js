import { createHash, randomBytes } from 'node:crypto';
import { pricedCart, validateAddress } from '../lib/catalog.js';
import { mongoDb } from '../lib/mongo.js';
import { ensurePaymentIndexes, reservePaymentOrderId } from '../lib/paymentDatabase.js';
import { buildPaytmIntent, buildPhonepeIntent, buildQrCodeUrl, buildUpiUrl } from '../lib/paymentLinks.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
  if (process.env.PAYMENT_ENABLED !== 'true' || process.env.VERCEL_ENV === 'preview') {
    return res.status(503).json({ success: false, code: 'PAYMENTS_DISABLED', error: 'Online payment is not enabled yet.' });
  }
  const upiId = process.env.PAYTM_UPI_ID?.trim();
  if (!upiId || !/^[-\w.]+@[\w.-]+$/.test(upiId)) {
    return res.status(503).json({ success: false, code: 'UPI_NOT_CONFIGURED', error: 'Payment receiver is not configured.' });
  }
  if (!process.env.MONGODB_URI?.trim()) {
    return res.status(503).json({ success: false, code: 'PAYMENT_DB_NOT_CONFIGURED', error: 'Secure payment verification is not configured.' });
  }

  let address;
  let checkout;
  try {
    address = validateAddress(req.body?.address);
    checkout = { address, ...pricedCart(req.body?.cart) };
  } catch (error) {
    return res.status(400).json({ success: false, error: error.message });
  }

  try {
    const db = await mongoDb();
    await ensurePaymentIndexes(db);
    const recentOrders = await db.collection('store_orders').countDocuments({
      'address.phone': address.phone,
      createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1_000) },
    }, { limit: 6 });
    if (recentOrders >= 6) {
      return res.status(429).json({ success: false, error: 'Too many checkout attempts. Please contact support.' });
    }

    const txnid = await reservePaymentOrderId(db);
    const paymentToken = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(paymentToken).digest('hex');
    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + 24 * 60 * 60 * 1_000);
    await db.collection('store_orders').insertOne({
      storefront: 'dailybasket-storefront',
      txnid,
      tokenHash,
      ...checkout,
      status: 'pending',
      createdAt,
      expiresAt,
      updatedAt: createdAt,
    });

    const merchantName = process.env.PAYTM_MERCHANT_NAME?.trim() || 'DailyBasket';
    const phonepeName = process.env.PHONEPE_MERCHANT_NAME?.trim() || merchantName;
    const upiUrl = buildUpiUrl(checkout.amount, txnid, upiId, merchantName);
    return res.status(200).json({
      success: true,
      txnid,
      paymentToken,
      amount: checkout.amount,
      subtotal: checkout.subtotal,
      initiatedAt: createdAt.getTime(),
      expiresAt: expiresAt.getTime(),
      upiUrl,
      qrCodeUrl: buildQrCodeUrl(upiUrl),
      paytmIntent: buildPaytmIntent(checkout.amount, txnid, upiId, merchantName),
      phonepeIntent: buildPhonepeIntent(checkout.amount, txnid, upiId, phonepeName),
    });
  } catch (error) {
    console.error('initiate-payment', error.name, error.code || '');
    return res.status(503).json({ success: false, error: 'Payment could not be initialized. Please try again.' });
  }
}
